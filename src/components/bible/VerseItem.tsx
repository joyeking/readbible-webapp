import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { BibleLocation, Verse } from '../../types/bible';
import { Bookmark, Copy, Highlighter, Palette, Share2, StickyNote } from 'lucide-react';

interface VerseItemProps {
  verse: Verse;
  bookName: string;
  chapter: number;
  location: BibleLocation;
  locationKey: string;
  isSelected: boolean;
  isBookmarked: boolean;
  highlight?: string;
  highlightColors: string[];
  note?: string;
  noteDraft: string;
  noteEditorOpen: boolean;
  highlightPaletteOpen: boolean;
  fontSize: number;
  fontFamily: string;
  textColor?: string;
  setRef: (element: HTMLElement | null) => void;
  onSelect: (verse: number) => void;
  onToggleHighlightPalette: () => void;
  onHighlight: (location: BibleLocation, color: string | null) => void;
  onBookmark: (location: BibleLocation, key: string) => void;
  onToggleNoteEditor: () => void;
  onNoteDraft: (value: string) => void;
  onSaveNote: () => void;
  onCancelNote: () => void;
  onCopy: (verse: Verse) => void;
  onShare: (verse: Verse) => void;
}

function hasSelectionInside(element: HTMLElement | null) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !element) {
    return false;
  }
  const anchor = selection.anchorNode;
  const focus = selection.focusNode;
  return Boolean(anchor && focus && element.contains(anchor) && element.contains(focus));
}

function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return Boolean(target.closest('button, input, textarea, select, [contenteditable="true"]'));
}

