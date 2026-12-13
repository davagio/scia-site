// Home del sito di Scia: il cielo vero (orizzonte, carta di una data, Luna) e la prova delle stelle.
// Tutto calcolato nel browser dai dati in sky-data.json (HYG, CC BY-SA 4.0; d3-celestial, BSD-3). Niente dati inviati.
(function () {
  var it = document.documentElement.lang === 'it';
  var base = it ? '../' : '';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var RAD = Math.PI / 180;
  var COLORS = { joy: '#FFD23F', love: '#FF6B9D', energy: '#FF8A3D', calm: '#4FD1C5', adventure: '#5AC8FA', melancholy: '#8E9BFF', mystery: '#B07CFF', wonder: '#FFE9A8' };
  // Punte e affilatura delle stelline-emozione, come nell'app.
  var SHAPES = { joy: [5, .5], love: [5, .7], energy: [4, .36], calm: [6, .7], adventure: [3, .4], melancholy: [4, .52], mystery: [8, .42], wonder: [6, .38] };
  var SERIF = 'ui-serif, "New York", Georgia, serif';
  var SANS = '-apple-system, BlinkMacSystemFont, system-ui, sans-serif';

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

  // Da coordinate celesti ad altezza e azimut (da nord verso est).
  function altAz(ra, dec, lst, lat) {
    var h = (lst - ra) * RAD, d = dec * RAD, p = lat * RAD;
    var alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(h));
    var az = Math.atan2(-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(h) * Math.sin(p));
    return [alt / RAD, (az / RAD + 360) % 360];
  }

  // Luna e Sole a bassa precisione (errore di circa un grado): bastano per posizione e fase.
  function moon(jd) {
    var d = jd - 2451545;
    var L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD;
    var lambda = (L + 6.289 * Math.sin(M)) * RAD, beta = 5.128 * Math.sin(F) * RAD, e = 23.439 * RAD;
    var g = (357.529 + 0.98560028 * d) * RAD;
    var sun = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
    var ra = Math.atan2(Math.sin(lambda) * Math.cos(e) - Math.tan(beta) * Math.sin(e), Math.cos(lambda));
    var dec = Math.asin(Math.sin(beta) * Math.cos(e) + Math.cos(beta) * Math.sin(e) * Math.sin(lambda));
    var elongation = Math.acos(Math.cos(beta) * Math.cos(lambda - sun));
    var waxing = Math.sin(lambda - sun) > 0;
    return { ra: ra / RAD, dec: dec / RAD, lit: (1 - Math.cos(elongation)) / 2, phase: Math.PI - elongation, waxing: waxing };
  }

  function phaseName(m) {
    if (m.lit < .03) return it ? 'Luna nuova' : 'New Moon';
    if (m.lit > .97) return it ? 'Luna piena' : 'Full Moon';
    if (m.lit > .45 && m.lit < .55) return m.waxing ? (it ? 'Primo quarto' : 'First quarter') : (it ? 'Ultimo quarto' : 'Last quarter');
    var side = m.waxing ? (it ? 'crescente' : 'waxing') : (it ? 'calante' : 'waning');
    var percent = Math.round(m.lit * 100);
    return it ? 'Luna ' + side + ', illuminata al ' + percent + '%' : side.charAt(0).toUpperCase() + side.slice(1) + ' Moon, ' + percent + '% lit';
  }

  // Punto del piano galattico in coordinate celesti: dà forma alla Via Lattea.
  function galactic(l, b) {
    var pole = 27.12825 * RAD, ncp = (122.93192 - l) * RAD, lat = b * RAD;
    var dec = Math.asin(Math.sin(pole) * Math.sin(lat) + Math.cos(pole) * Math.cos(lat) * Math.cos(ncp));
    var ra = 192.85948 + Math.atan2(Math.cos(lat) * Math.sin(ncp), Math.cos(pole) * Math.sin(lat) - Math.sin(pole) * Math.cos(lat) * Math.cos(ncp)) / RAD;
    return [(ra + 360) % 360, dec / RAD];
  }

  function glow(ctx, x, y, radius, rgb, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function milkyWay(ctx, project, size) {
    for (var l = 0; l < 360; l += 3) {
      var core = .5 + .5 * Math.cos(l * RAD);
      var wobble = Math.sin(l * .11) * 2.5;
      var p = project(galactic(l, wobble));
      if (p) glow(ctx, p[0], p[1], size * (7 + 7 * core), '168,170,255', .04 + .05 * core);
    }
  }

  function dot(ctx, x, y, mag, bv, scale) {
    var r = Math.max(.55, (6 - mag) * .48) * scale;
    ctx.fillStyle = starColor(bv);
    if (mag < 2.4) glow(ctx, x, y, r * 6, '214,220,255', .3);
    ctx.globalAlpha = Math.min(1, .5 + (5.5 - mag) * .2);
    ctx.fillStyle = starColor(bv);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Etichette senza sovrapporsi: la prima che arriva tiene il posto.
  function labeler(ctx) {
    var taken = [];
    function write(text, x, y) {
      var w = ctx.measureText(text).width, box = [x - w / 2 - 4, y - 10, x + w / 2 + 4, y + 6];
      for (var i = 0; i < taken.length; i++) {
        var o = taken[i];
        if (box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1]) return false;
      }
      taken.push(box);
      ctx.fillText(text, x, y);
      return true;
    }
    write.keep = function (x, y, r) { taken.push([x - r, y - r, x + r, y + r]); };
    write.keepBox = function (box) { taken.push(box); };
    return write;
  }

  // ——— Il cielo in apertura: guardando verso sud, con l'orizzonte e le colline ———
  function horizon(data) {
    var canvas = document.querySelector('canvas.horizon');
    var caption = document.querySelector('.hero-caption');
    if (!canvas) return;
    var here = place(), now = new Date(), live = now.getHours() >= 19 || now.getHours() < 5;
    var when = live ? now : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 22);
    var jd = julian(when), lst = sidereal(jd, here.lon), month = moon(jd);
    // Si parte guardando verso la figura più riconoscibile che c'è adesso, abbastanza alta.
    var view = { az: here.lat >= 0 ? 180 : 0, alt: 28 }, showpiece = null;
    [['Orion'], ['Taurus'], ['Gemini'], ['Leo'], ['Scorpius'], ['Cygnus'], ['Lyra'], ['Cassiopeia']].some(function (wanted) {
      return data.names.some(function (n) {
        if (n[3] !== wanted[0]) return false;
        var a = altAz(n[0], n[1], lst, here.lat);
        if (a[0] < 18 || a[0] > 68) return false;
        view = { az: a[1], alt: Math.max(18, Math.min(42, a[0] - 8)) };
        showpiece = n[it ? 2 : 3];
        return true;
      });
    });
    var intro = live ? (it ? 'Il cielo sopra di te, adesso.' : 'The sky above you, right now.')
                     : (it ? 'Il cielo sopra di te, stasera alle 22.' : 'The sky above you, tonight at 10 pm.');
    var facing = it ? ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest']
                    : ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
    var look = showpiece ? (it ? ' Stai guardando verso ' + facing[Math.round(view.az / 45) % 8] + ', dove c\'è ' + showpiece + '.'
                               : ' You are facing ' + facing[Math.round(view.az / 45) % 8] + ', where ' + showpiece + ' is.') : '';
    var note = intro + look + ' ' + (it ? 'Luogo stimato dal fuso orario: trascina per guardarti intorno.' : 'Place estimated from your time zone: drag to look around.');
    caption.textContent = note;
    var sky = data.stars.map(function (s) { return [s, altAz(s[0], s[1], lst, here.lat)]; });
    var focus = 1;

    function draw() {
      var f = fit(canvas), ctx = f.ctx, width = f.width, height = f.height;
      var narrow = width < 700;
      var field = (narrow ? 80 : 118) * RAD;
      focus = (width / 2) / (2 * Math.tan(field / 4));
      var cx = width * (narrow ? .5 : .62), ground = height * (narrow ? .84 : .62);
      var a0 = view.alt * RAD;
      var cy = ground - 2 * Math.tan(a0 / 2) * focus;

      function project(altaz) {
        var alt = altaz[0] * RAD, da = (altaz[1] - view.az) * RAD;
        var c = Math.sin(a0) * Math.sin(alt) + Math.cos(a0) * Math.cos(alt) * Math.cos(da);
        if (c < -.2) return null;
        var k = 2 / (1 + c);
        return [cx + focus * k * Math.cos(alt) * Math.sin(da),
                cy - focus * k * (Math.cos(a0) * Math.sin(alt) - Math.sin(a0) * Math.cos(alt) * Math.cos(da))];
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
          if (p && previous && Math.abs(p[0] - previous[0]) < width / 2) ctx.lineTo(p[0], p[1]);
          else if (p) ctx.moveTo(p[0], p[1]);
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
      var sheet = canvas.getBoundingClientRect(), words = document.querySelector('.hero-text').getBoundingClientRect();
      label.keepBox([words.left - sheet.left - 12, words.top - sheet.top - 12, words.right - sheet.left + 12, words.bottom - sheet.top + 12]);
      ctx.textAlign = 'center';
      ctx.font = '500 12px ' + SANS;
      ctx.fillStyle = 'rgba(240,240,255,.85)';
      Object.keys(data.bright).forEach(function (i) {
        var item = sky[i], p = project(item[1]);
        if (item[1][0] > 6 && p && p[0] > 30 && p[0] < width - 30 && p[1] > 90 && p[1] < ground) label(data.bright[i], p[0], p[1] - 12);
      });
      ctx.font = '15px ' + SERIF;
      ctx.fillStyle = 'rgba(188,190,240,.8)';
      data.names.forEach(function (n) {
        var a = altAz(n[0], n[1], lst, here.lat), p = project(a);
        if (a[0] > 10 && p && p[0] > 50 && p[0] < width - 50 && p[1] > 90 && p[1] < ground - 20) label(n[it ? 2 : 3], p[0], p[1]);
      });

      var m = altAz(month.ra, month.dec, lst, here.lat), mp = m[0] > 0 && project(m);
      if (mp) {
        glow(ctx, mp[0], mp[1], 46, '255,244,214', .25 * month.lit + .08);
        ctx.fillStyle = '#f6efdc';
        ctx.beginPath(); ctx.arc(mp[0], mp[1], 9, 0, Math.PI * 2); ctx.globalAlpha = .18; ctx.fill(); ctx.globalAlpha = 1;
        var turn = month.waxing ? 1 : -1;
        ctx.beginPath();
        ctx.arc(mp[0], mp[1], 9, -Math.PI / 2, Math.PI / 2, turn < 0);
        ctx.ellipse(mp[0], mp[1], 9 * Math.abs(1 - 2 * month.lit), 9, 0, Math.PI / 2, -Math.PI / 2, (month.lit < .5) === (turn > 0));
        ctx.fill();
      }

      // La terra: l'orizzonte vero, con colline e abeti disegnati.
      function ridge(az, lift, seed) {
        return lift + 1.5 * Math.sin(az * .061 + seed) + .9 * Math.sin(az * .17 + seed * 3) + .4 * Math.sin(az * .53 + seed * 7);
      }
      function land(lift, seed, color, trees) {
        ctx.fillStyle = color;
        ctx.beginPath();
        var first = true, last = null;
        for (var az = view.az - 130; az <= view.az + 130; az += 1.5) {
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
        for (var t = Math.floor((view.az - 90) / 2.3) * 2.3; t <= view.az + 90; t += 2.3) {
          var chance = Math.abs(Math.sin(t * 12.9898) * 43758.5453) % 1;
          if (chance < .55 || Math.sin(t * .09) < .1) continue;
          var q = project([ridge(t, lift, seed) - .2, t]);
          if (!q) continue;
          var tall = (10 + chance * 16) * (narrow ? .75 : 1);
          ctx.beginPath();
          ctx.moveTo(q[0] - tall * .28, q[1] + 2);
          ctx.lineTo(q[0], q[1] - tall);
          ctx.lineTo(q[0] + tall * .28, q[1] + 2);
          ctx.fill();
        }
      }
      var haze = ctx.createLinearGradient(0, ground - 140, 0, ground);
      haze.addColorStop(0, 'rgba(120,110,220,0)');
      haze.addColorStop(1, 'rgba(120,110,220,.22)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, ground - 140, width, 160);
      land(1.8, 1.3, '#19153f', false);
      land(-.4, 4.1, '#0b0a1f', true);

      ctx.font = '600 12px ' + SANS;
      ctx.fillStyle = 'rgba(200,198,240,.75)';
      var points = it ? ['N', 'E', 'S', 'O'] : ['N', 'E', 'S', 'W'];
      points.forEach(function (text, i) {
        var p = project([-2.2, i * 90]);
        if (p && p[0] > 16 && p[0] < width - 16) ctx.fillText(text, p[0], p[1] + 4);
      });
    }

    var pending = false;
    function request() { if (!pending) { pending = true; requestAnimationFrame(function () { pending = false; draw(); }); } }
    var drag = null;
    canvas.addEventListener('pointerdown', function (e) { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag) return;
      view.az = (view.az - (e.clientX - drag[0]) / focus / RAD + 360) % 360;
      if (e.pointerType === 'mouse') view.alt = Math.max(8, Math.min(62, view.alt + (e.clientY - drag[1]) / focus / RAD));
      drag = [e.clientX, e.clientY];
      request();
    });
    ['pointerup', 'pointercancel'].forEach(function (name) { canvas.addEventListener(name, function () { drag = null; }); });
    canvas.addEventListener('keydown', function (e) {
      var step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
      if (!step) return;
      e.preventDefault();
      view.az = (view.az + step[0] + 360) % 360;
      view.alt = Math.max(8, Math.min(62, view.alt + step[1]));
      request();
    });
    window.addEventListener('resize', request);
    draw();
  }

  // ——— La carta di una data: tutto il cielo sopra l'orizzonte, nord in alto, est a sinistra ———
  function chart(data, onDate) {
    var canvas = document.querySelector('canvas.chart');
    var input = document.getElementById('day');
    var caption = document.querySelector('.chart-caption');
    if (!canvas || !input) return;
    var here = place();
    function iso(date) { return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0'); }

    function draw() {
      var parts = input.value.split('-').map(Number);
      if (parts.length !== 3 || !parts[0]) return;
      var when = new Date(parts[0], parts[1] - 1, parts[2], 22);
      var jd = julian(when), lst = sidereal(jd, here.lon), m = moon(jd);
      var f = fit(canvas), ctx = f.ctx, size = f.width, c = size / 2, radius = c - 18;

      function project(altaz) {
        if (altaz[0] < 0) return null;
        var rho = radius * Math.tan((90 - altaz[0]) * RAD / 2);
        return [c - rho * Math.sin(altaz[1] * RAD), c - rho * Math.cos(altaz[1] * RAD)];
      }
      function equatorial(p) { return project(altAz(p[0], p[1], lst, here.lat)); }

      ctx.save();
      ctx.beginPath(); ctx.arc(c, c, radius, 0, Math.PI * 2); ctx.clip();
      var night = ctx.createRadialGradient(c, c, 0, c, c, radius);
      night.addColorStop(0, '#0a0920');
      night.addColorStop(1, '#1d1a4a');
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, size, size);
      milkyWay(ctx, equatorial, size / 300);
      ctx.strokeStyle = 'rgba(196,200,255,.34)';
      ctx.lineWidth = 1;
      data.lines.forEach(function (line) {
        ctx.beginPath();
        var down = false;
        line.forEach(function (point) {
          var p = equatorial(point);
          if (p && down) ctx.lineTo(p[0], p[1]); else if (p) ctx.moveTo(p[0], p[1]);
          down = !!p;
        });
        ctx.stroke();
      });
      data.stars.forEach(function (s) {
        var p = equatorial(s);
        if (p) dot(ctx, p[0], p[1], s[2], s[3], size / 700);
      });
      var label = labeler(ctx), high = [];
      ctx.textAlign = 'center';
      ctx.font = Math.max(12, size / 42) + 'px ' + SERIF;
      ctx.fillStyle = 'rgba(224,224,255,.92)';
      data.names.map(function (n) { return [n, altAz(n[0], n[1], lst, here.lat)]; })
        .filter(function (x) { return x[1][0] > 18; })
        .sort(function (a, b) { return b[1][0] - a[1][0]; })
        .forEach(function (x, i) {
          var p = project(x[1]);
          if (i < 3) high.push(x[0][it ? 2 : 3]);
          label(x[0][it ? 2 : 3], p[0], p[1]);
        });
      var mp = project(altAz(m.ra, m.dec, lst, here.lat));
      if (mp) {
        glow(ctx, mp[0], mp[1], 34, '255,244,214', .3);
        ctx.fillStyle = '#f6efdc';
        ctx.beginPath(); ctx.arc(mp[0], mp[1], 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(200,200,255,.35)';
      ctx.beginPath(); ctx.arc(c, c, radius, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '600 12px ' + SANS;
      ctx.fillStyle = '#c9c7ee';
      ctx.textAlign = 'center';
      var points = it ? ['N', 'E', 'S', 'O'] : ['N', 'E', 'S', 'W'];
      [[c, 11], [10, c + 4], [c, size - 3], [size - 10, c + 4]].forEach(function (p, i) { ctx.fillText(points[i], p[0], p[1]); });

      var date = when.toLocaleDateString(it ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      var above = mp ? (it ? 'sopra l\'orizzonte' : 'above the horizon') : (it ? 'sotto l\'orizzonte' : 'below the horizon');
      caption.textContent = (it ? date + ', ore 22. ' : date + ', 10 pm. ') + phaseName(m) + ', ' + above + '. ' +
        (it ? 'Alte nel cielo: ' : 'High in the sky: ') + high.join(', ') + '.';
      onDate(m, date);
    }

    input.value = iso(new Date());
    input.addEventListener('change', draw);
    document.querySelectorAll('.quick button').forEach(function (button) {
      button.addEventListener('click', function () {
        var today = new Date();
        if (button.dataset.day === 'today') input.value = iso(today);
        else {
          // L'ultima volta che quel giorno è passato.
          var parts = button.dataset.day.split('-').map(Number);
          var date = new Date(today.getFullYear(), parts[0] - 1, parts[1]);
          if (date > today) date.setFullYear(date.getFullYear() - 1);
          input.value = iso(date);
        }
        draw();
      });
    });
    var timer;
    window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(draw, 120); });
    draw();
  }

  // ——— La Luna: la superficie vera (NASA) avvolta su una sfera, illuminata secondo la fase ———
  function globe() {
    var canvas = document.querySelector('.moon canvas');
    var caption = document.querySelector('.moon figcaption');
    var image = new Image(), texture = null, wanted = null;
    if (!canvas) return function () {};
    function paint() {
      if (!texture || !wanted) return;
      var size = canvas.width, r = size / 2, ctx = canvas.getContext('2d'), out = ctx.createImageData(size, size);
      var sx = Math.sin(wanted.phase) * (wanted.waxing ? 1 : -1), sz = Math.cos(wanted.phase);
      var tw = texture.width, th = texture.height, src = texture.data;
      for (var y = 0; y < size; y++) {
        var ny = (r - y - .5) / r;
        for (var x = 0; x < size; x++) {
          var nx = (x + .5 - r) / r, d = nx * nx + ny * ny;
          if (d > 1) continue;
          var nz = Math.sqrt(1 - d);
          var u = Math.floor((.5 + Math.atan2(nx, nz) / (2 * Math.PI)) * tw) % tw;
          var v = Math.min(th - 1, Math.floor((.5 - Math.asin(ny) / Math.PI) * th));
          var light = .13 + 1.75 * Math.pow(Math.max(0, nx * sx + nz * sz), .6);
          var from = (v * tw + u) * 4, to = (y * size + x) * 4;
          out.data[to] = Math.min(255, src[from] * light);
          out.data[to + 1] = Math.min(255, src[from + 1] * light);
          out.data[to + 2] = Math.min(255, src[from + 2] * light + 5);
          out.data[to + 3] = Math.min(255, (1 - Math.sqrt(d)) * r * 160);
        }
      }
      ctx.putImageData(out, 0, 0);
    }
    image.onload = function () {
      var buffer = document.createElement('canvas');
      buffer.width = image.width; buffer.height = image.height;
      var ctx = buffer.getContext('2d');
      ctx.drawImage(image, 0, 0);
      texture = ctx.getImageData(0, 0, image.width, image.height);
      paint();
    };
    image.src = base + 'moon.jpg';
    return function (m, date) {
      wanted = m;
      caption.textContent = phaseName(m) + (it ? ', il ' : ', ') + date + '.';
      paint();
    };
  }

  // ——— La prova: scegli la figura, tocca un'emozione e si accende la stella successiva ———
  function emotionStar(ctx, x, y, r, emotion) {
    var shape = SHAPES[emotion], points = shape[0], inner = Math.max(.5, shape[1]);
    ctx.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var angle = -Math.PI / 2 + i * Math.PI / points, k = i % 2 ? inner : 1;
      var px = x + Math.cos(angle) * r * k, py = y + Math.sin(angle) * r * k;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = COLORS[emotion];
    ctx.lineJoin = 'round';
    ctx.lineWidth = r * .32;
    ctx.stroke();
    ctx.fill();
    // Il viso, come le stelline dell'app.
    ctx.strokeStyle = ctx.fillStyle = '#2a2250';
    ctx.lineWidth = Math.max(1, r * .1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x - r * .22, y - r * .06, r * .07, 0, Math.PI * 2);
    ctx.arc(x + r * .22, y - r * .06, r * .07, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y + r * .08, r * .16, .25, Math.PI - .25);
    ctx.stroke();
  }

  function demo(data) {
    var root = document.querySelector('.demo');
    if (!root) return;
    var canvas = root.querySelector('canvas.figure'), said = root.querySelector('.said');
    var chapter = root.querySelector('.chapter'), medals = root.querySelectorAll('.medals li');
    var picker = root.querySelector('.figures'), again = root.querySelector('.again'), chips = root.querySelectorAll('.chip');
    var figure = data.figures[0], lit = [], born = 0, running = false;

    chips.forEach(function (chip) {
      var c = chip.querySelector('canvas').getContext('2d');
      emotionStar(c, 28, 29, 22, chip.dataset.emotion);
      chip.addEventListener('click', function () { light(chip.dataset.emotion); });
    });
    data.figures.forEach(function (item, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = item[it ? 'it' : 'en'];
      button.setAttribute('aria-pressed', index === 0);
      button.addEventListener('click', function () {
        picker.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === button); });
        figure = item;
        reset();
      });
      picker.appendChild(button);
    });
    again.addEventListener('click', reset);

    function draw(now) {
      running = false;
      var f = fit(canvas), ctx = f.ctx, size = Math.min(f.width, f.height);
      // La figura riempie il riquadro con le sue proporzioni, qualunque sia la sua grandezza nel catalogo.
      var xs = figure.stars.map(function (s) { return s[0]; }), ys = figure.stars.map(function (s) { return s[1]; });
      var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
      var zoom = size * .7 / Math.max(maxX - minX, maxY - minY);
      var midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
      function at(s) { return [f.width / 2 + (s[0] - midX) * zoom, f.height / 2 + (s[1] - midY) * zoom]; }
      figure.field.forEach(function (s) {
        var p = at(s);
        ctx.fillStyle = 'rgba(225,228,255,.45)';
        ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(.7, (6.8 - s[2]) * .42), 0, Math.PI * 2); ctx.fill();
      });
      var age = calm.matches ? 1 : Math.min(1, ((now || performance.now()) - born) / 900);
      var ease = 1 - Math.pow(1 - age, 3);
      figure.links.forEach(function (link) {
        var a = at(figure.stars[link[0]]), b = at(figure.stars[link[1]]);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(255,255,255,.2)';
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        if (link[0] >= lit.length || link[1] >= lit.length) return;
        var newest = Math.max(link[0], link[1]) === lit.length - 1;
        var from = link[0] < link[1] ? a : b, to = link[0] < link[1] ? b : a;
        var grow = newest ? ease : 1;
        var thread = ctx.createLinearGradient(from[0], from[1], to[0], to[1]);
        thread.addColorStop(0, COLORS[lit[Math.min(link[0], link[1])]]);
        thread.addColorStop(1, COLORS[lit[Math.max(link[0], link[1])]]);
        ctx.strokeStyle = thread;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(from[0], from[1]);
        ctx.lineTo(from[0] + (to[0] - from[0]) * grow, from[1] + (to[1] - from[1]) * grow);
        ctx.stroke();
      });
      var radius = Math.max(13, size * .042);
      var named = labeler(ctx);
      figure.stars.forEach(function (s) { var p = at(s); named.keep(p[0], p[1], radius * .85); });
      figure.stars.forEach(function (s, i) {
        var p = at(s);
        if (i < lit.length) {
          var k = i === lit.length - 1 ? ease : 1;
          var color = parseInt(COLORS[lit[i]].slice(1), 16);
          glow(ctx, p[0], p[1], radius * 3.2, [color >> 16, color >> 8 & 255, color & 255].join(','), .45 * k);
          emotionStar(ctx, p[0], p[1], radius * (.4 + .6 * k), lit[i]);
          if (s[4]) {
            ctx.textAlign = 'center';
            ctx.font = '15px ' + SERIF;
            ctx.fillStyle = 'rgba(240,240,255,.9)';
            // Sotto la stella; se lì è occupato, sopra o di lato.
            var wide = ctx.measureText(s[4]).width / 2 + radius + 8;
            if (!named(s[4], p[0], p[1] + radius + 20) && !named(s[4], p[0], p[1] - radius - 12) && !named(s[4], p[0] + wide, p[1] + 5)) named(s[4], p[0] - wide, p[1] + 5);
          }
        } else {
          var next = i === lit.length;
          ctx.fillStyle = next ? '#fff' : 'rgba(255,255,255,.55)';
          ctx.beginPath(); ctx.arc(p[0], p[1], next ? 5 : 3.2, 0, Math.PI * 2); ctx.fill();
          if (next) {
            ctx.strokeStyle = 'rgba(255,255,255,.5)';
            ctx.lineWidth = 1.2;
            var pulse = calm.matches ? 11 : 11 + 3 * Math.sin((now || 0) / 420);
            ctx.beginPath(); ctx.arc(p[0], p[1], pulse, 0, Math.PI * 2); ctx.stroke();
          }
        }
      });
      if (visible && (age < 1 || (!calm.matches && lit.length < figure.stars.length))) loop();
    }
    var visible = true;
    function loop() { if (!running) { running = true; requestAnimationFrame(draw); } }

    function tell() {
      var total = figure.stars.length, n = lit.length, name = figure[it ? 'it' : 'en'];
      var half = Math.ceil(total / 2);
      var opened = n === total ? 3 : n >= half ? 2 : n >= 1 ? 1 : 0;
      medals.forEach(function (m, i) { m.classList.toggle('open', i < opened); });
      chapter.textContent = opened ? figure.chapters[it ? 'it' : 'en'][opened - 1]
        : (it ? 'La legenda si apre con la prima stella.' : 'The legend opens with the first star.');
      again.hidden = n < total;
      chips.forEach(function (chip) { chip.disabled = n === total; });
      if (!n) { said.textContent = figure.role[it ? 'it' : 'en'] + '.'; return; }
      var star = figure.stars[n - 1];
      var who = star[4] || (it ? 'una stella senza nome proprio' : 'a star without a name of its own');
      var far = star[5] ? (it ? ', a ' + star[5] + ' anni luce' : ', ' + star[5] + ' light years away') : '';
      var line = (it ? 'Hai acceso ' : 'You lit ') + who + far + '. ';
      line += n === total
        ? (it ? name + ': figura completa.' : name + ': the figure is complete.')
        : (it ? n + ' di ' + total + ' stelle.' : n + ' of ' + total + ' stars.');
      said.textContent = line;
    }

    function light(emotion) {
      if (lit.length >= figure.stars.length) return;
      lit.push(emotion);
      born = performance.now();
      tell();
      loop();
    }
    function reset() { lit = []; born = performance.now(); tell(); loop(); }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; if (visible) loop(); }).observe(canvas);
    }
    window.addEventListener('resize', loop);
    reset();
  }

  fetch(base + 'sky-data.json').then(function (r) { return r.json(); }).then(function (data) {
    horizon(data);
    demo(data);
    chart(data, globe());
  }).catch(function () {
    document.body.classList.add('no-sky');
  });
})();
