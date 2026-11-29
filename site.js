// Sito di Scia: lingua e cielo di fondo. Nessun tracciamento, nessuna richiesta esterna.
(function () {
  var root = document.documentElement;
  var KEY = 'scia-lang';
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(value) { try { localStorage.setItem(KEY, value); } catch (e) {} }

  // Prima visita da un browser in italiano: si apre la stessa pagina in italiano. Una scelta fatta resta.
  var alt = root.getAttribute('data-it');
  if (root.lang === 'en' && alt && !stored()) {
    var langs = navigator.languages || [navigator.language || ''];
    if ((langs[0] || '').toLowerCase().indexOf('it') === 0) { location.replace(alt + location.hash); return; }
  }

  // L'indirizzo dell'assistenza non sta scritto nella pagina: il pulsante lo compone solo nel browser.
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('a[data-mail]').forEach(function (link) {
      try {
        var address = atob(link.getAttribute('data-mail')).split('').reverse().join('');
        link.href = 'mailto:' + address + '?subject=Scia';
      } catch (e) {}
    });
  });

  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[hreflang]');
    if (link) store(link.getAttribute('hreflang'));
  });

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
                     warm: random() > .8 });
      }
    }

    function draw(time) {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var twinkle = still.matches ? 1 : .7 + .3 * Math.sin(time / 1000 * s.speed + s.phase);
        context.globalAlpha = s.a * twinkle;
        context.fillStyle = s.warm ? '#ffe9c2' : '#e6e8ff';
        context.beginPath();
        context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        context.fill();
      }
      if (!still.matches && !document.hidden) frame = requestAnimationFrame(draw);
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
