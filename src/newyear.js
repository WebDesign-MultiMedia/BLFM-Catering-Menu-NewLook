/* ==========================================================================
   Feliz Año Nuevo 2027: New Year scenery, loaded after src/winter.js on
   every page. Styles: src/newyear.css.

   - A navy satin ribbon with a gold edge, spiralling down from the top,
     with swinging ornaments (navy, striped, light blue with a snowflake),
     gold snowflakes and the 12 grapes, which light up one by one like the
     midnight countdown.
   - A silver "2027" with flourishes where the moon was.
   - Gold and silver fireworks in the header sky.
   - Gold glitter falling behind the page.
   - The delivery truck carries the grapes and the luck suitcase (maleta).
   Purely decorative: everything is aria-hidden and has no text for
   screen readers, so the site's wording is untouched.
   Reduced motion: the scenery is drawn but nothing moves.
   ========================================================================== */
(function () {
    'use strict';

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var doc = document.documentElement;
    doc.classList.add('ny');

    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
    // The animations wait until the page has loaded (so they never slow down
    // its first paint), then draw at about 30 frames a second.
    function afterLoad(fn) {
        function go() { setTimeout(fn, 1200); }
        if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
    }
    var FRAME_MS = 33;

    function make(tag, cls, html) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        if (html) el.innerHTML = html;
        el.setAttribute('aria-hidden', 'true');
        return el;
    }

    var GOLD = ['#f6dc96', '#e3bd62', '#fff3cf'];
    var hasHero = !!$('.hero');
    if (hasHero) document.body.classList.add('ny-hero-page');
    else if ($('.site-header')) document.body.classList.add('ny-header-page'); // quote and legal pages

    /* ---------- art ---------- */

    // A twisting satin ribbon spiralling down: a band of even thickness along
    // a wave, its satin face lighter where it faces us and darker where it
    // turns away, with gold edges (they shimmer, see src/newyear.css).
    function ribbonSvg(x0, amp, top, bottom, turns, thick) {
        var steps = 120, faces = '', front = '', back = '';
        function pt(t) {
            var a = t * turns * Math.PI * 2;
            return { x: x0 + Math.sin(a) * amp, y: top + (bottom - top) * t, a: a };
        }
        for (var i = 0; i < steps; i++) {
            var p1 = pt(i / steps), p2 = pt((i + 1) / steps);
            // offset along the curve's normal, so the band keeps its width on the slopes
            var dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
            var nx = -dy / len * thick, ny = dx / len * thick;
            var facing = Math.cos((p1.a + p2.a) / 2);
            var fill = facing > 0 ? 'url(#nyRibbonFront)' : 'url(#nyRibbonBack)';
            var q = function (v) { return v.toFixed(1); };
            faces += '<path d="M' + q(p1.x) + ' ' + q(p1.y) + 'L' + q(p2.x) + ' ' + q(p2.y) + 'L' + q(p2.x + nx) + ' ' + q(p2.y + ny) +
                'L' + q(p1.x + nx) + ' ' + q(p1.y + ny) + 'Z" fill="' + fill + '" stroke="' + fill + '" stroke-width=".6"/>';
            var seg = 'M' + q(p1.x) + ' ' + q(p1.y) + 'L' + q(p2.x) + ' ' + q(p2.y) + 'M' + q(p1.x + nx) + ' ' + q(p1.y + ny) + 'L' + q(p2.x + nx) + ' ' + q(p2.y + ny);
            if (facing > 0) front += seg; else back += seg;
        }
        return faces +
            '<path d="' + back + '" stroke="#8a6824" stroke-width="1.6" fill="none"/>' +
            '<path d="' + front + '" stroke="url(#nyGold)" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    }

    function flakeSvg(cx, cy, r, cls) {
        var arms = '';
        for (var k = 0; k < 6; k++) {
            var a = k * Math.PI / 3, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
            var bx = cx + Math.cos(a) * r * 0.55, by = cy + Math.sin(a) * r * 0.55;
            var l = a - 0.7, rr = a + 0.7;
            arms += 'M' + cx + ' ' + cy + 'L' + x.toFixed(1) + ' ' + y.toFixed(1) +
                'M' + bx.toFixed(1) + ' ' + by.toFixed(1) + 'l' + (Math.cos(l) * r * 0.3).toFixed(1) + ' ' + (Math.sin(l) * r * 0.3).toFixed(1) +
                'M' + bx.toFixed(1) + ' ' + by.toFixed(1) + 'l' + (Math.cos(rr) * r * 0.3).toFixed(1) + ' ' + (Math.sin(rr) * r * 0.3).toFixed(1);
        }
        return '<g class="' + (cls || '') + '"><path d="' + arms + '" stroke="url(#nyGold)" stroke-width="' + (r / 6).toFixed(1) +
            '" stroke-linecap="round" fill="none"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r / 6).toFixed(1) + '" fill="#f6dc96"/></g>';
    }

    // An ornament on a gold thread from the top. kind: navy | stripes | ice
    function ornamentSvg(cx, threadTo, r, kind, cls) {
        var cy = threadTo + r + 6;
        var ball;
        if (kind === 'stripes') {
            ball = '<clipPath id="nyClip' + cx + '"><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/></clipPath>' +
                '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#eaf0fb"/>' +
                '<g clip-path="url(#nyClip' + cx + ')" stroke="#2a4ea6" stroke-width="' + (r * 0.3).toFixed(1) + '">';
            for (var s = -3; s <= 3; s++) {
                var o = s * r * 0.62;
                ball += '<path d="M' + (cx - r * 1.4 + o).toFixed(1) + ' ' + (cy + r * 1.2).toFixed(1) + 'Q' + (cx + o).toFixed(1) + ' ' + cy +
                    ' ' + (cx + r * 1.4 + o).toFixed(1) + ' ' + (cy - r * 1.2).toFixed(1) + '" fill="none"/>';
            }
            ball += '</g>';
        } else if (kind === 'ice') {
            ball = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#nyIce)"/>' +
                flakeSvg(cx, cy, r * 0.55, '').replace('url(#nyGold)', '#ffffff').replace('#f6dc96', '#ffffff').replace('ny-flake-art', 'ny-flake-static');
        } else {
            ball = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#nyNavy)"/>';
        }
        return part('ny-swing ' + cls, cx, 0,
            '<path d="M' + cx + ' 0V' + (threadTo + 2) + '" stroke="#e3bd62" stroke-width="1.2"/>' +
            '<rect x="' + (cx - r * 0.28).toFixed(1) + '" y="' + threadTo + '" width="' + (r * 0.56).toFixed(1) + '" height="' + (r * 0.3 + 4).toFixed(1) + '" rx="2" fill="url(#nyGold)"/>' +
            ball +
            '<ellipse cx="' + (cx - r * 0.38).toFixed(1) + '" cy="' + (cy - r * 0.4).toFixed(1) + '" rx="' + (r * 0.26).toFixed(1) + '" ry="' + (r * 0.15).toFixed(1) +
            '" transform="rotate(-35 ' + (cx - r * 0.38).toFixed(1) + ' ' + (cy - r * 0.4).toFixed(1) + ')" fill="#fff" opacity=".5"/>');
    }

    // One moving piece of the garland: its own full-size layer that turns
    // around (ox, oy), so the browser only moves it instead of repainting.
    function part(cls, ox, oy, inner) {
        return '<div class="ny-part ' + cls + '" style="transform-origin:' + (ox / 160 * 100).toFixed(2) + '% ' + (oy / 640 * 100).toFixed(2) + '%">' +
            '<svg viewBox="0 0 160 640">' + inner + '</svg></div>';
    }

    function flakePart(cx, cy, r, cls) {
        return part('ny-flake ' + (cls || ''), cx, cy, flakeSvg(cx, cy, r, 'ny-flake-art'));
    }

    // The 12 grapes (rows of 4, 3, 3, 2) under a little stem and leaf
    function grapesSvg(cx, top, r, cls) {
        var rows = [4, 3, 3, 2], g = '', n = 0, y = top + 10;
        rows.forEach(function (count, row) {
            for (var i = 0; i < count; i++) {
                var x = cx + (i - (count - 1) / 2) * r * 1.9;
                g += '<circle class="ny-grape" data-n="' + (n++) + '" cx="' + x.toFixed(1) + '" cy="' + (y + row * r * 1.7).toFixed(1) + '" r="' + r + '"/>';
            }
        });
        return '<g class="ny-grapes ' + (cls || '') + '">' +
            '<path d="M' + cx + ' ' + (top - 2) + 'v10" stroke="#7a5d22" stroke-width="2.4" stroke-linecap="round"/>' +
            '<path d="M' + cx + ' ' + (top + 2) + 'c6-8 16-8 20-2c-8 6-16 6-20 2z" fill="#5f8f3e"/>' + g + '</g>';
    }

    var DEFS =
        '<defs>' +
        '<linearGradient id="nyRibbonFront" x1="0" x2="1"><stop offset="0" stop-color="#2346a3"/><stop offset=".45" stop-color="#4f78d1"/><stop offset=".6" stop-color="#6a8fe0"/><stop offset="1" stop-color="#2346a3"/></linearGradient>' +
        '<linearGradient id="nyRibbonBack" x1="0" x2="1"><stop offset="0" stop-color="#14296a"/><stop offset="1" stop-color="#1d3a88"/></linearGradient>' +
        '<linearGradient id="nyGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3cf"/><stop offset=".45" stop-color="#e3bd62"/><stop offset="1" stop-color="#a8812f"/></linearGradient>' +
        '<radialGradient id="nyNavy" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="#4a6fc4"/><stop offset=".55" stop-color="#173583"/><stop offset="1" stop-color="#071433"/></radialGradient>' +
        '<radialGradient id="nyIce" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="#e6f0ff"/><stop offset=".55" stop-color="#a8c6ee"/><stop offset="1" stop-color="#5f86c2"/></radialGradient>' +
        '</defs>';

    var GARLAND =
        '<svg class="ny-ribbon" viewBox="0 0 160 640">' + DEFS + ribbonSvg(54, 34, -20, 610, 2.6, 22) + '</svg>' +
        ornamentSvg(96, 150, 24, 'navy', 'ny-s1') +
        ornamentSvg(78, 300, 22, 'stripes', 'ny-s2') +
        ornamentSvg(126, 410, 23, 'ice', 'ny-s3') +
        part('ny-swing ny-s4', 118, 0, '<path d="M118 0V490" stroke="#e3bd62" stroke-width="1.2"/>' + grapesSvg(118, 492, 6.2, '')) +
        flakePart(134, 80, 16, '') + flakePart(22, 250, 12, 'ny-f2') + flakePart(142, 300, 10, 'ny-f3') + flakePart(30, 520, 15, '');

    var FLOURISH =
        '<svg viewBox="0 0 200 22"><path d="M8 11h62M130 11h62" stroke="#d9dee9" stroke-width="1.6"/>' +
        '<path d="M70 11c8-10 18-10 22-2c2 5-4 7-6 3M130 11c-8-10-18-10-22-2c-2 5 4 7 6 3" fill="none" stroke="#d9dee9" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M100 2l3 9-3 9-3-9z" fill="#e9edf4"/></svg>';

    function yearEl(cls) {
        var el = make('div', cls);
        el.innerHTML = FLOURISH + '<div class="ny-year-num">2027</div>' + FLOURISH.replace('<svg ', '<svg style="transform:scaleY(-1)" ');
        return el;
    }

    /* ---------- the sky: ribbon, 2027, fireworks ---------- */

    var sky = $('.wx-sky');
    if (sky) {
        sky.appendChild(make('div', 'ny-layer ny-garland', GARLAND));
        var yr = yearEl('ny-layer ny-year');
        sky.appendChild(yr);
        if (hasHero) placeByMenu(yr, '.hero h1 span');
        else if ($('.site-header')) placeByMenu(yr, '.site-header .lang-toggle', '.nav-links'); // quote + legal pages
        if (!reduce) fireworks(sky);
    }

    // Phones: the 2027 goes in the free space to the right of an element
    // (the "Menú" ribbon on the catering page, the ES/EN switch on the quote
    // and legal pages), if it fits; otherwise it stays hidden.
    function placeByMenu(el, anchorSel, belowSel) {
        var menu = $(anchorSel);
        function place() {
            el.classList.remove('is-by-menu');
            el.style.top = el.style.left = '';
            if (!menu || window.innerWidth >= 768) return;
            var r = menu.getBoundingClientRect(), skyTop = sky.getBoundingClientRect().top;
            var free = window.innerWidth - r.right - 14;
            if (free < 92) return;
            el.classList.add('is-by-menu');
            el.style.left = Math.round(r.right + 10 + (free - 92) / 2) + 'px';
            var top = r.top + r.height / 2 - el.offsetHeight / 2;
            var above = belowSel && $(belowSel);
            if (above) top = Math.max(top, above.getBoundingClientRect().bottom + 6); // never over the menu links
            el.style.top = Math.round(top - skyTop) + 'px';
        }
        place();
        window.addEventListener('resize', place);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    }

    // the catering welcome intro (index.html), if it is showing
    var intro = $('#intro');
    // inside the intro's centred column, just above the ornament, so it stays
    // centred and clear of everything else on every screen size
    if (intro && intro.isConnected) {
        var stage = $('.intro-stage', intro);
        if (stage) stage.insertBefore(yearEl('ny-intro-year'), stage.firstChild);
    }

    /* ---------- the truck: 12 grapes and the luck suitcase ---------- */

    var MALETA =
        '<g class="ny-maleta">' +
        '<rect x="74" y="26" width="42" height="32" rx="5" fill="#ffd84d" stroke="#b8901b" stroke-width="2"/>' +
        '<path d="M86 26v-6h18v6" fill="none" stroke="#7a5d22" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M84 28v28M106 28v28" stroke="#b8901b" stroke-width="3"/>' +
        '<g class="ny-maleta-tag"><path d="M110 30l6 8" stroke="#e2343f" stroke-width="1.4"/><rect x="113" y="37" width="9" height="6" rx="1.4" fill="#e2343f"/></g>' +
        '</g>';

    $$('.wx-truck-art').forEach(function (svg) {
        // take out the Christmas tree (its two greens and three baubles)
        $$('path[fill="#2f8a4f"], path[fill="#26763f"]', svg).forEach(function (p) { p.remove(); });
        $$('circle[r="2.6"]', svg).forEach(function (c) { c.remove(); });
        var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.innerHTML = MALETA + grapesSvg(132, 22, 4.2, 'ny-truck-grapes');
        var body = svg.querySelector('path[fill="#d42031"]');
        svg.insertBefore(g, body);
    });

    /* ---------- countdown to midnight, New York time (home page) ---------- */

    (function countdown() {
        var box = document.getElementById('ny-count');
        if (!box) return;
        var TARGET = Date.parse('2027-01-01T00:00:00-05:00'); // midnight EST
        var nums = {};
        $$('[data-unit]', box).forEach(function (el) { nums[el.getAttribute('data-unit')] = el; });
        var boxes = document.getElementById('ny-count-boxes');
        var done = document.getElementById('ny-count-done');
        var dayBox = nums.d.parentNode;
        var timer = null;
        function pad(n) { return (n < 10 ? '0' : '') + n; }
        function tick() {
            var left = Math.max(0, Math.floor((TARGET - Date.now()) / 1000));
            if (left === 0) {
                boxes.hidden = true;
                done.hidden = false;
                box.classList.add('is-done');
                if (timer) clearInterval(timer);
                return;
            }
            var d = Math.floor(left / 86400);
            nums.d.textContent = d;
            nums.h.textContent = pad(Math.floor(left / 3600) % 24);
            nums.m.textContent = pad(Math.floor(left / 60) % 60);
            nums.s.textContent = pad(left % 60);
            dayBox.hidden = d === 0; // the last day: hours, minutes, seconds
        }
        tick();
        timer = setInterval(tick, 1000);
    })();

    /* ---------- the 12 grapes count down, one per second ---------- */

    var grapeSets = $$('.ny-grapes');
    function lightAll() {
        grapeSets.forEach(function (set) { $$('.ny-grape', set).forEach(function (gr) { gr.classList.add('is-lit'); }); });
    }
    if (reduce) {
        lightAll();
    } else if (grapeSets.length) {
        var step = 0;
        setInterval(function () {
            if (document.hidden) return;
            step = (step + 1) % 16; // 12 grapes, then 3 seconds of sparkle, then start over
            grapeSets.forEach(function (set) {
                set.classList.toggle('is-done', step > 12);
                $$('.ny-grape', set).forEach(function (gr) { gr.classList.toggle('is-lit', Number(gr.getAttribute('data-n')) < step); });
            });
        }, 1000);
    }

    /* ---------- fireworks in the header sky ---------- */

    function fireworks(host) {
        var canvas = make('canvas', 'ny-layer ny-fireworks');
        host.insertBefore(canvas, host.firstChild.nextSibling);
        var ctx = canvas.getContext('2d');
        if (!ctx) return;
        var dpr = 1, W = 0, H = 0, sparks = [], next = 600, last = 0;
        var COLORS = ['#f6dc96', '#e3bd62', '#ffffff', '#e9edf4', '#a8c6ee', '#ffd84d', '#ff6b70'];
        function size() {
            W = canvas.clientWidth; H = canvas.clientHeight;
            canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function burst() {
            var x = W * (0.12 + Math.random() * 0.76), y = H * (0.12 + Math.random() * 0.45);
            var color = COLORS[Math.floor(Math.random() * COLORS.length)];
            var n = W < 600 ? 26 : 40, speed = W < 600 ? 1.6 : 2.3;
            for (var i = 0; i < n; i++) {
                var a = (i / n) * Math.PI * 2, v = speed * (0.6 + Math.random() * 0.5);
                sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color: color });
            }
        }
        function frame(now) {
            requestAnimationFrame(frame);
            if (now - last < FRAME_MS) return;
            var dt = Math.min(50, now - (last || now)); last = now;
            if (document.hidden || window.scrollY > host.offsetHeight) return; // off screen: rest
            next -= dt;
            if (next <= 0) { burst(); next = 1400 + Math.random() * 1600; }
            ctx.clearRect(0, 0, W, H);
            for (var i = sparks.length - 1; i >= 0; i--) {
                var s = sparks[i];
                s.x += s.vx * dt / 16; s.y += s.vy * dt / 16; s.vy += 0.025 * dt / 16; s.vx *= 0.985; s.vy *= 0.985;
                s.life -= 0.012 * dt / 16;
                if (s.life <= 0) { sparks.splice(i, 1); continue; }
                ctx.globalAlpha = Math.max(0, s.life) * 0.9;
                ctx.fillStyle = s.color;
                ctx.beginPath(); ctx.arc(s.x, s.y, 1.6 + s.life, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;
        }
        size();
        window.addEventListener('resize', size);
        afterLoad(function () { requestAnimationFrame(frame); });
    }

    /* ---------- gold snowflakes drifting down every page ---------- */

    (function snowflakes() {
        var box = make('div', 'ny-snowflakes');
        var count = window.innerWidth < 768 ? 10 : 18;
        var html = '';
        for (var i = 0; i < count; i++) {
            var size = 14 + Math.random() * 22;            // 14-36px
            var fall = 14 + Math.random() * 14;            // 14-28s to cross the screen
            html += '<span style="--x:' + (Math.random() * 96).toFixed(1) + '%;--s:' + size.toFixed(0) + 'px;' +
                '--o:' + (0.55 + Math.random() * 0.4).toFixed(2) + ';--d:' + fall.toFixed(1) + 's;' +
                '--delay:-' + (Math.random() * fall).toFixed(1) + 's;--dx:' + ((Math.random() - 0.5) * 120).toFixed(0) + 'px;' +
                '--spin:' + (8 + Math.random() * 10).toFixed(1) + 's;--rest:' + (Math.random() * 90).toFixed(0) + 'vh">' +
                '<svg viewBox="0 0 40 40">' + flakeSvg(20, 20, 17, '') + '</svg></span>';
        }
        box.innerHTML = html;
        // added once the page has loaded, so they never slow its first paint
        afterLoad(function () { document.body.insertBefore(box, document.body.firstChild); });
    })();

    /* ---------- gold glitter behind the page ---------- */

    (function glitter() {
        var canvas = make('canvas', 'ny-glitter');
        document.body.insertBefore(canvas, document.body.firstChild);
        var ctx = canvas.getContext('2d');
        if (!ctx) return;
        var dpr = 1, W = 0, H = 0, dots = [], last = 0;
        function size() {
            W = window.innerWidth; H = window.innerHeight;
            canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            var want = Math.round(Math.min(50, W * H / 12000));
            while (dots.length < want) dots.push(dot(true));
            dots.length = want;
            if (reduce) draw(0);
        }
        function dot(anywhere) {
            return { x: Math.random() * W, y: anywhere ? Math.random() * H : -4, r: 0.6 + Math.random() * 1.5,
                v: 0.15 + Math.random() * 0.35, tw: Math.random() * Math.PI * 2, color: GOLD[Math.floor(Math.random() * GOLD.length)] };
        }
        function draw(dt) {
            ctx.clearRect(0, 0, W, H);
            for (var i = 0; i < dots.length; i++) {
                var d = dots[i];
                d.y += d.v * dt / 16; d.tw += 0.05 * dt / 16;
                if (d.y > H + 4) dots[i] = d = dot(false);
                ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(d.tw));
                ctx.fillStyle = d.color;
                ctx.fillRect(d.x, d.y, d.r * 1.6, d.r * 1.6); // tiny squares read as glitter and draw fast
            }
            ctx.globalAlpha = 1;
        }
        function frame(now) {
            requestAnimationFrame(frame);
            if (now - last < 50) return; // slow fall: 20 frames a second is plenty
            var dt = Math.min(80, now - (last || now)); last = now;
            if (!document.hidden) draw(dt);
        }
        size();
        window.addEventListener('resize', size);
        if (!reduce) afterLoad(function () { requestAnimationFrame(frame); });
    })();
})();
