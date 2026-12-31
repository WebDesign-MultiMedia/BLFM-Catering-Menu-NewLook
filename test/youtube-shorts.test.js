// node --test test/  (no packages needed)
// api/youtube-shorts.js: finds the channel, reads its Shorts feed, and
// never breaks the page when YouTube can't be reached. Made-up ids only.
const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/youtube-shorts.js');

const CH = 'UCabcdefghijklmnopqrstuv';
const FEED = `<?xml version="1.0"?><feed>
<entry><yt:videoId>AAAAAAAAAA1</yt:videoId><title>Tacos de chivo &amp; consomé</title><published>2026-12-30T10:00:00+00:00</published></entry>
<entry><yt:videoId>bad id</yt:videoId><title>skip me</title></entry>
<entry><yt:videoId>BBBBBBBBBB2</yt:videoId><title>Charola de carnitas</title><published>2026-12-29T10:00:00+00:00</published></entry>
</feed>`;

function mockRes() {
  const res = { statusCode: 200, headers: {}, body: undefined };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.end = () => res;
  return res;
}

let calls;
function useFetch(routes) {
  calls = [];
  global.fetch = async (url) => {
    url = String(url);
    calls.push(url);
    for (const [prefix, answer] of routes) {
      if (url.startsWith(prefix)) return { ok: answer.status < 400, status: answer.status, text: async () => answer.body };
    }
    throw new Error('unexpected fetch ' + url);
  };
}

async function get() {
  const res = mockRes();
  await handler({ method: 'GET', headers: { origin: 'https://buffetluciasfiestamexicana.com' } }, res);
  return res;
}

test.beforeEach(() => { handler._reset(); delete process.env.YOUTUBE_CHANNEL_ID; });

test('reads the channel id from the handle page, then the Shorts-only feed', async () => {
  useFetch([
    ['https://www.youtube.com/@blfm-nyc', { status: 200, body: `<html>..."channelId":"${CH}"...</html>` }],
    ['https://www.youtube.com/feeds/videos.xml', { status: 200, body: FEED }],
  ]);
  const res = await get();
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.shorts.map((s) => s.id), ['AAAAAAAAAA1', 'BBBBBBBBBB2']);
  assert.equal(res.body.shorts[0].title, 'Tacos de chivo & consomé');
  assert.ok(calls[1].includes('playlist_id=UUSH' + CH.slice(2)));
  assert.equal(res.headers['access-control-allow-origin'], 'https://buffetluciasfiestamexicana.com');
  assert.match(res.headers['cache-control'], /s-maxage=3600/);
});

test('uses YOUTUBE_CHANNEL_ID when set (no channel page request)', async () => {
  process.env.YOUTUBE_CHANNEL_ID = CH;
  useFetch([['https://www.youtube.com/feeds/videos.xml', { status: 200, body: FEED }]]);
  const res = await get();
  assert.equal(res.body.shorts.length, 2);
  assert.equal(calls.length, 1);
});

test('YouTube down: an empty list, not an error, so the page hides the row', async () => {
  useFetch([['https://www.youtube.com/', { status: 503, body: '' }]]);
  const res = await get();
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: false, shorts: [] });
});

