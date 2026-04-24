export default function SummaryPanel({ summary }) {
  const cards = [
    {
      label: 'Total Trees',
      value: summary.total_trees
    },
    {
      label: 'Total Cycles',
      value: summary.total_cycles
    },
    {
      label: 'Largest Tree Root',
      value: summary.largest_tree_root || 'None'
    }
  ];

  return (
    <section className="summary-grid">
      {cards.map((card) => (
        <article className="summary-card" key={card.label}>
          <p>{card.label}</p>
          <strong>{card.value}</strong>
        </article>
      ))}
    </section>
  );
}

