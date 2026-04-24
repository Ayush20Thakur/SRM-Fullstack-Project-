export default function EdgeInputForm({
  apiUrl,
  errorMessage,
  inputValue,
  isSubmitting,
  onChange,
  onClear,
  onLoadSample,
  onSubmit
}) {
  return (
    <form className="stack" onSubmit={onSubmit}>
      <div className="panel-header">
        <div>
          <p className="section-kicker">Input</p>
          <h2>Edge list</h2>
        </div>
        <p className="endpoint-chip">{apiUrl}</p>
      </div>

      <label className="field">
        <span>Edges</span>
        <textarea
          name="edges"
          placeholder="A->B, A->C, B->D"
          rows={12}
          value={inputValue}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>

      <p className="helper-text">
        Use commas or new lines. Whitespace is trimmed before validation. Empty entries are sent intentionally so
        backend validation can surface them.
      </p>

      <div className="actions-row">
        <button className="secondary-button" disabled={isSubmitting} onClick={onLoadSample} type="button">
          Load Sample Data
        </button>
        <button className="secondary-button secondary-button-muted" disabled={isSubmitting} onClick={onClear} type="button">
          Clear Input
        </button>
      </div>

      {errorMessage ? <div className="error-banner">{errorMessage}</div> : null}

      <button className="submit-button" disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Processing...' : 'Submit To API'}
      </button>
    </form>
  );
}
