import React, { useRef, useState } from 'react';
import { ExternalLink, Pencil, StickyNote } from 'lucide-react';

function VerseNoteCard({ item, onOpenLocation, onSaveNote }) {
  const [draft, setDraft] = useState(null);
  const editButton = useRef(null);
  const editing = draft !== null;
  const text = draft?.trim();

  function closeEditor() {
    setDraft(null);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  function saveNote(event) {
    event.preventDefault();
    if (!text) return;
    if (text !== item.text) onSaveNote(item, text);
    closeEditor();
  }

  return (
    <article className='verse-note-card'>
      <h2>{item.label}</h2>
      {editing ? (
        <form className='verse-note-editor' onSubmit={saveNote}>
          <textarea
            aria-label={`Note for ${item.label}`}
            rows={4}
            value={draft}
            onChange={event => setDraft(event.target.value)}
            autoFocus
          />
          <div className='verse-note-actions'>
            <button type='button' onClick={closeEditor}>Cancel</button>
            <button type='submit' disabled={!text}>Save changes</button>
          </div>
        </form>
      ) : (
        <>
          <div className='verse-note-text'>{item.text}</div>
          <div className='verse-note-actions'>
            <button
              ref={editButton}
              type='button'
              aria-label={`Edit note for ${item.label}`}
              onClick={() => setDraft(item.text)}
            >
              <Pencil size={14} aria-hidden='true' />
              Edit
            </button>
            <button type='button' onClick={() => onOpenLocation(item, { newTab: true })}>
              <ExternalLink size={14} aria-hidden='true' />
              Open reader
            </button>
          </div>
        </>
      )}
    </article>
  );
}

export default function VerseNotesPage({ noteItems, onOpenLocation, onSaveNote }) {
  return (
    <div className='verse-notes-page'>
      <header className='verse-notes-heading'>
        <h1>Notes</h1>
        <span>{noteItems.length} {noteItems.length === 1 ? 'note' : 'notes'}</span>
      </header>
      {noteItems.length > 0 ? (
        <div className='verse-notes-list'>
          {noteItems.map(item => (
            <VerseNoteCard key={item.key} item={item} onOpenLocation={onOpenLocation} onSaveNote={onSaveNote} />
          ))}
        </div>
      ) : (
        <div className='saved-empty'>
          <StickyNote size={22} aria-hidden='true' />
          <strong>No notes saved yet.</strong>
          <span>Select a verse in the reader and use Note to save one here.</span>
        </div>
      )}
    </div>
  );
}
