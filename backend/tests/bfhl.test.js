const test = require('node:test');
const assert = require('node:assert/strict');

const request = require('supertest');

const app = require('../index');
const {
  buildGraph,
  buildTree,
  calculateDepth,
  detectCycle,
  enforceSingleParent,
  findRoots,
  generateBFHLResponse,
  generateSummary,
  processDuplicates,
  validateInput
} = require('../utils/bfhlProcessor');

const identity = {
  fullName: 'John Doe',
  dob: '17091999',
  email: 'john.doe@college.edu',
  rollNumber: '21CS1001'
};

test('validateInput trims values and rejects invalid entries', () => {
  const { validEdges, invalidEntries } = validateInput([
    ' A->B ',
    'A->A',
    'hello',
    '',
    'B->C'
  ]);

  assert.deepEqual(
    validEdges.map((edge) => edge.edge),
    ['A->B', 'B->C']
  );
  assert.deepEqual(invalidEntries, ['A->A', 'hello', '']);
});

test('processDuplicates records repeated edges only once', () => {
  const input = [
    { edge: 'A->B', parent: 'A', child: 'B', inputIndex: 0 },
    { edge: 'A->B', parent: 'A', child: 'B', inputIndex: 1 },
    { edge: 'A->B', parent: 'A', child: 'B', inputIndex: 2 },
    { edge: 'B->C', parent: 'B', child: 'C', inputIndex: 3 }
  ];

  const { uniqueEdges, duplicateEdges } = processDuplicates(input);

  assert.equal(uniqueEdges.length, 2);
  assert.deepEqual(duplicateEdges, ['A->B']);
});

test('enforceSingleParent keeps the first parent and ignores the rest', () => {
  const { validEdges } = validateInput(['A->D', 'B->D', 'D->E']);
  const { uniqueEdges } = processDuplicates(validEdges);
  const { acceptedEdges, parentMap } = enforceSingleParent(uniqueEdges);
  const graph = buildGraph(acceptedEdges);
  const roots = findRoots([...graph.nodes], parentMap);

  assert.deepEqual(
    acceptedEdges.map((edge) => edge.edge),
    ['A->D', 'D->E']
  );
  assert.deepEqual(graph.childrenMap.get('A'), ['D']);
  assert.equal(graph.childrenMap.has('B'), false);
  assert.deepEqual(roots, ['A']);
});

test('generateBFHLResponse matches the challenge example', () => {
  const response = generateBFHLResponse(
    [
      'A->B',
      'A->C',
      'B->D',
      'C->E',
      'E->F',
      'X->Y',
      'Y->Z',
      'Z->X',
      'P->Q',
      'Q->R',
      'G->H',
      'G->H',
      'G->I',
      'hello',
      '1->2',
      'A->'
    ],
    identity
  );

  assert.equal(response.user_id, 'johndoe_17091999');
  assert.deepEqual(response.invalid_entries, ['hello', '1->2', 'A->']);
  assert.deepEqual(response.duplicate_edges, ['G->H']);
  assert.deepEqual(response.summary, {
    total_trees: 3,
    total_cycles: 1,
    largest_tree_root: 'A'
  });

  assert.deepEqual(response.hierarchies, [
    {
      root: 'A',
      tree: {
        A: {
          B: {
            D: {}
          },
          C: {
            E: {
              F: {}
            }
          }
        }
      },
      depth: 4
    },
    {
      root: 'X',
      tree: {},
      has_cycle: true
    },
    {
      root: 'P',
      tree: {
        P: {
          Q: {
            R: {}
          }
        }
      },
      depth: 3
    },
    {
      root: 'G',
      tree: {
        G: {
          H: {},
          I: {}
        }
      },
      depth: 2
    }
  ]);
});

test('cycle detection falls back to the lexicographically smallest root', () => {
  const response = generateBFHLResponse(['B->C', 'C->A', 'A->B'], identity);

  assert.deepEqual(response.hierarchies, [
    {
      root: 'A',
      tree: {},
      has_cycle: true
    }
  ]);
});

test('a cyclic component stays cyclic even when it has outward descendants', () => {
  const response = generateBFHLResponse(['A->B', 'B->C', 'C->A', 'C->D'], identity);

  assert.deepEqual(response.hierarchies, [
    {
      root: 'A',
      tree: {},
      has_cycle: true
    }
  ]);
  assert.deepEqual(response.summary, {
    total_trees: 0,
    total_cycles: 1,
    largest_tree_root: ''
  });
});

test('depth calculation counts nodes, not edges', () => {
  const { validEdges } = validateInput(['A->B', 'B->C', 'C->D']);
  const { uniqueEdges } = processDuplicates(validEdges);
  const { acceptedEdges } = enforceSingleParent(uniqueEdges);
  const graph = buildGraph(acceptedEdges);
  const componentNodes = [...graph.nodes];

  assert.equal(detectCycle(componentNodes, graph.childrenMap), false);
  assert.deepEqual(buildTree('A', graph.childrenMap), {
    A: {
      B: {
        C: {
          D: {}
        }
      }
    }
  });
  assert.equal(calculateDepth('A', graph.childrenMap), 4);
});

test('findRoots returns an empty array for a pure cycle', () => {
  const { validEdges } = validateInput(['X->Y', 'Y->Z', 'Z->X']);
  const { uniqueEdges } = processDuplicates(validEdges);
  const { acceptedEdges, parentMap } = enforceSingleParent(uniqueEdges);
  const graph = buildGraph(acceptedEdges);

  assert.deepEqual(findRoots([...graph.nodes], parentMap), []);
});

test('generateSummary keeps the lexicographically smaller root on depth ties', () => {
  const summary = generateSummary([
    { root: 'B', tree: { B: { C: {} } }, depth: 2 },
    { root: 'A', tree: { A: { D: {} } }, depth: 2 },
    { root: 'X', tree: {}, has_cycle: true }
  ]);

  assert.deepEqual(summary, {
    total_trees: 2,
    total_cycles: 1,
    largest_tree_root: 'A'
  });
});

test('empty input returns an empty but valid response shape', () => {
  const response = generateBFHLResponse([], identity);

  assert.deepEqual(response.hierarchies, []);
  assert.deepEqual(response.invalid_entries, []);
  assert.deepEqual(response.duplicate_edges, []);
  assert.deepEqual(response.summary, {
    total_trees: 0,
    total_cycles: 0,
    largest_tree_root: ''
  });
});

test('POST /bfhl returns a complete response payload', async () => {
  const response = await request(app)
    .post('/bfhl')
    .send({
      data: ['A->B', 'A->C', 'B->D']
    })
    .expect(200);

  assert.ok(response.body.user_id);
  assert.equal(response.body.summary.total_trees, 1);
  assert.equal(response.body.summary.total_cycles, 0);
  assert.deepEqual(response.body.hierarchies[0], {
    root: 'A',
    tree: {
      A: {
        B: {
          D: {}
        },
        C: {}
      }
    },
    depth: 3
  });
});

test('POST /bfhl rejects invalid payload shapes', async () => {
  const response = await request(app)
    .post('/bfhl')
    .send({ wrong: [] })
    .expect(400);

  assert.equal(response.body.error, 'Request body must include a "data" array.');
});

test('POST /bfhl rejects malformed JSON bodies', async () => {
  const response = await request(app)
    .post('/bfhl')
    .set('Content-Type', 'application/json')
    .send('{"data":')
    .expect(400);

  assert.equal(response.body.error, 'Invalid JSON payload. Send a valid JSON body with a "data" array.');
});
