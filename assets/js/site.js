/* madarasz-mate.hu: language and theme switching, hero light curve, card figures */
(function () {
    "use strict";
    var root = document.documentElement;
    var isHome = document.body.dataset.page === "home";
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* Small seeded random generator so every visit draws the same figures */
    function rng(seed) {
        var a = seed >>> 0;
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r()); }
    function cssVar(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }

    /* ---------------- Settings (language, dark or light mode) ---------------- */
    function save() {
        try {
            localStorage.setItem("mm-site", JSON.stringify({ lang: root.dataset.lang, mode: root.dataset.mode }));
        } catch (e) { /* storage unavailable: choices last for this visit only */ }
    }
    function syncButtons() {
        document.querySelectorAll("[data-set]").forEach(function (b) {
            var kv = b.dataset.set.split(":");
            b.setAttribute("aria-pressed", String(root.dataset[kv[0]] === kv[1]));
        });
        if (isHome) {
            root.lang = root.dataset.lang;
            document.title = root.dataset.lang === "hu" ? "Madarász Máté" : "Máté Madarász";
        }
    }
    document.addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-set]");
        if (!b) return;
        var kv = b.dataset.set.split(":");
        root.dataset[kv[0]] = kv[1];
        save(); syncButtons(); redrawAll();
    });
    var modeBtn = document.getElementById("mode");
    if (modeBtn) {
        modeBtn.addEventListener("click", function () {
            root.dataset.mode = root.dataset.mode === "dark" ? "light" : "dark";
            save(); redrawAll();
        });
    }

    /* ---------------- Starfield (dark mode only) ---------------- */
    var sky = document.getElementById("sky");
    function drawSky() {
        if (!sky || getComputedStyle(sky).display === "none") return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2), w = window.innerWidth, h = window.innerHeight;
        sky.width = w * dpr; sky.height = h * dpr;
        var c = sky.getContext("2d"), r = rng(7);
        c.scale(dpr, dpr);
        var n = Math.round(w * h / 5200);
        for (var i = 0; i < n; i++) {
            var x = r() * w, y = r() * h, m = Math.pow(r(), 3.2), rad = 0.35 + m * 1.25;
            var warm = r() < 0.18;
            c.globalAlpha = 0.25 + m * 0.75;
            c.fillStyle = warm ? "#ffd9a8" : "#cfdcff";
            c.beginPath(); c.arc(x, y, rad, 0, 6.2832); c.fill();
        }
    }

    /* ---------------- Hero light curve ----------------
       A simulated young star whose brightness is modulated by its rotation: spots on the
       surface move in and out of view once per rotation period P. Phase 0 is the minimum. */
    var P = 4.13, M0 = 15.25, AMP = 0.085;
    var lcCanvas = document.getElementById("lc"), foldBtn = document.getElementById("fold");
    var pts = [], fold = 0, foldTarget = 0, reveal = reduceMotion ? 1 : 0, animId = null, startT = null;
    function model(ph) { return M0 + AMP * Math.cos(2 * Math.PI * ph); }   /* faintest at phase 0 */

    (function simulate() {
        var r = rng(20261201), span = 980;
        for (var season = 0; season < 3; season++) {
            var t0 = season * 365;
            for (var i = 0; i < 110; i++) {
                var t = t0 + r() * 250;
                var ph = (t % P) / P;
                var err = 0.014 + r() * 0.012;
                pts.push({ xt: t / span, xp: ph, mag: model(ph) + gauss(r) * 0.024, err: err });
            }
        }
        pts.sort(function (a, b) { return a.xt - b.xt; });
    })();

    function drawLC() {
        if (!lcCanvas) return;
        var box = lcCanvas.getBoundingClientRect();
        if (!box.width) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2), w = box.width, h = box.height;
        if (lcCanvas.width !== Math.round(w * dpr)) { lcCanvas.width = Math.round(w * dpr); lcCanvas.height = Math.round(h * dpr); }
        var c = lcCanvas.getContext("2d");
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, w, h);

        var colText = cssVar("--muted"), colPt = cssVar("--accent"), colLine = cssVar("--line"), colModel = cssVar("--accent2");
        var font = cssVar("--font-body") || "sans-serif", hu = root.dataset.lang === "hu";
        var L = 54, R = 18, T = 18, B = 42, pw = w - L - R, ph = h - T - B;
        var mMin = 15.07, mMax = 15.43;
        function X(u) { return L + u * pw; }
        function Y(m) { return T + (m - mMin) / (mMax - mMin) * ph; }   /* brighter is up */
        function num(v) { return hu ? String(v).replace(".", ",") : String(v); }
        var e = fold * fold * (3 - 2 * fold);

        /* frame and ticks */
        c.lineWidth = 1; c.strokeStyle = colLine; c.fillStyle = colText;
        c.font = "500 11px " + font; c.textBaseline = "middle"; c.textAlign = "right";
        [15.1, 15.2, 15.3, 15.4].forEach(function (m) {
            c.beginPath(); c.moveTo(L, Y(m)); c.lineTo(w - R, Y(m)); c.stroke();
            c.fillText(num(m.toFixed(1)), L - 8, Y(m));
        });
        c.textAlign = "center"; c.textBaseline = "top";
        var ticksT = [[0, "0"], [0.2551, "250"], [0.5102, "500"], [0.7653, "750"]];
        var ticksP = [[0, "0"], [0.25, "0.5"], [0.5, "1"], [0.75, "1.5"], [1, "2"]];   /* two phases side by side */
        c.globalAlpha = 1 - e; ticksT.forEach(function (k) { c.fillText(k[1], X(k[0]), h - B + 8); });
        c.globalAlpha = e; ticksP.forEach(function (k) { c.fillText(num(k[1]), X(k[0]), h - B + 8); });
        c.font = "600 11px " + font;
        c.globalAlpha = 1 - e; c.fillText(hu ? "idő (nap)" : "time (days)", L + pw / 2, h - 16);
        c.globalAlpha = e; c.fillText(hu ? "fázis" : "phase", L + pw / 2, h - 16);
        c.globalAlpha = 1;
        c.save(); c.translate(13, T + ph / 2); c.rotate(-Math.PI / 2); c.textBaseline = "middle";
        c.fillText(hu ? "r fényesség (mag)" : "r brightness (mag)", 0, 0); c.restore();

        /* points with error bars. Every point has a twin: folding moves one copy to its phase
           in the first cycle and the other to the same phase in the second cycle */
        var nShow = Math.ceil(reveal * pts.length);
        c.fillStyle = colPt; c.strokeStyle = colPt; c.lineWidth = 1;
        function point(u, q, alpha) {
            var x = X(u), y = Y(q.mag), dy = q.err / (mMax - mMin) * ph;
            c.globalAlpha = 0.3 * alpha; c.beginPath(); c.moveTo(x, y - dy); c.lineTo(x, y + dy); c.stroke();
            c.globalAlpha = 0.85 * alpha; c.beginPath(); c.arc(x, y, 2.2, 0, 6.2832); c.fill();
        }
        for (var k = 0; k < nShow; k++) {
            var q = pts[k];
            point(q.xt + (q.xp / 2 - q.xt) * e, q, 1);
            if (e > 0) point(q.xt + ((q.xp + 1) / 2 - q.xt) * e, q, 1);
        }
        c.globalAlpha = 1;

        /* model curve on top, only in the folded view */
        if (e > 0.02) {
            c.globalAlpha = e; c.strokeStyle = colModel; c.lineWidth = 2.5; c.lineJoin = "round"; c.beginPath();
            for (var i = 0; i <= 200; i++) {
                var p = i / 100;
                if (i) c.lineTo(X(p / 2), Y(model(p))); else c.moveTo(X(p / 2), Y(model(p)));
            }
            c.stroke(); c.globalAlpha = 1;
        }
    }

    function tick(ts) {
        if (startT === null) startT = ts;
        var busy = false;
        if (reveal < 1) { reveal = Math.min(1, (ts - startT) / 1500); busy = true; }
        if (fold !== foldTarget) {
            var step = reduceMotion ? 1 : 0.022;
            fold = foldTarget > fold ? Math.min(foldTarget, fold + step) : Math.max(foldTarget, fold - step);
            busy = true;
        }
        drawLC();
        animId = busy ? requestAnimationFrame(tick) : null;
    }
    function kick() { if (lcCanvas && !animId) animId = requestAnimationFrame(tick); }
    if (foldBtn) {
        foldBtn.addEventListener("click", function () {
            foldTarget = foldTarget ? 0 : 1;
            foldBtn.setAttribute("aria-pressed", String(!!foldTarget));
            kick();
        });
    }

    /* ---------------- Card figures (SVG, coloured by the CSS tokens) ---------------- */
    /* A wispy interstellar cloud as a greyscale image: smooth large-scale brightness with
       filaments from ridged, domain-warped noise. Returned as a data URL for use in an SVG. */
    function cloudImage(r) {
        var N = 220, G = 64, lat = [];
        for (var q = 0; q < G * G; q++) lat.push(r());
        function noise(x, y) {
            var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
            var u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
            function at(a, b) { return lat[(((b % G) + G) % G) * G + (((a % G) + G) % G)]; }
            var top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u, bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u;
            return top + (bot - top) * v;
        }
        function fbm(x, y, oct, ridged) {
            var sum = 0, amp = 0.5, norm = 0;
            for (var o = 0; o < oct; o++) {
                var n = noise(x, y);
                if (ridged) { n = 1 - Math.abs(2 * n - 1); n *= n; }
                sum += n * amp; norm += amp; amp *= 0.5; x = x * 2 + 17.3; y = y * 2 + 5.1;
            }
            return sum / norm;
        }
        var cv = document.createElement("canvas"); cv.width = cv.height = N;
        var ctx = cv.getContext("2d"), img = ctx.createImageData(N, N), vals = new Float32Array(N * N), lo = 1e9, hi = -1e9, k;
        for (var py = 0; py < N; py++) {
            for (var px = 0; px < N; px++) {
                var x = px / N * 3.2, y = py / N * 3.2;
                var wx = x + 1.3 * (fbm(x + 3.1, y + 7.7, 3, false) - 0.5), wy = y + 1.3 * (fbm(x + 11.4, y + 2.9, 3, false) - 0.5);
                var env = fbm(wx * 0.55 + 9, wy * 0.55 + 4, 3, false);          /* where the cloud is dense */
                var fil = fbm(wx * 1.25, wy * 1.25, 5, true);                    /* filaments */
                var edge = 1.15 - 0.55 * (px / N) + 0.15 * (py / N);              /* brighter towards one side */
                var val = Math.pow(Math.max(env - 0.22, 0), 1.6) * (0.25 + 1.5 * fil) * edge;
                vals[py * N + px] = val; if (val < lo) lo = val; if (val > hi) hi = val;
            }
        }
        for (k = 0; k < N * N; k++) {
            var g = Math.pow((vals[k] - lo) / (hi - lo), 0.75) * 190 + 6;
            img.data[k * 4] = img.data[k * 4 + 1] = img.data[k * 4 + 2] = g; img.data[k * 4 + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
        return cv.toDataURL("image/png");
    }

    function dot(cls, x, y, rad, op) {
        return '<circle class="' + cls + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + rad + '" opacity="' + op + '"/>';
    }
    var figures = {
        /* an embedding map: every dot is a star, similar behaviour lands close together */
        embedding: function (r) {
            /* centre x, centre y, spread along, spread across, number of stars */
            var cl = [[52, 52, 15, 8, 70], [118, 40, 12, 9, 60], [188, 34, 17, 7, 75], [268, 48, 13, 11, 65], [84, 104, 16, 7, 70],
                      [156, 92, 10, 9, 55], [228, 100, 18, 8, 80], [286, 136, 11, 9, 50], [58, 158, 14, 9, 60], [136, 154, 16, 8, 70],
                      [208, 162, 12, 8, 55]];
            var s = "";
            cl.forEach(function (c, idx) {
                var rot = r() * 3.14, cls = "k" + (idx % 10 + 1);
                for (var i = 0; i < c[4]; i++) {
                    var a = gauss(r) * c[2], b = gauss(r) * c[3];
                    var x = c[0] + a * Math.cos(rot) - b * Math.sin(rot), y = c[1] + a * Math.sin(rot) + b * Math.cos(rot);
                    if (x < 8 || x > 312 || y < 8 || y > 192) continue;
                    s += dot(cls, x, y, 1.7, ".85");
                }
            });
            /* a thin bridge between two neighbouring groups, as real classes overlap */
            for (var j = 0; j < 26; j++) { var u = r(); s += dot("k6", 156 + u * 60 + gauss(r) * 3, 92 + u * 8 + gauss(r) * 4, 1.7, ".7"); }
            return s;
        },
        /* the Q-M plane: periodicity against flux asymmetry */
        qm: function (r) {
            var s = '<path class="s-axis" d="M50 22V166H296"/>';
            s += '<path class="s-line" stroke-dasharray="3 4" d="M50 70H296M50 118H296M132 22V166M214 22V166"/>';
            s += '<text class="t-fig" x="173" y="186" text-anchor="middle">Q</text><text class="t-fig" x="30" y="97" text-anchor="middle">M</text>';
            var groups = [[80, 96, 14, 16, "k2", 55], [170, 92, 30, 20, "k1", 120], [180, 138, 34, 9, "k5", 55], [262, 90, 16, 26, "k3", 70], [170, 48, 34, 9, "k4", 40]];
            groups.forEach(function (g) {
                for (var i = 0; i < g[5]; i++) {
                    var x = g[0] + gauss(r) * g[2], y = g[1] + gauss(r) * g[3];
                    if (x < 54 || x > 294 || y < 24 || y > 163) continue;
                    s += dot(g[4], x, y, 1.9, ".8");
                }
            });
            return s;
        },
        /* all-sky map in Galactic coordinates (Hammer projection, longitude increasing to the left)
           with the main star-forming regions, coloured by distance group */
        sky: function (r) {
            var cx = 160, cy = 100, a = 142, b = 71, s = "", D = Math.PI / 180;
            function proj(l, lat) {
                if (l > 180) l -= 360;
                var L2 = l * D / 2, B = lat * D, z = Math.sqrt(1 + Math.cos(B) * Math.cos(L2));
                return [cx - a * Math.cos(B) * Math.sin(L2) / z, cy - b * Math.sin(B) / z];
            }
            function line(pts) { return '<path class="s-line" d="M' + pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + '"/>'; }
            s += '<ellipse class="panel" cx="' + cx + '" cy="' + cy + '" rx="' + a + '" ry="' + b + '"/>';
            [-120, -60, 0, 60, 120].forEach(function (l) { var q = []; for (var t = -90; t <= 90; t += 6) q.push(proj(l, t)); s += line(q); });
            [-60, -30, 0, 30, 60].forEach(function (t) { var q = []; for (var l = -180; l <= 180; l += 6) q.push(proj(l, t)); s += line(q); });
            function put(l, lat, cls, op, rad) {
                if (Math.abs(lat) > 88) return;
                l = ((l % 360) + 360) % 360;
                var p = proj(l, lat); s += dot(cls, p[0], p[1], rad || 1.3, op);
            }
            var i;
            /* the Galactic plane: thin, and denser towards the inner Galaxy */
            for (i = 0; i < 520; i++) { var l = gauss(r) * 55; put(l, gauss(r) * (1.6 + 1.2 * r()), "d3", ".6", 1.1); }
            for (i = 0; i < 160; i++) put(r() * 360, gauss(r) * 2.2, "d3", ".55", 1.1);
            /* regions: longitude, latitude, spread in l, spread in b, stars, distance group */
            var regions = [
                [353, 17, 3, 3, 55, "d1"], [330, 14, 14, 6, 80, "d1"], [172, -15, 5, 3, 45, "d1"], [300, -16, 3, 2, 30, "d1"], [0, -18, 1.5, 1.5, 18, "d1"],
                [160, -19, 3, 2, 40, "d2"], [209, -19, 4, 3.5, 130, "d2"], [203, -13, 5, 3, 50, "d2"], [97, -17, 3, 2, 16, "d2"], [30, 3, 6, 3, 70, "d2"],
                [263, -8, 6, 4, 55, "d2"], [123, 25, 4, 3, 18, "d2"],
                [108, 6, 7, 5, 75, "d3"], [80, 1, 4, 2.5, 90, "d3"], [287, -1, 3, 1.5, 80, "d3"], [224, -2, 4, 2.5, 45, "d3"],
                [280, -33, 3, 2.5, 60, "d3"], [303, -44, 1.6, 1.4, 22, "d3"]
            ];
            regions.forEach(function (g) { for (var k = 0; k < g[4]; k++) put(g[0] + gauss(r) * g[2], g[1] + gauss(r) * g[3], g[5], ".85"); });
            /* sparse foreground */
            for (i = 0; i < 70; i++) put(r() * 360, gauss(r) * 24, "d2", ".4", 1);
            return s;
        },
        /* a point source on extended emission, before and after removal. In Herschel images a point
           source is spread into a pattern with lobes and long spikes, which is what makes it hard to remove */
        removal: function (r) {
            var cloud = cloudImage(r);
            var defs = '<defs>' +
                '<filter id="fsoft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"/></filter>' +
                '<filter id="fspike" x="-300%" y="-20%" width="700%" height="140%"><feGaussianBlur stdDeviation="1.6 0.6"/></filter>' +
                '<radialGradient id="fcore"><stop offset="0" stop-color="#fff"/><stop offset=".28" stop-color="#fff" stop-opacity=".85"/><stop offset=".6" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
                '<radialGradient id="fhalo"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".6" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
                '<linearGradient id="fsp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
                '<filter id="fres" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="1.5"/></filter>' +
                '<clipPath id="fclip"><rect width="130" height="130"/></clipPath></defs>';
            function psf(x, y) {
                var g = '<g transform="translate(' + x + " " + y + ') scale(.5)">';
                g += '<circle r="34" fill="url(#fhalo)"/>';
                /* spikes: a strong vertical one and two fainter diagonal pairs */
                g += '<rect x="-2.6" y="-78" width="5.2" height="156" fill="url(#fsp)" filter="url(#fspike)"/>';
                [60, -60].forEach(function (ang) { g += '<rect x="-2" y="-52" width="4" height="104" fill="url(#fsp)" opacity=".5" filter="url(#fspike)" transform="rotate(' + ang + ')"/>'; });
                /* three lobes around the core */
                g += '<g filter="url(#fsoft)">';
                [[-150, 17, 9], [-20, 18, 8], [95, 16, 9]].forEach(function (lb) {
                    var t = lb[0] * Math.PI / 180;
                    g += '<circle cx="' + (lb[1] * Math.cos(t)).toFixed(1) + '" cy="' + (lb[1] * Math.sin(t)).toFixed(1) + '" r="' + lb[2] + '" fill="#fff" opacity=".3"/>';
                });
                g += "</g>";
                g += '<ellipse rx="13" ry="15" fill="url(#fcore)"/>';
                return g + "</g>";
            }
            function panel(x, withSource) {
                /* cloud and source are blurred together, as if seen at the same telescope resolution */
                return '<g transform="translate(' + x + ' 35)"><g clip-path="url(#fclip)"><g filter="url(#fres)">' +
                    '<rect x="-6" y="-6" width="142" height="142" fill="#000"/>' +
                    '<image href="' + cloud + '" x="-6" y="-6" width="142" height="142" preserveAspectRatio="none"/>' +
                    (withSource ? '<g style="mix-blend-mode:screen" opacity=".92">' + psf(70, 60) + "</g>" : "") + "</g></g>" +
                    '<rect class="s-axis" width="130" height="130"/></g>';
            }
            return defs + panel(18, true) + panel(172, false) + '<path class="s-accent" stroke-width="1.5" d="M153 100h13m-5-5l5 5-5 5"/>';
        }
    };
    function drawFigures() {
        document.querySelectorAll("svg[data-fig]").forEach(function (svg, i) {
            var f = figures[svg.dataset.fig];
            if (f && !svg.dataset.done) { svg.innerHTML = f(rng(101 + i * 17)); svg.dataset.done = "1"; }
        });
    }

    /* ---------------- Wiring ---------------- */
    function redrawAll() { drawSky(); drawLC(); }
    syncButtons(); drawFigures(); drawSky(); kick();
    var resizeT;
    window.addEventListener("resize", function () { clearTimeout(resizeT); resizeT = setTimeout(redrawAll, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawLC);
})();
