/* =====================================================================
   PRAESERVARE — interações do site
   Cada bloco é independente: se um falhar, os outros continuam.
   ===================================================================== */

/* ---------- Configuração (vem do bloco #site-config de cada página) ---------- */
const CONFIG = (() => {
  const base = { whatsapp: '', whatsappMsg: 'Olá! Vim pelo site e gostaria de mais informações.', instagram: '',
                 youtube: '', youtubeVideoId: '', youtubeChannelId: '', historiaUrl: '' };
  try { Object.assign(base, JSON.parse(document.getElementById('site-config').textContent)); } catch (e) {}
  const str = (v) => String(v ?? '').trim();
  base.whatsapp = str(base.whatsapp).replace(/\D/g, '');
  base.instagram = igHandle(base.instagram);
  base.youtubeVideoId = ytId(base.youtubeVideoId);
  const ch = str(base.youtubeChannelId).match(/UC[\w-]{20,}/);
  base.youtubeChannelId = ch ? ch[0] : '';
  return base;
})();

/* Aceita @perfil, perfil ou link do Instagram */
function igHandle(v) {
  return String(v ?? '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').split(/[\/?#]/)[0];
}
/* Aceita link completo do YouTube ou só o ID */
function ytId(v) {
  v = String(v ?? '').trim();
  if (!v) return '';
  const m = v.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
  if (m) return m[1];
  return /^[\w-]{11}$/.test(v) ? v : '';
}

(() => {
  'use strict';
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const openNew = (a) => { a.target = '_blank'; a.rel = 'noopener'; };
  const inPreview = window.parent !== window;           // dentro do painel admin
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[praeservare]', name, e); } };

  /* ---------- Cópia para o painel ----------
     Aberto do computador (file://), o painel não consegue ler os arquivos sozinho.
     Ele abre a página escondida com #cms-export e a página entrega uma cópia original de si mesma. */
  if (location.protocol === 'file:' && inPreview && location.hash === '#cms-export') {
    safe('cms-export', () => {
      const copy = root.cloneNode(true);
      copy.classList.remove('js');
      if (!copy.getAttribute('class')) copy.removeAttribute('class');
      const body = copy.querySelector('body');
      if (body) [...body.attributes].forEach(at => body.removeAttribute(at.name));
      window.parent.postMessage({ cmsExport: '<!doctype html>\n' + copy.outerHTML + '\n' }, '*');
    });
  }

  /* ---------- Links (WhatsApp, Instagram, YouTube) ---------- */
  const waLink = (msg) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg || CONFIG.whatsappMsg)}`;
  const fmtPhone = (d) => {
    d = String(d || '');
    if (d.length === 13) return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
    if (d.length === 12) return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 8)}-${d.slice(8)}`;
    return d ? '+' + d : '';
  };
  safe('links', () => {
    $$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); openNew(a); });
    $$('[data-wa-number]').forEach(el => { el.textContent = fmtPhone(CONFIG.whatsapp); });
    $$('[data-ig]').forEach(a => {
      const h = igHandle(a.dataset.ig) || CONFIG.instagram;
      if (!h) { a.hidden = true; return; }
      a.href = `https://www.instagram.com/${h}/`; openNew(a);
      $$('[data-ig-handle]', a).forEach(s => { s.textContent = '@' + h; });
    });
    $$('[data-yt]').forEach(a => { if (CONFIG.youtube) { a.href = CONFIG.youtube; openNew(a); } });
    $$('[data-historia]').forEach(a => {
      const u = CONFIG.historiaUrl || (CONFIG.instagram ? `https://www.instagram.com/${CONFIG.instagram}/` : '');
      if (u) { a.href = u; openNew(a); }
    });
    const prodMsg = (($('[data-prod-msg]') || {}).dataset || {}).prodMsg || 'Olá! Vim pelo site da Praeservare e quero saber mais sobre o produto:';
    $$('[data-wa-produto]').forEach(a => {
      const card = a.closest('[data-cms-item]');
      const nome = card ? (($('[data-prod-nome]', card) || {}).textContent || '').trim() : '';
      a.href = waLink(nome ? `${prodMsg.trim()} ${nome}.` : prodMsg.trim()); openNew(a);
      if (nome) a.setAttribute('aria-label', `${a.textContent.trim()}: ${nome} (abre o WhatsApp)`);
    });
  });

  /* ---------- Aviso rápido ---------- */
  let toastEl, toastT;
  const toast = (msg) => {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 3600);
  };

  /* ---------- Cabeçalho, progresso, voltar ao topo ---------- */
  const header = $('.header'), bar = $('.progress__bar'), toTop = $('.to-top');
  const noHide = document.body.dataset.stickyHeader === 'true';
  let drawerOpen = false;
  safe('scroll', () => {
    let lastY = scrollY, ticking = false;
    const tick = () => {
      ticking = false;
      const y = scrollY, max = Math.max(1, root.scrollHeight - innerHeight);
      if (header) {
        header.classList.toggle('is-scrolled', y > 12);
        if (!noHide && !drawerOpen) {
          if (y > lastY + 8 && y > 520) header.classList.add('is-hidden');
          else if (y < lastY - 8 || y < 200) header.classList.remove('is-hidden');
        }
        root.classList.toggle('hdr-hidden', header.classList.contains('is-hidden'));
      }
      if (bar) bar.style.setProperty('--p', (y / max).toFixed(4));
      if (toTop) toTop.classList.toggle('is-on', y > 900);
      lastY = y;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }, { passive: true });
    tick();
    if (toTop) toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
  });

  /* ---------- Menu no celular ---------- */
  safe('drawer', () => {
    const btn = $('.burger'), drawer = $('#drawer');
    if (!btn || !drawer) return;
    const set = (open) => {
      drawerOpen = open;
      drawer.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Fechar o menu' : 'Abrir o menu');
      root.classList.toggle('no-scroll', open);
      if (open && header) header.classList.remove('is-hidden');
      drawer.toggleAttribute('inert', !open);
    };
    set(false);
    btn.addEventListener('click', () => set(!drawerOpen));
    $$('a', drawer).forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && drawerOpen) { set(false); btn.focus(); } });
    matchMedia('(min-width: 1081px)').addEventListener('change', e => { if (e.matches) set(false); });
  });

  /* ---------- Âncoras suaves (considera o cabeçalho) ---------- */
  safe('anchors', () => {
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href') === '#' || e.defaultPrevented) return;
      const t = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      try { history.replaceState(null, '', a.getAttribute('href')); } catch (er) {}
    });
  });

  /* ---------- Depoimentos: vídeos de exemplos e de clientes ---------- */
  safe('depoimentos', () => {
    const wrap = $('[data-dep-wrap]'); if (!wrap) return;
    const empty = $('[data-dep-empty]');
    let shown = 0;
    $$('[data-dep]', wrap).forEach(card => {
      const raw = String(card.dataset.depVideo || '').trim();
      const isFile = /\.(mp4|webm|m4v)(\?[^#]*)?(#.*)?$/i.test(raw);
      const id = isFile ? '' : ytId(raw);
      if (!isFile && !id) { card.hidden = true; return; }
      const media = $('[data-dep-media]', card), btn = $('.dep__btn', card), poster = $('.dep__poster', card);
      const name = ($('.dep__name', card)?.textContent || '').trim();
      const meta = ($('.dep__meta', card)?.textContent || '').trim();
      if (!name && !meta) { const b = $('.dep__body', card); if (b) b.hidden = true; }
      btn.setAttribute('aria-label', name ? `Assistir ao vídeo: ${name}` : 'Assistir ao vídeo');
      let vid = null;
      if (isFile) {
        vid = document.createElement('video');
        vid.className = 'dep__vid'; vid.muted = true; vid.playsInline = true; vid.preload = 'metadata';
        vid.src = raw.replace(/#.*$/, '') + '#t=0.1';
        vid.setAttribute('aria-label', name || 'Vídeo');
        vid.addEventListener('loadedmetadata', () => { if (vid.videoHeight > vid.videoWidth) card.classList.add('dep--v'); });
        media.insertBefore(vid, media.firstChild);
        if (poster) poster.hidden = true;
      } else {
        if (/\/shorts\//.test(raw)) card.classList.add('dep--v');
        const probe = new Image();
        probe.onload = () => { if (poster) poster.style.backgroundImage = `url(${probe.src})`; };
        probe.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      }
      btn.addEventListener('click', () => {
        media.classList.add('is-playing'); btn.hidden = true;
        if (vid) { vid.muted = false; vid.controls = true; vid.play().catch(() => {}); vid.focus({ preventScroll: true }); return; }
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
        f.title = name || 'Vídeo da Praeservare'; f.allowFullscreen = true;
        f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        media.appendChild(f);
      });
      card.hidden = false; shown++;
    });
    wrap.hidden = !shown;
    if (empty) empty.hidden = !!shown;
  });

  /* ---------- Menu: destaque da seção visível ---------- */
  safe('spy', () => {
    const links = $$('.nav__link[data-spy]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const map = new Map(); links.forEach(l => map.set(l.dataset.spy, l));
    const secs = [...map.keys()].map(id => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(l => l.classList.toggle('is-active', l === map.get(e.target.id)));
      });
    }, { rootMargin: '-42% 0px -52% 0px' });
    secs.forEach(s => io.observe(s));
    addEventListener('scroll', () => { if (scrollY < 200) links.forEach(l => l.classList.remove('is-active')); }, { passive: true });
  });

  /* ---------- Revelação ao rolar ---------- */
  safe('reveal', () => {
    const els = $$('.reveal, [data-lines], .step');
    $$('[data-lines]').forEach(h => $$('.line__in', h).forEach((l, i) => l.style.setProperty('--d', (i * 130 + 80) + 'ms')));
    if (!('IntersectionObserver' in window) || reduceMotion) { els.forEach(el => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in'); io.unobserve(e.target);
      if (e.target.classList.contains('step')) markStep(e.target);
    }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(el => io.observe(el));
    setTimeout(() => els.forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-in'); }), 1400);
  });
  function markStep(step) {
    const wrap = step.closest('.steps'); if (!wrap) return;
    const idx = $$('.step', wrap).indexOf(step);
    const cur = +(wrap.style.getPropertyValue('--k') || 0);
    if (idx > cur) wrap.style.setProperty('--k', idx);
  }

  /* ---------- Contadores ---------- */
  safe('counters', () => {
    const els = $$('[data-count]');
    if (!els.length) return;
    const run = (el) => {
      const m = (el.textContent || '').trim().match(/^(\D*)([\d.,]+)(.*)$/);
      if (!m) return;
      const target = parseFloat(m[2].replace(/\./g, '').replace(',', '.')), pre = m[1], suf = m[3];
      if (!isFinite(target) || reduceMotion) return;
      const dur = 1700, t0 = performance.now();
      const fmt = (v) => Math.round(v).toLocaleString('pt-BR');
      const step = (t) => {
        const p = clamp((t - t0) / dur, 0, 1), e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        el.textContent = pre + fmt(target * e) + suf;
        if (p < 1) requestAnimationFrame(step); else el.textContent = pre + m[2] + suf;
      };
      el.textContent = pre + '0' + suf;
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: .6 });
    els.forEach(el => io.observe(el));
  });

  /* ---------- Brilho que segue o cursor nos cartões + luz de fundo ---------- */
  safe('spotlight', () => {
    if (!finePointer) return;
    let glow = $('.cursor-glow');
    if (!glow) { glow = document.createElement('div'); glow.className = 'cursor-glow'; glow.setAttribute('aria-hidden', 'true'); document.body.appendChild(glow); }
    let gx = 0, gy = 0, pend = false;
    document.addEventListener('pointermove', e => {
      const c = e.target.closest && e.target.closest('.card');
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
      gx = e.clientX; gy = e.clientY;
      if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; glow.style.transform = `translate3d(${gx}px,${gy}px,0)`; glow.classList.add('is-on'); }); }
    }, { passive: true });
    document.addEventListener('pointerleave', () => glow.classList.remove('is-on'));
  });

  /* ---------- Botões magnéticos ---------- */
  safe('magnetic', () => {
    if (!finePointer || reduceMotion) return;
    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = `translate(${dx * 10}px,${dy * 8}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  });

  /* ---------- Ondas decorativas ---------- */
  safe('waves', () => {
    const NS = 'http://www.w3.org/2000/svg';
    $$('svg[data-waves]').forEach((svg, k) => {
      const n = +svg.dataset.waves || 10, W = 1200, H = 200;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none');
      const id = 'wg' + k;
      svg.innerHTML = `<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#3CCFF2" stop-opacity="0"/><stop offset=".25" stop-color="#3CCFF2"/><stop offset=".75" stop-color="#FF6B5E"/><stop offset="1" stop-color="#FF6B5E" stop-opacity="0"/></linearGradient></defs>`;
      for (let i = 0; i < n; i++) {
        const amp = 24 + 52 * Math.sin((i / (n - 1)) * Math.PI), ph = i * .42, fq = 1.6 + i * .05;
        let d = '';
        for (let x = -300; x <= W + 300; x += 12) {
          const y = H / 2 + Math.sin(x / W * Math.PI * 2 * fq + ph) * amp * Math.sin(x / W * Math.PI);
          d += (d ? 'L' : 'M') + x + ' ' + y.toFixed(1);
        }
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d); p.setAttribute('stroke', `url(#${id})`); p.setAttribute('stroke-opacity', (.18 + .5 * (i / n)).toFixed(2));
        if (!reduceMotion) p.style.animation = `wave-drift ${16 + i * 1.6}s ease-in-out ${-i * 1.1}s infinite alternate`;
        svg.appendChild(p);
      }
    });
    if (!$('#wave-style')) {
      const st = document.createElement('style'); st.id = 'wave-style';
      st.textContent = '@keyframes wave-drift{from{transform:translateX(-90px)}to{transform:translateX(90px)}}';
      document.head.appendChild(st);
    }
  });

  /* ---------- Faixa de palavras ---------- */
  safe('marquee', () => {
    $$('.marquee__track').forEach(t => {
      const g = t.firstElementChild; if (!g) return;
      const c = g.cloneNode(true); c.setAttribute('aria-hidden', 'true'); t.appendChild(c);
    });
  });

  /* ---------- Hero: rede de partículas + paralaxe do átomo ---------- */
  safe('hero', () => {
    const hero = $('.hero'); if (!hero) return;
    const canvas = $('.hero__canvas', hero);
    if (canvas && canvas.getContext) {
      const ctx = canvas.getContext('2d');
      let w = 0, h = 0, dpr = 1, parts = [], raf = 0, running = false;
      const mouse = { x: -999, y: -999 };
      const COLORS = ['60,207,242', '60,207,242', '123,227,250', '255,107,94'];
      const build = () => {
        const r = hero.getBoundingClientRect(); w = r.width; h = r.height;
        dpr = Math.min(devicePixelRatio || 1, 1.75);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const n = Math.round(clamp((w * h) / 16500, 26, 92));
        parts = Array.from({ length: n }, () => ({
          x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .34, vy: (Math.random() - .5) * .34,
          r: .8 + Math.random() * 1.7, c: COLORS[(Math.random() * COLORS.length) | 0], t: Math.random() * 6.28
        }));
      };
      const draw = (dt) => {
        ctx.clearRect(0, 0, w, h);
        const D = 132, D2 = D * D;
        for (const p of parts) {
          p.t += dt * .0012;
          if (!reduceMotion) {
            p.x += p.vx; p.y += p.vy;
            const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
            if (d2 < 150 * 150 && d2 > 1) { const f = (1 - Math.sqrt(d2) / 150) * .6; p.x += dx / Math.sqrt(d2) * f; p.y += dy / Math.sqrt(d2) * f; }
            if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
            if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
          }
        }
        for (let i = 0; i < parts.length; i++) {
          const a = parts[i];
          for (let j = i + 1; j < parts.length; j++) {
            const b = parts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
            if (d2 < D2) {
              const al = (1 - Math.sqrt(d2) / D) * .34;
              ctx.strokeStyle = `rgba(${a.c},${al.toFixed(3)})`; ctx.lineWidth = .8;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
          const mdx = a.x - mouse.x, mdy = a.y - mouse.y, md2 = mdx * mdx + mdy * mdy;
          if (md2 < 170 * 170) {
            ctx.strokeStyle = `rgba(255,255,255,${((1 - Math.sqrt(md2) / 170) * .28).toFixed(3)})`; ctx.lineWidth = .8;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          }
        }
        for (const p of parts) {
          const tw = .55 + .45 * Math.sin(p.t * 3);
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832);
          ctx.fillStyle = `rgba(${p.c},${(.35 + .55 * tw).toFixed(2)})`; ctx.shadowColor = `rgba(${p.c},.9)`; ctx.shadowBlur = 8; ctx.fill();
        }
        ctx.shadowBlur = 0;
      };
      let last = 0;
      const loop = (t) => { if (!running) return; draw(Math.min(40, t - last || 16)); last = t; raf = requestAnimationFrame(loop); };
      const start = () => { if (running || reduceMotion) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
      const stop = () => { running = false; cancelAnimationFrame(raf); };
      build(); draw(16);
      let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); draw(16); }, 180); });
      if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : stop()), { threshold: 0 }).observe(hero);
      else start();
      document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
      hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; }, { passive: true });
      hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    }

    /* paralaxe do átomo */
    const tilt = $('.hv__tilt', hero);
    if (tilt && !reduceMotion) {
      let tx = 0, ty = 0, cx = 0, cy = 0, run = false;
      const loop = () => {
        cx += (tx - cx) * .08; cy += (ty - cy) * .08;
        tilt.style.transform = `perspective(1100px) rotateY(${(cx * 11).toFixed(2)}deg) rotateX(${(-cy * 9).toFixed(2)}deg)`;
        if (Math.abs(tx - cx) + Math.abs(ty - cy) > .002) requestAnimationFrame(loop); else run = false;
      };
      const kick = () => { if (!run) { run = true; requestAnimationFrame(loop); } };
      if (finePointer) {
        hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; kick(); }, { passive: true });
        hero.addEventListener('pointerleave', () => { tx = ty = 0; kick(); });
      }
    }
    /* orbes sobem devagar com a rolagem */
    const orbs = $$('.orb[data-speed]', hero);
    if (orbs.length && !reduceMotion) {
      addEventListener('scroll', () => {
        const y = scrollY; if (y > innerHeight * 1.4) return;
        orbs.forEach(o => { o.style.transform = `translate3d(0,${(y * parseFloat(o.dataset.speed)).toFixed(1)}px,0)`; });
      }, { passive: true });
    }
  });

  /* ---------- Perguntas frequentes (abre e fecha com animação) ---------- */
  safe('faq', () => {
    const items = $$('.faq__item');
    const anim = (item, open) => {
      const panel = $('.faq__a', item);
      if (reduceMotion || !panel.animate) { item.open = open; return; }
      if (item._a) item._a.cancel();
      if (open) {
        item.open = true;
        const h = panel.scrollHeight;
        item._a = panel.animate({ height: ['0px', h + 'px'], opacity: [0, 1] }, { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)' });
        item._a.onfinish = () => { item._a = null; };
      } else {
        const h = panel.offsetHeight;
        item._a = panel.animate({ height: [h + 'px', '0px'], opacity: [1, 0] }, { duration: 340, easing: 'cubic-bezier(.65,0,.35,1)' });
        item._a.onfinish = () => { item.open = false; item._a = null; };
      }
    };
    items.forEach(item => {
      $('summary', item).addEventListener('click', e => {
        e.preventDefault();
        const willOpen = !item.open || !!item._closing;
        if (willOpen) items.forEach(o => { if (o !== item && o.open) anim(o, false); });
        anim(item, item.open ? false : true);
      });
    });
    document.addEventListener('cms-reveal', e => {
      const det = e.target.closest && e.target.closest('details'); if (det && !det.open) det.open = true;
    });
  });

  /* ---------- Formulários → WhatsApp ---------- */
  safe('forms', () => {
    const maskPhone = (v) => {
      const d = v.replace(/\D/g, '').slice(0, 11);
      if (d.length > 6) return `(${d.slice(0, 2)}) ${d.slice(2, d.length > 10 ? 7 : 6)}-${d.slice(d.length > 10 ? 7 : 6)}`;
      if (d.length > 2) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
      return d;
    };
    $$('form[data-wa-form]').forEach(form => {
      const nome = $('[name="nome"]', form), whats = $('[name="whats"]', form), cidade = $('[name="cidade"]', form);
      const setErr = (el, id, msg) => {
        const out = $('#' + id); if (out) out.textContent = msg;
        if (el) { if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }
      };
      if (whats) whats.addEventListener('input', () => { whats.value = maskPhone(whats.value); });
      form.addEventListener('submit', e => {
        e.preventDefault();
        let ok = true;
        const n = (nome.value || '').trim();
        if (n.length < 2) { setErr(nome, form.id + '-e-nome', 'Escreva o seu nome.'); ok = false; } else setErr(nome, form.id + '-e-nome', '');
        const digits = (whats.value || '').replace(/\D/g, '');
        if (digits.length < 10) { setErr(whats, form.id + '-e-whats', 'Digite o DDD e o número.'); ok = false; } else setErr(whats, form.id + '-e-whats', '');
        const radios = $$('input[name="interesse"]', form), interesse = $('input[name="interesse"]:checked', form);
        if (radios.length) { if (!interesse) { setErr(null, form.id + '-e-int', 'Escolha uma opção.'); ok = false; } else setErr(null, form.id + '-e-int', ''); }
        if (!ok) { const bad = $('[aria-invalid="true"]', form); if (bad) bad.focus(); return; }
        const c = cidade ? (cidade.value || '').trim() : '';
        const intro = (form.dataset.msg || 'Vim pelo site da Praeservare e tenho interesse em').trim().replace(/[\s.]+$/, '');
        const msg = `Olá! Meu nome é ${n}${c ? ` e sou de ${c}` : ''}. ${intro}${interesse ? ' ' + interesse.value : ''}. Meu WhatsApp: ${whats.value}.`;
        toast('Abrindo o WhatsApp com a sua mensagem…');
        const a = document.createElement('a');
        a.href = waLink(msg); a.target = '_blank'; a.rel = 'noopener';
        document.body.appendChild(a); a.click(); a.remove();
      });
    });
  });

  /* ---------- YouTube: player + episódios ---------- */
  safe('video', () => {
    const box = $('#video'); if (!box) return;
    const facade = $('.video__facade', box), poster = $('.video__poster', box);
    const embed = (src) => {
      const f = document.createElement('iframe');
      f.src = src; f.title = 'Vídeo do canal Praeservare'; f.loading = 'lazy'; f.allowFullscreen = true;
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      box.appendChild(f); if (facade) facade.hidden = true;
    };
    const playId = (id) => embed(`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`);
    if (CONFIG.youtubeVideoId && poster) {
      const probe = new Image(); probe.onload = () => { poster.src = probe.src; }; probe.src = `https://i.ytimg.com/vi/${CONFIG.youtubeVideoId}/hqdefault.jpg`;
    }
    if (facade) facade.addEventListener('click', () => {
      if (CONFIG.youtubeVideoId) playId(CONFIG.youtubeVideoId);
      else if (CONFIG.youtubeChannelId) embed(`https://www.youtube-nocookie.com/embed/videoseries?list=UU${CONFIG.youtubeChannelId.slice(2)}&autoplay=1&rel=0`);
      else if (CONFIG.youtube) window.open(CONFIG.youtube, '_blank', 'noopener');
    });
    $$('a[data-episode]').forEach(a => {
      const id = ytId(a.dataset.videoId);
      a.hidden = !id;   /* episódio sem vídeo fica oculto */
      if (id) {
        const th = $('.ep__thumb', a);
        if (th) { const probe = new Image(); probe.onload = () => { th.style.backgroundImage = `url(${probe.src})`; th.classList.add('has-photo'); }; probe.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; }
      }
      a.addEventListener('click', e => {
        e.preventDefault();
        if (id) { $$('iframe', box).forEach(f => f.remove()); if (facade) facade.hidden = false; playId(id); box.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); }
        else if (CONFIG.youtube) window.open(CONFIG.youtube, '_blank', 'noopener');
      });
    });
    const grid = $('.eps');
    if (grid) {
      const n = $$('a[data-episode]:not([hidden])', grid).length;
      grid.classList.toggle('eps--2', n === 2); grid.classList.toggle('eps--1', n === 1);
      const wrapEps = grid.closest('.episodes'); if (wrapEps) wrapEps.hidden = n === 0;
    }
  });

  /* ---------- Selo da linha do produto (Nipponflex / E-Energy) ---------- */
  const tagLinha = (el) => {
    const t = (el.textContent || '').toLowerCase();
    if (/e-?\s?energy/.test(t)) el.dataset.linha = 'e';
    else if (/nipponflex/.test(t)) el.dataset.linha = 'n';
    else delete el.dataset.linha;
  };
  $$('.line-badge').forEach(tagLinha);
  document.addEventListener('cms-updated', e => { if (e.target.classList && e.target.classList.contains('line-badge')) tagLinha(e.target); });

  /* ---------- Página de produtos ---------- */
  safe('produtos', () => {
    const cats = $$('.cat'); if (!cats.length) return;
    const tabs = $$('.cat-tab'), tool = $('.ptool');
    const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const setToolH = () => { if (tool) root.style.setProperty('--ptool-h', tool.offsetHeight + 'px'); };
    setToolH(); addEventListener('resize', setToolH);

    /* aba ativa conforme a rolagem */
    const setActive = (id) => {
      tabs.forEach(t => {
        const on = t.getAttribute('href') === '#' + id;
        t.classList.toggle('is-active', on); t.setAttribute('aria-current', on ? 'true' : 'false');
        if (on) { const sc = t.parentElement; try { sc.scrollTo({ left: t.offsetLeft - sc.clientWidth / 2 + t.clientWidth / 2, behavior: 'smooth' }); } catch (e) {} }
      });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActive(e.target.id); }), { rootMargin: '-34% 0px -58% 0px' });
      cats.forEach(c => io.observe(c));
    }

    /* busca e filtro por linha */
    const input = $('#psearch'), segs = $$('.seg[data-linha]'), count = $('#pcount'), empty = $('#pempty');
    const state = { q: '', linha: 'all' };
    const prods = $$('.prod');
    prods.forEach(p => {
      p._txt = fold([$('[data-prod-nome]', p), $('.prod__tag', p), $('.prod__body > p', p), $('.prod__specs', p)].map(x => x ? x.textContent : '').join(' '));
    });
    const apply = () => {
      const toks = fold(state.q).split(/\s+/).filter(Boolean);
      let total = 0;
      prods.forEach(p => {
        p._txt = fold([$('[data-prod-nome]', p), $('.prod__tag', p), $('.prod__body > p', p), $('.prod__specs', p)].map(x => x ? x.textContent : '').join(' '));
        const lb = $('.prod__linha', p); const ln = lb ? (lb.dataset.linha || '') : '';
        const okL = state.linha === 'all' || ln === state.linha;
        const okQ = toks.every(t => p._txt.includes(t));
        p.hidden = !(okL && okQ); if (!p.hidden) total++;
      });
      cats.forEach(c => {
        let any = false;
        $$('.prod-grid', c).forEach(g => {
          const vis = $$('.prod:not([hidden])', g).length > 0; any = any || vis;
          g.hidden = !vis; const sub = g.previousElementSibling; if (sub && sub.classList.contains('cat__sub')) sub.hidden = !vis;
        });
        c.hidden = !any;
      });
      tabs.forEach(t => { const c = document.getElementById(t.getAttribute('href').slice(1)); t.hidden = !!(c && c.hidden); });
      if (count) count.textContent = total;
      if (empty) empty.classList.toggle('is-on', total === 0);
      setToolH();
    };
    if (input) input.addEventListener('input', () => { state.q = input.value; apply(); });
    segs.forEach(s => s.addEventListener('click', () => {
      state.linha = s.dataset.linha; segs.forEach(o => o.setAttribute('aria-pressed', String(o === s))); apply();
    }));
    const reset = $('[data-reset]');
    if (reset) reset.addEventListener('click', () => { state.q = ''; state.linha = 'all'; if (input) input.value = ''; segs.forEach(o => o.setAttribute('aria-pressed', String(o.dataset.linha === 'all'))); apply(); });
    apply();

    /* janela com os detalhes do produto */
    const modal = $('#pmodal'); if (!modal || typeof modal.showModal !== 'function') return;
    const m = (s) => $(s, modal);
    const prodMsg = (($('[data-prod-msg]') || {}).dataset || {}).prodMsg || 'Olá! Vim pelo site da Praeservare e quero saber mais sobre o produto:';
    let lastFocus = null;
    const open = (card) => {
      const nome = ($('[data-prod-nome]', card) || {}).textContent || '';
      m('[data-m-tag]').textContent = ($('.prod__tag', card) || {}).textContent || '';
      m('[data-m-title]').textContent = nome.trim();
      m('[data-m-text]').textContent = ($('.prod__body > p', card) || {}).textContent || '';
      const img = $('.prod__media img', card), mi = m('[data-m-img]');
      const src = img ? img.getAttribute('src') : '';
      const mbg = m('[data-m-img-bg]');
      if (src) { mi.src = src; mi.alt = img.alt || nome; mi.hidden = false; if (mbg) { mbg.src = src; mbg.hidden = false; } } else { mi.removeAttribute('src'); mi.hidden = true; if (mbg) { mbg.removeAttribute('src'); mbg.hidden = true; } }
      const lb = $('.prod__linha', card), mb = m('[data-m-linha]');
      mb.textContent = lb ? lb.textContent : ''; if (lb && lb.dataset.linha) mb.dataset.linha = lb.dataset.linha; else delete mb.dataset.linha;
      const specs = m('[data-m-specs]'), src2 = $('.prod__specs', card);
      specs.innerHTML = src2 ? src2.innerHTML : ''; specs.hidden = !specs.children.length;
      const wa = m('[data-m-wa]'); wa.href = waLink(`${prodMsg.trim()} ${nome.trim()}.`); openNew(wa);
      const waLbl = m('[data-m-wa-label]'), srcLbl = $('[data-cms="prod.botao"]');
      if (waLbl && srcLbl && srcLbl.textContent.trim()) waLbl.textContent = srcLbl.textContent.trim();
      lastFocus = document.activeElement;
      modal.showModal(); root.classList.add('no-scroll');
      m('.pmodal__body').scrollTop = 0;
    };
    const close = () => { if (modal.open) modal.close(); };
    modal.addEventListener('close', () => { root.classList.remove('no-scroll'); if (lastFocus && lastFocus.focus) lastFocus.focus(); });
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    m('.pmodal__close').addEventListener('click', close);
    $$('[data-close]', modal).forEach(b => b.addEventListener('click', close));
    document.addEventListener('click', e => {
      const trg = e.target.closest && e.target.closest('[data-open-prod]');
      if (!trg || inPreview) return;
      e.preventDefault();
      const card = trg.closest('.prod'); if (card) open(card);
    });
  });

  /* ---------- Ano no rodapé ---------- */
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- Painel do site: mostra o item que está sendo editado ---------- */
  document.addEventListener('cms-reveal', e => {
    const t = e.target, det = t.closest && t.closest('details');
    if (det && !det.open) det.open = true;
  });

  /* ---------- Pronto ---------- */
  root.classList.add('is-ready');
})();
