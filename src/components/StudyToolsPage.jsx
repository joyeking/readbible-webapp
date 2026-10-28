import React, { useEffect, useMemo, useState } from 'react';
import { BookMarked, BookOpen, BookOpenCheck, Brush, CalendarDays, Heart, RotateCcw, Shapes, X } from 'lucide-react';
import { getBookByValue } from '../data/catalog.js';
import { LIBRARY_CATALOG } from '../data/libraryCatalog.js';
import { getDailyVerse } from '../data/scripture.js';
import {
  BIBLE_READING_SECTIONS,
  getBookProgressStatus,
  loadBibleProgress,
  resetBibleProgress,
  subscribeBibleProgress,
} from '../lib/bibleReadingProgress.js';

const TOOL_CARDS = [
  { id: 'readingBoard', icon: BookOpenCheck, title: 'Read & unread books', description: 'See every book you have finished or started, grouped by canon.', color: '#0f766e' },
  { id: 'study', icon: BookMarked, title: 'Study Bible', description: LIBRARY_CATALOG.study.subtitle, color: '#22616d' },
  { id: 'devotional', icon: Heart, title: 'Devotional Bible', description: LIBRARY_CATALOG.devotional.subtitle, color: '#30331e' },
  { id: 'blueprint', icon: Shapes, title: 'Bible Blueprint', description: 'Explore Scripture structure, themes, and linked notes.', color: '#b35b11' },
  { id: 'illustrated', icon: Brush, title: 'Illustrated Bible', description: LIBRARY_CATALOG.illustrated.subtitle, color: '#6398a9' },
  { id: 'kids', icon: BookOpen, title: 'Bibles for Kids', description: LIBRARY_CATALOG.kids.subtitle, color: '#d9a741' },
  { id: 'pastQuotes', icon: CalendarDays, title: 'Past Daily Verses', description: "Revisit the last two weeks of verse-of-the-day picks.", color: '#7c8984' },
];

