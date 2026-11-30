import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Columns2,
  Languages,
  LoaderCircle,
  RotateCw,
} from 'lucide-react';
import { loadChapterResult } from '../data/scripture.js';
import { getSampleOriginalChapter } from '../data/originalTextSample.js';
import { sortVersionsForMenu } from '../data/catalog.js';

const MAX_COMPARE_VERSIONS = 5;

function getVersionLabel(versions, value) {
  const version = versions.find(item => item.value === value);
  return version?.label || String(value || '').toUpperCase();
}

/**
 * Compare & Reference — ported design from the current Bun build.
 *
 * Two modes:
 *  - Translations: the same verse/chapter side by side in several translations.
 *  - Original text: Hebrew/Greek interlinear (word, transliteration, Strong's
 *    number, gloss and morphology), with RTL support for Hebrew.
 */
export default function ComparePage({
  books,
  versions,
  location,
  onBack,
  onOpenLocation,
  onShowNotice,
}) {
  const startingVersions = useMemo(() => {
    const primary = location?.version || 'kjv';
    const secondary = versions.find(version => version.value !== primary && version.hasWebData);
    return [primary, secondary?.value].filter(Boolean).slice(0, MAX_COMPARE_VERSIONS);
  }, [location?.version, versions]);

  const [mode, setMode] = useState('translations');
  const [bookValue, setBookValue] = useState(location?.bookValue || books[0]?.value || 'Gen');
  const [chapter, setChapter] = useState(Number(location?.chapter) || 1);
  const [selectedVersions, setSelectedVersions] = useState(startingVersions);
  const [translationRows, setTranslationRows] = useState({});
  const [translationsLoading, setTranslationsLoading] = useState(false);
  const [original, setOriginal] = useState(null);
  const [originalLoading, setOriginalLoading] = useState(false);
  const [originalError, setOriginalError] = useState('');
  const [activeVerse, setActiveVerse] = useState(null);

  const currentBook = books.find(book => book.value === bookValue) || books[0];
  const chapterOptions = useMemo(
    () => Array.from({ length: currentBook?.total || 1 }, (_, index) => index + 1),
    [currentBook?.total],
  );

  // Keep the page in step with the reader when the user navigates there.
  useEffect(() => {
    setBookValue(location?.bookValue || books[0]?.value || 'Gen');
    setChapter(Number(location?.chapter) || 1);
  }, [location?.bookValue, location?.chapter, books]);

  useEffect(() => {
    setSelectedVersions(prev => {
      const merged = [...new Set([...(prev.length ? prev : startingVersions), location?.version].filter(Boolean))];
      return merged.slice(0, MAX_COMPARE_VERSIONS);
    });
  }, [location?.version, startingVersions]);

  useEffect(() => {
    let active = true;
    setTranslationsLoading(true);
    const requests = selectedVersions.map(async versionValue => {
      try {
        const result = await loadChapterResult({ bookValue, chapter, version: versionValue });
        return [versionValue, Array.isArray(result?.verses) ? result.verses : []];
      } catch (error) {
        return [versionValue, []];
      }
    });
    Promise.all(requests).then(entries => {
      if (!active) return;
      setTranslationRows(Object.fromEntries(entries));
      setTranslationsLoading(false);
    });
    return () => { active = false; };
  }, [bookValue, chapter, selectedVersions.join('|')]);

  const loadOriginal = async (nextBook = bookValue, nextChapter = chapter) => {
    setOriginalLoading(true);
    setOriginalError('');
    setOriginal(null);
    setActiveVerse(null);

    const bundled = getSampleOriginalChapter(nextBook, nextChapter);
    if (bundled) {
      setOriginal(bundled);
      setActiveVerse(bundled.verses?.[0]?.verse ?? null);
      setOriginalLoading(false);
      return;
    }

    try {
      const response = await fetch(`/api/original/${encodeURIComponent(nextBook)}/${nextChapter}`);
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok || !Array.isArray(data?.verses) || !data.verses.length) {
        throw new Error(data?.error || 'No original-language text is available for this chapter yet.');
      }
      setOriginal(data);
      setActiveVerse(data.verses[0]?.verse ?? null);
    } catch (error) {
      setOriginalError(
        error?.message ||
        'The original text could not be loaded. Try Genesis 1 or John 1 to see the bundled interlinear sample.',
      );
    } finally {
      setOriginalLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'original') {
      loadOriginal(bookValue, chapter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, bookValue, chapter]);

  function toggleVersion(versionValue) {
    setSelectedVersions(prev => {
      if (prev.includes(versionValue)) {
        return prev.length > 1 ? prev.filter(value => value !== versionValue) : prev;
      }
      return [...prev, versionValue].slice(0, MAX_COMPARE_VERSIONS);
    });
  }

  function handleOpenInReader(verseNumber) {
    onOpenLocation?.({ bookValue, chapter, verse: verseNumber || 1, version: location?.version });
    onBack?.();
  }

  const verseNumbers = useMemo(() => {
    const sets = Object.values(translationRows).map(rows => rows.map(row => Number(row.verse)).filter(Boolean));
    const originalVerses = (original?.verses || []).map(item => Number(item.verse)).filter(Boolean);
    sets.push(originalVerses);
    const merged = new Set();
    sets.forEach(list => list.forEach(number => merged.add(number)));
    return [...merged].sort((a, b) => a - b);
  }, [translationRows, original]);

  return (
    <section className='compare-page'>
      <button type='button' className='page-back-link' onClick={onBack}>
        <ArrowLeft size={16} aria-hidden='true' />
        Back
      </button>

      <header className='page-hero'>
        <h1>Compare Translations</h1>
        <p>
          Read a verse or chapter side by side in the translations stored on this device, and switch to
          the original Hebrew/Greek interlinear to compare them word by word with the source text.
        </p>
      </header>

      <div className='compare-fields'>
        <label className='compare-field'>
          <span className='compare-field-label'>Book</span>
          <select
            value={bookValue}
            onChange={event => {
              const nextBook = event.target.value;
              setBookValue(nextBook);
              setChapter(1);
            }}
          >
            {books.map(book => (
              <option key={book.value} value={book.value}>{book.name}</option>
            ))}
          </select>
        </label>
        <label className='compare-field'>
          <span className='compare-field-label'>Chapter</span>
          <select value={chapter} onChange={event => setChapter(Number(event.target.value))}>
            {chapterOptions.map(number => (
              <option key={number} value={number}>{number}</option>
            ))}
          </select>
        </label>
        <button
          type='button'
          className='compare-open-reader'
          onClick={() => (mode === 'original' ? loadOriginal(bookValue, chapter) : handleOpenInReader(1))}
        >
          {mode === 'original' ? (
            originalLoading ? <LoaderCircle size={16} className='spin' aria-hidden='true' /> : <RotateCw size={16} aria-hidden='true' />
          ) : (
            <BookOpen size={16} aria-hidden='true' />
          )}
          {mode === 'original' ? 'Reload original text' : 'Open in reader'}
        </button>
      </div>

      <div className='compare-mode-toggle' role='tablist' aria-label='Compare mode'>
        <button
          type='button'
          role='tab'
          aria-selected={mode === 'translations'}
          className={`compare-mode-btn ${mode === 'translations' ? 'active' : ''}`}
          onClick={() => setMode('translations')}
        >
          <Columns2 size={16} aria-hidden='true' />
          Translations
        </button>
        <button
          type='button'
          role='tab'
          aria-selected={mode === 'original'}
          className={`compare-mode-btn ${mode === 'original' ? 'active' : ''}`}
          onClick={() => setMode('original')}
        >
          <Languages size={16} aria-hidden='true' />
          Original text
        </button>
      </div>

      {mode === 'translations' ? (
        <>
          <div className='compare-chips-wrap'>
            <span className='compare-field-label'>Translations ({selectedVersions.length}/{MAX_COMPARE_VERSIONS})</span>
            <div className='compare-version-chips'>
              {sortVersionsForMenu(versions).filter(version => version.hasWebData !== false).map(version => (
                <button
                  key={version.value}
                  type='button'
                  className={`compare-chip ${selectedVersions.includes(version.value) ? 'active' : ''}`}
                  aria-pressed={selectedVersions.includes(version.value)}
                  onClick={() => toggleVersion(version.value)}
                >
                  {version.label || version.value}
                </button>
              ))}
            </div>
          </div>

          {translationsLoading ? (
            <div className='reference-status'><LoaderCircle size={22} className='spin' aria-hidden='true' /><p>Loading translations…</p></div>
          ) : verseNumbers.length ? (
            <div className='compare-table-scroll'>
              <div className={`compare-table columns-${Math.min(selectedVersions.length, 6)}`}>
                <div className='compare-head-row' style={{ gridTemplateColumns: `44px repeat(${selectedVersions.length}, minmax(0, 1fr))` }}>
                  <span className='compare-head-verse'>Verse</span>
                  {selectedVersions.map(value => (
                    <span key={value} className='compare-head-version'>{getVersionLabel(versions, value)}</span>
                  ))}
                </div>
                {verseNumbers.map(number => (
                  <div
                    key={number}
                    className='compare-row'
                    style={{ gridTemplateColumns: `44px repeat(${selectedVersions.length}, minmax(0, 1fr))` }}
                  >
                    <span className='compare-verse-col'>{number}</span>
                    {selectedVersions.map(value => {
                      const row = (translationRows[value] || []).find(item => Number(item.verse) === number);
                      return (
                        <span key={value} className='compare-verse-body'>
                          {row?.content ? row.content : <span className='compare-missing'>—</span>}
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className='compare-empty'><BookOpen size={28} aria-hidden='true' /><p>No translation text is available for this chapter.</p></div>
          )}
        </>
      ) : (
        <div className='reference-page'>
          <header className='reference-intro'>
            <h2>Original Text Reference</h2>
            <p>
              Compare the wording you are reading with what was written in Hebrew or Greek: word by word,
              with transliteration, Strong&apos;s numbers, morphology and glosses.
            </p>
          </header>

          {originalLoading ? (
            <div className='reference-status'>
              <LoaderCircle size={22} className='spin' aria-hidden='true' />
              <p>Fetching the Hebrew/Greek text for this chapter…</p>
            </div>
          ) : originalError ? (
            <div className='reference-status'>
              <p>{originalError}</p>
              <button type='button' className='compare-open-reader' onClick={() => loadOriginal(bookValue, chapter)}>Try again</button>
            </div>
          ) : original?.verses?.length ? (
            <>
              <div className='reference-language-note'>
                <span className='reference-lang-badge'>{original.language === 'greek' ? 'Greek' : 'Hebrew'}</span>
                <span>{original.source || 'Interlinear source'}</span>
                {original.sample ? <span className='reference-sample-badge'>Sample set</span> : null}
              </div>
              <div className='reference-list'>
                {original.verses.map(item => {
                  const isOpen = activeVerse === item.verse || activeVerse === null;
                  const translation = (translationRows[selectedVersions[0]] || []).find(row => Number(row.verse) === item.verse);
                  return (
                    <section key={item.verse} className={`reference-verse ${isOpen ? 'open' : ''}`}>
                      <button
                        type='button'
                        className='reference-verse-head'
                        aria-expanded={isOpen}
                        onClick={() => setActiveVerse(current => (current === item.verse ? null : item.verse))}
                      >
                        <span className='reference-verse-num'>{item.verse}</span>
                        <span className='reference-verse-text'>{translation?.content || ''}</span>
                        <span className='reference-verse-lang'>{original.language}</span>
                      </button>
                      {isOpen ? (
                        <>
                          <div className='reference-words' dir={original.language === 'greek' ? 'ltr' : 'rtl'}>
                            {item.words.map((word, index) => (
                              <div key={`${item.verse}-${index}`} className={`reference-word ${original.language === 'greek' ? 'greek' : ''}`}>
                                {word.strongs ? (
                                  <a
                                    className='reference-strongs'
                                    href={`https://biblehub.com/${original.language === 'greek' ? 'greek' : 'hebrew'}/${word.strongs}.htm`}
                                    target='_blank'
                                    rel='noreferrer noopener'
                                  >
                                    {word.strongs}
                                  </a>
                                ) : (
                                  <span className='reference-strongs' />
                                )}
                                <span className='reference-word-original'>{word.word || ''}</span>
                                <span className='reference-word-translit'>{word.translit || ''}</span>
                                <span className='reference-word-gloss'>{word.gloss || ''}</span>
                                <span className='reference-word-morph'>{word.morph || ''}</span>
                              </div>
                            ))}
                          </div>
                          <button type='button' className='reference-open-verse' onClick={() => handleOpenInReader(item.verse)}>
                            Read {currentBook?.name} {chapter}:{item.verse} in the reader
                          </button>
                        </>
                      ) : null}
                    </section>
                  );
                })}
              </div>
            </>
          ) : (
            <div className='compare-empty'><Languages size={28} aria-hidden='true' /><p>No interlinear text is available for this chapter yet.</p></div>
          )}
        </div>
      )}
    </section>
  );
}
