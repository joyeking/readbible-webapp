import React from 'react';
import { BLUEPRINT_SECTIONS } from '../data/blueprint.js';

export default function BlueprintPage({ onOpenLocation, onCreateLinkedNote, onShowNotice }) {
  return (
    <section className='blueprint-page'>
      <div className='blueprint-hero'>
        <div>
          <div className='blueprint-eyebrow'>Bible Blueprint</div>
          <h1>Follow the major movements of Scripture</h1>
          <p>
            This web pass brings the Blueprint experience in as a guided study surface while the deeper desktop integration is
            still being ported.
          </p>
        </div>
      </div>

      <div className='blueprint-grid'>
        {BLUEPRINT_SECTIONS.map(section => (
          <article key={section.id} className='blueprint-card'>
            <div className='blueprint-card__accent' style={{ background: section.color }} />
            <div className='blueprint-card__body'>
              <div className='blueprint-card__title'>{section.title}</div>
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
