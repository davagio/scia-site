// Sito di Scia: assistenza e pagine dei documenti (la home sta in home.js). Nessun tracciamento, nessuna richiesta esterna.
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  // Lingua: si parte sempre dalla pagina aperta (l'inglese alla radice); si cambia con EN / IT in alto a destra.

  // L'indirizzo dell'assistenza non sta scritto nella pagina: il pulsante lo compone solo nel browser.
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('a[data-mail]').forEach(function (link) {
      try {
        var address = atob(link.getAttribute('data-mail')).split('').reverse().join('');
        link.href = 'mailto:' + address + '?subject=Scia';
      } catch (e) {}
    });
  });

  // ——— Pagine dei documenti: con «Riduci movimento» o senza script resta tutto fermo e visibile. ———
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm) root.classList.add('motion');
  var italian = root.lang === 'it';
  var NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    for (var key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  // Figure vere (da constellations.json, HYG + d3-celestial): x, y, magnitudine, B−V; linee; ordine di accensione; stelle di campo.
  var FIGURES = [{"it":"Cassiopea","en":"Cassiopeia","s":[[0.08,0.241,3.4,-0.15],[0.268,0.505,2.7,0.16],[0.511,0.483,2.1,-0.05],[0.664,0.759,2.2,1.17],[0.92,0.548,2.3,0.38]],"l":[[0,1],[1,2],[2,3],[3,4]],"o":[0,1,2,3,4],"f":[[0.581,0.677,3.5],[0.711,0.934,3.7],[0.691,0.324,4.2],[0.376,0.856,4.3],[0.512,0.587,4.6],[0.192,0.564,4.7],[0.759,0.887,4.7],[0.54,0.456,4.8],[0.527,0.601,4.8],[0.305,0.644,5.0],[0.718,0.915,5.1],[0.403,0.873,5.2],[0.057,0.17,5.3],[0.552,0.245,5.3]]},{"it":"Lira","en":"Lyra","s":[[0.611,0.41,4.3,0.19],[0.616,0.234,4.6,0.18],[0.743,0.304,0.0,-0.0],[0.442,0.471,4.2,1.57],[0.354,0.836,3.2,-0.05],[0.517,0.78,3.5,0.0]],"l":[[0,1],[1,2],[0,2],[0,3],[3,4],[4,5],[0,5]],"o":[0,1,2,3,4,5],"f":[[0.616,0.23,4.7],[0.39,0.818,5.2],[0.521,0.851,5.2],[0.215,0.533,5.2],[0.762,0.767,5.4],[0.455,0.465,5.6],[0.61,0.41,5.7],[0.383,0.35,5.9],[0.523,0.828,5.9],[0.431,0.726,6.0],[0.721,0.228,6.0],[0.632,0.501,6.0],[0.321,0.738,6.0],[0.785,0.68,6.1]]},{"it":"Leone","en":"Leo","s":[[0.783,0.704,1.4,-0.09],[0.786,0.566,3.5,-0.03],[0.698,0.48,2.0,1.13],[0.335,0.453,2.6,0.13],[0.08,0.605,2.1,0.09],[0.326,0.599,3.3,-0.0],[0.718,0.378,3.4,0.31],[0.87,0.296,3.9,1.22],[0.92,0.357,3.0,0.81]],"l":[[0,1],[1,2],[2,3],[3,4],[4,5],[0,5],[2,6],[6,7],[7,8]],"o":[0,1,2,3,4,5,6,7,8],"f":[[0.979,0.756,3.5],[0.612,0.783,3.8],[0.249,0.737,4.0],[0.263,0.869,4.0],[0.464,0.338,4.3],[0.788,0.761,4.4],[0.414,0.467,4.4],[0.105,0.442,4.5],[0.333,0.379,4.6],[0.381,0.836,4.6],[0.845,0.815,4.7],[0.7,0.491,4.8],[0.41,0.945,4.8],[0.208,0.96,5.0]]},{"it":"Cigno","en":"Cygnus","s":[[0.133,0.822,3.2,0.99],[0.335,0.724,2.5,1.02],[0.505,0.529,2.2,0.67],[0.725,0.367,2.9,-0.0],[0.787,0.143,3.8,0.15],[0.842,0.08,3.8,0.95],[0.401,0.358,1.2,0.09],[0.672,0.698,3.9,1.02],[0.867,0.92,3.0,1.09]],"l":[[0,1],[1,2],[2,3],[3,4],[4,5],[2,6],[2,7],[7,8]],"o":[0,1,2,3,4,5,6,7,8],"f":[[0.259,0.384,3.7],[0.165,0.565,3.7],[0.561,0.319,3.8],[0.292,0.481,3.9],[0.551,0.287,4.0],[0.104,0.295,4.0],[0.443,0.851,4.0],[0.329,0.831,4.2],[0.157,0.518,4.2],[0.068,0.156,4.2],[0.126,0.663,4.4],[0.484,0.792,4.4],[0.758,0.196,4.5],[0.335,0.641,4.5]]},{"it":"Corona Boreale","en":"Corona Borealis","s":[[0.655,0.325,4.1,-0.13],[0.722,0.452,3.7,0.32],[0.639,0.591,2.2,0.03],[0.536,0.616,3.8,0.02],[0.448,0.629,4.6,0.79],[0.347,0.581,4.1,1.23],[0.304,0.409,5.0,-0.05]],"l":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]],"o":[0,1,2,3,4,5,6],"f":[[0.52,0.261,5.6],[0.463,0.51,5.9],[0.471,0.305,6.4],[0.687,0.329,6.5],[0.608,0.405,6.5],[0.732,0.681,6.0],[0.423,0.92,4.7],[0.436,0.08,4.8],[0.279,0.812,4.8],[0.777,0.383,5.0],[0.889,0.441,5.3],[0.787,0.23,5.4],[0.316,0.212,5.4],[0.73,0.152,5.5]]}];

  // B−V → colore approssimato della stella, schiarito come nell'app.
  function starColor(bv) {
    if (bv < 0) return '#cfdcff';
    if (bv < .3) return '#eef1ff';
    if (bv < .6) return '#fff6e6';
    if (bv < 1) return '#ffe2a8';
    if (bv < 1.4) return '#ffc98a';
    return '#ffb27a';
  }

  // ——— Pagine dei documenti: una costellazione accanto al titolo, il filo di lettura con una stella per sezione. ———
  var PAGE_FIGURE = { terms: 1, privacy: 0, credits: 3, contact: 4 };

  function pageFigure() {
    var main = document.querySelector('main.prose');
    var title = main && main.querySelector('h1');
    if (!title || calm) return;
    var page = (location.pathname.split('/').pop() || '').replace('.html', '');
    var data = FIGURES[PAGE_FIGURE[page] != null ? PAGE_FIGURE[page] : 0];
    var svg = el('svg', { 'class': 'page-figure', viewBox: '0 0 100 100', 'aria-hidden': 'true' });
    function px(v) { return 8 + v * 84; }
    data.f.forEach(function (s) { el('circle', { 'class': 'field', cx: px(s[0]), cy: px(s[1]), r: Math.max(.5, 1.4 - s[2] * .18) }, svg); });
    data.l.forEach(function (pair, n) {
      var a = data.s[pair[0]], b = data.s[pair[1]];
      // Il ritardo si dà da script: l'attributo style è vietato dalla Content-Security-Policy.
      el('line', { x1: px(a[0]), y1: px(a[1]), x2: px(b[0]), y2: px(b[1]), pathLength: 1 }, svg).style.animationDelay = (.5 + n * .22) + 's';
    });
    data.o.forEach(function (i, n) {
      var s = data.s[i];
      el('circle', { 'class': 'star', cx: px(s[0]), cy: px(s[1]), r: Math.max(1.4, 3.4 - s[2] * .45), fill: starColor(s[3]) }, svg)
        .style.animationDelay = (.35 + n * .22) + 's,' + (1.6 + n * .5) + 's';
    });
    main.insertBefore(svg, main.firstChild);
  }

  function readingThread() {
    var main = document.querySelector('main.prose');
    if (!main || calm || !('IntersectionObserver' in window)) return;
    var heads = main.querySelectorAll('h2');
    if (heads.length < 3) return;
    main.classList.add('thread');
    var bar = document.createElement('span');
    bar.className = 'reading';
    var top = document.querySelector('.top');
    if (top) top.appendChild(bar);
    var links = {};
    main.querySelectorAll('.toc a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });

    // Il filo si riempie fino al punto letto; le stelle delle sezioni passate restano accese.
    var ticking = false;
    function update() {
      ticking = false;
      var box = main.getBoundingClientRect();
      var line = window.innerHeight * .45;
      var from = heads[0].offsetTop + 10, to = heads[heads.length - 1].offsetTop + 10;
      main.style.setProperty('--thread-top', from + 'px');
      main.style.setProperty('--thread-height', (to - from) + 'px');
      var read = Math.max(0, Math.min(1, (line - box.top - from) / Math.max(1, to - from)));
      main.style.setProperty('--read', read.toFixed(4));
      var page = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (page > 0 ? Math.min(1, window.scrollY / page) : 1) + ')';
      var current = null;
      heads.forEach(function (h) {
        var reached = h.getBoundingClientRect().top < line;
        h.classList.toggle('reached', reached);
        if (reached) current = h;
      });
      for (var id in links) links[id].classList.toggle('current', !!current && current.id === id);
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    update();
  }

  document.addEventListener('DOMContentLoaded', function () { pageFigure(); readingThread(); });

  // Il cielo: stelle fisse di grandezza e luce diverse; scintillano piano, ferme con «Riduci movimento».
  document.addEventListener('DOMContentLoaded', function () {
    var canvas = document.querySelector('canvas.sky');
    if (!canvas || !canvas.getContext) return;
    var context = canvas.getContext('2d');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var stars = [];
    var width = 0, height = 0, ratio = 1, frame = 0;

    function seed() {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = width * ratio; canvas.height = height * ratio;
      canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
      var count = Math.round(width * height / 9000);
      var random = mulberry(7);
      stars = [];
      for (var i = 0; i < count; i++) {
        var bright = random() > .94;
        stars.push({ x: random() * width, y: random() * height, r: bright ? 1 + random() * .6 : .35 + random() * .55,
                     a: bright ? .75 : .2 + random() * .45, phase: random() * Math.PI * 2, speed: .4 + random() * .8,
                     warm: random() > .8, depth: bright ? .22 : .05 + random() * .12 });
      }
    }

    // Profondità: scorrendo, le stelle vicine si spostano più delle lontane. Vicino al puntatore si ravvivano.
    var pointer = { x: -999, y: -999 }, meteor = null, nextMeteor = 4000;
    window.addEventListener('pointermove', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', function () { pointer.x = pointer.y = -999; });

    function draw(time) {
      var moving = !still.matches;
      var scroll = moving ? window.scrollY : 0;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var y = ((s.y - scroll * s.depth) % height + height) % height;
        var twinkle = moving ? .7 + .3 * Math.sin(time / 1000 * s.speed + s.phase) : 1;
        var near = 0;
        if (moving) {
          var dx = s.x - pointer.x, dy = y - pointer.y, d2 = dx * dx + dy * dy;
          if (d2 < 22500) near = 1 - Math.sqrt(d2) / 150;
        }
        context.globalAlpha = Math.min(1, s.a * twinkle + near * .6);
        context.fillStyle = s.warm ? '#ffe9c2' : '#e6e8ff';
        context.beginPath();
        context.arc(s.x, y, s.r * (1 + near * .8), 0, Math.PI * 2);
        context.fill();
      }
      // Una stella cadente ogni tanto, mai due insieme.
      if (moving) {
        if (!meteor && time > nextMeteor) {
          var r = Math.random;
          meteor = { x: width * (.2 + r() * .7), y: height * r() * .45, born: time, life: 900 + r() * 500, angle: Math.PI * (.78 + r() * .1) };
        }
        if (meteor) {
          var t = (time - meteor.born) / meteor.life;
          if (t >= 1) { meteor = null; nextMeteor = time + 6000 + Math.random() * 9000; }
          else {
            var travel = 260 * t, tail = 90 * Math.sin(Math.PI * t);
            var hx = meteor.x + Math.cos(meteor.angle) * travel, hy = meteor.y + Math.sin(meteor.angle) * travel;
            var gradient = context.createLinearGradient(hx, hy, hx - Math.cos(meteor.angle) * tail, hy - Math.sin(meteor.angle) * tail);
            gradient.addColorStop(0, 'rgba(255,244,214,.9)');
            gradient.addColorStop(1, 'rgba(255,244,214,0)');
            context.globalAlpha = Math.sin(Math.PI * t);
            context.strokeStyle = gradient; context.lineWidth = 1.4; context.lineCap = 'round';
            context.beginPath(); context.moveTo(hx, hy);
            context.lineTo(hx - Math.cos(meteor.angle) * tail, hy - Math.sin(meteor.angle) * tail); context.stroke();
          }
        }
      }
      if (moving && !document.hidden) frame = requestAnimationFrame(draw);
    }

    function restart() { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); }

    // Numeri pseudo-casuali ripetibili: lo stesso cielo a ogni visita.
    function mulberry(a) {
      return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    }

    var resizeTimer;
    window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { seed(); restart(); }, 150); });
    document.addEventListener('visibilitychange', restart);
    if (still.addEventListener) still.addEventListener('change', restart);
    seed();
    restart();
  });
})();
