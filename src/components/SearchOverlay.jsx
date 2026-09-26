import React from 'react';

export default function SearchOverlay({ query, results = [], loading = false, error = '', onRetry, inline = false, onClose, onOpenResult }) {
  if (!String(query || '').trim()) {
    return null;
  }

  return (
    <section className={`search-overlay ${inline ? 'search-overlay--inline' : ''}`} aria-label='Search results' aria-busy={loading}>
      <div className='search-overlay__header'>
        <div>
          <div className='search-overlay__eyebrow'>Search results</div>
          <h2 aria-live='polite'>{loading ? 'Searching scripture…' : error ? 'Search needs attention' : results.length ? `${results.length} results for “${query}”` : `No results for “${query}”`}</h2>
        </div>
        <button type='button' className='search-overlay__close' onClick={onClose}>
          Close
        </button>
      </div>

      {error ? <div className='search-result-empty' role='alert'>{error} {onRetry ? <button type='button' onClick={onRetry}>Try again</button> : null}</div> : null}

      <div className='search-overlay__list'>
        {results.length ? (
          results.map(result => (
            <button key={result.id} type='button' className='search-result-card' onClick={() => onOpenResult(result)}>
              <div className='search-result-card__kind'>{result.kindLabel}</div>
              <div className='search-result-card__title'>{result.title}</div>
              {result.meta ? <div className='search-result-card__meta'>{result.meta}</div> : null}
              <div className='search-result-card__body'>{result.body}</div>
            </button>
          ))
        ) : !loading && !error ? (
          <div className='search-result-empty'>Try a book, verse, plan title, note text, or library edition.</div>
        ) : null}
      </div>
    </section>
  );
}
