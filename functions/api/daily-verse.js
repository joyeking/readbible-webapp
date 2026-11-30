// Real verse of the day, sourced from DailyVerses.net's public RSS feed.
// Fetched here (server-side) because the feed does not send CORS headers.
const FEED_URL = 'https://dailyverses.net/rss.xml';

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

export async function onRequestGet() {
  try {
    const upstream = await fetch(FEED_URL, {
      headers: { 'user-agent': 'ReadBible web app (daily verse)' },
    });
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

    const parsedDate = pubDate ? new Date(pubDate) : null;
    return new Response(
      JSON.stringify({
        ref,
        text,
        dateKey: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString().slice(0, 10) : '',
        link,
        source: 'DailyVerses.net',
      }),
      {
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'public, max-age=3600',
        },
      },
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error && error.message ? error.message : 'Daily verse unavailable' }),
      { status: 502, headers: { 'content-type': 'application/json; charset=utf-8' } },
    );
  }
}
