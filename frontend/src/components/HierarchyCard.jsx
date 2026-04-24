import TreeNode from './TreeNode';

export default function HierarchyCard({ hierarchy }) {
  return (
    <article className="hierarchy-card">
      <div className="hierarchy-header">
        <div>
          <p className="section-kicker">Hierarchy</p>
          <h3>{hierarchy.root}</h3>
        </div>
        <div className={`status-pill ${hierarchy.has_cycle ? 'status-pill-cycle' : 'status-pill-tree'}`}>
          {hierarchy.has_cycle ? 'Cycle detected' : `Depth ${hierarchy.depth}`}
        </div>
      </div>

      {hierarchy.has_cycle ? (
        <div className="cycle-box">
          <p>This component contains a cycle, so the tree is intentionally returned as an empty object.</p>
        </div>
      ) : (
        <div className="tree-shell">
          {Object.entries(hierarchy.tree).map(([label, children]) => (
            <TreeNode childrenMap={children} key={label} label={label} />
          ))}
        </div>
      )}
    </article>
  );
}

