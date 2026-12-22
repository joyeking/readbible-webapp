export function getSelectedVerseNumbers(verses, anchor, end) {
  if (!anchor) return [];
  const start = Math.min(anchor, end || anchor);
  const finish = Math.max(anchor, end || anchor);
  return verses.filter(item => item.verse >= start && item.verse <= finish).map(item => item.verse);
}

export function getBookmarkTargets(targets, bookmarks) {
  const allBookmarked = targets.every(target => Boolean(bookmarks[target.key]));
  return allBookmarked ? targets : targets.filter(target => !bookmarks[target.key]);
}

export function toggleVerseSelection(selected, verse, options = {}, verses = []) {
  if (options.ensure && selected.includes(verse)) return selected;
  if (options.extend && selected.length) {
    return [...new Set([...selected, ...getSelectedVerseNumbers(verses, selected[0], verse)])];
  }
  return selected.includes(verse) ? selected.filter(number => number !== verse) : [...selected, verse];
}

export function formatVerseNumbers(numbers) {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  const ranges = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const start = sorted[i];
    while (sorted[i + 1] === sorted[i] + 1) i += 1;
    ranges.push(start === sorted[i] ? String(start) : `${start}-${sorted[i]}`);
  }
  return ranges.join(', ');
}

export function formatSelectedVerses(book, chapter, version, verses, selected) {
  const picked = verses.filter(item => selected.includes(item.verse));
  if (!picked.length) return '';
  const range = formatVerseNumbers(picked.map(item => item.verse));
  return [
    `${book} ${chapter}:${range} (${version})`,
    ...picked.map(item => `${item.verse}. ${item.content}`),
  ].join('\n');
}

// Safari reports scroll offsets outside the legal range during rubber-banding.
export function clampScrollTop(top, scrollHeight, clientHeight) {
  return Math.max(0, Math.min(top, Math.max(0, scrollHeight - clientHeight)));
}
