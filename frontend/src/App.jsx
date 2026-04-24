import { useState } from 'react';

import EdgeInputForm from './components/EdgeInputForm';
import HierarchyCard from './components/HierarchyCard';
import JsonViewer from './components/JsonViewer';
import ResponseListCard from './components/ResponseListCard';
import SummaryPanel from './components/SummaryPanel';

const SAMPLE_INPUT = [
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
].join(', ');

function normalizeApiUrl(apiUrl) {
  const normalizedApiUrl = String(apiUrl || '').trim();

  if (!normalizedApiUrl) {
    return '/bfhl';
  }

  return normalizedApiUrl.endsWith('/') ? normalizedApiUrl.slice(0, -1) : normalizedApiUrl;
}

function parseEdges(inputText) {
  if (!inputText.trim()) {
    return [];
  }

  // Preserve empty comma-separated slots so the backend can report them as invalid entries.
  return inputText.replace(/\r\n/g, '\n').replace(/\n/g, ',').split(',').map((entry) => entry.trim());
}

async function parseApiResponse(response) {
  const rawBody = await response.text();

  if (!rawBody) {
    return null;
  }

  try {
    return JSON.parse(rawBody);
  } catch (error) {
    return { error: rawBody };
  }
}

const apiUrl = normalizeApiUrl(import.meta.env.VITE_API_URL || '/bfhl');

export default function App() {
  const [inputValue, setInputValue] = useState(SAMPLE_INPUT);
  const [responseData, setResponseData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const parsedPreview = parseEdges(inputValue);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data: parsedPreview
        })
      });
      const payload = await parseApiResponse(response);

      if (!response.ok) {
        throw new Error(
          payload?.error || 'We could not process the request. Please verify the API URL and try again.'
        );
      }

      setResponseData(payload);
    } catch (error) {
      setResponseData(null);
      setErrorMessage(
        error.message ||
          'We could not reach the BFHL API. Check your VITE_API_URL setting and confirm the backend is running.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleClearInput() {
    setInputValue('');
    setResponseData(null);
    setErrorMessage('');
  }

  function handleLoadSampleData() {
    setInputValue(SAMPLE_INPUT);
    setErrorMessage('');
  }

  return (
    <div className="page-shell">
      <main className="app-frame">
        <section className="hero-card">
          <div className="hero-copy">
            <p className="eyebrow">SRM Full Stack Engineering Challenge</p>
            <h1>BFHL hierarchy explorer</h1>
            <p className="hero-text">
              Paste a comma-separated or multi-line edge list, submit it to the API, and inspect the generated
              hierarchies, cycle detection, duplicate edges, invalid entries, and summary metrics.
            </p>
          </div>
          <div className="hero-badge">
            <span>POST</span>
            <strong>/bfhl</strong>
          </div>
        </section>

        <div className="content-grid">
          <section className="panel">
            <EdgeInputForm
              apiUrl={apiUrl}
              errorMessage={errorMessage}
              inputValue={inputValue}
              isSubmitting={isSubmitting}
              onChange={setInputValue}
              onClear={handleClearInput}
              onLoadSample={handleLoadSampleData}
              onSubmit={handleSubmit}
            />
            <div className="preview-strip">
              <span className="preview-label">Payload preview</span>
              <code>{JSON.stringify({ data: parsedPreview })}</code>
            </div>
          </section>

          <section className="panel panel-results">
            {responseData ? (
              <>
                <SummaryPanel summary={responseData.summary} />
                <div className="response-lists-grid">
                  <ResponseListCard
                    emptyMessage="No invalid entries were detected."
                    items={responseData.invalid_entries}
                    title="Invalid Entries"
                    tone="invalid"
                  />
                  <ResponseListCard
                    emptyMessage="No duplicate edges were detected."
                    items={responseData.duplicate_edges}
                    title="Duplicate Edges"
                    tone="duplicate"
                  />
                </div>
                <div className="hierarchy-grid">
                  {responseData.hierarchies.map((hierarchy) => (
                    <HierarchyCard
                      hierarchy={hierarchy}
                      key={`${hierarchy.root}-${hierarchy.has_cycle ? 'cycle' : 'tree'}`}
                    />
                  ))}
                </div>
                <JsonViewer data={responseData} />
              </>
            ) : (
              <div className="empty-state">
                <h2>Results appear here</h2>
                <p>Submit the sample payload or your own edge list to inspect the exact JSON returned by the backend.</p>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
