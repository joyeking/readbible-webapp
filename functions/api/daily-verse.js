// Verse of the day from DailyVerses.net. Fetched server-side because the
// source sends no CORS headers. ?date=YYYY-MM-DD returns that day's verse.
const FEED_URL = 'https://dailyverses.net/rss.xml';
const UA = { 'user-agent': 'ReadBible web app (daily verse)' };

function decodeEntities(value) {
  return String(value || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function meta(html, pattern) {
  const match = html.match(pattern);
  return match ? decodeEntities(match[1]) : '';
}

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
}

async function latestVerse() {
  const upstream = await fetch(FEED_URL, { headers: UA });
  if (!upstream.ok) throw new Error('Daily verse feed returned ' + upstream.status);
  const xml = await upstream.text();
  const item = xml.match(/<item>([\s\S]*?)<\/item>/);
  if (!item) throw new Error('No verse found in the daily feed');
  const block = item[1];
  function pick(tag) {
    const open = '<' + tag + '>';
    const close = '</' + tag + '>';
    const start = block.indexOf(open);
    if (start < 0) return '';
    const end = block.indexOf(close, start + open.length);
    if (end < 0) return '';
    return decodeEntities(block.slice(start + open.length, end));
  }
  const ref = pick('title');
  const text = pick('description');
  const link = pick('link');
  const pubDate = pick('pubDate');
  if (!ref || !text) throw new Error('The daily verse entry was incomplete');
  const parsed = pubDate ? new Date(pubDate) : null;
  return {
    ref,
    text,
    dateKey: parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : '',
    link,
    source: 'DailyVerses.net',
  };
}

async function fromFeed(dateKey) {
  const response = await fetch(FEED_URL, { headers: UA });
  if (!response.ok) return null;
  const xml = await response.text();
  const path = dateKey.replace(/-/g, '/');
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  const item = items.find(block => block.includes('https://dailyverses.net/' + path));
  if (!item) return null;
  function pick(tag) {
    const open = '<' + tag + '>';
    const close = '</' + tag + '>';
    const start = item.indexOf(open);
    if (start < 0) return '';
    const end = item.indexOf(close, start + open.length);
    return end < 0 ? '' : decodeEntities(item.slice(start + open.length, end));
  }
  const ref = pick('title');
  const text = pick('description');
  if (!ref || !text) return null;
  return {
    ref,
    text,
    dateKey,
    link: 'https://dailyverses.net/' + path,
    source: 'DailyVerses.net',
  };
}

async function datedVerse(dateKey) {
  const [year, month, day] = dateKey.split('-');
  const upstream = await fetch('https://dailyverses.net/' + year + '/' + month + '/' + day, { headers: UA });
  if (!upstream.ok) throw new Error('No verse found for ' + dateKey);
  const html = await upstream.text();
  let text = meta(html, /<meta property="og:description" content="([^"]+)"/)
    || meta(html, /<meta name="description" content="([^"]+)"/);
  const keywords = meta(html, /<meta name="keywords" content="([^"]+)"/);
  const image = meta(html, /og:image" content="([^"]+)"/);
  if (!text || text.startsWith('Read our Bible verse of the day')) {
    const feedVerse = await fromFeed(dateKey);
    if (feedVerse) return feedVerse;
    throw new Error('No verse was published for that date');
  }
  const book = keywords.split(',')[0].trim();
  const slugMatch = image.match(/\/([^/]+)\.jpg/);
  if (!book || !slugMatch) throw new Error('The verse for that date was incomplete');

  const slug = slugMatch[1].replace(/^xl\//, '');
  const bookSlug = book.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const remainder = (slug.toLowerCase().startsWith(bookSlug) ? slug.toLowerCase().slice(bookSlug.length) : slug.toLowerCase()).replace(/^-+/, '');
  const numbers = remainder.split('-').map(Number).filter(Number.isFinite);
  if (numbers.length < 2) throw new Error('The verse reference for that date was incomplete');
  const ref = book + ' ' + numbers[0] + ':' + numbers[1];
  return {
    ref,
    text,
    dateKey,
    link: 'https://dailyverses.net/' + year + '/' + month + '/' + day,
    source: 'DailyVerses.net',
  };
}

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const requested = url.searchParams.get('date') || '';
    if (requested) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(requested)) return json({ error: 'Use a date like 2026-11-29' }, 400);
      return json(await datedVerse(requested));
    }
    return json(await latestVerse());
  } catch (error) {
    return json({ error: error && error.message ? error.message : 'Daily verse unavailable' }, 502);
  }
}
