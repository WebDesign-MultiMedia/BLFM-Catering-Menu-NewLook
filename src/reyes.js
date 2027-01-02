/* ==========================================================================
   Día de Reyes: January theme, loaded after src/newyear.js. Styles:
   src/reyes.css (which also hides the New Year decorations).

   - A night-blue sky behind the whole page: twinkling gold stars, a big
     glowing star, shooting stars, drifting clouds and soft blue hills.
   - The three Reyes Magos on camels walking across the bottom of the top
     section and of the welcome intro (catering page), and across night
     dunes above the footer on every page (in place of the winter town and
     delivery truck), legs swinging and bodies bobbing.
   Purely decorative: everything is aria-hidden.
   Reduced motion: the scenery is drawn but nothing moves.
   ========================================================================== */
(function () {
    'use strict';

    document.documentElement.classList.add('ry');

    function make(tag, cls, html) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        if (html) el.innerHTML = html;
        el.setAttribute('aria-hidden', 'true');
        return el;
    }

    // the same stars on every visit (a small seeded random)
    var seed = 6;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function between(a, b) { return a + rnd() * (b - a); }

    /* ---------- the sky ---------- */
    function sparkle(x, y, k) {
        return '<path class="ry-tw" style="animation-delay:-' + between(0, 3).toFixed(1) + 's" d="M' + x + ' ' + (y - k * 1.5) +
            'l' + k * 0.4 + ' ' + k + ' ' + k + ' ' + k * 0.4 + '-' + k + ' ' + k * 0.4 + '-' + k * 0.4 + ' ' + k +
            '-' + k * 0.4 + '-' + k + '-' + k + '-' + k * 0.4 + ' ' + k + '-' + k * 0.4 + 'z"/>';
    }
    var stars = '';
    for (var i = 0; i < 70; i++) {
        stars += '<circle class="ry-tw" cx="' + Math.round(between(10, 1430)) + '" cy="' + Math.round(between(10, 890)) +
            '" r="' + [1.2, 1.5, 1.8, 2.2, 2.6][Math.floor(between(0, 5))] + '" style="animation-delay:-' +
            between(0, 3).toFixed(1) + 's;animation-duration:' + between(2, 4.5).toFixed(1) + 's"/>';
    }
    for (var j = 0; j < 12; j++) stars += sparkle(Math.round(between(40, 1400)), Math.round(between(40, 860)), [6, 8, 10][Math.floor(between(0, 3))]);

    var CLOUD = '<svg viewBox="0 0 220 70"><path d="M20 62 Q0 62 4 46 Q8 30 30 34 Q36 10 66 14 Q84 -4 112 10 Q134 0 152 18 Q180 12 190 34 Q218 34 216 50 Q214 62 196 62Z" fill="currentColor"/></svg>';
    var clouds = [[8, 240, 80, 0, 0.32], [22, 170, 100, -45, 0.26], [38, 280, 90, -20, 0.24], [58, 200, 110, -70, 0.26], [74, 260, 95, -35, 0.22]]
        .map(function (c) {
            return '<div class="ry-cloud" style="top:' + c[0] + '%;width:' + c[1] + 'px;height:' + Math.round(c[1] * 7 / 22) +
                'px;opacity:' + c[4] + ';animation-duration:' + c[2] + 's;animation-delay:' + c[3] + 's">' + CLOUD + '</div>';
        }).join('');

    var sky = make('div', 'ry-sky',
        '<svg class="ry-stars" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice"><g fill="#ffd24a">' + stars + '</g>' +
        '<path class="ry-star" d="M1250 200l6 16 17 1-13 11 5 17-15-9-15 9 5-17-13-11 17-1z" fill="#ffd24a"/></svg>' +
        '<div class="ry-shoot" style="top:12%;left:62%"></div>' +
        '<div class="ry-shoot" style="top:46%;left:18%;width:140px;animation-delay:-4.5s"></div>' +
        clouds +
        '<svg class="ry-hills" viewBox="0 0 1200 160" preserveAspectRatio="none">' +
        '<path d="M0 70 Q220 20 460 60 T900 50 T1200 60 V160 H0Z" fill="#26367f" opacity=".75"/>' +
        '<path d="M0 110 Q280 70 560 104 T1040 94 T1200 104 V160 H0Z" fill="#1d2a68" opacity=".85"/></svg>');
    document.body.insertBefore(sky, document.body.firstChild);

    /* ---------- the three Reyes on camels ---------- */
    // one camel and rider; x moves it along the line
    function rey(x, delay, saddle, cape, skin, beard, hat, gift) {
        var leg = function (cls, x1, y1, x2, color) {
            return '<line class="ry-leg' + cls + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="192" stroke="' + color + '" stroke-width="10" stroke-linecap="round"/>';
        };
        return '<g transform="translate(' + x + ' 0)"><g class="ry-bob" style="animation-delay:' + delay + 's">' +
            leg('', 68, 118, 64, '#b9854d') + leg(' b', 148, 116, 144, '#b9854d') +
            leg(' b', 88, 120, 90, '#e3b072') + leg('', 162, 114, 166, '#e3b072') +
            '<path d="M44 100 Q60 60 98 70 Q122 42 148 70 Q170 78 176 100 Q160 126 100 124 Q58 126 44 100Z" fill="#e3b072"/>' +
            '<path d="M46 98 Q30 110 34 134" stroke="#b9854d" stroke-width="5" fill="none" stroke-linecap="round"/>' +
            '<path d="M166 96 Q186 86 190 58 L200 42 Q212 36 224 44 L228 52 Q216 54 206 58 Q202 84 182 112Z" fill="#e3b072"/>' +
            '<circle cx="214" cy="46" r="2.2" fill="#3b2415"/>' +
            '<path d="M84 66 L150 66 L146 90 L88 90Z" fill="' + saddle + '"/>' +
            '<path d="M96 84 Q100 40 118 30 Q138 40 142 84Z" fill="' + cape + '"/>' +
            '<path d="M104 84 Q106 48 118 40 Q104 60 118 84Z" fill="#fff3d6" opacity=".85"/>' +
            '<circle cx="120" cy="24" r="10" fill="' + skin + '"/>' + beard + hat +
            '<path d="M136 48 L152 42" stroke="' + cape + '" stroke-width="6" stroke-linecap="round"/>' + gift +
            '</g></g>';
    }
    var CROWN = '<path d="M109 17 L110 6 L115 12 L120 3 L125 12 L130 6 L131 17Z" fill="#ffd24a"/>';
    var caravanSvg = '<svg viewBox="0 0 760 210">' +
        rey(0, 0, '#1f9e8f', '#6b3fa0', '#c98b5e', '<path d="M111 27 Q120 44 129 27Z" fill="#7a4a2a"/>', CROWN,
            '<rect x="150" y="32" width="12" height="12" rx="2" fill="#ffd24a"/>') +
        rey(260, -0.3, '#d6336c', '#1f9e8f', '#8a5a3b', '<path d="M111 27 Q120 46 129 27Z" fill="#2b1a10"/>',
            '<path d="M108 20 Q110 6 120 6 Q130 6 132 20Z" fill="#fff3d6"/><path d="M112 14 Q120 10 128 14" stroke="#1f9e8f" stroke-width="3" fill="none"/>',
            '<path d="M150 30 L162 30 L160 44 L152 44Z" fill="#ffd24a"/>') +
        rey(520, -0.6, '#f08c2e', '#d6336c', '#e0a87c', '<path d="M110 26 Q120 50 130 26Z" fill="#f4f1ea"/>',
            '<path d="M109 17 L110 4 L115 11 L120 1 L125 11 L130 4 L131 17Z" fill="#ffd24a"/>',
            '<rect x="149" y="33" width="15" height="10" rx="2" fill="#ffd24a"/>') +
        '</svg>';

    var intro = document.getElementById('intro');
    if (intro && intro.isConnected) intro.appendChild(make('div', 'ry-road ry-intro-road', '<div class="ry-caravan">' + caravanSvg + '</div>'));

    // the winter town and delivery truck above the footer (and on /home under
    // the logo badge) become night dunes with the Reyes walking across
    var DUNES = '<svg class="ry-dunes" viewBox="0 0 1200 120" preserveAspectRatio="none">' +
        '<path d="M0 50 Q200 10 430 44 T880 36 T1200 46 V120 H0Z" fill="#26367f"/>' +
        '<path d="M0 84 Q260 52 540 80 T1020 72 T1200 80 V120 H0Z" fill="#1d2a68"/></svg>';
    Array.prototype.forEach.call(document.querySelectorAll('.wx-town'), function (town) {
        town.classList.add('ry-town');
        town.innerHTML = DUNES + '<div class="ry-caravan">' + caravanSvg + '</div>';
    });

    var hero = document.querySelector('.hero');
    if (hero) {
        document.body.classList.add('ry-hero-page');
        hero.appendChild(make('div', 'ry-road', '<div class="ry-caravan">' + caravanSvg + '</div>'));
    }
})();