function getReadableText(hex) {
  const value = hex.replace('#', '');
  const r = parseInt(value.substring(0, 2), 16) / 255;
  const g = parseInt(value.substring(2, 4), 16) / 255;
  const b = parseInt(value.substring(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.6 ? '#1f2320' : '#faf7ee';
}

export default function StudyToolsPage({ onOpenLibrary, onOpenBlueprint, onOpenBook, initialPanel, onPanelConsumed }) {
  const [openPanel, setOpenPanel] = useState(initialPanel || null);
  const [progress, setProgress] = useState(() => loadBibleProgress());

  // Progress is written by the reader, so follow the storage event instead of
  // polling. It keeps this board correct after a chapter is opened.
  useEffect(() => subscribeBibleProgress(setProgress), []);

  // `initialPanel` is a one-shot hand-off from the landing verse overlay.
  // Clearing it after the first render keeps a later sidebar visit from
  // reopening the panel the user has since dismissed.
  useEffect(() => {
    if (initialPanel) {
      onPanelConsumed?.();
    }
  }, [initialPanel, onPanelConsumed]);

  const pastQuotes = useMemo(() => {
    const items = [];
    for (let offset = 0; offset < 14; offset += 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const verse = getDailyVerse(date);
      items.push({
        date,
        dateLabel: date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
        ref: verse.ref,
        text: verse.text,
      });
    }
    return items;
  }, []);

  const readingBoard = useMemo(() => {
    const sections = BIBLE_READING_SECTIONS.map(section => {
      const books = section.books.map(entry => {
        const book = getBookByValue(entry.value);
        const status = getBookProgressStatus(progress, entry.value, book.total);
        return { ...entry, name: book.name, total: book.total, ...status };
      });
      return {
        ...section,
        books,
        readCount: books.filter(book => book.status === 'read').length,
      };
    });

    const all = sections.flatMap(section => section.books);
    return {
      sections,
      total: all.length,
      read: all.filter(book => book.status === 'read').length,
      partial: all.filter(book => book.status === 'partial').length,
      unread: all.filter(book => book.status === 'unread').length,
    };
  }, [progress]);

  function handleCard(item) {
    if (item.id === 'blueprint') {
      onOpenBlueprint();
      return;
    }
    if (item.id === 'pastQuotes') {
      setOpenPanel(prev => (prev === 'pastQuotes' ? null : 'pastQuotes'));
      return;
    }
    if (item.id === 'readingBoard') {
      setOpenPanel(prev => (prev === 'readingBoard' ? null : 'readingBoard'));
      return;
    }
    onOpenLibrary(item.id);
  }

  const togglePanels = ['pastQuotes', 'readingBoard'];

  return (
    <section className='study-tools-page'>
      <header className='page-header-row'>
        <div>
          <div className='page-eyebrow'>Study tools</div>
          <h1>Study Tools</h1>
          <p>Open study editions, devotional resources, illustrated material, and Bible Blueprint from one place.</p>
        </div>
      </header>

      <div className='study-tool-grid'>
        {TOOL_CARDS.map(item => {
          const Icon = item.icon;
          const textColor = getReadableText(item.color);
          const isLight = textColor === '#1f2320';
          return (
            <button
              key={item.id}
              type='button'
              className='study-tool-card'
              onClick={() => handleCard(item)}
              aria-expanded={togglePanels.includes(item.id) ? openPanel === item.id : undefined}
              style={{
                '--st-bg': item.color,
                color: textColor,
                '--st-muted': isLight ? 'rgba(31, 35, 32, 0.72)' : 'rgba(250, 247, 238, 0.82)',
              }}
            >
              <span className='study-tool-icon'>
                <Icon size={22} aria-hidden='true' />
              </span>
              <span className='study-tool-copy'>
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </span>
              <span className='study-tool-card__footer'>
                <span className='study-tool-card__cta'>
                  {togglePanels.includes(item.id) ? (openPanel === item.id ? 'Hide' : 'View') : 'Open'}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {openPanel === 'readingBoard' ? (
        <section id='reading-board' className='reading-board' aria-labelledby='reading-board-title'>
          <header className='reading-board__head'>
            <div className='reading-board__copy'>
              <div className='page-eyebrow'>Your reading</div>
              <h2 id='reading-board-title'>Read &amp; unread books</h2>
              <p>Chapters you open in the reader are counted automatically. Pick a book to keep reading.</p>
            </div>
            <div className='reading-board__head-actions'>
              <ul className='reading-board__legend'>
                <li><span className='reading-board__dot is-read' aria-hidden='true' />read</li>
                <li><span className='reading-board__dot is-partial' aria-hidden='true' />partial</li>
                <li><span className='reading-board__dot is-unread' aria-hidden='true' />unread</li>
              </ul>
              <button
                type='button'
                className='reading-board__close'
                onClick={() => setOpenPanel(null)}
                aria-label='Close read and unread books'
              >
                <X size={14} aria-hidden='true' />
                Hide
              </button>
            </div>
          </header>

          <div className='reading-board__groups'>
            {readingBoard.sections.map(section => (
              <div key={section.id} className='reading-board__group'>
                <div className='reading-board__group-label'>
                  <span>{section.label}</span>
                  <strong>
                    {section.readCount}/{section.books.length}
                  </strong>
                </div>
                <div className='reading-board__chips'>
                  {section.books.map(book => (
                    <button
                      key={book.value}
                      type='button'
                      className={`reading-board__chip is-${book.status}`}
                      onClick={() => onOpenBook?.(book.value)}
                      title={`${book.name} — ${book.readCount} of ${book.total} chapters read`}
                      aria-label={`Open ${book.name}. ${book.readCount} of ${book.total} chapters read.`}
                    >
                      {book.short}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <footer className='reading-board__footer'>
            <p>
              {readingBoard.read} of {readingBoard.total} books whole · {readingBoard.partial} partial ·{' '}
              {readingBoard.unread} unread
            </p>
            {readingBoard.read || readingBoard.partial ? (
              <button type='button' className='reading-board__reset' onClick={() => resetBibleProgress()}>
                <RotateCcw size={14} aria-hidden='true' />
                Reset reading progress
              </button>
            ) : null}
          </footer>
        </section>
      ) : null}

      {openPanel === 'pastQuotes' ? (
        <section className='past-quotes-panel' aria-label='Past daily verses'>
          <h2>Past daily verses</h2>
          <ul className='past-quotes-list'>
            {pastQuotes.map(item => (
              <li key={`${item.dateLabel}-${item.ref}`}>
                <span className='past-quotes-list__date'>{item.dateLabel}</span>
                <strong>{item.ref}</strong>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}
