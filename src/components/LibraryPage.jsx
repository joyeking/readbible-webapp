import React, { useEffect, useMemo, useState } from 'react';
import { getVersionByValue } from '../data/catalog.js';
import { getLibraryCategory } from '../data/libraryCatalog.js';

function buildStatusLabel(item) {
  if (item.type === 'version') {
    return item.version === 'niv' ? 'Licensed file required' : 'Ready for web reader';
  }
  return 'Reference resource';
}

export default function LibraryPage({ libraryType, onOpenReader, onBackHome, onShowNotice }) {
  const category = useMemo(() => getLibraryCategory(libraryType), [libraryType]);
  const items = category.items || [];
  const [selectedId, setSelectedId] = useState(items[0] ? items[0].id : null);

  useEffect(() => {
    setSelectedId(items[0] ? items[0].id : null);
  }, [category.id, items]);

  const selectedItem = items.find(item => item.id === selectedId) || items[0] || null;
  const selectedVersion = selectedItem && selectedItem.version ? getVersionByValue(selectedItem.version) : null;

  return (
    <section className='library-page'>
      <div className='library-shell'>
        <aside className='library-sidebar'>
          <div className='library-header'>
            <div className='library-title'>{category.title}</div>
            <div className='library-subtitle'>{category.subtitle}</div>
          </div>

          <label className='library-field'>
            <span>Choose edition</span>
            <select value={selectedItem ? selectedItem.id : ''} onChange={event => setSelectedId(event.target.value)}>
              {items.map(item => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>

          <div className='library-list'>
            {items.map(item => (
              <button
                key={item.id}
                type='button'
                className={`library-item-btn ${item.id === selectedId ? 'active' : ''}`}
                onClick={() => setSelectedId(item.id)}
              >
                <span className='library-item-title'>{item.title}</span>
                <span className='library-item-meta'>{(item.formats || []).join(' - ')}</span>
              </button>
            ))}
          </div>

          <div className='library-footer'>
            <button type='button' className='library-secondary-btn' onClick={onBackHome}>
              Back to study tools
            </button>
          </div>
        </aside>

        <section className='library-content'>
          {selectedItem ? (
            <div className='library-content-body'>
              <div className='library-content-header'>
                <div>
                  <div className='library-content-eyebrow'>{category.title}</div>
                  <h2>{selectedItem.title}</h2>
                </div>
                <div className={`library-chip ${selectedItem.type === 'version' && selectedItem.version !== 'niv' ? 'ok' : 'warn'}`}>
                  {buildStatusLabel(selectedItem)}
                </div>
              </div>

              <p className='library-description'>{selectedItem.description}</p>

              <div className='library-meta-grid'>
                <div>
                  <div className='library-meta-label'>Formats</div>
                  <div className='library-meta-value'>{(selectedItem.formats || []).join(', ') || 'N/A'}</div>
                </div>
                <div>
                  <div className='library-meta-label'>Source</div>
                  <div className='library-meta-value'>{selectedItem.source || 'N/A'}</div>
                </div>
                {selectedVersion ? (
                  <div>
                    <div className='library-meta-label'>Reader version</div>
                    <div className='library-meta-value'>{selectedVersion.label}</div>
                  </div>
                ) : null}
              </div>

              <div className='library-preview-card'>
                <div className='library-preview-card__cover' />
                <div className='library-preview-card__body'>
                  <strong>{selectedItem.type === 'version' ? 'Ready to read in the web reader' : 'Reference resource preview'}</strong>
                  <span>
                    {selectedItem.type === 'version'
                      ? 'Open this edition in the reader and continue using tabs, notes, highlights, and bookmarks.'
                      : 'This desktop resource category is now represented on web. File opening can be wired next when we add hosted assets or uploads.'}
                  </span>
                </div>
              </div>

              <div className='library-actions'>
                {selectedItem.type === 'version' ? (
                  <button
                    type='button'
                    className='library-primary-btn'
                    onClick={() => {
                      onOpenReader(selectedVersion.value);
                    }}
                  >
                    Open in reader
                  </button>
                ) : (
                  <button
                    type='button'
                    className='library-primary-btn is-secondary'
                    onClick={() => onShowNotice(`${selectedItem.title} is cataloged on web; hosted resource opening is the next library step.`)}
                  >
                    Preview resource
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className='library-empty'>No entries available.</div>
          )}
        </section>
      </div>
    </section>
  );
}
