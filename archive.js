/* archives.andrekurnia.com — page behaviour + gallery viewer
   No dependencies. Mirrors andrekurnia.com's cursor + theme system. */
(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const pad2 = (n) => String(n).padStart(2, '0');

  /* ---------------- terminal caret cursor ---------------- */
  const cursorEl = $('#cursor');
  const cursorRing = $('#cursorRing');
  function initCursor() {
    if (!cursorEl) return;
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    root.classList.add('has-cursor');
    let shown = false, hot = false, rafC = 0, cx = -100, cy = -100, tagNow = '';
    let rx = -100, ry = -100, rafR = 0;
    const useRing = !!cursorRing && !reduceMotion;
    const cursorTag = $('#cursorTag');
    const paint = () => { rafC = 0; cursorEl.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)'; };
    const paintRing = () => {
      rafR = 0;
      rx += (cx - rx) * 0.16; ry += (cy - ry) * 0.16;
      cursorRing.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0) translate(-50%,-50%)';
      if (Math.abs(cx - rx) > 0.2 || Math.abs(cy - ry) > 0.2) rafR = requestAnimationFrame(paintRing);
    };
    const kickRing = () => { if (useRing && !rafR) rafR = requestAnimationFrame(paintRing); };
    const isHot = (t) => !!(t && t.closest && t.closest('a, button, [data-hot]'));
    const setHot = (h) => {
      if (h === hot) return;
      hot = h;
      cursorEl.classList.toggle('hot', h);
      if (useRing) cursorRing.classList.toggle('hot', h);
    };
    const setTag = (v) => {
      const s = v || '';
      if (s === tagNow) return;
      tagNow = s;
      if (cursorTag) cursorTag.textContent = s;
      cursorEl.classList.toggle('tag-on', !!s);
    };
    addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      cx = e.clientX; cy = e.clientY;
      if (!shown) {
        shown = true;
        rx = cx; ry = cy;
        cursorEl.classList.add('on');
        if (useRing) { cursorRing.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0) translate(-50%,-50%)'; cursorRing.classList.add('on'); }
      }
      setHot(isHot(e.target));
      const tg = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
      setTag(tg ? tg.getAttribute('data-cursor') : '');
      if (!rafC) rafC = requestAnimationFrame(paint);
      kickRing();
    }, { passive: true });
    addEventListener('pointerdown', (e) => {
      if (!e.pointerType || e.pointerType === 'mouse') {
        cursorEl.classList.add('down');
        if (useRing) cursorRing.classList.add('down');
      }
    }, { passive: true });
    addEventListener('pointerup', () => {
      cursorEl.classList.remove('down');
      if (useRing) cursorRing.classList.remove('down');
    }, { passive: true });
    const hide = () => {
      shown = false; setTag('');
      cursorEl.classList.remove('on', 'down');
      if (useRing) cursorRing.classList.remove('on', 'down');
    };
    document.documentElement.addEventListener('mouseleave', hide);
    addEventListener('blur', hide);
  }
  initCursor();

  /* ---------------- light / dark theme ---------------- */
  const themeTog = $('#themeTog');
  const THEME_KEY = 'ak-theme';
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  function storedTheme() {
    try { const v = localStorage.getItem(THEME_KEY); return v === 'dark' || v === 'light' ? v : ''; } catch (e) { return ''; }
  }
  function applyTheme(t, animate) {
    if (animate) {
      root.classList.add('theme-swap');
      clearTimeout(applyTheme._t);
      applyTheme._t = setTimeout(() => root.classList.remove('theme-swap'), 680);
    }
    root.dataset.theme = t;
    if (themeTog) {
      const dark = t === 'dark';
      themeTog.setAttribute('aria-pressed', dark ? 'true' : 'false');
      themeTog.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      themeTog.setAttribute('data-cursor', dark ? 'Light mode' : 'Dark mode');
    }
  }
  function initTheme() {
    applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light', false);
    if (!themeTog) return;
    themeTog.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next, true);
    });
    const onScheme = (e) => { if (!storedTheme()) applyTheme(e.matches ? 'dark' : 'light', true); };
    if (darkMQ.addEventListener) darkMQ.addEventListener('change', onScheme);
    else if (darkMQ.addListener) darkMQ.addListener(onScheme);
  }
  initTheme();

  /* ---------------- reveal on scroll ---------------- */
  const rvs = $$('.rv');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    rvs.forEach((el) => io.observe(el));
  } else {
    rvs.forEach((el) => el.classList.add('in'));
  }

  /* ---------------- count-up stats ---------------- */
  const counters = $$('.cnt');
  const runCount = (el) => {
    const target = parseInt(el.dataset.count, 10);
    if (!isFinite(target)) return;
    const minDigits = parseInt(el.dataset.pad || '0', 10) || 0;
    const fmt = (v) => minDigits && v < 1000 ? String(v).padStart(minDigits, '0') : v.toLocaleString('en-US');
    if (reduceMotion) { el.textContent = fmt(target); return; }
    const t0 = performance.now(), dur = 1150;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(target * e));
      if (k < 1) requestAnimationFrame(tick);
      else el.textContent = fmt(target);
    };
    requestAnimationFrame(tick);
  };
  if (counters.length) {
    if ('IntersectionObserver' in window && !reduceMotion) {
      const cio = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); } });
      }, { threshold: 0.6 });
      counters.forEach((el) => cio.observe(el));
    } else {
      counters.forEach((el) => runCount(el));
    }
  }

  /* ---------------- scroll progress hairline ---------------- */
  const prog = $('#barProg');
  let sraf = 0;
  const paintProg = () => {
    sraf = 0;
    if (!prog) return;
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    prog.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, h.scrollTop / max) : 0).toFixed(4) + ')';
  };
  addEventListener('scroll', () => { if (!sraf) sraf = requestAnimationFrame(paintProg); }, { passive: true });
  addEventListener('resize', () => { if (!sraf) sraf = requestAnimationFrame(paintProg); }, { passive: true });
  paintProg();

  /* ---------------- series filter ---------------- */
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
          ? 'Showing all ' + n + ' frames'
          : 'Showing ' + n + ' of ' + frames.length + ' — ' + seriesOf(key).label;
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

  /* ---------------- lightbox viewer ---------------- */
  const photos = (window.AK_ARCHIVE && window.AK_ARCHIVE.photos) || [];
  const lb = $('#lightbox');
  if (!lb || !photos.length) return;
  const byId = new Map(photos.map((p) => [p.id, p]));
  const WIDTHS = [640, 1080, 1600, 2160];
  const LB_SIZES = '(max-width: 700px) 94vw, min(80vw, 74vh)';
  const url = (p, w) => 'photos/' + p.slug + '-' + w + '.webp';
  const srcsetOf = (p, ws) => ws.map((w) => url(p, w) + ' ' + w + 'w').join(', ');

  const lbImg = $('#lbImg'), lbMedia = $('#lbMedia'), lbCur = $('#lbCur'), lbLoc = $('#lbLoc'),
    lbKicker = $('#lbKicker'), lbTitle = $('#lbTitle'), lbDesc = $('#lbDesc'), lbPlace = $('#lbPlace'),
    lbAlt = $('#lbAlt'), lbMoment = $('#lbMoment'), lbCoords = $('#lbCoords'), lbStrip = $('#lbStrip'),
    lbLive = $('#lbLive'), lbClose = $('#lbClose'), lbPrev = $('#lbPrev'), lbNext = $('#lbNext'),
    lbTotal = $('#lbTotal'), lbStage = $('.lb-stage');

  if (lbTotal) lbTotal.textContent = pad2(photos.length);

  const thumbs = new Map();
  photos.forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lb-thumb';
    b.setAttribute('aria-label', 'Frame ' + p.id + ' — ' + p.title);
    const im = document.createElement('img');
    im.src = url(p, 640);
    im.alt = '';
    im.width = 42; im.height = 42;
    im.loading = 'lazy'; im.decoding = 'async';
    b.appendChild(im);
    b.addEventListener('click', () => go(p.id));
    lbStrip.appendChild(b);
    thumbs.set(p.id, b);
  });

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
    lbCur.textContent = pad2((n < 0 ? 0 : n) + 1);
    if (lbLoc) lbLoc.textContent = s.place + ' — ' + s.alt;
    lbKicker.textContent = 'Frame ' + p.id + ' — ' + s.label + ' — ' + p.time;
    lbTitle.textContent = p.title;
    lbDesc.textContent = p.desc;
    lbPlace.textContent = s.place;
    lbAlt.textContent = s.alt;
    lbMoment.textContent = p.time;
    lbCoords.textContent = s.coords;
    lbLive.textContent = 'Frame ' + p.id + ' of ' + pad2(photos.length) + ': ' + p.title + ', ' + p.time + ', ' + s.place;
    const tile = document.getElementById('p-' + id);
    const thumbBox = tile ? tile.querySelector('.frame-img') : null;
    lbMedia.style.backgroundImage = thumbBox ? thumbBox.style.backgroundImage : '';
    lbImg.alt = p.alt;
    lbImg.sizes = LB_SIZES;
    lbImg.srcset = srcsetOf(p, WIDTHS);
    lbImg.src = url(p, 1080);
    thumbs.forEach((b, tid) => {
      if (tid === id) {
        b.setAttribute('aria-current', 'true');
        if (lb.open && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      } else {
        b.removeAttribute('aria-current');
      }
    });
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
