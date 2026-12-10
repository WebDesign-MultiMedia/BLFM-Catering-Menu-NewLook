/* ==========================================================================
   Winter night theme: scenery + motion layer, shared by every page.
   Purely decorative: everything it adds is aria-hidden and contains no text,
   so the site's wording (and i18n) is untouched. Styles: src/winter.css.

   - Layered night sky behind the page header: moon, wave hills and three
     depths of pine silhouettes, with scroll + pointer parallax in 3D.
   - Soft snowfall on a canvas behind the content.
   - Snowmen in sombreros that slide in from the sides.
   - 3D scroll reveals and pointer tilt on cards.
   - A Bronx rowhouse street with a delivery truck above the footer
     (pinned, horizontally scrolling version on /home).
   Reduced motion: the scenery still renders, but nothing moves.
   ========================================================================== */
(function () {
    'use strict';

    var doc = document.documentElement;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    doc.classList.add('wx');

    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function make(tag, cls, html) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        if (html) el.innerHTML = html;
        el.setAttribute('aria-hidden', 'true');
        return el;
    }
    // Layout position on the page, ignoring CSS transforms (the hero tilts as it scrolls)
    function docTop(el) { var t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; }

    // Small seeded PRNG so the scenery looks the same on every visit
    function rng(seed) {
        return function () {
            seed = (seed * 1664525 + 1013904223) % 4294967296;
            return seed / 4294967296;
        };
    }

    /* ---------- art ---------- */

    // A row of tiered pines along a 1600 x 200 baseline
    function pinesPath(seed, count, minH, maxH) {
        var r = rng(seed), d = '', step = 1600 / count;
        for (var i = -1; i <= count; i++) {
            var x = i * step + r() * step * 0.8;
            var h = minH + r() * (maxH - minH);
            var w = h * (0.52 + r() * 0.12);
            var y0 = 200 - h, b = 200;
            d += 'M' + x.toFixed(1) + ' ' + y0.toFixed(1) +
                'L' + (x + w * 0.24).toFixed(1) + ' ' + (y0 + h * 0.3).toFixed(1) +
                'L' + (x + w * 0.12).toFixed(1) + ' ' + (y0 + h * 0.3).toFixed(1) +
                'L' + (x + w * 0.38).toFixed(1) + ' ' + (y0 + h * 0.6).toFixed(1) +
                'L' + (x + w * 0.2).toFixed(1) + ' ' + (y0 + h * 0.6).toFixed(1) +
                'L' + (x + w * 0.5).toFixed(1) + ' ' + (y0 + h * 0.9).toFixed(1) +
                'L' + (x + w * 0.06).toFixed(1) + ' ' + (y0 + h * 0.9).toFixed(1) +
                'L' + (x + w * 0.06).toFixed(1) + ' ' + b +
                'L' + (x - w * 0.06).toFixed(1) + ' ' + b +
                'L' + (x - w * 0.06).toFixed(1) + ' ' + (y0 + h * 0.9).toFixed(1) +
                'L' + (x - w * 0.5).toFixed(1) + ' ' + (y0 + h * 0.9).toFixed(1) +
                'L' + (x - w * 0.2).toFixed(1) + ' ' + (y0 + h * 0.6).toFixed(1) +
                'L' + (x - w * 0.38).toFixed(1) + ' ' + (y0 + h * 0.6).toFixed(1) +
                'L' + (x - w * 0.12).toFixed(1) + ' ' + (y0 + h * 0.3).toFixed(1) +
                'L' + (x - w * 0.24).toFixed(1) + ' ' + (y0 + h * 0.3).toFixed(1) + 'Z';
        }
        return d;
    }

    function pinesSvg(cls, seed, count, minH, maxH) {
        return '<svg class="wx-layer wx-pines ' + cls + '" viewBox="0 0 1600 200" preserveAspectRatio="xMidYMax slice">' +
            '<path d="' + pinesPath(seed, count, minH, maxH) + '"/></svg>';
    }

    // Bronx rowhouses with snowy cornices, lit windows, wreaths and lights
    var TOWN_W = 2400;
    function townSvg() {
        var r = rng(7), out = '', x = 0;
        var walls = [
            ['#c8584f', '#9e3f39'], ['#ec9370', '#c66d4f'], ['#f2b88e', '#cf9067'],
            ['#d96f6f', '#b05050'], ['#f1cfa6', '#cfa77b'], ['#b84a45', '#8e3431']
        ];
        var bulbs = ['#ff5a5f', '#ffd36b', '#5fd38d', '#7cc8ff'];
        while (x < TOWN_W - 60) {
            var w = 120 + Math.round(r() * 80);
            if (x + w > TOWN_W) w = TOWN_W - x;
            var h = 100 + Math.round(r() * 70);
            var c = walls[Math.floor(r() * walls.length)];
            var top = 196 - h;
            var g = '';
            // chimney
            if (r() > 0.6) {
                var cx = x + 14 + r() * (w - 40);
                g += '<rect x="' + cx + '" y="' + (top - 26) + '" width="16" height="26" fill="' + c[1] + '"/>' +
                    '<rect x="' + (cx - 3) + '" y="' + (top - 30) + '" width="22" height="7" rx="3.5" fill="#fff"/>';
            }
            g += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" fill="' + c[0] + '"/>';
            g += '<rect x="' + (x - 4) + '" y="' + (top - 6) + '" width="' + (w + 8) + '" height="10" fill="' + c[1] + '"/>';
            // snow on the cornice, with a cool shadow and drips
            g += '<rect x="' + (x - 7) + '" y="' + (top - 14) + '" width="' + (w + 14) + '" height="11" rx="5.5" fill="#fff"/>';
            g += '<rect x="' + (x - 4) + '" y="' + (top - 4) + '" width="' + (w + 8) + '" height="2.5" fill="#bfe6f2"/>';
            for (var dx = x + 8; dx < x + w - 4; dx += 18 + r() * 16) {
                g += '<circle cx="' + dx.toFixed(1) + '" cy="' + (top - 2) + '" r="' + (2 + r() * 2.5).toFixed(1) + '" fill="#fff"/>';
            }
            // string lights under the cornice
            if (r() > 0.45) {
                for (var lx = x + 6, k = 0; lx < x + w - 2; lx += 11, k++) {
                    g += '<circle class="wx-bulb" style="--k:' + (k % 4) + '" cx="' + lx + '" cy="' + (top + 9 + (k % 2) * 2) + '" r="2.2" fill="' + bulbs[k % 4] + '"/>';
                }
            }
            // windows
            var cols = Math.max(1, Math.floor((w - 20) / 34));
            var rows = Math.max(1, Math.floor((h - 64) / 36));
            var gapX = (w - cols * 18) / (cols + 1);
            for (var row = 0; row < rows; row++) {
                for (var col = 0; col < cols; col++) {
                    var wx = x + gapX + col * (18 + gapX);
                    var wy = top + 20 + row * 36;
                    var lit = r() > 0.5;
                    g += '<rect x="' + wx.toFixed(1) + '" y="' + wy + '" width="18" height="24" rx="2" fill="' + (lit ? '#ffd36b' : '#123a47') + '"/>' +
                        '<rect x="' + (wx - 2).toFixed(1) + '" y="' + (wy + 23) + '" width="22" height="3.5" rx="1.5" fill="#fff"/>';
                }
            }
            // door, wreath and stoop
            var doorX = x + (r() > 0.5 ? w - 40 : 14);
            g += '<rect x="' + doorX + '" y="' + 154 + '" width="26" height="40" rx="2" fill="#5a2a22"/>' +
                '<circle cx="' + (doorX + 13) + '" cy="168" r="6" fill="none" stroke="#2f8a4f" stroke-width="3.5"/>' +
                '<circle cx="' + (doorX + 13) + '" cy="173.5" r="2" fill="#e2343f"/>' +
                '<rect x="' + (doorX - 5) + '" y="192" width="36" height="5" fill="#d6dde0"/>';
            out += g;
            x += w;
            // icy pine in the gap between some houses
            var gap = r() > 0.5 ? 16 + Math.round(r() * 16) : 0;
            if (gap) {
                var px = x + gap / 2, ph = 40 + r() * 26;
                out += '<path d="M' + px + ' ' + (196 - ph) + 'l' + (ph * 0.32) + ' ' + (ph * 0.55) + 'h' + (-ph * 0.14) + 'l' + (ph * 0.2) + ' ' + (ph * 0.35) + 'h' + (-ph * 0.34) + 'v' + (ph * 0.1) + 'h-6v' + (-ph * 0.1) + 'h' + (-ph * 0.34) + 'l' + (ph * 0.2) + ' ' + (-ph * 0.35) + 'h' + (-ph * 0.14) + 'z" fill="#8fd3e0"/>';
                x += gap;
            }
        }
        out += '<rect x="0" y="195" width="' + TOWN_W + '" height="5" fill="#0b2f3a" opacity="0.35"/>';
        return '<svg class="wx-houses" viewBox="0 0 ' + TOWN_W + ' 200" preserveAspectRatio="xMinYMax meet">' + out + '</svg>';
    }

    // Red pickup bringing the food: a clay olla, a Christmas tree in the bed
    var TRUCK =
        '<svg viewBox="0 0 260 132" class="wx-truck-art">' +
        '<ellipse cx="132" cy="124" rx="118" ry="7" fill="#0b2f3a" opacity="0.28"/>' +
        '<g class="wx-steam" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8">' +
        '<path d="M34 24c-5-6 5-10 0-16"/><path d="M44 22c-5-6 5-10 0-16"/></g>' +
        '<path d="M22 34h36l-3 6c11 4 12 18 2 20H23c-10-2-9-16 2-20z" fill="#b5502b"/>' +
        '<rect x="20" y="31" width="40" height="5" rx="2.5" fill="#c75b32"/>' +
        '<path d="M21 46h38" stroke="#3c7cc4" stroke-width="4"/>' +
        '<path d="M100 2l22 26h-9l17 20h-10l16 14H70l16-14H76l17-20h-9z" fill="#2f8a4f"/>' +
        '<path d="M100 2l22 26h-9l17 20h-10l16 14h-36z" fill="#26763f"/>' +
        '<circle cx="94" cy="30" r="2.6" fill="#ffd36b"/><circle cx="108" cy="44" r="2.6" fill="#ff5a5f"/><circle cx="88" cy="52" r="2.6" fill="#7cc8ff"/>' +
        '<path d="M8 58h136v40H8z" fill="#d42031"/>' +
        '<rect x="4" y="54" width="144" height="9" rx="3" fill="#b0172a"/>' +
        '<path d="M144 98V42q0-10 10-10h38q8 0 13 8l19 22q20 2 26 10v26z" fill="#e02435"/>' +
        '<path d="M156 40h34l16 22h-50z" fill="#bfe6f2"/>' +
        '<path d="M156 40h10l-4 22h-6z" fill="#fff" opacity="0.6"/>' +
        '<rect x="242" y="74" width="8" height="9" rx="2" fill="#ffd36b"/>' +
        '<rect x="236" y="92" width="18" height="8" rx="3" fill="#cfd8dc"/>' +
        '<rect x="0" y="92" width="14" height="8" rx="3" fill="#cfd8dc"/>' +
        '<path d="M8 80h236" stroke="#fff" stroke-width="3" stroke-dasharray="10 6" opacity="0.55"/>' +
        '<rect x="176" y="68" width="14" height="3" rx="1.5" fill="#8e1020"/>' +
        '<g class="wx-wheel" style="transform-origin:58px 100px"><circle cx="58" cy="100" r="20" fill="#1d2730"/><circle cx="58" cy="100" r="11" fill="#cfd8dc"/><path d="M58 90v20M48 100h20" stroke="#8a979e" stroke-width="3"/></g>' +
        '<g class="wx-wheel" style="transform-origin:198px 100px"><circle cx="198" cy="100" r="20" fill="#1d2730"/><circle cx="198" cy="100" r="11" fill="#cfd8dc"/><path d="M198 90v20M188 100h20" stroke="#8a979e" stroke-width="3"/></g>' +
        '</svg>';

    // Snowman in a sombrero and a striped serape scarf, waving
    var SNOWMAN =
        '<svg viewBox="0 0 200 260">' +
        '<path class="wx-arm" d="M150 140l42-40m-12 10l14-2m-22 10l-2-14" stroke="#6b4a2b" stroke-width="6" stroke-linecap="round" fill="none"/>' +
        '<circle cx="100" cy="196" r="62" fill="#f4fbfd"/><circle cx="100" cy="196" r="62" fill="none" stroke="#bfe6f2" stroke-width="8" stroke-dasharray="120 400" transform="rotate(20 100 196)"/>' +
        '<circle cx="100" cy="112" r="46" fill="#fff"/><path d="M60 128a46 46 0 0 0 80 0" fill="none" stroke="#d6eef6" stroke-width="10"/>' +
        '<circle cx="100" cy="178" r="5" fill="#5a3a22"/><circle cx="100" cy="200" r="5" fill="#5a3a22"/><circle cx="100" cy="222" r="5" fill="#5a3a22"/>' +
        '<path d="M58 146q42 22 84 0v16q-42 22-84 0z" fill="#c4182d"/>' +
        '<path d="M70 152v14M86 156v14M102 157v14M118 156v14M132 152v14" stroke="#ffd36b" stroke-width="4"/>' +
        '<path d="M120 158l10 50h-18z" fill="#c4182d"/><path d="M114 196h16" stroke="#2f8a4f" stroke-width="4"/>' +
        '<circle cx="84" cy="104" r="5.5" fill="#1d2730"/><circle cx="116" cy="104" r="5.5" fill="#1d2730"/>' +
        '<path d="M100 114l30 8-30 4z" fill="#f08a24"/>' +
        '<path d="M86 132q14 9 28 0" stroke="#1d2730" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
        '<circle cx="74" cy="122" r="7" fill="#ffb3b8" opacity="0.6"/><circle cx="126" cy="122" r="7" fill="#ffb3b8" opacity="0.6"/>' +
        '<ellipse cx="100" cy="76" rx="84" ry="16" fill="#e2a64a"/><ellipse cx="100" cy="72" rx="84" ry="14" fill="#f2c14e"/>' +
        '<path d="M70 72q2-46 30-48q28 2 30 48z" fill="#f2c14e"/><path d="M70 72q2-46 30-48q-12 20-14 48z" fill="#e2a64a"/>' +
        '<path d="M71 62h58" stroke="#c4182d" stroke-width="7"/><path d="M71 62h58" stroke="#2f8a4f" stroke-width="2.5" stroke-dasharray="5 5"/>' +
        '<path d="M22 72q78 18 156 0" stroke="#c4182d" stroke-width="3" fill="none" stroke-dasharray="3 6"/>' +
        '</svg>';

    /* ---------- sky + hero ---------- */

    var hero = $('.hero, .legal-hero, .quote-hero, .col > .brand');
    var sky, layers = [], handoff, heroBottom = 0;

    function buildSky() {
        if (!hero) return;
        hero.classList.add('wx-hero');
        sky = make('div', 'wx-sky',
            '<div class="wx-layer wx-moon"><i></i><i></i><i></i><i></i></div>' +
            '<svg class="wx-layer wx-hills" viewBox="0 0 1600 400" preserveAspectRatio="none">' +
            '<path d="M0 150C260 30 560 40 820 190S1300 340 1600 250V400H0z"/></svg>' +
            '<div class="wx-pine-band">' +
            pinesSvg('wx-pines-back', 11, 22, 120, 190) +
            pinesSvg('wx-pines-mid', 23, 18, 90, 150) +
            pinesSvg('wx-pines-front', 37, 26, 50, 105) +
            '</div>' +
            '<div class="wx-handoff"></div>');
        document.body.insertBefore(sky, document.body.firstChild);
        handoff = $('.wx-handoff', sky);
        // [element, scroll speed, pointer depth]
        layers = [
            [$('.wx-moon', sky), 0.45, 26],
            [$('.wx-hills', sky), 0.28, 16],
            [$('.wx-pines-back', sky), 0.16, 10],
            [$('.wx-pines-mid', sky), 0.08, 6],
            [$('.wx-pines-front', sky), 0, 2]
        ];
    }

    function layoutSky() {
        if (!sky) return;
        heroBottom = docTop(hero) + hero.offsetHeight;
        sky.style.height = Math.round(heroBottom + handoff.offsetHeight) + 'px';
    }

    /* ---------- snowfall ---------- */

    function snow() {
        if (reduce) return;
        var canvas = make('canvas', 'wx-snow');
        document.body.appendChild(canvas);
        var ctx = canvas.getContext('2d');
        var flakes = [], w, h, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        function size() {
            w = window.innerWidth; h = window.innerHeight;
            canvas.width = w * dpr; canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            var n = Math.round(clamp(w * h / 9000, 40, 150));
            while (flakes.length < n) flakes.push(flake(true));
            flakes.length = n;
        }
        function flake(anywhere) {
            var r = 0.8 + Math.random() * 2.6;
            return { x: Math.random() * w, y: anywhere ? Math.random() * h : -10, r: r, v: 0.3 + r * 0.32, p: Math.random() * 6.3, a: 0.45 + Math.random() * 0.5 };
        }
        size();
        window.addEventListener('resize', size);
        var wind = 0;
        (function tick(t) {
            ctx.clearRect(0, 0, w, h);
            wind += ((pointer.tx * 0.6) - wind) * 0.02;
            for (var i = 0; i < flakes.length; i++) {
                var f = flakes[i];
                f.y += f.v;
                f.x += Math.sin(t / 1600 + f.p) * 0.35 + wind;
                if (f.y > h + 6) { flakes[i] = flake(false); continue; }
                if (f.x > w + 6) f.x = -6; else if (f.x < -6) f.x = w + 6;
                ctx.globalAlpha = f.a;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, 6.283);
                ctx.fillStyle = '#fff';
                ctx.fill();
            }
            requestAnimationFrame(tick);
        })(0);
    }

    /* ---------- pointer (for 3D parallax) ---------- */

    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    if (finePointer && !reduce) {
        window.addEventListener('pointermove', function (e) {
            pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
            pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
            requestFrame();
        }, { passive: true });
    }

    /* ---------- snowmen peeking in from the sides ---------- */

    var peekers = [];
    function buildPeekers() {
        var a1 = $('.steps, .links, .legal-wrap, .page-main');
        var a2 = $('.events') || $('.days') || a1;
        if (!a1) return;
        [[a1, 'left', 0.05], [a2, 'right', a1 === a2 ? 0.45 : 0.1]].forEach(function (cfg) {
            var el = make('div', 'wx-peek wx-peek-' + cfg[1], SNOWMAN);
            document.body.appendChild(el);
            peekers.push({ el: el, anchor: cfg[0], at: cfg[2] });
        });
        if (!('IntersectionObserver' in window) || reduce) {
            peekers.forEach(function (p) { p.el.classList.add('is-in'); });
            return;
        }
        // Watch the section each snowman sits beside (the snowman itself starts off-screen)
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                peekers.forEach(function (p) {
                    if (p.anchor === en.target) p.el.classList.toggle('is-in', en.isIntersecting);
                });
            });
        }, { rootMargin: '-20% 0px -20% 0px' });
        peekers.forEach(function (p) { io.observe(p.anchor); });
    }

    function layoutPeekers() {
        peekers.forEach(function (p) {
            p.el.style.top = Math.round(docTop(p.anchor) + p.anchor.offsetHeight * p.at) + 'px';
        });
    }

    /* ---------- town + truck ---------- */

    var pin = null;
    function buildTown() {
        var houses = townSvg();
        var footer = $('.site-footer');
        var page = $('body > .page');
        var isHome = !!$('.col > .links') && !$('.days');

        if (isHome && page) {
            var logo = $('.logo');
            var src = logo ? (logo.currentSrc || logo.src) : '';
            pin = make('section', 'wx-pin',
                '<div class="wx-pin-stage">' +
                '<div class="wx-pin-badge">' + (src ? '<img src="' + src + '" alt="" width="290" height="110">' : '') + '</div>' +
                '<div class="wx-town wx-town-pinned"><div class="wx-town-track">' + houses + houses + '</div>' +
                '<div class="wx-truck">' + TRUCK + '</div></div>' +
                '</div>');
            page.parentNode.insertBefore(pin, page.nextSibling);
            pin.parentNode.insertBefore(make('div', 'wx-ground'), pin.nextSibling);
            pin.track = $('.wx-town-track', pin);
            pin.badge = $('.wx-pin-badge', pin);
            pin.wheels = $$('.wx-wheel', pin);
            return;
        }

        var town = make('div', 'wx-town',
            '<div class="wx-town-track wx-loop">' + houses + houses + '</div>' +
            '<div class="wx-truck wx-driving">' + TRUCK + '</div>');
        if (footer) {
            footer.parentNode.insertBefore(town, footer);
        } else if (page) {
            page.parentNode.insertBefore(town, page.nextSibling);
            town.parentNode.insertBefore(make('div', 'wx-ground'), town.nextSibling);
        }
    }

    /* ---------- 3D reveals ---------- */

    function reveals() {
        if (reduce || !('IntersectionObserver' in window)) return;
        var SEL = '.steps li, .section-head, .events-strip, .events-links, .dish, .legal-card, .quote-card, ' +
            '.links > .card, .links > .section-title, .dishes > .dish, .day, .footer-links, .wx-town';
        var io = new IntersectionObserver(function (entries) {
            var n = 0;
            entries.forEach(function (en) {
                if (!en.isIntersecting) return;
                en.target.style.setProperty('--wx-d', (Math.min(n++, 6) * 70) + 'ms');
                en.target.classList.add('is-in');
                io.unobserve(en.target);
            });
        }, { rootMargin: '0px 0px -8% 0px' });

        function arm(root) {
            $$(SEL, root).forEach(function (el) {
                if (el.classList.contains('wx-reveal')) return;
                el.classList.add('wx-reveal');
                io.observe(el);
            });
        }
        arm(document);
        // The menu re-renders its dishes (e.g. on language change): show those at once
        var menu = $('#menu-sections');
        if (menu && 'MutationObserver' in window) {
            new MutationObserver(function () {
                $$(SEL, menu).forEach(function (el) {
                    if (!el.classList.contains('wx-reveal')) el.classList.add('wx-reveal', 'is-in');
                });
            }).observe(menu, { childList: true });
        }
    }

    /* ---------- 3D tilt on cards ---------- */

    function tilt() {
        if (reduce || !finePointer) return;
        var SEL = '.menu .dish, .links > .card, .day, .steps li';
        document.addEventListener('pointermove', function (e) {
            var el = e.target.closest && e.target.closest(SEL);
            if (!el) return;
            var r = el.getBoundingClientRect();
            var dx = (e.clientX - r.left) / r.width - 0.5;
            var dy = (e.clientY - r.top) / r.height - 0.5;
            el.classList.add('wx-tilt');
            el.style.setProperty('--gx', ((dx + 0.5) * 100).toFixed(1) + '%');
            el.style.setProperty('--gy', ((dy + 0.5) * 100).toFixed(1) + '%');
            el.style.transform = 'perspective(800px) rotateX(' + (-dy * 9).toFixed(2) + 'deg) rotateY(' + (dx * 11).toFixed(2) + 'deg) translateY(-4px)';
        }, { passive: true });
        document.addEventListener('pointerout', function (e) {
            var el = e.target.closest && e.target.closest(SEL);
            if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
            el.style.transform = '';
            el.classList.remove('wx-tilt');
        }, { passive: true });
    }

    /* ---------- frame loop (scroll + pointer) ---------- */

    var queued = false;
    function requestFrame() {
        if (!queued) { queued = true; requestAnimationFrame(frame); }
    }

    function frame() {
        queued = false;
        var y = window.scrollY, vh = window.innerHeight;
        pointer.x += (pointer.tx - pointer.x) * 0.12;
        pointer.y += (pointer.ty - pointer.y) * 0.12;

        if (sky && !reduce && y < sky.offsetHeight + 200) {
            for (var i = 0; i < layers.length; i++) {
                var L = layers[i];
                L[0].style.transform = 'translate3d(' + (-pointer.x * L[2]).toFixed(1) + 'px,' + (y * L[1] - pointer.y * L[2] * 0.4).toFixed(1) + 'px,0)';
            }
            // the header block tips back in 3D once it's mostly scrolled away
            // (starts when its bottom edge passes 55% of the screen, so tall
            // headers like the legal intros stay flat while being read)
            var p = clamp((y - Math.max(0, heroBottom - vh * 0.55)) / (vh * 0.45), 0, 1);
            hero.style.transform = p ? 'perspective(1200px) translate3d(0,' + (p * 40).toFixed(1) + 'px,0) rotateX(' + (p * 14).toFixed(2) + 'deg)' : '';
            hero.style.opacity = p ? (1 - p * 0.55).toFixed(3) : '';
        }

        if (pin && !reduce) {
            var top = docTop(pin) - y;
            var span = pin.offsetHeight - vh;
            var prog = clamp(-top / span, 0, 1);
            var tw = pin.track.scrollWidth / 2;
            pin.track.style.transform = 'translate3d(' + (-prog * Math.max(0, tw * 2 - window.innerWidth - tw * 0.02)).toFixed(1) + 'px,0,0)';
            pin.badge.style.transform = 'translate(-50%,0) perspective(900px) rotateY(' + (-25 + prog * 50).toFixed(2) + 'deg) rotateX(' + (8 - prog * 8).toFixed(2) + 'deg) scale(' + (0.9 + Math.sin(prog * Math.PI) * 0.15).toFixed(3) + ')';
            var spin = 'rotate(' + (prog * 2400).toFixed(1) + 'deg)';
            pin.wheels.forEach(function (w) { w.style.transform = spin; });
        }

        if (Math.abs(pointer.tx - pointer.x) > 0.002 || Math.abs(pointer.ty - pointer.y) > 0.002) requestFrame();
    }

    /* ---------- boot ---------- */

    function layout() {
        layoutSky();
        layoutPeekers();
        requestFrame();
    }

    buildSky();
    buildTown();
    buildPeekers();
    snow();
    reveals();
    tilt();
    layout();

    window.addEventListener('scroll', requestFrame, { passive: true });
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    if ('ResizeObserver' in window) {
        var ro = new ResizeObserver(layout);
        ro.observe(document.body);
    }
})();
