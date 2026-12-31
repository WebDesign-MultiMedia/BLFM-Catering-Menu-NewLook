// Vercel serverless function: GET /api/youtube-shorts
//
// The catering menu's "Nuestros videos" row asks this for the newest Shorts
// of the restaurant's YouTube channel (@blfm-nyc). No API key is needed:
// YouTube publishes every channel's Shorts as a public feed, the playlist
// "UUSH" + the channel id without its "UC" (Shorts only, newest first).
//
// Environment variables (optional, Vercel → Project → Settings):
//   YOUTUBE_CHANNEL_ID  the channel id (UC...). Without it the id is read
//                       once from the channel page of YOUTUBE_HANDLE.
//   YOUTUBE_HANDLE      default "blfm-nyc"
//
// Answer: { ok: true, shorts: [{ id, title, published }] } (up to 12), or
// { ok: false } with an empty list, so the page just hides the row. The
// answer is cached for an hour by Vercel's edge (and in this instance).

const ALLOWED_ORIGINS = [
  'https://buffetluciasfiestamexicana.com',
  'https://www.buffetluciasfiestamexicana.com',
  'http://localhost:8123',
];

const MAX_SHORTS = 12;
const CACHE_MS = 60 * 60 * 1000;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;

let cache = null; // { at, body }
let channelId = null;

function decodeXml(s) {
  return String(s)
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
}

// Reads the feed's <entry> blocks: video id, title and date only.
function parseFeed(xml) {
  const out = [];
  const entries = String(xml).split('<entry>').slice(1);
  for (const e of entries) {
    const id = (/<yt:videoId>([^<]+)<\/yt:videoId>/.exec(e) || [])[1];
    const title = (/<title>([^<]*)<\/title>/.exec(e) || [])[1] || '';
    const published = (/<published>([^<]+)<\/published>/.exec(e) || [])[1] || '';
    if (id && VIDEO_ID.test(id)) out.push({ id, title: decodeXml(title).slice(0, 140), published });
    if (out.length >= MAX_SHORTS) break;
  }
  return out;
}

async function getChannelId() {
  const fromEnv = String(process.env.YOUTUBE_CHANNEL_ID || '').trim();
  if (CHANNEL_ID.test(fromEnv)) return fromEnv;
  if (channelId) return channelId;
  const handle = String(process.env.YOUTUBE_HANDLE || 'blfm-nyc').replace(/^@/, '').trim();
  const r = await fetch(`https://www.youtube.com/@${encodeURIComponent(handle)}`, {
    headers: { 'Accept-Language': 'en' },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`channel page ${r.status}`);
  const html = await r.text();
  const m = /"channelId":"(UC[A-Za-z0-9_-]{22})"/.exec(html)
    || /<meta itemprop="(?:identifier|channelId)" content="(UC[A-Za-z0-9_-]{22})"/.exec(html)
    || /youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})/.exec(html);
  if (!m) throw new Error('channel id not found');
  channelId = m[1];
  return channelId;
}

async function loadShorts() {
  const id = await getChannelId();
  const playlist = 'UUSH' + id.slice(2);
  const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${playlist}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`shorts feed ${r.status}`);
  return parseFeed(await r.text());
}

module.exports = async function handler(req, res) {
  const origin = req.headers?.origin || '';
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, shorts: [] });

  if (cache && Date.now() - cache.at < CACHE_MS) {
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json(cache.body);
  }
  try {
    const shorts = await loadShorts();
    const body = { ok: true, shorts };
    cache = { at: Date.now(), body };
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json(body);
  } catch (err) {
    console.error('youtube-shorts:', err?.message || err);
    if (cache) return res.status(200).json(cache.body); // last good list
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    return res.status(200).json({ ok: false, shorts: [] });
  }
};

module.exports.parseFeed = parseFeed;
module.exports._reset = () => { cache = null; channelId = null; };