export function VerseItem({
  verse,
  bookName,
  chapter,
  location,
  locationKey,
  isSelected,
  isBookmarked,
  highlight,
  highlightColors,
  note,
  noteDraft,
  noteEditorOpen,
  highlightPaletteOpen,
  textColor,
  setRef,
  onSelect,
  onToggleHighlightPalette,
  onHighlight,
  onBookmark,
  onToggleNoteEditor,
  onNoteDraft,
  onSaveNote,
  onCancelNote,
  onCopy,
  onShare,
}: VerseItemProps) {
  const customColorInputRef = useRef<HTMLInputElement | null>(null);
  const [customColor, setCustomColor] = useState(highlight || '#d9a741');
  const [noteExpanded, setNoteExpanded] = useState(false);
  const reference = `${bookName} ${chapter}:${verse.verse}`;
  const highlightStyle: CSSProperties | undefined = highlight ? { background: highlight, color: textColor } : undefined;

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (isInteractiveTarget(event.target)) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(verse.verse);
    }
  }

  return (
    <article
      ref={setRef}
      className={`reader-verse-card ${isSelected ? 'is-selected' : ''}`}
      onClick={event => {
        if (hasSelectionInside(event.currentTarget)) {
          onSelect(verse.verse);
          return;
        }
        onSelect(verse.verse);
      }}
      onMouseUp={event => {
        if (hasSelectionInside(event.currentTarget)) {
          onSelect(verse.verse);
        }
      }}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <span className='reader-verse-ref'>{verse.verse}</span>
      <div className='reader-verse-text'>
        <span className='reader-verse-content' style={highlightStyle}>
          {verse.content}
        </span>
        {highlight || isBookmarked || note ? (
          <span className='reader-verse-status' aria-label={`${reference} saved states`}>
            {highlight ? (
              <button
                type='button'
                className='reader-verse-status-btn is-highlighted'
                style={{ '--status-color': highlight } as CSSProperties}
                onClick={event => {
                  event.stopPropagation();
                  onSelect(verse.verse);
                }}
                aria-label={`${reference} has a highlight`}
                title={`${reference} has a highlight`}
              >
                <Highlighter size={12} aria-hidden='true' />
              </button>
            ) : null}
            {isBookmarked ? (
              <button
                type='button'
                className='reader-verse-status-btn is-bookmarked'
                onClick={event => {
                  event.stopPropagation();
                  onSelect(verse.verse);
                }}
                aria-label={`${reference} is bookmarked`}
                title={`${reference} is bookmarked`}
              >
                <Bookmark size={12} aria-hidden='true' />
              </button>
            ) : null}
            {note ? (
              <button
                type='button'
                className={`reader-verse-status-btn is-noted ${noteExpanded ? 'is-open' : ''}`}
                onClick={event => {
                  event.stopPropagation();
                  onSelect(verse.verse);
                  setNoteExpanded(open => !open);
                }}
                aria-expanded={noteExpanded}
                aria-label={`${noteExpanded ? 'Hide' : 'Show'} note for ${reference}`}
                title={`${noteExpanded ? 'Hide' : 'Show'} note for ${reference}`}
              >
                <StickyNote size={12} aria-hidden='true' />
              </button>
            ) : null}
          </span>
        ) : null}
      </div>
      {note && noteExpanded && !(isSelected && noteEditorOpen) ? (
        <div className='reader-verse-note-panel'>
          <div className='reader-verse-note-heading'>{reference} note</div>
          <p>{note}</p>
        </div>
      ) : null}
      {isSelected ? (
        <div className='reader-verse-tools' aria-label={`${reference} actions`}>
          <div className='reader-inline-toolbar'>
            <button
              type='button'
              className={`reader-action-btn ${highlight ? 'is-active' : ''}`}
              onClick={event => {
                event.stopPropagation();
                onToggleHighlightPalette();
              }}
              aria-label={`${highlight ? 'Edit' : 'Add'} highlight for ${reference}`}
              title={`${highlight ? 'Edit' : 'Add'} highlight`}
            >
              <Highlighter size={15} aria-hidden='true' />
              <span>Highlight</span>
            </button>
            <button
              type='button'
              className={`reader-action-btn ${isBookmarked ? 'is-active' : ''}`}
              onClick={event => {
                event.stopPropagation();
                onBookmark(location, locationKey);
              }}
              aria-label={`${isBookmarked ? 'Remove bookmark from' : 'Bookmark'} ${reference}`}
              title={isBookmarked ? 'Bookmarked' : 'Bookmark'}
            >
              <Bookmark size={15} aria-hidden='true' />
              <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
            </button>
            <button
              type='button'
              className={`reader-action-btn ${note ? 'is-active' : ''}`}
              onClick={event => {
                event.stopPropagation();
                onToggleNoteEditor();
              }}
              aria-label={`${note ? 'Edit note for' : 'Add note to'} ${reference}`}
              title={note ? 'Edit note' : 'Add note'}
            >
              <StickyNote size={15} aria-hidden='true' />
              <span>{note ? 'Edit note' : 'Note'}</span>
            </button>
            <button
              type='button'
              className='reader-action-btn'
              onClick={event => {
                event.stopPropagation();
                onCopy(verse);
              }}
            >
              <Copy size={15} aria-hidden='true' />
              <span>Copy</span>
            </button>
            <button
              type='button'
              className='reader-action-btn'
              onClick={event => {
                event.stopPropagation();
                onShare(verse);
              }}
            >
              <Share2 size={15} aria-hidden='true' />
              <span>Share</span>
            </button>
          </div>

          {highlightPaletteOpen ? (
            <div className='reader-highlight-palette reader-floating-palette' onClick={event => event.stopPropagation()}>
              {highlightColors.map(color => (
                <button
                  key={color}
                  type='button'
                  className={`highlight-dot ${highlight === color ? 'is-selected' : ''}`}
                  style={{ background: color }}
                  onClick={() => onHighlight(location, color)}
                  aria-label={`Highlight ${reference} ${color}`}
                />
              ))}
              <button
                type='button'
                className='highlight-dot highlight-dot-custom'
                onClick={() => customColorInputRef.current?.click()}
                aria-label={`Choose custom highlight color for ${reference}`}
              >
                <Palette size={12} aria-hidden='true' />
              </button>
              <input
                ref={customColorInputRef}
                className='reader-custom-color-input'
                type='color'
                value={customColor}
                onChange={event => {
                  const nextColor = event.target.value;
                  setCustomColor(nextColor);
                  onHighlight(location, nextColor);
                }}
                aria-label={`Custom highlight color for ${reference}`}
              />
              <button type='button' className='reader-action-btn is-quiet' onClick={() => onHighlight(location, null)}>
                Clear
              </button>
            </div>
          ) : null}

          {noteEditorOpen ? (
            <div className='reader-note-inline' onClick={event => event.stopPropagation()}>
              <label className='reader-note-inline__field'>
                <span>{`Note for ${reference}`}</span>
                <textarea
                  className='reader-note-editor'
                  rows={4}
                  spellCheck
                  value={noteDraft}
                  placeholder='Write a note for this verse'
                  onChange={event => onNoteDraft(event.target.value)}
                />
              </label>
              <div className='reader-note-inline__actions'>
                <button type='button' className='reader-action-btn' onClick={onSaveNote}>
                  Save note
                </button>
                <button type='button' className='reader-action-btn is-quiet' onClick={onCancelNote}>
                  Cancel
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
