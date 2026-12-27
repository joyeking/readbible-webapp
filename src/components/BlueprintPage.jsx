import React from 'react';
import { BLUEPRINT_SECTIONS } from '../data/blueprint.js';

export default function BlueprintPage({ onOpenLocation, onCreateLinkedNote, onShowNotice }) {
  return (
    <section className='blueprint-page'>
      <header className='workspace-heading'>
        <div>
          <h1>Bible Blueprint</h1>
          <p>Explore the major movements of Scripture, with a passage and study notes for each one.</p>
        </div>
      </header>

      <div className='blueprint-grid'>
        {BLUEPRINT_SECTIONS.map(section => (
          <article key={section.id} className='blueprint-card'>
            <div className='blueprint-card__body'>
              <h2 className='blueprint-card__title'>{section.title}</h2>
              <div className='blueprint-card__summary'>{section.summary}</div>
              <div className='blueprint-card__emphasis'>{section.emphasis}</div>
              <div className='blueprint-card__actions'>
                <button
                  type='button'
                  className='blueprint-btn'
                  onClick={() =>
                    onOpenLocation({
                      bookValue: section.bookValue,
                      chapter: section.chapter,
                      verse: section.verse,
                      version: 'web',
                    })
                  }
                >
                  Open passage
                </button>
                <button
                  type='button'
                  className='blueprint-btn is-ghost'
                  onClick={() => {
                    onCreateLinkedNote(section);
                    onShowNotice(`Opened ${section.title}. Use the verse Note button to save a note.`);
                  }}
                >
                  Note in reader
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
