/* Theme switch, place filter and photo viewer. No dependencies. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

  /* theme */
  const themeTog = $('#themeTog');
  const stored = () => { try { return localStorage.getItem('ak-theme'); } catch (e) { return null; } };
  const applyTheme = (t) => { root.dataset.theme = t; themeTog.textContent = t === 'dark' ? 'Light mode' : 'Dark mode'; };
  applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
  themeTog.hidden = false;
  themeTog.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('ak-theme', next); } catch (e) {}
    applyTheme(next);
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => { if (!stored()) applyTheme(e.matches ? 'dark' : 'light'); });

  /* series filter */
  const frames = $$('.frame');
  const chips = $$('.chip[data-filter]');
  const shown = $('#idxShown');
  const SERIES = (window.AK_ARCHIVE && window.AK_ARCHIVE.series) || [];
  let filter = 'all';
  const seriesOf = (key) => SERIES.find((s) => s.key === key) || { key, label: key, place: key, alt: '', coords: '' };
  const setFilter = (key, animate) => {
    if (!chips.some((c) => c.dataset.filter === key)) key = 'all';
    const apply = () => {
      filter = key;
      frames.forEach((f) => { f.hidden = !(key === 'all' || f.dataset.series === key); });
      chips.forEach((c) => c.setAttribute('aria-pressed', c.dataset.filter === key ? 'true' : 'false'));
      if (shown) {
        const n = frames.filter((f) => !f.hidden).length;
        shown.textContent = key === 'all'
          ? 'Showing all ' + n + ' photos'
          : 'Showing ' + n + ' of ' + frames.length + ': ' + seriesOf(key).label;
      }
    };
    if (animate && document.startViewTransition && !reduceMotion) {
      try { document.startViewTransition(apply); return; } catch (e) { /* fall through */ }
    }
    apply();
  };
  chips.forEach((c) => c.addEventListener('click', () => setFilter(c.dataset.filter, true)));
  $$('[data-series-link]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    setFilter(a.dataset.seriesLink, true);
    const idx = $('#index');
    if (idx) idx.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }));
  setFilter('all', false);

  /* lightbox viewer */
  const photos = (window.AK_ARCHIVE && window.AK_ARCHIVE.photos) || [];
  const lb = $('#lightbox');
  if (!lb || !photos.length) return;
  const byId = new Map(photos.map((p) => [p.id, p]));
  const WIDTHS = [640, 1080, 1600, 2160];
  const LB_SIZES = '(max-width: 700px) 94vw, min(80vw, 74vh)';
  const url = (p, w) => 'photos/' + p.slug + '-' + w + '.webp';
  const srcsetOf = (p, ws) => ws.map((w) => url(p, w) + ' ' + w + 'w').join(', ');

  const lbImg = $('#lbImg'), lbMedia = $('#lbMedia'), lbCur = $('#lbCur'), lbTotal = $('#lbTotal'),
    lbTitle = $('#lbTitle'), lbDesc = $('#lbDesc'), lbWhere = $('#lbWhere'), lbLive = $('#lbLive'),
    lbClose = $('#lbClose'), lbPrev = $('#lbPrev'), lbNext = $('#lbNext'), lbStage = $('.lb-stage');

  let seq = photos.map((p) => p.id);
  let curId = '', loadSeq = 0, swapT = 0;
  const preloaded = new Set();

  const preloadNeighbours = (id) => {
    if (seq.length < 2) return;
    const i = seq.indexOf(id);
    [seq[(i + 1) % seq.length], seq[(i - 1 + seq.length) % seq.length]].forEach((nid) => {
      const p = byId.get(nid);
      if (!p) return;
      const u = url(p, 1600);
      if (preloaded.has(u)) return;
      preloaded.add(u);
      const im = new Image();
      im.sizes = LB_SIZES;
      im.srcset = srcsetOf(p, WIDTHS.slice(1));
      im.src = u;
    });
  };

  const render = (id) => {
    const p = byId.get(id);
    if (!p) return;
    const s = seriesOf(p.series);
    curId = id;
    const n = seq.indexOf(id);
    lbCur.textContent = (n < 0 ? 0 : n) + 1;
    lbTotal.textContent = seq.length;
    lbTitle.textContent = p.title;
    lbDesc.textContent = p.desc;
    lbWhere.textContent = s.place + ', ' + s.alt + ', ' + p.time.toLowerCase();
    lbLive.textContent = 'Photo ' + lbCur.textContent + ' of ' + seq.length + ': ' + p.title;
    const tile = document.getElementById('p-' + id);
    const thumbBox = tile ? tile.querySelector('.frame-img') : null;
    lbMedia.style.backgroundImage = thumbBox ? thumbBox.style.backgroundImage : '';
    lbImg.alt = p.alt;
    lbImg.sizes = LB_SIZES;
    lbImg.srcset = srcsetOf(p, WIDTHS);
    lbImg.src = url(p, 1080);
    preloadNeighbours(id);
    lb.dataset.id = id;
    if (lb.open && (pushed || /^#p-\d{2}$/.test(location.hash))) history.replaceState({ lb: id }, '', '#p-' + id);
  };

  const go = (id) => {
    if (!byId.has(id)) return;
    if (id === curId) return;
    const first = !curId;
    if (first || reduceMotion) {
      loadSeq++;
      lbImg.classList.remove('swap');
      render(id);
      return;
    }
    const my = ++loadSeq;
    lbImg.classList.add('swap');
    clearTimeout(swapT);
    swapT = setTimeout(() => {
      render(id);
      const done = () => { if (my === loadSeq) lbImg.classList.remove('swap'); };
      if (lbImg.decode) lbImg.decode().then(done).catch(done);
      else lbImg.addEventListener('load', done, { once: true });
    }, 130);
  };

  const step = (d) => {
    if (!seq.length) return;
    const i = seq.indexOf(curId);
    const n = (i + d + seq.length) % seq.length;
    go(seq[n]);
  };
  const jump = (i) => { if (seq[i]) go(seq[i]); };

  /* open / close + history sync (#p-01 deep links) */
  let pushed = false, lastFocus = null;
  const hashId = () => {
    const m = /^#p-(\d{2})$/.exec(location.hash);
    return m && byId.has(m[1]) ? m[1] : '';
  };
  const openLb = (id, push) => {
    const p = byId.get(id);
    if (!p) return;
    seq = frames.filter((f) => !f.hidden).map((f) => f.dataset.id);
    if (!seq.includes(id)) seq = photos.map((x) => x.id);
    if (!lb.open) {
      lastFocus = document.activeElement;
      lb.classList.remove('closing');
      lb.showModal();
      root.classList.add('lb-open');
      curId = '';
    }
    if (push) {
      history.pushState({ lb: id }, '', '#p-' + id);
      pushed = true;
    }
    go(id);
  };
  const finishClose = () => {
    if (!lb.open || lb.classList.contains('closing')) return;
    const done = () => { if (lb.open) lb.close(); };
    if (reduceMotion) { done(); return; }
    lb.classList.add('closing');
    setTimeout(done, 170);
  };
  const closeLb = () => {
    if (!lb.open) return;
    if (pushed) {
      pushed = false;
      history.back();
      return;
    }
    if (/^#p-\d{2}$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    finishClose();
  };
  const syncFromLocation = () => {
    const id = hashId();
    if (id) openLb(id, false);
    else if (lb.open) finishClose();
  };

  $$('a[data-id]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (typeof e.button === 'number' && e.button !== 0)) return;
    e.preventDefault();
    if (!lb.open) openLb(a.dataset.id, true);
  }));

  lbClose.addEventListener('click', closeLb);
  lbPrev.addEventListener('click', () => step(-1));
  lbNext.addEventListener('click', () => step(1));

  lb.addEventListener('cancel', (e) => { e.preventDefault(); closeLb(); });
  lb.addEventListener('close', () => {
    root.classList.remove('lb-open');
    lb.classList.remove('closing');
    pushed = false;
    curId = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    lastFocus = null;
  });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Home') { e.preventDefault(); jump(0); }
    else if (e.key === 'End') { e.preventDefault(); jump(seq.length - 1); }
  });

  /* swipe + tap on the empty stage area */
  let pd = null;
  lbStage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    pd = { x: e.clientX, y: e.clientY, t: performance.now(), tgt: e.target };
  });
  lbStage.addEventListener('pointerup', (e) => {
    if (!pd) return;
    const s = pd; pd = null;
    const dx = e.clientX - s.x, dy = e.clientY - s.y, dt = performance.now() - s.t;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2 && dt < 900) { step(dx < 0 ? 1 : -1); return; }
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && (s.tgt === lbStage || s.tgt === lbMedia)) closeLb();
  });
  lbStage.addEventListener('pointercancel', () => { pd = null; });

  addEventListener('popstate', syncFromLocation);
  addEventListener('hashchange', syncFromLocation);
  if (hashId()) syncFromLocation();
})();
