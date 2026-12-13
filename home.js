// Home del sito di Scia: figure dimostrative animate (cielo vero, dal ricordo alla stella, mappa, Luna, lettera).
// Tutto calcolato nel browser dai dati in sky-data.json (HYG, CC BY-SA 4.0; d3-celestial, BSD-3). Niente dati inviati.
(function () {
  var it = document.documentElement.lang === 'it';
  var base = it ? '../' : '';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var RAD = Math.PI / 180;
  var paused = false;
  // Figure ferme: «Riduci movimento» o il tasto di pausa. Si vede il fotogramma finale.
  function still() { return calm.matches || paused; }
  var COLORS = { joy: '#FFD23F', love: '#FF6B9D', energy: '#FF8A3D', calm: '#4FD1C5', adventure: '#5AC8FA', melancholy: '#8E9BFF', mystery: '#B07CFF', wonder: '#FFE9A8' };
  var EMOTIONS = ['joy', 'love', 'energy', 'calm', 'adventure', 'melancholy', 'mystery', 'wonder'];
  // Punte e affilatura delle stelline-emozione, come nell'app.
  var SHAPES = { joy: [5, .5], love: [5, .7], energy: [4, .36], calm: [6, .7], adventure: [3, .4], melancholy: [4, .52], mystery: [8, .42], wonder: [6, .38] };
  // I cinque ricordi dell'esempio: emozione e foto disegnata.
  var MEMORIES = [['calm', 'sea'], ['joy', 'cake'], ['love', 'field'], ['adventure', 'peak'], ['wonder', 'night']];
  var SERIF = 'ui-serif, "New York", Georgia, serif';
  var SANS = '-apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  var WORDS = it
    ? { calm: 'Calma', feel: 'Che emozione ti lascia?', album: 'Album «Estate»', figure: 'Delfino', of: ' di ', stars: ' stelle', ly: ' anni luce',
        meteor: 'Meteora: 2 foto su 3', done: 'Delfino completato', milky: 'Va nella tua Via Lattea', when: 'Calma, 12 agosto', memories: 'Ricordi 5',
        from: 'Scia', tranquil: 'Mare della Tranquillità', copernicus: 'Copernico' }
    : { calm: 'Calm', feel: 'How does it make you feel?', album: '“Summer” album', figure: 'Delphinus', of: ' of ', stars: ' stars', ly: ' light years',
        meteor: 'Meteor: 2 of 3 photos', done: 'Delphinus complete', milky: 'It joins your Milky Way', when: 'Calm, 12 August', memories: 'Memories 5',
        from: 'Scia', tranquil: 'Sea of Tranquility', copernicus: 'Copernicus' };

  // ——— Attrezzi ———
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function ease(v) { v = clamp(v); return 1 - Math.pow(1 - v, 3); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].join(','); }
  function starColor(bv) {
    if (bv < 0) return '#cfdcff';
    if (bv < .3) return '#eef1ff';
    if (bv < .6) return '#fff6e6';
    if (bv < 1) return '#ffe2a8';
    if (bv < 1.4) return '#ffc98a';
    return '#ffb27a';
  }

  // Canvas nitido alla misura con cui compare in pagina.
  function fit(canvas) {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var width = canvas.clientWidth, height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx: ctx, width: width, height: height };
  }

  // Un solo orologio per tutte le figure: si disegnano solo quelle in vista; con «Riduci movimento» un fotogramma fermo.
  var figures = [], running = false;
  function tick(now) {
    running = false;
    figures.forEach(function (f) {
      if (!f.visible || (!still() && now - f.last < f.every)) return;
      f.last = now;
      f.draw(still() ? 1e7 : now);
    });
    if (!still() && figures.some(function (f) { return f.visible && f.every < 1e8; })) wake();
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }
  var watcher = 'IntersectionObserver' in window && new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      figures.forEach(function (f) {
        if (f.canvas !== entry.target) return;
        f.visible = entry.isIntersecting;
        f.last = -1e9;
        if (f.visible && f.enter) f.enter();
      });
    });
    wake();
  }, { threshold: .01 });
  function animate(canvas, draw, every, enter) {
    var figure = { canvas: canvas, draw: draw, every: every || 0, last: -1e9, visible: !watcher, enter: enter };
    figures.push(figure);
    if (watcher) watcher.observe(canvas);
    wake();
  }
  function redraw() { figures.forEach(function (f) { f.last = -1e9; }); wake(); }
  window.addEventListener('resize', redraw);

  // Le animazioni durano più di 5 secondi: serve un modo per fermarle.
  (function pauseButton() {
    if (calm.matches) return;
    var button = document.createElement('button');
    var icon = function () { return '<svg viewBox="0 0 16 16" aria-hidden="true">' + (paused ? '<path d="M5 3.5l8 4.500-8 4.500z"/>' : '<path d="M4.500 3.500h2.500v9H4.500zM9 3.500h2.500v9H9z"/>') + '</svg>'; };
    button.type = 'button';
    button.className = 'pause';
    function show() {
      button.setAttribute('aria-pressed', paused);
      button.setAttribute('aria-label', it ? 'Ferma le animazioni' : 'Pause animations');
      button.title = paused ? (it ? 'Riprendi le animazioni' : 'Resume animations') : (it ? 'Ferma le animazioni' : 'Pause animations');
      button.innerHTML = icon();
    }
    button.addEventListener('click', function () { paused = !paused; show(); redraw(); });
    show();
    document.body.appendChild(button);
  })();

  function glow(ctx, x, y, radius, color, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(' + color + ',' + alpha + ')');
    g.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function disc(ctx, x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  function box(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(ctx, value, x, y, size, color, family, weight, align) {
    ctx.font = (weight || 400) + ' ' + size + 'px ' + (family || SANS);
    ctx.fillStyle = color || '#f1efff';
    ctx.textAlign = align || 'center';
    ctx.fillText(value, x, y);
  }

  function starPath(ctx, x, y, r, emotion) {
    var shape = SHAPES[emotion], points = shape[0], inner = Math.max(.5, shape[1]);
    ctx.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var angle = -Math.PI / 2 + i * Math.PI / points, k = i % 2 ? inner : 1;
      var px = x + Math.cos(angle) * r * k, py = y + Math.sin(angle) * r * k;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  // La stellina col viso dell'app; senza emozione è spenta: bianca e con gli occhi chiusi.
  function emotionStar(ctx, x, y, r, emotion, halo) {
    if (r < .5) return;
    var asleep = !emotion;
    if (halo && !asleep) glow(ctx, x, y, r * 3.2, rgb(COLORS[emotion]), .42 * halo);
    starPath(ctx, x, y, r, emotion || 'joy');
    ctx.lineJoin = 'round';
    ctx.lineWidth = r * .32;
    ctx.strokeStyle = asleep ? 'rgba(235,236,255,.75)' : COLORS[emotion];
    ctx.fillStyle = asleep ? '#14122c' : COLORS[emotion];
    ctx.stroke();
    ctx.fill();
    ctx.strokeStyle = asleep ? 'rgba(235,236,255,.85)' : '#2a2250';
    ctx.lineWidth = Math.max(1, r * .1);
    ctx.lineCap = 'round';
    if (asleep) {
      ctx.beginPath(); ctx.arc(x - r * .22, y - r * .08, r * .1, .2, Math.PI - .2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + r * .22, y - r * .08, r * .1, .2, Math.PI - .2); ctx.stroke();
    } else {
      disc(ctx, x - r * .22, y - r * .06, r * .07, '#2a2250');
      disc(ctx, x + r * .22, y - r * .06, r * .07, '#2a2250');
      ctx.beginPath(); ctx.arc(x, y + r * .08, r * .16, .25, Math.PI - .25); ctx.stroke();
    }
  }

  function thread(ctx, a, b, from, to, grow, width) {
    var g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    ctx.strokeStyle = g;
    ctx.lineWidth = width || 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(mix(a[0], b[0], grow), mix(a[1], b[1], grow));
    ctx.stroke();
  }

  // Foto d'esempio disegnate: mare, torta, prato, montagna, città di notte.
  function scene(ctx, kind, x, y, w, h) {
    function fill(color, x0, y0, w0, h0) { ctx.fillStyle = color; ctx.fillRect(x + x0 * w, y + y0 * h, w0 * w + .5, h0 * h + .5); }
    function sky(top, bottom) {
      var g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, top); g.addColorStop(1, bottom);
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    }
    function shape(color, points) {
      ctx.fillStyle = color; ctx.beginPath();
      points.forEach(function (p, i) { if (i) ctx.lineTo(x + p[0] * w, y + p[1] * h); else ctx.moveTo(x + p[0] * w, y + p[1] * h); });
      ctx.closePath(); ctx.fill();
    }
    var unit = Math.min(w, h);
    if (kind === 'sea') {
      sky('#6e5bc4', '#ffb48a');
      disc(ctx, x + w * .58, y + h * .56, unit * .16, '#fff0c2');
      fill('#2c3f86', 0, .62, 1, .38);
      [.67, .74, .82].forEach(function (v, i) { fill('rgba(255,230,190,' + (.7 - i * .2) + ')', .46 + i * .04, v, .24 - i * .06, .025); });
      shape('#182352', [[0, .8], [.22, .74], [.4, 1], [0, 1]]);
    } else if (kind === 'cake') {
      sky('#4b2458', '#8b3f72');
      fill('#f6dcc8', .22, .52, .56, .28);
      fill('#ff8fab', .22, .5, .56, .09);
      fill('#e9c3ac', .16, .8, .68, .05);
      [.34, .5, .66].forEach(function (v) {
        fill('#9be7de', v - .015, .34, .03, .16);
        glow(ctx, x + v * w, y + h * .3, unit * .16, '255,214,120', .8);
        disc(ctx, x + v * w, y + h * .3, unit * .032, '#ffe9a8');
      });
    } else if (kind === 'field') {
      sky('#8ccdf5', '#e9f7ff');
      disc(ctx, x + w * .76, y + h * .24, unit * .1, '#fff3b0');
      shape('#8fcf7a', [[0, .66], [.3, .54], [.64, .66], [1, .56], [1, 1], [0, 1]]);
      shape('#5fae62', [[0, .84], [.42, .7], [1, .86], [1, 1], [0, 1]]);
      fill('#6b4a3a', .27, .48, .04, .24);
      disc(ctx, x + w * .29, y + h * .42, unit * .15, '#3f8f55');
    } else if (kind === 'peak') {
      sky('#263f7c', '#f3a27c');
      shape('#4a4676', [[0, .86], [.34, .34], [.62, .86]]);
      shape('#353361', [[.3, .9], [.68, .26], [1, .82], [1, 1], [.3, 1]]);
      shape('#f4f1ff', [[.68, .26], [.75, .38], [.69, .36], [.64, .4], [.6, .39]]);
      shape('#f4f1ff', [[.34, .34], [.41, .45], [.35, .43], [.29, .46]]);
      fill('#23214a', 0, .86, 1, .14);
    } else {
      sky('#0e1334', '#3a2f6e');
      disc(ctx, x + w * .74, y + h * .22, unit * .09, '#f6efdc');
      [[.06, .5, .18], [.26, .36, .16], [.44, .58, .2], [.66, .46, .14], [.82, .6, .14]].forEach(function (b, i) {
        fill('#161a3f', b[0], b[1], b[2], 1 - b[1]);
        for (var r = 0; r < 4; r++) for (var c = 0; c < 2; c++) if ((r + c + i) % 3) fill('#ffd98a', b[0] + .035 + c * b[2] * .42, b[1] + .06 + r * .1, .028, .035);
      });
    }
  }

  // La foto come cartoncino, con la sua ombra.
  function print(ctx, kind, cx, cy, w, h, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle || 0);
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = w * .12;
    ctx.shadowOffsetY = w * .05;
    ctx.fillStyle = '#f6f3ff';
    box(ctx, -w / 2, -h / 2, w, h, w * .07);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    var m = w * .055;
    box(ctx, -w / 2 + m, -h / 2 + m, w - m * 2, h - m * 2, w * .04);
    ctx.clip();
    scene(ctx, kind, -w / 2 + m, -h / 2 + m, w - m * 2, h - m * 2);
    ctx.restore();
  }

  function roundPhoto(ctx, kind, x, y, r, ring) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    scene(ctx, kind, x - r, y - r, r * 2, r * 2);
    ctx.restore();
    ctx.strokeStyle = ring;
    ctx.lineWidth = Math.max(2, r * .14);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  }

  // ——— Astronomia essenziale ———
  function julian(date) { return date.getTime() / 86400000 + 2440587.5; }

  // Il posto si stima dal fuso orario: niente richiesta di posizione.
  function place() {
    var january = new Date(new Date().getFullYear(), 0, 1).getTimezoneOffset();
    var july = new Date(new Date().getFullYear(), 6, 1).getTimezoneOffset();
    var zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var south = /^(Australia|Antarctica)|Auckland|Argentina|Sao_Paulo|Santiago|Montevideo|Lima|Johannesburg|Maputo/.test(zone);
    var standard = south ? Math.min(january, july) : Math.max(january, july);
    return { lat: south ? -34 : 43, lon: -standard / 4 };
  }

  function sidereal(jd, lon) { return (280.46061837 + 360.98564736629 * (jd - 2451545) + lon) % 360; }

  function altAz(ra, dec, lst, lat) {
    var h = (lst - ra) * RAD, d = dec * RAD, p = lat * RAD;
    var alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(h));
    var az = Math.atan2(-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(h) * Math.sin(p));
    return [alt / RAD, (az / RAD + 360) % 360];
  }

  // Luna a bassa precisione (errore di circa un grado): basta per posizione e fase.
  function moonAt(jd) {
    var d = jd - 2451545;
    var L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD;
    var lambda = (L + 6.289 * Math.sin(M)) * RAD, beta = 5.128 * Math.sin(F) * RAD, e = 23.439 * RAD;
    var g = (357.529 + 0.98560028 * d) * RAD;
    var sun = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
    var ra = Math.atan2(Math.sin(lambda) * Math.cos(e) - Math.tan(beta) * Math.sin(e), Math.cos(lambda));
    var dec = Math.asin(Math.sin(beta) * Math.cos(e) + Math.cos(beta) * Math.sin(e) * Math.sin(lambda));
    var elongation = Math.acos(Math.cos(beta) * Math.cos(lambda - sun));
    return { ra: ra / RAD, dec: dec / RAD, lit: (1 - Math.cos(elongation)) / 2, waxing: Math.sin(lambda - sun) > 0 };
  }

  // Punto del piano galattico in coordinate celesti: dà forma alla Via Lattea.
  function galactic(l, b) {
    var pole = 27.12825 * RAD, ncp = (122.93192 - l) * RAD, lat = b * RAD;
    var dec = Math.asin(Math.sin(pole) * Math.sin(lat) + Math.cos(pole) * Math.cos(lat) * Math.cos(ncp));
    var ra = 192.85948 + Math.atan2(Math.cos(lat) * Math.sin(ncp), Math.cos(pole) * Math.sin(lat) - Math.sin(pole) * Math.cos(lat) * Math.cos(ncp)) / RAD;
    return [(ra + 360) % 360, dec / RAD];
  }

  function milkyWay(ctx, project, size) {
    for (var l = 0; l < 360; l += 3) {
      var core = .5 + .5 * Math.cos(l * RAD);
      var p = project(galactic(l, Math.sin(l * .11) * 2.5));
      if (p) glow(ctx, p[0], p[1], size * (7 + 7 * core), '168,170,255', .04 + .05 * core);
    }
  }

  function dot(ctx, x, y, mag, bv, scale) {
    var r = Math.max(.55, (6 - mag) * .48) * scale;
    if (mag < 2.4) glow(ctx, x, y, r * 6, '214,220,255', .3);
    ctx.globalAlpha = Math.min(1, .5 + (5.5 - mag) * .2);
    disc(ctx, x, y, r, starColor(bv));
    ctx.globalAlpha = 1;
  }

  // Etichette senza sovrapporsi: la prima che arriva tiene il posto.
  function labeler(ctx) {
    var taken = [];
    function write(value, x, y) {
      var w = ctx.measureText(value).width, b = [x - w / 2 - 4, y - 10, x + w / 2 + 4, y + 6];
      for (var i = 0; i < taken.length; i++) {
        var o = taken[i];
        if (b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) return false;
      }
      taken.push(b);
      ctx.fillText(value, x, y);
      return true;
    }
    write.keepBox = function (b) { taken.push(b); };
    return write;
  }

  // Una figura del catalogo dentro un riquadro, con le sue proporzioni.
  function placer(figure, x, y, w, h) {
    var xs = figure.stars.map(function (s) { return s[0]; }), ys = figure.stars.map(function (s) { return s[1]; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var zoom = Math.min(w / (maxX - minX), h / (maxY - minY));
    return function (s) { return [x + w / 2 + (s[0] - (minX + maxX) / 2) * zoom, y + h / 2 + (s[1] - (minY + maxY) / 2) * zoom]; };
  }

  // ——— Il cielo in apertura, che scorre piano ———
  function horizon(data) {
    var canvas = document.querySelector('canvas.horizon');
    var caption = document.querySelector('.hero-caption');
    if (!canvas) return;
    var here = place(), now = new Date(), live = now.getHours() >= 19 || now.getHours() < 5;
    var when = live ? now : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 22);
    var jd = julian(when), lst = sidereal(jd, here.lon), month = moonAt(jd);
    // Si guarda verso la figura più riconoscibile che c'è adesso, abbastanza alta.
    var view = { az: here.lat >= 0 ? 180 : 0, alt: 28 }, showpiece = null;
    ['Orion', 'Taurus', 'Gemini', 'Leo', 'Scorpius', 'Cygnus', 'Lyra', 'Cassiopeia'].some(function (wanted) {
      return data.names.some(function (n) {
        if (n[3] !== wanted) return false;
        var a = altAz(n[0], n[1], lst, here.lat);
        if (a[0] < 18 || a[0] > 68) return false;
        view = { az: a[1], alt: Math.max(18, Math.min(42, a[0] - 8)) };
        showpiece = n[it ? 2 : 3];
        return true;
      });
    });
    var facing = it ? ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest']
                    : ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
    var side = facing[Math.round(view.az / 45) % 8];
    caption.textContent = (live ? (it ? 'Il cielo sopra di te adesso' : 'The sky above you right now') : (it ? 'Il cielo sopra di te stasera alle 22' : 'The sky above you tonight at 10 pm')) +
      (showpiece ? (it ? ', verso ' + side + ' dove c\'è ' + showpiece : ', facing ' + side + ' where ' + showpiece + ' is') : '') +
      (it ? '. Luogo stimato dal fuso orario.' : '. Place estimated from your time zone.');
    var sky = data.stars.map(function (s) { return [s, altAz(s[0], s[1], lst, here.lat)]; });
    var center = view.az, drift = 0, keep = null;
    window.addEventListener('resize', function () { keep = null; });

    function draw(time) {
      var f = fit(canvas), ctx = f.ctx, width = f.width, height = f.height;
      if (!still()) drift = 6 * Math.sin(time / 16000);
      var az0 = center + drift;
      var narrow = width < 700;
      var focus = (width / 2) / (2 * Math.tan((narrow ? 80 : 118) * RAD / 4));
      var cx = width * (narrow ? .5 : .62), ground = height * (narrow ? .84 : .62);
      var a0 = view.alt * RAD, cy = ground - 2 * Math.tan(a0 / 2) * focus;
      function project(altaz) {
        var alt = altaz[0] * RAD, da = (altaz[1] - az0) * RAD;
        var c = Math.sin(a0) * Math.sin(alt) + Math.cos(a0) * Math.cos(alt) * Math.cos(da);
        if (c < -.2) return null;
        var k = 2 / (1 + c);
        return [cx + focus * k * Math.cos(alt) * Math.sin(da), cy - focus * k * (Math.cos(a0) * Math.sin(alt) - Math.sin(a0) * Math.cos(alt) * Math.cos(da))];
      }
      function equatorial(p) { return project(altAz(p[0], p[1], lst, here.lat)); }

      milkyWay(ctx, equatorial, focus * RAD * 1.4);
      ctx.strokeStyle = 'rgba(190,196,255,.22)';
      ctx.lineWidth = 1;
      data.lines.forEach(function (line) {
        ctx.beginPath();
        var previous = null;
        line.forEach(function (point) {
          var p = equatorial(point);
          if (p && previous && Math.abs(p[0] - previous[0]) < width / 2) ctx.lineTo(p[0], p[1]); else if (p) ctx.moveTo(p[0], p[1]);
          previous = p;
        });
        ctx.stroke();
      });
      sky.forEach(function (item) {
        var p = project(item[1]);
        if (p && p[0] > -8 && p[0] < width + 8 && p[1] > -8 && p[1] < height) dot(ctx, p[0], p[1], item[0][2], item[0][3], narrow ? .85 : 1);
      });

      var label = labeler(ctx);
      // Nessun nome sotto il titolo e i pulsanti.
      if (!keep) {
        var sheet = canvas.getBoundingClientRect(), words = document.querySelector('.hero-text').getBoundingClientRect();
        keep = [words.left - sheet.left - 12, words.top - sheet.top - 12, words.right - sheet.left + 12, words.bottom - sheet.top + 12];
      }
      label.keepBox(keep);
      ctx.textAlign = 'center';
      ctx.font = '500 12px ' + SANS;
      ctx.fillStyle = 'rgba(240,240,255,.85)';
      Object.keys(data.bright).forEach(function (i) {
        var item = sky[i], p = project(item[1]);
        if (item[1][0] > 6 && p && p[0] > 30 && p[0] < width - 30 && p[1] > 30 && p[1] < ground) label(data.bright[i], p[0], p[1] - 12);
      });
      ctx.font = '15px ' + SERIF;
      ctx.fillStyle = 'rgba(188,190,240,.8)';
      data.names.forEach(function (n) {
        var a = altAz(n[0], n[1], lst, here.lat), p = project(a);
        if (a[0] > 10 && p && p[0] > 50 && p[0] < width - 50 && p[1] > 30 && p[1] < ground - 20) label(n[it ? 2 : 3], p[0], p[1]);
      });

      var m = altAz(month.ra, month.dec, lst, here.lat), mp = m[0] > 0 && project(m);
      if (mp) {
        glow(ctx, mp[0], mp[1], 46, '255,244,214', .25 * month.lit + .08);
        ctx.globalAlpha = .18; disc(ctx, mp[0], mp[1], 9, '#f6efdc'); ctx.globalAlpha = 1;
        var turn = month.waxing ? 1 : -1;
        ctx.fillStyle = '#f6efdc';
        ctx.beginPath();
        ctx.arc(mp[0], mp[1], 9, -Math.PI / 2, Math.PI / 2, turn < 0);
        ctx.ellipse(mp[0], mp[1], 9 * Math.abs(1 - 2 * month.lit), 9, 0, Math.PI / 2, -Math.PI / 2, (month.lit < .5) === (turn > 0));
        ctx.fill();
      }

      // La terra: l'orizzonte vero, con colline e abeti disegnati.
      function ridge(az, lift, seed) { return lift + 1.5 * Math.sin(az * .061 + seed) + .9 * Math.sin(az * .17 + seed * 3) + .4 * Math.sin(az * .53 + seed * 7); }
      function land(lift, seed, color, trees) {
        ctx.fillStyle = color;
        ctx.beginPath();
        var first = true, last = null;
        for (var az = center - 140; az <= center + 140; az += 1.5) {
          var p = project([ridge(az, lift, seed), az]);
          if (!p) continue;
          if (first) { ctx.moveTo(p[0], height); first = false; }
          ctx.lineTo(p[0], p[1]);
          last = p;
        }
        if (!last) return;
        ctx.lineTo(last[0], height);
        ctx.closePath();
        ctx.fill();
        if (!trees) return;
        for (var t = Math.floor((center - 100) / 2.3) * 2.3; t <= center + 100; t += 2.3) {
          var chance = Math.abs(Math.sin(t * 12.9898) * 43758.5453) % 1;
          if (chance < .55 || Math.sin(t * .09) < .1) continue;
          var q = project([ridge(t, lift, seed) - .2, t]);
          if (!q) continue;
          var tall = (10 + chance * 16) * (narrow ? .75 : 1);
          ctx.beginPath(); ctx.moveTo(q[0] - tall * .28, q[1] + 2); ctx.lineTo(q[0], q[1] - tall); ctx.lineTo(q[0] + tall * .28, q[1] + 2); ctx.fill();
        }
      }
      var haze = ctx.createLinearGradient(0, ground - 140, 0, ground);
      haze.addColorStop(0, 'rgba(120,110,220,0)');
      haze.addColorStop(1, 'rgba(120,110,220,.22)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, ground - 140, width, 160);
      land(1.8, 1.3, '#19153f', false);
      land(-.4, 4.1, '#0b0a1f', true);
    }
    animate(canvas, draw, 45);
  }

  // ——— Dal ricordo alla costellazione: la figura segue i cinque passi ———
  function journey(data) {
    var canvas = document.querySelector('canvas.journey');
    var steps = document.querySelectorAll('.step');
    if (!canvas) return;
    var figure = data.figures[0], stage = 0, since = performance.now();
    var LENGTH = [6000, 5200, 5600, 7600, 8000];
    function choose(n) {
      steps.forEach(function (s, i) { s.classList.toggle('now', i === n); });
      if (n === stage) return;
      stage = n;
      since = performance.now();
      redraw();
    }
    // Il passo attivo è l'ultimo che ha superato la linea di lettura.
    var pending = false;
    function follow() {
      pending = false;
      var narrow = window.matchMedia('(max-width: 900px)').matches, height = window.innerHeight, current = 0;
      // Sul telefono la figura occupa la parte alta: si legge nello spazio che resta sotto.
      var bottom = Math.max(0, document.querySelector('.story-figure').getBoundingClientRect().bottom);
      var line = narrow ? bottom + (height - bottom) * .6 : height * .55;
      steps.forEach(function (s, i) { if (s.getBoundingClientRect().top + (narrow ? 0 : s.offsetHeight * .3) < line) current = i; });
      choose(current);
    }
    window.addEventListener('scroll', function () { if (!pending) { pending = true; requestAnimationFrame(follow); } }, { passive: true });
    window.addEventListener('resize', follow);
    follow();

    function draw(now) {
      var f = fit(canvas), ctx = f.ctx, w = f.width, h = f.height;
      var age = still() ? LENGTH[stage] - 1 : Math.max(0, now - since) % LENGTH[stage];
      var at = placer(figure, w * .14, h * .17, w * .72, h * .44);
      var points = figure.stars.map(at);
      var size = Math.min(w, h), r = Math.max(12, size * .046);
      // Le foto finali non si toccano: al massimo mezza distanza tra le due stelle più vicine.
      var apart = Infinity;
      points.forEach(function (a, i) { points.forEach(function (b, j) { if (j > i) apart = Math.min(apart, Math.hypot(a[0] - b[0], a[1] - b[1])); }); });
      var photoR = Math.min(r * 1.55, apart * .47);
      var low = h * .8, wide = Math.min(300, w * .78);

      figure.field.forEach(function (s) { var p = at(s); if (p[0] > 0 && p[0] < w && p[1] > h * .14 && p[1] < h * .66) disc(ctx, p[0], p[1], Math.max(.7, (6.8 - s[2]) * .4), 'rgba(225,228,255,.4)'); });

      // Quante stelle sono accese in questo momento (l'ultima può essere a metà strada).
      var lit = [0, 0, 0, 1, 5][stage], grow = 1;
      if (stage === 2) lit = age > 1400 ? 1 : 0;
      if (stage === 3) {
        lit = 1 + Math.min(3, Math.floor(Math.max(0, age - 500) / 850));
        grow = age > 3050 ? 1 : ease(((age - 500) % 850) / 600);
      }

      figure.links.forEach(function (link) {
        var a = Math.min(link[0], link[1]), b = Math.max(link[0], link[1]);
        thread(ctx, points[a], points[b], 'rgba(255,255,255,.18)', 'rgba(255,255,255,.18)', 1, 1.2);
        if (b < lit) thread(ctx, points[a], points[b], COLORS[MEMORIES[a][0]], COLORS[MEMORIES[b][0]], b === lit - 1 ? grow : 1, 2);
      });

      points.forEach(function (p, i) {
        if (stage === 4) {
          var k = ease((age - 300 - i * 260) / 700);
          if (k < 1) emotionStar(ctx, p[0], p[1], r * (1 - k), MEMORIES[i][0], 1 - k);
          if (k > 0) {
            glow(ctx, p[0], p[1], photoR * 2.6, rgb(COLORS[MEMORIES[i][0]]), .35 * k);
            roundPhoto(ctx, MEMORIES[i][1], p[0], p[1], photoR * k, COLORS[MEMORIES[i][0]]);
          }
        } else if (i < lit) {
          var born = i === lit - 1 ? grow : 1;
          emotionStar(ctx, p[0], p[1], r * (.45 + .55 * born), MEMORIES[i][0], born);
        } else if (stage === 3 && i === 4 && age > 4250) {
          pieces(ctx, p, r * 1.15, ease((age - 4250) / 500));
        } else {
          emotionStar(ctx, p[0], p[1], r * .72, null);
          if (i === lit) {
            ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(p[0], p[1], r * 1.25 + (still() ? 0 : 3 * Math.sin(now / 420)), 0, Math.PI * 2); ctx.stroke();
          }
        }
      });

      var count = stage === 4 ? 5 : lit;
      text(ctx, WORDS.figure, w / 2, h * .07, Math.round(Math.max(20, size * .05)), '#f1efff', SERIF, 600);
      text(ctx, count + WORDS.of + '5' + WORDS.stars, w / 2, h * .07 + Math.max(20, size * .045), 13, '#aeabd2');

      if (stage === 0) {
        var y = low, left = w / 2 - wide / 2;
        card(ctx, w / 2, y, wide, 76);
        roundPhoto(ctx, 'sea', left + 40, y, 24, 'rgba(255,255,255,.55)');
        text(ctx, WORDS.album, left + 78, y - 3, 17, '#f1efff', SERIF, 600, 'left');
        text(ctx, WORDS.figure + ', 5' + WORDS.stars, left + 78, y + 19, 13, '#aeabd2', SANS, 400, 'left');
      }

      if (stage === 1) {
        var enter = ease(age / 700), photo = Math.min(size * .3, h * .24);
        print(ctx, MEMORIES[0][1], w / 2, mix(h * 1.15, h * .69, enter), photo, photo * .75, -.04);
        var row = ease((age - 700) / 500), gap = Math.min(56, w * .112), picked = ease((age - 2000) / 450);
        ctx.globalAlpha = row;
        text(ctx, WORDS.feel, w / 2, h * .845, 14, '#f1efff', SERIF, 600);
        EMOTIONS.forEach(function (emotion, i) {
          var x = w / 2 + (i - 3.5) * gap, chosen = emotion === 'calm';
          ctx.globalAlpha = row * (chosen ? 1 : 1 - .6 * picked);
          emotionStar(ctx, x, h * .91, (chosen ? 1 + .35 * picked : 1) * Math.min(13, gap * .3), emotion, chosen ? picked : 0);
        });
        ctx.globalAlpha = picked;
        text(ctx, WORDS.calm, w / 2 + (3 - 3.5) * gap, h * .972, 12, '#aeabd2');
        ctx.globalAlpha = 1;
      }

      if (stage === 2) {
        var fly = ease((age - 300) / 1100), target = points[0];
        if (fly < 1) {
          var fx = mix(w / 2, target[0], fly), fy = mix(h * .74, target[1], fly) - Math.sin(Math.PI * fly) * h * .1;
          var s = mix(size * .3, r, fly);
          glow(ctx, fx, fy, s, rgb(COLORS.calm), .3 * fly);
          print(ctx, MEMORIES[0][1], fx, fy, s, s * .75, mix(-.04, .5, fly));
        }
        var burst = (age - 1400) / 1000;
        if (burst > 0 && burst < 1) {
          ctx.strokeStyle = 'rgba(' + rgb(COLORS.calm) + ',' + (1 - burst) + ')'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(target[0], target[1], r + burst * r * 4, 0, Math.PI * 2); ctx.stroke();
        }
        var told = ease((age - 1900) / 600);
        ctx.globalAlpha = told;
        card(ctx, w / 2, low + 16 * (1 - told), wide, 72);
        text(ctx, figure.stars[0][4], w / 2, low - 5 + 16 * (1 - told), 19, '#f1efff', SERIF, 600);
        text(ctx, figure.stars[0][5] + WORDS.ly + ', ' + WORDS.calm.toLowerCase(), w / 2, low + 19 + 16 * (1 - told), 13, '#aeabd2');
        ctx.globalAlpha = 1;
      }

      if (stage === 3 || stage === 4) {
        var opened = stage === 4 ? 3 : count >= 3 ? 2 : 1;
        ['I', 'II', 'III'].forEach(function (mark, i) {
          var mx = w / 2 + (i - 1) * 46, my = h * .7, on = i < opened;
          disc(ctx, mx, my, 16, on ? '#f1efff' : 'rgba(255,255,255,.07)');
          text(ctx, mark, mx, my + 4.5, 13, on ? '#0b0a1f' : '#aeabd2', SERIF, 600);
        });
        wrap(ctx, figure.chapters[it ? 'it' : 'en'][opened - 1], w / 2, h * .785, Math.min(380, w * .86), 14, '#c9c7ea');
      }

      if (stage === 3 && age > 3300) {
        var travel = ease((age - 3300) / 950), goal = points[4];
        if (travel < 1) {
          var cx = mix(w * 1.05, goal[0], travel), cy = mix(h * .04, goal[1], travel);
          var tail = ctx.createLinearGradient(cx, cy, cx + 90, cy - 34);
          tail.addColorStop(0, 'rgba(255,244,214,.95)'); tail.addColorStop(1, 'rgba(255,244,214,0)');
          ctx.strokeStyle = tail; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 90, cy - 34); ctx.stroke();
          glow(ctx, cx, cy, 16, '255,244,214', .9);
        } else {
          ctx.globalAlpha = ease((age - 4600) / 500);
          text(ctx, WORDS.meteor, w / 2, h * .645, 13, '#f1efff', SANS, 600);
          ctx.globalAlpha = 1;
        }
      }

      if (stage === 4) {
        var end = ease((age - 2200) / 700);
        ctx.globalAlpha = end;
        text(ctx, WORDS.done, w / 2, h * .915, 18, '#f1efff', SERIF, 600);
        text(ctx, WORDS.milky, w / 2, h * .96, 13, '#aeabd2');
        ctx.globalAlpha = 1;
      }
    }

    // La stella a pezzi nata dalla meteora: due foto dentro, una che manca.
    function pieces(ctx, p, r, grow) {
      [COLORS.joy, COLORS.love, null].forEach(function (color, i) {
        var from = -Math.PI / 2 + i * Math.PI * 2 / 3, to = from + Math.PI * 2 / 3, mid = (from + to) / 2;
        ctx.save();
        ctx.translate(Math.cos(mid) * 2.5, Math.sin(mid) * 2.5);
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.arc(p[0], p[1], r * 2, from, to); ctx.closePath(); ctx.clip();
        starPath(ctx, p[0], p[1], r * (.7 + .3 * grow), 'joy');
        ctx.lineJoin = 'round'; ctx.lineWidth = r * .24;
        if (color) { ctx.strokeStyle = ctx.fillStyle = color; ctx.stroke(); ctx.fill(); }
        else { ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(235,236,255,.8)'; ctx.stroke(); }
        ctx.restore();
      });
    }

    function card(ctx, cx, cy, w, h) {
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.strokeStyle = 'rgba(255,255,255,.14)';
      ctx.lineWidth = 1;
      box(ctx, cx - w / 2, cy - h / 2, w, h, 18);
      ctx.fill(); ctx.stroke();
    }

    function wrap(ctx, value, x, y, width, size, color) {
      ctx.font = size + 'px ' + SERIF;
      var line = '', lines = [];
      value.split(' ').forEach(function (word) {
        if (line && ctx.measureText(line + ' ' + word).width > width) { lines.push(line); line = word; } else line = line ? line + ' ' + word : word;
      });
      lines.push(line);
      lines.forEach(function (l, i) { text(ctx, l, x, y + i * size * 1.45, size, color, SERIF); });
    }

    animate(canvas, draw, 0, function () { since = performance.now(); });
  }

  // ——— La mappa del cielo sul telefono, coi ricordi sulle loro stelle ———
  function phone(data) {
    var canvas = document.querySelector('canvas.map');
    if (!canvas) return;
    var figure = data.figures[0], since = 0;

    function draw(now) {
      var f = fit(canvas), ctx = f.ctx, w = f.width, h = f.height;
      var age = still() ? 4000 : Math.max(0, now - since) % 9000;
      var clock = still() ? 0 : now;
      var ra0 = (308 + 3 * Math.sin(clock / 9000)) * RAD, dec0 = (13 + 2 * Math.cos(clock / 11000)) * RAD;
      var focus = (w / 2) / (2 * Math.tan(28 * RAD / 4));
      function project(p) {
        var da = p[0] * RAD - ra0, dec = p[1] * RAD;
        var c = Math.sin(dec0) * Math.sin(dec) + Math.cos(dec0) * Math.cos(dec) * Math.cos(da);
        if (c < .2) return null;
        var k = 2 / (1 + c);
        return [w / 2 - focus * k * Math.cos(dec) * Math.sin(da), h * .43 - focus * k * (Math.cos(dec0) * Math.sin(dec) - Math.sin(dec0) * Math.cos(dec) * Math.cos(da))];
      }
      var night = ctx.createLinearGradient(0, 0, 0, h);
      night.addColorStop(0, '#07061a'); night.addColorStop(1, '#1b1746');
      ctx.fillStyle = night; ctx.fillRect(0, 0, w, h);
      milkyWay(ctx, project, focus * RAD);
      ctx.strokeStyle = 'rgba(196,200,255,.2)'; ctx.lineWidth = 1;
      data.lines.forEach(function (line) {
        ctx.beginPath();
        var down = false;
        line.forEach(function (point) {
          var p = project(point);
          if (p && down) ctx.lineTo(p[0], p[1]); else if (p) ctx.moveTo(p[0], p[1]);
          down = !!p;
        });
        ctx.stroke();
      });
      data.stars.forEach(function (s) { var p = project(s); if (p && p[0] > 0 && p[0] < w && p[1] > 0 && p[1] < h) dot(ctx, p[0], p[1], s[2], s[3], .8); });
      ctx.font = '13px ' + SERIF; ctx.fillStyle = 'rgba(188,190,240,.75)'; ctx.textAlign = 'center';
      var label = labeler(ctx);
      data.names.forEach(function (n) {
        var p = project(n);
        if (n[3] !== 'Delphinus' && p && p[0] > 40 && p[0] < w - 40 && p[1] > 90 && p[1] < h - 90) label(n[it ? 2 : 3], p[0], p[1]);
      });

      var stars = figure.sky.map(project);
      figure.links.forEach(function (l) { if (stars[l[0]] && stars[l[1]]) thread(ctx, stars[l[0]], stars[l[1]], COLORS[MEMORIES[l[0]][0]], COLORS[MEMORIES[l[1]][0]], 1, 1.6); });
      stars.forEach(function (p, i) { if (p) emotionStar(ctx, p[0], p[1], w * .032, MEMORIES[i][0], .8); });

      // Un tocco su una stella apre il ricordo.
      var tapped = stars[0], tap = (age - 2000) / 700;
      if (tapped && tap > 0 && tap < 1) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - tap) + ')'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(tapped[0], tapped[1], 6 + tap * 28, 0, Math.PI * 2); ctx.stroke();
      }
      var shown = ease((age - 2500) / 550) * (1 - ease((age - 7600) / 500));
      if (shown > 0) {
        var top = h - 66 - shown * 92;
        ctx.globalAlpha = shown;
        ctx.fillStyle = 'rgba(34,31,70,.96)';
        box(ctx, 12, top, w - 24, 82, 22); ctx.fill();
        ctx.save(); box(ctx, 22, top + 10, 62, 62, 14); ctx.clip(); scene(ctx, 'sea', 22, top + 10, 62, 62); ctx.restore();
        text(ctx, figure.stars[0][4], 98, top + 34, 17, '#fff', SERIF, 600, 'left');
        text(ctx, WORDS.when, 98, top + 56, 12.5, '#bdbbe0', SANS, 400, 'left');
        emotionStar(ctx, w - 40, top + 41, 11, 'calm', 0);
        ctx.globalAlpha = 1;
      }

      // I comandi, come nell'app: X in alto, titolo, barra in basso.
      text(ctx, WORDS.figure, w / 2, 52, 16, '#fff', SERIF, 600);
      disc(ctx, 30, 46, 17, 'rgba(255,255,255,.13)');
      disc(ctx, w - 30, 46, 17, 'rgba(255,255,255,.13)');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(25, 41); ctx.lineTo(35, 51); ctx.moveTo(35, 41); ctx.lineTo(25, 51); ctx.stroke();
      [-4, 0, 4].forEach(function (d) { ctx.beginPath(); ctx.moveTo(w - 37, 46 + d); ctx.lineTo(w - 23, 46 + d); ctx.stroke(); });
      ctx.fillStyle = 'rgba(255,255,255,.13)';
      box(ctx, 14, h - 52, w * .44, 36, 18); ctx.fill();
      var right = w - 14 - w * .4;
      box(ctx, right, h - 52, w * .4, 36, 18); ctx.fill();
      text(ctx, WORDS.memories, 14 + w * .22, h - 29, 13, '#fff', SANS, 600);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
      disc(ctx, right + w * .07, h - 34, 5, '#fff');
      ctx.beginPath(); ctx.arc(right + w * .19, h - 35.5, 5.5, 0, Math.PI * 2); ctx.moveTo(right + w * .19 + 4, h - 31.5); ctx.lineTo(right + w * .19 + 8.5, h - 27); ctx.stroke();
      ctx.beginPath(); ctx.arc(right + w * .32, h - 34, 7, 0, Math.PI * 2); ctx.moveTo(right + w * .32, h - 38); ctx.lineTo(right + w * .32, h - 34); ctx.lineTo(right + w * .32 + 3, h - 32); ctx.stroke();
    }
    animate(canvas, draw, 33, function () { since = performance.now(); });
  }

  // ——— La Luna coi ricordi appuntati nei loro posti ———
  function moon() {
    var canvas = document.querySelector('canvas.luna');
    if (!canvas) return;
    var globe = null, image = new Image(), since = 0;
    var PINS = [[8.5, 31.4, WORDS.tranquil, 'sea', .86, -.86], [9.6, -20.1, WORDS.copernicus, 'cake', -.94, -.66], [-43.3, -11.2, 'Tycho', 'peak', -.86, .9]];
    image.onload = function () {
      var buffer = document.createElement('canvas');
      buffer.width = image.width; buffer.height = image.height;
      var b = buffer.getContext('2d');
      b.drawImage(image, 0, 0);
      var src = b.getImageData(0, 0, image.width, image.height).data;
      var size = 640, r = size / 2, out = document.createElement('canvas');
      out.width = out.height = size;
      var o = out.getContext('2d'), pixels = o.createImageData(size, size);
      // Luce di una Luna quasi piena, da destra: i posti dei ricordi si vedono tutti.
      var sx = Math.sin(50 * RAD), sz = Math.cos(50 * RAD);
      for (var y = 0; y < size; y++) {
        var ny = (r - y - .5) / r;
        for (var x = 0; x < size; x++) {
          var nx = (x + .5 - r) / r, d = nx * nx + ny * ny;
          if (d > 1) continue;
          var nz = Math.sqrt(1 - d);
          var u = Math.floor((.5 + Math.atan2(nx, nz) / (2 * Math.PI)) * image.width) % image.width;
          var v = Math.min(image.height - 1, Math.floor((.5 - Math.asin(ny) / Math.PI) * image.height));
          var light = .14 + 1.5 * Math.pow(Math.max(0, nx * sx + nz * sz), .7);
          var from = (v * image.width + u) * 4, to = (y * size + x) * 4;
          pixels.data[to] = Math.min(255, src[from] * light);
          pixels.data[to + 1] = Math.min(255, src[from + 1] * light);
          pixels.data[to + 2] = Math.min(255, src[from + 2] * light + 5);
          pixels.data[to + 3] = Math.min(255, (1 - Math.sqrt(d)) * r * 160);
        }
      }
      o.putImageData(pixels, 0, 0);
      globe = out;
      since = performance.now();
      redraw();
    };
    image.src = base + 'moon.jpg';

    function draw(now) {
      var f = fit(canvas), ctx = f.ctx, w = f.width;
      var R = w * .34, cx = w / 2, cy = f.height / 2;
      glow(ctx, cx, cy, R * 1.45, '190,196,255', .12);
      if (!globe) return;
      ctx.drawImage(globe, cx - R, cy - R, R * 2, R * 2);
      var age = still() ? 1e6 : now - since;
      PINS.forEach(function (pin, i) {
        var k = ease((age - 500 - i * 650) / 650);
        if (k <= 0) return;
        var lat = pin[0] * RAD, lon = pin[1] * RAD;
        var px = cx + R * Math.cos(lat) * Math.sin(lon), py = cy - R * Math.sin(lat);
        var bob = still() ? 0 : Math.sin(now / 1300 + i * 2) * 4;
        var tx = cx + R * pin[4], ty = cy + R * pin[5] + bob - 24 * (1 - k);
        var cw = w * .17, ch = cw * .76;
        ctx.globalAlpha = k;
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(mix(px, tx, .5), mix(py, ty, .5) - 20, tx, ty); ctx.stroke();
        var pulse = still() ? .5 : (now / 1600 + i * .33) % 1;
        ctx.strokeStyle = 'rgba(243,213,138,' + (1 - pulse) + ')';
        ctx.beginPath(); ctx.arc(px, py, 4 + pulse * 14, 0, Math.PI * 2); ctx.stroke();
        disc(ctx, px, py, 4, '#f3d58a');
        print(ctx, pin[3], tx, ty, cw, ch, (i - 1) * .05);
        var name = Math.max(12, w * .026);
        ctx.font = '600 ' + name + 'px ' + SERIF;
        var half = ctx.measureText(pin[2]).width / 2 + 4;
        text(ctx, pin[2], Math.max(half, Math.min(w - half, tx)), ty + (pin[5] < 0 ? -ch / 2 - 10 : ch / 2 + 19), name, '#f1efff', SERIF, 600);
        ctx.globalAlpha = 1;
      });
    }
    animate(canvas, draw, 33, function () { if (globe) since = performance.now(); });
  }

  // ——— Saturno coi ricordi in orbita, come al telescopio dell'app ———
  function saturn() {
    var canvas = document.querySelector('canvas.saturn');
    if (!canvas) return;
    var KINDS = ['cake', 'sea', 'peak'];

    function draw(now) {
      var f = fit(canvas), ctx = f.ctx, w = f.width, cx = w / 2, cy = f.height / 2;
      var R = w * .2, tilt = -.2, t = still() ? 4200 : now;
      var photo = w * .17, across = Math.min(R * 2.75, w / 2 - photo / 2 - 4), down = across * .36;
      var photos = KINDS.map(function (kind, i) {
        var angle = t / 7000 + i * Math.PI * 2 / 3, x = Math.cos(angle) * across, y = Math.sin(angle) * down;
        return { kind: kind, depth: Math.sin(angle), x: cx + x * Math.cos(tilt) - y * Math.sin(tilt), y: cy + x * Math.sin(tilt) + y * Math.cos(tilt) };
      });
      // Quelle dietro si disegnano prima del pianeta, così ne restano coperte.
      function orbit(front) {
        photos.forEach(function (p) {
          if ((p.depth > 0) !== front) return;
          var size = photo * (.8 + .2 * (p.depth + 1) / 2);
          ctx.globalAlpha = .7 + .3 * (p.depth + 1) / 2;
          print(ctx, p.kind, p.x, p.y, size, size * .76, (p.depth - .2) * .08);
          ctx.globalAlpha = 1;
        });
      }
      function rings(front) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        for (var r = 1.3; r <= 2.3; r += .035) {
          // La divisione di Cassini: un vuoto scuro tra i due anelli grandi.
          if (r > 1.93 && r < 2.03) continue;
          ctx.strokeStyle = 'rgba(228,208,170,' + (.22 + .3 * Math.abs(Math.sin(r * 23))) + ')';
          ctx.lineWidth = R * .03;
          ctx.beginPath();
          ctx.ellipse(0, 0, R * r, R * r * .34, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      glow(ctx, cx, cy, R * 2.2, '214,190,150', .12);
      orbit(false);
      rings(false);
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ['#cdb489', '#e6d2a6', '#c9a877', '#efdfb8', '#d8bd8d', '#f2e4c0', '#cfae7c', '#e4cd9d', '#b99a70'].forEach(function (color, i) {
        ctx.fillStyle = color;
        ctx.fillRect(-R * 1.3, -R * 1.3 + i * R * .29, R * 2.6, R * .31);
      });
      // La luce arriva da destra: il lato opposto resta in ombra.
      var shade = ctx.createRadialGradient(R * .45, -R * .35, R * .2, 0, 0, R * 1.35);
      shade.addColorStop(0, 'rgba(10,8,25,0)');
      shade.addColorStop(1, 'rgba(10,8,25,.82)');
      ctx.fillStyle = shade;
      ctx.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
      ctx.restore();
      rings(true);
      orbit(true);
    }
    animate(canvas, draw, 33);
  }

  // ——— Le due grandezze di figura: piccola gratis, grande con Stellare ———
  function sizes(data) {
    document.querySelectorAll('canvas.size').forEach(function (canvas) {
      var figure = data.figures[Number(canvas.dataset.figure)];
      animate(canvas, function () {
        var f = fit(canvas), ctx = f.ctx;
        var at = placer(figure, f.width * .08, f.height * .08, f.width * .84, f.height * .84);
        var points = figure.stars.map(at), big = figure.stars.length > 12;
        figure.links.forEach(function (l) { thread(ctx, points[l[0]], points[l[1]], 'rgba(255,255,255,.45)', 'rgba(255,255,255,.45)', 1, 1.2); });
        points.forEach(function (p, i) { emotionStar(ctx, p[0], p[1], Math.min(big ? 6.5 : 11, f.width * (big ? .022 : .04)), EMOTIONS[(i * 3) % EMOTIONS.length], .7); });
      }, 1e9);
    });
  }

  // ——— Sei foto in orbita attorno alla lettera ———
  function letter() {
    var canvas = document.querySelector('canvas.letter');
    if (!canvas) return;
    var KINDS = ['sea', 'cake', 'field', 'peak', 'night', 'sea'], since = 0;

    function draw(now) {
      var f = fit(canvas), ctx = f.ctx, w = f.width, h = f.height;
      var t = still() ? 0 : now;
      var age = still() ? 5000 : Math.max(0, now - since) % 10000;
      var cx = w / 2, cy = h * .56, rx = w * .39, ry = h * .3;
      var cards = KINDS.map(function (kind, i) {
        var angle = t / 9000 + i * Math.PI / 3;
        return { kind: kind, x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry, depth: Math.sin(angle), tilt: Math.cos(angle) * .12 };
      }).sort(function (a, b) { return a.depth - b.depth; });
      function photos(front) {
        cards.forEach(function (c) {
          if ((c.depth > 0) !== front) return;
          var s = w * .15 * (.82 + .24 * (c.depth + 1) / 2);
          ctx.globalAlpha = .7 + .3 * (c.depth + 1) / 2;
          print(ctx, c.kind, c.x, c.y, s, s * .78, c.tilt);
          ctx.globalAlpha = 1;
        });
      }
      ctx.strokeStyle = 'rgba(200,202,255,.16)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      photos(false);
      var open = ease((age - 1200) / 900) * (1 - ease((age - 8800) / 700));
      var ew = w * .34, eh = ew * .64, top = cy - eh / 2;
      ctx.fillStyle = '#d9d4f4'; box(ctx, cx - ew / 2, top, ew, eh, 10); ctx.fill();
      if (open > 0) {
        var sheet = top + 6 - open * eh * .95;
        ctx.fillStyle = '#fbf8ef'; box(ctx, cx - ew * .43, sheet, ew * .86, eh * 1.05, 8); ctx.fill();
        for (var i = 0; i < 4; i++) {
          var length = [.66, .7, .58, .4][i] * ew * ease((age - 1900 - i * 420) / 500);
          if (length > 1) { ctx.fillStyle = '#6d668f'; box(ctx, cx - ew * .35, sheet + 16 + i * eh * .14, length, 3.5, 2); ctx.fill(); }
        }
        ctx.globalAlpha = ease((age - 3900) / 500);
        text(ctx, WORDS.from, cx + ew * .34, sheet + 16 + 4.4 * eh * .14, Math.max(12, ew * .08), '#4a4374', SERIF, 600, 'right');
        ctx.globalAlpha = 1;
      }
      // La tasca davanti e il sigillo di ceralacca.
      ctx.fillStyle = '#c3bce8';
      ctx.beginPath(); ctx.moveTo(cx - ew / 2, top + 4); ctx.lineTo(cx, top + eh * .62); ctx.lineTo(cx + ew / 2, top + 4);
      ctx.lineTo(cx + ew / 2, top + eh - 8); ctx.quadraticCurveTo(cx + ew / 2, top + eh, cx + ew / 2 - 8, top + eh);
      ctx.lineTo(cx - ew / 2 + 8, top + eh); ctx.quadraticCurveTo(cx - ew / 2, top + eh, cx - ew / 2, top + eh - 8); ctx.closePath(); ctx.fill();
      disc(ctx, cx, top + eh * .62, ew * .085, '#a5375d');
      starPath(ctx, cx, top + eh * .62, ew * .048, 'joy'); ctx.fillStyle = '#ffd9a8'; ctx.fill();
      photos(true);
    }
    animate(canvas, draw, 33, function () { since = performance.now(); });
  }

  moon();
  saturn();
  letter();
  fetch(base + 'sky-data.json?v=3').then(function (r) { return r.json(); }).then(function (data) {
    horizon(data);
    journey(data);
    phone(data);
    sizes(data);
  }).catch(function () {
    document.body.classList.add('no-sky');
  });
})();
