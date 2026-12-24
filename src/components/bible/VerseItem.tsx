import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { BibleLocation, Verse } from '../../types/bible';
import { Bookmark, Copy, Highlighter, Palette, Share2, StickyNote, Underline } from 'lucide-react';
import { getRedLetterRanges } from '../../data/redLetter.js';

interface VerseItemProps {
  verse: Verse;
  bookName: string;
  chapter: number;
  location: BibleLocation;
  locationKey: string;
  isSelected: boolean;
  showTools?: boolean;
  isInSelection?: boolean;
  selectionCount?: number;
  selectionReference?: string;
  selectionBookmarked?: boolean;
  selectionUnderlined?: boolean;
  prioritizeUnderline?: boolean;
  onUnderlineSelection?: () => void;
  isBookmarked: boolean;
  highlight?: string;
  highlightColors: string[];
  underlines?: Array<{ start: number; end: number; text: string }>;
  note?: string;
  noteDraft: string;
  noteEditorOpen: boolean;
  highlightPaletteOpen: boolean;
  fontSize: number;
  fontFamily: string;
  textColor?: string;
  setRef: (element: HTMLElement | null) => void;
  onSelect: (verse: number, options?: { extend?: boolean; ensure?: boolean }) => void;
  onToggleHighlightPalette: () => void;
  onHighlight: (location: BibleLocation, color: string | null) => void;
  onCustomHighlight?: (location: BibleLocation, color: string | null) => void;
  onNotice?: (message: string) => void;
  onUnderline: (location: BibleLocation, ranges: Array<{ start: number; end: number; text: string }> | null) => void;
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

type TextRange = { start: number; end: number; text: string };

function getSelectionRange(container: HTMLElement | null): TextRange | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0 || !container) {
    return null;
  }
  const range = selection.getRangeAt(0);
  if (!container.contains(range.commonAncestorContainer)) {
    return null;
  }
  const before = range.cloneRange();
  before.selectNodeContents(container);
  before.setEnd(range.startContainer, range.startOffset);
  const start = before.toString().length;
  const text = range.toString();
  if (!text) return null;
  return { start, end: start + text.length, text };
}

