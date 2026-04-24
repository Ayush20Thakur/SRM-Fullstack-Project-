export default function ResponseListCard({ emptyMessage, items, title, tone }) {
  const hasItems = items.length > 0;

  return (
    <section className={`response-list-card response-list-card-${tone}`}>
      <div className="panel-header">
        <div>
          <p className="section-kicker">Response Detail</p>
          <h2>{title}</h2>
        </div>
        <span className="count-pill">{items.length}</span>
      </div>

      {hasItems ? (
        <ul className="entry-list">
          {items.map((item) => (
            <li key={`${title}-${item}`}>{item === '' ? '(empty string)' : item}</li>
          ))}
        </ul>
      ) : (
        <p className="helper-text">{emptyMessage}</p>
      )}
    </section>
  );
}
