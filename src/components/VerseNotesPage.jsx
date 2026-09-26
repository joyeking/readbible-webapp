import React from 'react';
import { ExternalLink, StickyNote } from 'lucide-react';

export default function VerseNotesPage({ noteItems, onOpenLocation }) {
  return (
    <div className='saved-page verse-notes-page'>
      <header className='saved-page-hero'>
        <div className='saved-page-hero-copy'>
          <span className='saved-heading-icon is-large' aria-hidden='true'>
            <StickyNote size={20} />
          </span>
          <div>
            <div className='page-eyebrow'>Reader Notes</div>
            <h1>Notes</h1>
            <p>Notes saved directly from selected verses in the reader.</p>
          </div>
        </div>
        <div className='saved-hero-stat'>
          <strong>{noteItems.length}</strong>
          <span>notes</span>
        </div>
      </header>

      <section className='saved-group'>
        <div className='saved-header'>
          <div className='saved-heading-main'>
            <span className='saved-heading-icon' aria-hidden='true'>
              <StickyNote size={18} />
            </span>
            <div>
              <h2>Saved Notes</h2>
              <p>Open any note back in context.</p>
            </div>
          </div>
          <span className='saved-count-pill'>{noteItems.length}</span>
        </div>
        <div className='saved-grid'>
          {noteItems.length ? (
            noteItems.map(item => (
              <article key={item.key} className='saved-card verse-note-card'>
                <div className='saved-card-topline'>
                  <span className='saved-type-chip'>
                    <StickyNote size={14} aria-hidden='true' />
                    Note
                  </span>
                </div>
                <div className='saved-card-title'>{item.label}</div>
                <div className='saved-card-subtitle'>{item.text}</div>
                <div className='saved-card-actions'>
                  <button type='button' className='saved-open-btn' onClick={() => onOpenLocation(item, { newTab: true })}>
                    <ExternalLink size={14} aria-hidden='true' />
                    Open reader
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className='saved-empty'>
              <StickyNote size={22} aria-hidden='true' />
              <strong>No notes saved yet.</strong>
              <span>Select a verse in the reader and use Note to save one here.</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
