// node --test test/  (no packages needed)
// index.html carries a plain dish list inside #menu-sections so search engines,
// AI search tools and link previews can read the menu without running
// JavaScript; src/catering.js replaces it with the photo cards on load.
// This test fails when that list and the MENU in src/catering.js disagree.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function menuFromScript() {
  const src = fs.readFileSync(path.join(root, 'src/catering.js'), 'utf8');
  const literal = (start, end) => {
    const i = src.indexOf(start);
    const j = src.indexOf(end, i);
    assert.ok(i >= 0 && j > i, `can't find ${start} in src/catering.js`);
    return JSON.parse(JSON.stringify(vm.runInNewContext('(' + src.slice(i + start.length - 1, j + 1) + ')')));
  };
  const categories = literal('const CATEGORIES = [', '];');
  const menu = literal('const MENU = [', '].map(');
  return categories.map(c => ({
    id: c.id, name: c.name, en: c.en,
    dishes: menu.filter(d => d.cat === c.id).map(d => d.name),
  }));
}

function menuFromPage() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const m = html.match(/<!-- static-menu:start[^>]*-->([\s\S]*?)<!-- static-menu:end -->/);
  assert.ok(m, 'index.html has no static-menu block');
  const decode = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
  return [...m[1].matchAll(/<section class="menu-section" data-cat="([^"]+)"[\s\S]*?<h2[^>]*>([^<]*)<\/h2>\s*<p>([^<]*)<\/p>[\s\S]*?<\/section>/g)]
    .map(([block, id, name, en]) => ({
      id, name: decode(name), en: decode(en),
      dishes: [...block.matchAll(/<li>([^<]*)<\/li>/g)].map(x => decode(x[1])),
    }));
}

test('the plain dish list in index.html matches MENU in src/catering.js', () => {
  assert.deepEqual(menuFromPage(), menuFromScript(),
    'Update the static-menu block in index.html to match src/catering.js (same categories, same dishes, same order).');
});
