import { useState } from 'react';

export default function JsonViewer({ data }) {
  const [copyState, setCopyState] = useState('idle');

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopyState('copied');
      window.setTimeout(() => {
        setCopyState('idle');
      }, 1800);
    } catch (error) {
      setCopyState('failed');
      window.setTimeout(() => {
        setCopyState('idle');
      }, 1800);
    }
  }

  return (
    <section className="json-viewer">
      <div className="panel-header">
        <div>
          <p className="section-kicker">Output</p>
          <h2>Formatted JSON</h2>
        </div>
        <button className="secondary-button" onClick={handleCopyJson} type="button">
          {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy Failed' : 'Copy JSON'}
        </button>
      </div>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </section>
  );
}
