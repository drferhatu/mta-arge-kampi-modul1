/* Ar-Ge Kampı · Modül 1 — sunum davranışı
   Klavye: → ↓ Boşluk PageDown ileri · ← ↑ PageUp geri · Home/End
           F tam ekran · O genel bakış · T sayaç (büyüt/küçült) · Esc kapat */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');

  const slides = [...document.querySelectorAll('.slide')];
  const counter = document.getElementById('counter');
  const barTitle = document.getElementById('barTitle');
  const bar = document.querySelector('.progress i');
  const narrow = window.matchMedia('(max-width:900px)');
  let cur = 0;
  let ready = false; // ilk konumlanma bitene kadar kaydırma gözlemi sayacı değiştirmez

  /* ---------- gezinme ---------- */
  const setCurrent = (i) => {
    cur = i;
    const s = slides[i];
    s.classList.add('seen');
    counter.textContent = `${i + 1} / ${slides.length}`;
    barTitle.textContent = s.dataset.section || '';
    bar.style.width = `${((i + 1) / slides.length) * 100}%`;
    document.body.classList.toggle('on-dark', s.classList.contains('dark'));
    if (history.replaceState) history.replaceState(null, '', `#${i + 1}`);
  };
  const go = (i) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides[i].scrollIntoView({ behavior: 'auto', block: 'start' });
    setCurrent(i);
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('seen');
        if (ready && e.intersectionRatio >= 0.5) setCurrent(slides.indexOf(e.target));
      }
    });
  }, { threshold: [0.15, 0.5] });
  slides.forEach((s) => io.observe(s));

  /* ---------- genel bakış ---------- */
  const ov = document.getElementById('ov');
  const ovBody = document.getElementById('ovBody');
  const buildOv = () => {
    ovBody.innerHTML = '';
    let lastSec = null, grid = null;
    slides.forEach((s, i) => {
      const sec = s.dataset.section || '';
      if (sec !== lastSec) {
        const h = document.createElement('div');
        h.className = 'ov-sec'; h.textContent = sec;
        grid = document.createElement('div'); grid.className = 'ov-grid';
        ovBody.append(h, grid); lastSec = sec;
      }
      const b = document.createElement('button');
      b.type = 'button';
      if (i === cur) b.className = 'cur';
      const n = document.createElement('i'); n.textContent = String(i + 1).padStart(2, '0');
      const t = document.createElement('span'); t.textContent = s.dataset.title || '';
      b.append(n, t);
      b.addEventListener('click', () => { toggleOv(false); go(i); });
      grid.append(b);
    });
  };
  const toggleOv = (force) => {
    const show = force ?? !ov.classList.contains('show');
    if (show) buildOv();
    ov.classList.toggle('show', show);
  };
  document.getElementById('btnOv').addEventListener('click', () => toggleOv());
  ov.addEventListener('click', (e) => { if (e.target === ov) toggleOv(false); });

  /* ---------- tam ekran ---------- */
  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (doc.requestFullscreen) doc.requestFullscreen().catch(() => {});
  };
  document.getElementById('btnFs').addEventListener('click', toggleFs);

  /* ---------- sayaç ---------- */
  const T = {
    el: document.getElementById('timer'),
    time: document.getElementById('tTime'),
    lbl: document.getElementById('tLbl'),
    play: document.getElementById('tPlay'),
    end: 0, remain: 0, running: false, raf: 0, beeped: false, ctx: null,
  };
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>';
  const fmt = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const beep = () => {
    try {
      T.ctx = T.ctx || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35, 0.7].forEach((d) => {
        const o = T.ctx.createOscillator(), g = T.ctx.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, T.ctx.currentTime + d);
        g.gain.exponentialRampToValueAtTime(0.25, T.ctx.currentTime + d + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, T.ctx.currentTime + d + 0.28);
        o.connect(g).connect(T.ctx.destination);
        o.start(T.ctx.currentTime + d); o.stop(T.ctx.currentTime + d + 0.3);
      });
    } catch (_) { /* ses yoksa sessiz geç */ }
  };
  const paint = () => {
    const left = T.running ? T.end - Date.now() : T.remain;
    T.time.textContent = fmt(left);
    document.querySelectorAll('[data-clock]').forEach((c) => { c.textContent = fmt(left); });
    T.el.classList.toggle('warnt', left <= 120000 && left > 30000);
    T.el.classList.toggle('last', left <= 30000 && left > 0);
    if (left <= 0) {
      T.running = false; T.remain = 0;
      T.el.classList.add('done'); T.play.innerHTML = ICON_PLAY;
      T.lbl.textContent = 'Süre doldu · ' + (T.lbl.dataset.base || '');
      if (!T.beeped) { T.beeped = true; beep(); }
      return;
    }
    if (T.running) T.raf = setTimeout(paint, 250);
  };
  const startTimer = (min, label) => {
    clearTimeout(T.raf);
    try { T.ctx = T.ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {}
    T.remain = min * 60000; T.end = Date.now() + T.remain;
    T.running = true; T.beeped = false;
    T.lbl.dataset.base = label || ''; T.lbl.textContent = label || 'Sayaç';
    T.el.classList.remove('done'); T.el.classList.add('show');
    T.play.innerHTML = ICON_PAUSE;
    paint();
  };
  const pauseResume = () => {
    if (T.remain <= 0 && !T.running) return;
    clearTimeout(T.raf);
    if (T.running) { T.remain = T.end - Date.now(); T.running = false; T.play.innerHTML = ICON_PLAY; }
    else { T.end = Date.now() + T.remain; T.running = true; T.play.innerHTML = ICON_PAUSE; }
    paint();
  };
  const addMinute = () => {
    clearTimeout(T.raf);
    if (T.running) T.end += 60000; else { T.remain += 60000; }
    if (T.el.classList.contains('done')) {
      T.el.classList.remove('done'); T.beeped = false;
      T.lbl.textContent = T.lbl.dataset.base || 'Sayaç';
      T.end = Date.now() + T.remain; T.running = true; T.play.innerHTML = ICON_PAUSE;
    }
    paint();
  };
  const closeTimer = () => {
    clearTimeout(T.raf); T.running = false; T.remain = 0;
    T.el.classList.remove('show', 'big', 'done', 'warnt', 'last');
    document.querySelectorAll('[data-clock]').forEach((c) => { c.textContent = c.dataset.clock; });
  };
  document.querySelectorAll('[data-timer]').forEach((b) => {
    b.addEventListener('click', () => startTimer(parseFloat(b.dataset.timer), b.dataset.label));
  });
  T.play.addEventListener('click', pauseResume);
  document.getElementById('tAdd').addEventListener('click', addMinute);
  document.getElementById('tBig').addEventListener('click', () => T.el.classList.toggle('big'));
  document.getElementById('tClose').addEventListener('click', closeTimer);

  /* ---------- komut kopyalama ---------- */
  document.querySelectorAll('[data-copy]').forEach((b) => {
    const lbl = b.querySelector('span');
    b.addEventListener('click', async () => {
      const text = b.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.append(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch (__) {}
        ta.remove();
      }
      lbl.textContent = ok ? 'Kopyalandı' : 'Kopyalanamadı';
      b.classList.toggle('ok', ok);
      setTimeout(() => { lbl.textContent = 'Komutu kopyala'; b.classList.remove('ok'); }, 1800);
    });
  });

  /* ---------- klavye ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (ov.classList.contains('show')) {
      if (k === 'Escape' || k === 'o' || k === 'O') { e.preventDefault(); toggleOv(false); }
      return;
    }
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ') { e.preventDefault(); go(cur + (e.shiftKey && k === ' ' ? -1 : 1)); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(slides.length - 1); }
    else if (k === 'f' || k === 'F') toggleFs();
    else if (k === 'o' || k === 'O') toggleOv();
    else if (k === 't' || k === 'T') { if (T.el.classList.contains('show')) T.el.classList.toggle('big'); }
    else if (k === 'Escape') T.el.classList.remove('big');
  });

  /* ---------- başlangıç ---------- */
  const fromHash = parseInt(location.hash.slice(1), 10);
  const startAt = (fromHash >= 1 && fromHash <= slides.length) ? fromHash - 1 : 0;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  setCurrent(startAt);
  const settle = () => { go(startAt); ready = true; };
  if (document.readyState === 'complete') settle();
  else window.addEventListener('load', () => { go(startAt); setTimeout(settle, 80); }, { once: true });
  window.addEventListener('resize', () => {
    if (!narrow.matches) slides[cur].scrollIntoView({ behavior: 'auto', block: 'start' });
  });
})();
