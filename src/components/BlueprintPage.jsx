import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { BLUEPRINT_SECTIONS } from '../data/blueprint.js';

function getReadableText(hex) {
  const value = hex.replace('#', '');
  const r = parseInt(value.substring(0, 2), 16) / 255;
  const g = parseInt(value.substring(2, 4), 16) / 255;
  const b = parseInt(value.substring(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.6 ? '#1f2320' : '#faf7ee';
}

export default function BlueprintPage({ onOpenLocation, onCreateLinkedNote, onShowNotice, onBack }) {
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
        {onBack ? (
          <button type='button' className='blueprint-btn is-ghost blueprint-back-btn' onClick={onBack}>
            <ArrowLeft size={16} aria-hidden='true' />
            All study tools
          </button>
        ) : null}
      </div>

      <div className='blueprint-grid'>
        {BLUEPRINT_SECTIONS.map(section => {
          const textColor = getReadableText(section.color);
          const isLight = textColor === '#1f2320';
          return (
            <article
              key={section.id}
              className='blueprint-card'
              style={{
                '--bp-bg': section.color,
                '--bp-text': textColor,
                '--bp-text-muted': isLight ? 'rgba(31, 35, 32, 0.72)' : 'rgba(250, 247, 238, 0.82)',
              }}
            >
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
          );
        })}
      </div>
    </section>
  );
}