function buildSegments(
  text: string,
  redRanges: Array<{ start: number; end: number }>,
  underlineRanges: TextRange[],
) {
  const length = text.length;
  const boundaries = new Set<number>([0, length]);
  [...redRanges, ...underlineRanges].forEach(range => {
    const start = Math.max(0, Math.min(length, Math.round(range.start)));
    const end = Math.max(start, Math.min(length, Math.round(range.end)));
    boundaries.add(start);
    boundaries.add(end);
  });
  const points = [...boundaries].sort((a, b) => a - b);
  const segments: Array<{ text: string; isChrist: boolean; isUnderlined: boolean }> = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    if (end <= start) continue;
    segments.push({
      text: text.slice(start, end),
      isChrist: redRanges.some(range => start >= range.start && end <= range.end),
      isUnderlined: underlineRanges.some(range => start >= range.start && end <= range.end),
    });
  }
  return segments.length
    ? segments
    : [{ text, isChrist: false, isUnderlined: false }];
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
  showTools = isSelected,
  isInSelection = false,
  selectionCount = 0,
  selectionReference,
  selectionBookmarked,
  selectionUnderlined,
  prioritizeUnderline = false,
  onUnderlineSelection,
  isBookmarked,
  highlight,
  highlightColors,
  underlines,
  note,
  noteDraft,
  noteEditorOpen,
  highlightPaletteOpen,
  textColor,
  setRef,
  onSelect,
  onToggleHighlightPalette,
  onHighlight,
  onCustomHighlight,
  onNotice,
  onUnderline,
  onBookmark,
  onToggleNoteEditor,
  onNoteDraft,
  onSaveNote,
  onCancelNote,
  onCopy,
  onShare,
}: VerseItemProps) {
  const customColorInputRef = useRef<HTMLInputElement | null>(null);
  const contentRef = useRef<HTMLSpanElement | null>(null);
  const selectionRef = useRef<TextRange | null>(null);
  const [customColor, setCustomColor] = useState(highlight || '#d9a741');
  const [noteExpanded, setNoteExpanded] = useState(false);
  const reference = `${bookName} ${chapter}:${verse.verse}`;
  const actionReference = selectionReference || reference;
  const actionBookmarked = selectionBookmarked ?? isBookmarked;
  const highlightStyle: CSSProperties | undefined = highlight ? { background: highlight, color: textColor } : undefined;
  const redRanges = useMemo(
    () => getRedLetterRanges(location, verse.content),
    [location.bookValue, location.chapter, location.verse, verse.content],
  );
  const underlineRanges = useMemo(
    () => (underlines || []).filter(range => range.end > range.start),
    [underlines],
  );
  const segments = useMemo(
    () => buildSegments(verse.content, redRanges, underlineRanges),
    [verse.content, redRanges, underlineRanges],
  );
  const hasUnderline = underlineRanges.length > 0;
  const actionUnderlined = selectionUnderlined ?? hasUnderline;

  useEffect(() => {
    if (!showTools || !highlightPaletteOpen) return;
    const input = customColorInputRef.current;
    if (!input) return;
    const commitColor = () => {
      setCustomColor(input.value);
      (onCustomHighlight || onHighlight)(location, input.value);
    };
    // Native change commits the color after the picker closes; input fires while dragging.
    input.addEventListener('change', commitColor);
    return () => input.removeEventListener('change', commitColor);
  }, [highlightPaletteOpen, showTools, location, onCustomHighlight, onHighlight]);

  // Keep the highlighted words captured while the verse is selected. On
  // touch devices the selection is made with a long press, and tapping a
  // toolbar button would otherwise lose it before the click handler runs.
  useEffect(() => {
    if (!showTools || !prioritizeUnderline) {
      selectionRef.current = null;
      return;
    }
    function captureSelection() {
      const range = getSelectionRange(contentRef.current);
      if (range) {
        selectionRef.current = range;
      }
    }
    captureSelection();
    document.addEventListener('selectionchange', captureSelection);
    return () => document.removeEventListener('selectionchange', captureSelection);
  }, [showTools, prioritizeUnderline]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (isInteractiveTarget(event.target)) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(verse.verse, { extend: event.shiftKey });
    }
  }

  const underlineAction = (
    <button
      type='button'
      className={`reader-action-btn ${actionUnderlined ? 'is-active' : ''}`}
      onClick={event => {
        event.stopPropagation();
        if (onUnderlineSelection) {
          onUnderlineSelection();
          return;
        }
        // Only the words the reader actually selected are underlined.
        // With no selection the button explains what to do instead of
        // silently underlining the whole verse.
        const picked = getSelectionRange(contentRef.current) || selectionRef.current;
        if (picked) {
          onUnderline(location, [...underlineRanges, picked]);
          selectionRef.current = null;
          if (hasSelectionInside(contentRef.current)) window.getSelection()?.removeAllRanges();
        } else if (hasUnderline) {
          onUnderline(location, null);
        } else {
          onNotice?.('Select the words to underline, then tap Underline.');
        }
      }}
      aria-label={`${actionUnderlined ? 'Remove underline from' : 'Underline text in'} ${actionReference}`}
      title={actionUnderlined ? 'Remove underline' : 'Underline selected text'}
    >
      <Underline size={15} aria-hidden='true' />
      <span>Underline</span>
    </button>
  );

  return (
    <article
      ref={setRef}
      data-verse={verse.verse}
      aria-label={`${reference}${isSelected || isInSelection ? ', selected' : ''}`}
      className={`reader-verse-card ${isSelected ? 'is-selected' : ''} ${isInSelection ? 'is-in-selection' : ''}`}
      onClick={event => {
        if (isInteractiveTarget(event.target)) return;
        if (event.shiftKey) {
          window.getSelection()?.removeAllRanges();
          onSelect(verse.verse, { extend: true });
          return;
        }
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed) {
          const anchor = selection.anchorNode?.parentElement?.closest('.reader-verse-card');
          const focus = selection.focusNode?.parentElement?.closest('.reader-verse-card');
          if (anchor && focus && anchor !== focus) return;
        }
        // Native text selection is handled by the reader's selectionchange listener.
        if (hasSelectionInside(contentRef.current)) return;
        onSelect(verse.verse);
      }}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <span className='reader-verse-ref'>{verse.verse}</span>
      <div className='reader-verse-text'>
        <span className='reader-verse-content' ref={contentRef} style={highlightStyle}>
          {segments.map((segment, index) => (
            <span
              key={index}
              className={[
                segment.isChrist ? 'reader-christ-words' : '',
                segment.isUnderlined ? 'reader-underline' : '',
              ].filter(Boolean).join(' ') || undefined}
            >
              {segment.text}
            </span>
          ))}
        </span>
        {highlight || isBookmarked || note || hasUnderline ? (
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
            {hasUnderline ? (
              <button
                type='button'
                className='reader-verse-status-btn is-underlined'
                onClick={event => {
                  event.stopPropagation();
                  onSelect(verse.verse);
                }}
                aria-label={`${reference} has underlined text`}
                title={`${reference} has underlined text`}
              >
                <Underline size={12} aria-hidden='true' />
              </button>
            ) : null}
          </span>
        ) : null}
      </div>
      {note && noteExpanded && !(showTools && noteEditorOpen) ? (
        <div className='reader-verse-note-panel'>
          <div className='reader-verse-note-heading'>{reference} note</div>
          <p>{note}</p>
        </div>
      ) : null}
      {showTools ? (
        <div className={`reader-verse-tools ${selectionCount > 1 ? 'is-multi-selection' : ''}`} aria-label={`${actionReference} actions`}>
          <div key={prioritizeUnderline ? 'text-selection' : 'verse-selection'} className='reader-inline-toolbar'>
            {prioritizeUnderline ? underlineAction : null}
            <button
              type='button'
              className={`reader-action-btn ${highlight ? 'is-active' : ''}`}
              onClick={event => {
                event.stopPropagation();
                onToggleHighlightPalette();
              }}
              aria-label={`${highlight ? 'Edit' : 'Add'} highlight for ${actionReference}`}
              title={`${highlight ? 'Edit' : 'Add'} highlight`}
            >
              <Highlighter size={15} aria-hidden='true' />
              <span>Highlight</span>
            </button>
            <button
              type='button'
              className={`reader-action-btn ${actionBookmarked ? 'is-active' : ''}`}
              onClick={event => {
                event.stopPropagation();
                onBookmark(location, locationKey);
              }}
              aria-label={`${actionBookmarked ? 'Remove bookmark from' : 'Bookmark'} ${actionReference}`}
              title={actionBookmarked ? 'Bookmarked' : 'Bookmark'}
            >
              <Bookmark size={15} aria-hidden='true' />
              <span>{actionBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
            </button>
            <button
              type='button'
              className={`reader-action-btn ${note ? 'is-active' : ''}`}
              onClick={event => {
                event.stopPropagation();
                onToggleNoteEditor();
              }}
              aria-label={`${note && !selectionCount ? 'Edit note for' : 'Add note to'} ${actionReference}`}
              title={note && !selectionCount ? 'Edit note' : 'Add note'}
            >
              <StickyNote size={15} aria-hidden='true' />
              <span>{note && !selectionCount ? 'Edit note' : 'Note'}</span>
            </button>
            {!prioritizeUnderline ? underlineAction : null}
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
                  aria-label={`Highlight ${actionReference} ${color}`}
                />
              ))}
              <span className='highlight-dot-custom-wrap'>
                <button
                  type='button'
                  className='highlight-dot highlight-dot-custom'
                  onClick={() => customColorInputRef.current?.click()}
                  aria-label={`Choose custom highlight color for ${actionReference}`}
                >
                  <Palette size={12} aria-hidden='true' />
                </button>
                <input
                  ref={customColorInputRef}
                  className='reader-custom-color-input'
                  type='color'
                  defaultValue={customColor}
                  aria-label={`Custom highlight color for ${actionReference}`}
                />
              </span>
              <button type='button' className='reader-action-btn is-quiet' onClick={() => onHighlight(location, null)}>
                Clear
              </button>
            </div>
          ) : null}

          {noteEditorOpen ? (
            <div className='reader-note-inline' onClick={event => event.stopPropagation()}>
              <label className='reader-note-inline__field'>
                <span>{`Note for ${actionReference}`}</span>
                <textarea
                  className='reader-note-editor'
                  rows={4}
                  spellCheck
                  value={noteDraft}
                  placeholder={selectionCount > 1 ? 'Add a note to each selected verse (existing notes are kept)' : 'Write a note for this verse'}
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
