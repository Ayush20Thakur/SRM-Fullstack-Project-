export default function TreeNode({ childrenMap, label }) {
  const childEntries = Object.entries(childrenMap);

  return (
    <div className="tree-node">
      <div className="tree-label">{label}</div>
      {childEntries.length > 0 ? (
        <div className="tree-children">
          {childEntries.map(([childLabel, childChildren]) => (
            <TreeNode childrenMap={childChildren} key={childLabel} label={childLabel} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

