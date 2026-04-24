const EDGE_PATTERN = /^([A-Z])->([A-Z])$/;

function normalizeEntry(entry) {
  if (typeof entry === 'string') {
    return entry.trim();
  }

  if (entry === null || typeof entry === 'undefined') {
    return '';
  }

  if (typeof entry === 'object') {
    try {
      return JSON.stringify(entry);
    } catch (error) {
      return String(entry);
    }
  }

  return String(entry).trim();
}

function createUserId(fullName, dob) {
  const normalizedName = String(fullName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const normalizedDob = String(dob || '').replace(/\D/g, '');

  return `${normalizedName}_${normalizedDob}`;
}

function validateInput(data) {
  if (!Array.isArray(data)) {
    throw new TypeError('The "data" field must be an array.');
  }

  const validEdges = [];
  const invalidEntries = [];

  data.forEach((entry, inputIndex) => {
    const normalizedEntry = normalizeEntry(entry);
    const match = EDGE_PATTERN.exec(normalizedEntry);

    if (!match) {
      invalidEntries.push(normalizedEntry);
      return;
    }

    const [, parent, child] = match;

    if (parent === child) {
      invalidEntries.push(normalizedEntry);
      return;
    }

    validEdges.push({
      edge: `${parent}->${child}`,
      parent,
      child,
      inputIndex
    });
  });

  return {
    validEdges,
    invalidEntries
  };
}

function processDuplicates(validEdges) {
  const seenEdges = new Set();
  const duplicateSet = new Set();
  const uniqueEdges = [];

  validEdges.forEach((record) => {
    if (seenEdges.has(record.edge)) {
      duplicateSet.add(record.edge);
      return;
    }

    seenEdges.add(record.edge);
    uniqueEdges.push(record);
  });

  return {
    uniqueEdges,
    duplicateEdges: [...duplicateSet]
  };
}

function enforceSingleParent(uniqueEdges) {
  const parentMap = new Map();
  const acceptedEdges = [];

  uniqueEdges.forEach((record) => {
    // Once a child has a parent, later parent edges are ignored by spec.
    if (parentMap.has(record.child)) {
      return;
    }

    parentMap.set(record.child, record.parent);
    acceptedEdges.push(record);
  });

  return {
    acceptedEdges,
    parentMap
  };
}

function buildGraph(edges) {
  const nodes = new Set();
  const childrenMap = new Map();
  const undirectedAdjacency = new Map();
  const nodeFirstSeen = new Map();

  function ensureNode(node, orderIndex) {
    nodes.add(node);

    if (!childrenMap.has(node)) {
      childrenMap.set(node, []);
    }

    if (!undirectedAdjacency.has(node)) {
      undirectedAdjacency.set(node, []);
    }

    if (!nodeFirstSeen.has(node)) {
      nodeFirstSeen.set(node, orderIndex);
    }
  }

  edges.forEach((record) => {
    ensureNode(record.parent, record.inputIndex);
    ensureNode(record.child, record.inputIndex);

    childrenMap.get(record.parent).push(record.child);
    undirectedAdjacency.get(record.parent).push(record.child);
    undirectedAdjacency.get(record.child).push(record.parent);
  });

  return {
    nodes,
    childrenMap,
    undirectedAdjacency,
    nodeFirstSeen
  };
}

function findRoots(componentNodes, parentMap) {
  const roots = componentNodes
    .filter((node) => !parentMap.has(node))
    .sort((left, right) => left.localeCompare(right));

  return roots;
}

function collectComponents(graph) {
  const orderedNodes = [...graph.nodes].sort((left, right) => {
    return graph.nodeFirstSeen.get(left) - graph.nodeFirstSeen.get(right) || left.localeCompare(right);
  });
  const visited = new Set();
  const components = [];

  orderedNodes.forEach((startNode) => {
    if (visited.has(startNode)) {
      return;
    }

    const queue = [startNode];
    const componentNodes = [];
    let queueIndex = 0;
    let order = Number.POSITIVE_INFINITY;
    visited.add(startNode);

    while (queueIndex < queue.length) {
      const currentNode = queue[queueIndex];
      queueIndex += 1;
      componentNodes.push(currentNode);
      order = Math.min(order, graph.nodeFirstSeen.get(currentNode));

      const neighbors = graph.undirectedAdjacency.get(currentNode) || [];
      neighbors.forEach((neighbor) => {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      });
    }

    components.push({
      nodes: componentNodes,
      order
    });
  });

  components.sort((left, right) => left.order - right.order);

  return components;
}

function detectCycle(componentNodes, childrenMap) {
  const componentNodeSet = new Set(componentNodes);
  const visitState = new Map();

  function traverse(node) {
    visitState.set(node, 1);

    const children = childrenMap.get(node) || [];
    for (const child of children) {
      if (!componentNodeSet.has(child)) {
        continue;
      }

      const childState = visitState.get(child) || 0;

      // Hitting a node that is already on the current DFS stack confirms a cycle.
      if (childState === 1) {
        return true;
      }

      if (childState === 0 && traverse(child)) {
        return true;
      }
    }

    visitState.set(node, 2);
    return false;
  }

  for (const node of componentNodes) {
    if ((visitState.get(node) || 0) === 0 && traverse(node)) {
      return true;
    }
  }

  return false;
}

function buildTree(root, childrenMap) {
  function buildNode(node) {
    const branch = {};
    const children = childrenMap.get(node) || [];

    children.forEach((child) => {
      branch[child] = buildNode(child);
    });

    return branch;
  }

  return {
    [root]: buildNode(root)
  };
}

function calculateDepth(root, childrenMap, memo = new Map()) {
  if (memo.has(root)) {
    return memo.get(root);
  }

  const children = childrenMap.get(root) || [];
  const depth = children.length === 0
    ? 1
    : 1 + Math.max(...children.map((child) => calculateDepth(child, childrenMap, memo)));

  memo.set(root, depth);
  return depth;
}

function generateSummary(hierarchies) {
  const validTrees = hierarchies.filter((hierarchy) => !hierarchy.has_cycle);
  let largestTree = null;

  validTrees.forEach((hierarchy) => {
    if (!largestTree) {
      largestTree = hierarchy;
      return;
    }

    if (hierarchy.depth > largestTree.depth) {
      largestTree = hierarchy;
      return;
    }

    if (hierarchy.depth === largestTree.depth && hierarchy.root.localeCompare(largestTree.root) < 0) {
      largestTree = hierarchy;
    }
  });

  return {
    total_trees: validTrees.length,
    total_cycles: hierarchies.length - validTrees.length,
    largest_tree_root: largestTree ? largestTree.root : ''
  };
}

function generateBFHLResponse(data, identity) {
  const { validEdges, invalidEntries } = validateInput(data);
  const { uniqueEdges, duplicateEdges } = processDuplicates(validEdges);
  const { acceptedEdges, parentMap } = enforceSingleParent(uniqueEdges);
  const graph = buildGraph(acceptedEdges);
  const components = collectComponents(graph);

  const hierarchies = components.map((component) => {
    const roots = findRoots(component.nodes, parentMap);
    // Pure cycles have no natural root, so we use the smallest label in the component.
    const fallbackRoot = [...component.nodes].sort((left, right) => left.localeCompare(right))[0];
    const root = roots[0] || fallbackRoot;
    const hasCycle = detectCycle(component.nodes, graph.childrenMap);

    if (hasCycle) {
      return {
        root,
        tree: {},
        has_cycle: true
      };
    }

    return {
      root,
      tree: buildTree(root, graph.childrenMap),
      depth: calculateDepth(root, graph.childrenMap)
    };
  });

  return {
    user_id: createUserId(identity.fullName, identity.dob),
    email_id: identity.email,
    college_roll_number: identity.rollNumber,
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: generateSummary(hierarchies)
  };
}

module.exports = {
  validateInput,
  processDuplicates,
  buildGraph,
  enforceSingleParent,
  findRoots,
  detectCycle,
  buildTree,
  calculateDepth,
  generateSummary,
  generateBFHLResponse
};
