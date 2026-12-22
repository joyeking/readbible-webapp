import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronLeft, X } from 'lucide-react';
import type { BibleBook, BibleVersion, ReaderTab } from '../../types/bible';
import { sortVersionsForMenu, isVersionAvailable } from '../../data/catalog.js';

interface ReaderLocationPickerProps {
  open: boolean;
  initialStep?: 'book' | 'chapter';
  books: BibleBook[];
  versions: BibleVersion[];
  activeBook?: BibleBook;
  activeChapter: number;
  activeVersion?: BibleVersion;
  onClose: () => void;
  onUpdateLocation: (updates: Partial<ReaderTab>) => void;
}

export function ReaderLocationPicker({
  open,
  initialStep = 'book',
  books,
  versions,
  activeBook,
  activeChapter,
  activeVersion,
  onClose,
  onUpdateLocation,
}: ReaderLocationPickerProps) {
  const [step, setStep] = useState<'book' | 'chapter'>('book');
  const [selectedBook, setSelectedBook] = useState<BibleBook | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const backButtonRef = useRef<HTMLButtonElement | null>(null);
  const activeBookRef = useRef<HTMLButtonElement | null>(null);
  const activeChapterRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(initialStep);
    setSelectedBook(null);
    const timer = window.setTimeout(() => {
      sheetRef.current?.focus({ preventScroll: true });
      const current = initialStep === 'chapter' ? activeChapterRef : activeBookRef;
      current.current?.scrollIntoView({ block: 'center' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, initialStep]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const currentBook = useMemo(
    () => (step === 'chapter' && selectedBook ? selectedBook : activeBook),
    [activeBook, selectedBook, step],
  );

  const chapterCount = currentBook?.total || 0;
  const activeVersionValue = activeVersion?.value || '';

  function handlePickBook(book: BibleBook) {
    setSelectedBook(book);
    setStep('chapter');
    window.setTimeout(() => {
      backButtonRef.current?.focus?.();
    }, 40);
  }

  function handlePickChapter(chapter: number) {
    if (!currentBook) {
      return;
    }
    onUpdateLocation({ bookValue: currentBook.value, chapter, verse: 1 });
    onClose();
  }

  if (!open) {
    return null;
  }

  return createPortal(
    <div className='reader-location-picker' role='dialog' aria-modal='true' aria-label='Choose book and chapter'>
      <div className='reader-location-picker__backdrop' onClick={onClose} aria-hidden='true' />
      <div className='reader-location-picker__sheet' ref={sheetRef} tabIndex={-1}>
        <div className='reader-location-picker__header'>
          <div className='reader-location-picker__heading'>
            {step === 'chapter' ? (
              <button
                type='button'
                className='reader-location-picker__back'
                ref={backButtonRef}
                onClick={() => setStep('book')}
                aria-label='Back to books'
              >
                <ChevronLeft size={20} aria-hidden='true' />
              </button>
            ) : null}
            <strong>{step === 'book' ? 'Books' : currentBook?.name || 'Chapters'}</strong>
          </div>
          <button type='button' className='reader-location-picker__close' onClick={onClose} aria-label='Close'>
            <X size={20} aria-hidden='true' />
          </button>
        </div>

        <div className='reader-location-picker__translations' aria-label='Translation'>
          <span className='reader-location-picker__translations-label'>Translation</span>
          <div className='reader-location-picker__translations-list' role='listbox' aria-label='Translation versions'>
            {sortVersionsForMenu(versions).map(version => (
              <button
                key={version.value}
                type='button'
                role='option'
                aria-selected={version.value === activeVersionValue}
                disabled={!isVersionAvailable(version)}
                className={`reader-location-picker__version-chip ${version.value === activeVersionValue ? 'is-active' : ''}`}
                onClick={() => {
                  onUpdateLocation({ version: version.value, verse: 1 });
                }}
              >
                {version.value === activeVersionValue ? (
                  <Check size={13} aria-hidden='true' />
                ) : null}
                <span>{version.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className='reader-location-picker__body'>
          {step === 'book' ? (
            <div className='reader-location-picker__book-list' role='listbox' aria-label='Bible books'>
              {[
                { label: 'Old Testament', type: 'old' as const },
                { label: 'New Testament', type: 'new' as const },
              ].map(section => {
                const sectionBooks = books.filter(book => book.type === section.type);
                if (!sectionBooks.length) {
                  return null;
                }
                return (
                  <div key={section.type} className='reader-location-picker__book-section'>
                    <div className='reader-location-picker__book-section-label'>{section.label}</div>
                    <div className='reader-location-picker__book-grid'>
                      {sectionBooks.map(book => (
                        <button
                          key={book.value}
                          ref={book.value === activeBook?.value ? activeBookRef : undefined}
                          type='button'
                          role='option'
                          aria-current={book.value === activeBook?.value ? 'true' : undefined}
                          className={`reader-location-picker__book ${book.value === activeBook?.value ? 'is-active' : ''}`}
                          onClick={() => handlePickBook(book)}
                        >
                          <span className='reader-location-picker__book-name'>{book.name}</span>
                          <span className='reader-location-picker__book-count'>{book.total}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className='reader-location-picker__chapter-area'>
              <div className='reader-location-picker__chapter-head'>
                <span>{currentBook?.name}</span>
                <span className='reader-location-picker__chapter-count'>{chapterCount} chapters</span>
              </div>
              <div className='reader-location-picker__chapter-grid' role='listbox' aria-label='Chapters'>
                {Array.from({ length: chapterCount }, (_, index) => index + 1).map(chapter => (
                  <button
                    key={chapter}
                    ref={chapter === activeChapter ? activeChapterRef : undefined}
                    type='button'
                    role='option'
                    aria-selected={chapter === activeChapter}
                    className={`reader-location-picker__chapter ${chapter === activeChapter ? 'is-active' : ''}`}
                    onClick={() => handlePickChapter(chapter)}
                  >
                    {chapter}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function PhoneLocationTrigger({ book, chapter, onClick }: { book?: BibleBook; chapter: number; onClick: () => void }) {
  return (
    <button type='button' className='reader-phone-location' onClick={onClick} aria-haspopup='dialog' aria-label='Choose book and chapter'>
      <span className='reader-phone-location__name'>{`${book?.name || 'Bible'} ${chapter}`}</span>
      <ChevronDown size={15} aria-hidden='true' />
    </button>
  );
}
