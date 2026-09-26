import type { Verse } from '../types/bible';

const ASSOCIATED_SEARCH_TERMS: Record<string, string[]> = {
  afraid: ['fear', 'troubled', 'anxious'],
  anxiety: ['fear', 'troubled', 'care'],
  believe: ['faith', 'trust', 'believeth'],
  charity: ['love'],
  christ: ['jesus', 'messiah', 'lord'],
  comfort: ['peace', 'rest', 'hope'],
  death: ['die', 'grave', 'dead'],
  faith: ['believe', 'trust', 'believeth'],
  fear: ['afraid', 'reverence', 'terror'],
  forgive: ['mercy', 'grace', 'pardon'],
  god: ['lord', 'father', 'almighty'],
  grace: ['mercy', 'favor', 'forgive'],
  heart: ['soul', 'mind', 'spirit'],
  hope: ['comfort', 'promise', 'trust'],
  jesus: ['christ', 'lord', 'messiah'],
  joy: ['rejoice', 'glad', 'gladness'],
  life: ['live', 'living', 'eternal'],
  light: ['lamp', 'shine', 'day'],
  lord: ['god', 'jesus', 'christ'],
  love: ['charity', 'beloved', 'mercy'],
  mercy: ['grace', 'forgive', 'compassion'],
  peace: ['rest', 'comfort', 'quiet'],
  pray: ['prayer', 'ask', 'supplication'],
  prayer: ['pray', 'ask', 'supplication'],
  righteousness: ['just', 'holy', 'upright'],
  sin: ['iniquity', 'transgression', 'evil'],
  spirit: ['holy', 'ghost', 'soul'],
  trust: ['faith', 'believe', 'hope'],
  truth: ['word', 'light', 'faithful'],
  wisdom: ['understanding', 'knowledge', 'instruction'],
  word: ['scripture', 'truth', 'commandment'],
};

export function normalizeSearchText(value: string) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getSearchTerms(query: string) {
  const rawTerms = normalizeSearchText(query).split(' ').filter(Boolean);
  const expanded = new Set(rawTerms);
  rawTerms.forEach(term => {
    ASSOCIATED_SEARCH_TERMS[term]?.forEach(related => expanded.add(related));
  });
  return {
    rawTerms,
    expandedTerms: [...expanded],
    phrase: normalizeSearchText(query),
  };
}

export function scoreVerseSearch(verse: Verse, query: string, bookName = '') {
  const { rawTerms, expandedTerms, phrase } = getSearchTerms(query);
  if (!phrase) {
    return 0;
  }

  const haystack = normalizeSearchText(verse.content);
  let score = 0;

  if (haystack.includes(phrase)) {
    score += 80;
  }
  if (rawTerms.length && rawTerms.every(term => haystack.includes(term))) {
    score += 50;
  }

  expandedTerms.forEach(term => {
    if (haystack.includes(term)) {
      score += rawTerms.includes(term) ? 16 : 8;
    }
  });

  return score;
}
