import React, { useMemo } from 'react';
import { ReaderLocationSelects } from './bible/ReaderNavigation';
import { BOOKS, VERSIONS } from '../data/catalog.js';

/**
 * The reader's own Book / Chapter / Translation navigation, placed as a
 * shared bar on every section of the site (home page included). It uses the
 * exact same component and CSS classes as the reading page, just outside the
 * reader so the controls are always available.
 */
export default function GlobalReadingNav({ location, onOpen, books = BOOKS, versions = VERSIONS }) {
  const book = useMemo(
    () => books.find(item => item.value === location?.bookValue) || books[0],
    [books, location?.bookValue],
  );
  const version = useMemo(
    () => versions.find(item => item.value === location?.version) || versions[0],
    [versions, location?.version],
  );
  const activeTab = useMemo(
    () => ({
      id: 'global-reading-nav',
      bookValue: location?.bookValue || book?.value || 'Gen',
      chapter: Number(location?.chapter) || 1,
      verse: 1,
      version: version?.value || 'kjv',
    }),
    [location?.bookValue, location?.chapter, book?.value, version?.value],
  );
  const chapterOptions = useMemo(
    () => Array.from({ length: book?.total || 1 }, (_, index) => index + 1),
    [book],
  );

  return (
    <div className='global-reading-nav-root'>
      <nav className='reader-toolbar global-reading-nav' aria-label='Bible reading controls'>
        <ReaderLocationSelects
          books={books}
          versions={versions}
          activeTab={activeTab}
          activeBook={book}
          activeVersion={version}
          chapterOptions={chapterOptions}
          onUpdateLocation={updates => onOpen?.({ ...activeTab, ...updates })}
        />
      </nav>
    </div>
  );
}
