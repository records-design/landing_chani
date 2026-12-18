// ===== Medición (Google Analytics 4) =====
// Se activa solo si hay un ID en <meta name="ga-id">. Sin publicidad personalizada (es un sitio para chicos).
const track = (() => {
  const id = (document.querySelector('meta[name="ga-id"]') || {}).content;
  if (!id) return () => {};
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false, anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.appendChild(s);
  return (name, params) => gtag('event', name, params || {});
})();
document.addEventListener('click', e => {
  const a = e.target.closest('a, button');
  if (!a) return;
  const href = a.getAttribute('href') || '';
  const donde = a.closest('.sub-float') ? 'boton_flotante' : ((a.closest('section, header, footer') || {}).id || a.closest('header, footer')?.tagName.toLowerCase() || 'pagina');
  if (href.includes('sub_confirmation')) track('click_suscribirse', { ubicacion: donde });
  else if (href.includes('primevideo') || href.includes('amazon')) track('click_prime_video', { ubicacion: donde });
  else if (a.matches('.dl-item')) track('descarga_cuaderno', { archivo: 'cuaderno-navidad' });
  else if (a.matches('.yt')) track('play_video', { video: a.dataset.id, titulo: a.getAttribute('aria-label') || '' });
  else if (a.matches('.platform')) track('click_red_social', { red: a.textContent.trim() });
});

// Nav: fondo al hacer scroll
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 30);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Menú mobile/tablet
const toggle = document.getElementById('navToggle');
const links = document.getElementById('navLinks');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', open);
});
links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  links.classList.remove('is-open');
  toggle.setAttribute('aria-expanded', 'false');
}));

// Aparición suave al scrollear
const targets = document.querySelectorAll('.title, .subtitle, .song, .vcard:not(.carousel__item), .prime__text, .prime__video, .about__text, .about__imgs, .platform');
targets.forEach(el => el.classList.add('reveal'));
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  targets.forEach(el => io.observe(el));
} else {
  targets.forEach(el => el.classList.add('is-visible'));
}

// Videos de YouTube: se cargan recién al hacer clic
// Playlists del canal: al terminar un video, invitamos a seguir mirando en YouTube (ahí sigue la reproducción)
const LISTAS = { musica: 'PLTrBJxJSs6ithSS3OiDvyS-ca_kWRw-l9', cuentos: 'PLTrBJxJSs6ivGqA5cMCx1mUL9KCaz-MyJ', navidad: 'PLT3dg_CAxyvA', manualidades: 'PLTrBJxJSs6it8QQ0gKXC7GCJ-pWwrUM9V' };
const listaDe = el => el.closest('#manualidades') ? LISTAS.manualidades : el.closest('.xmas-songs') ? LISTAS.navidad : el.closest('#cuentos, #chani-animada, .video-modal') ? LISTAS.cuentos : el.closest('#videos, #canciones') ? LISTAS.musica : '';
const embedSrc = id => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&enablejsapi=1`;
function alTerminar(iframe, caja, id, lista) {
  iframe.addEventListener('load', () => {
    iframe.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: id, channel: 'widget' }), '*');
  });
  const onMsg = e => {
    if (e.source !== iframe.contentWindow) return;
    let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    const estado = d && (d.event === 'onStateChange' ? d.info : d.info && d.info.playerState);
    if (estado !== 0 || caja.querySelector('.yt-end')) return;
    const url = `https://www.youtube.com/watch?v=${id}${lista ? '&list=' + lista : ''}`;
    const fin = document.createElement('div');
    fin.className = 'yt-end';
    fin.innerHTML = `<p class="yt-end__title">¿Querés ver más?</p>
      <a class="btn btn--youtube yt-end__go" href="${url}" target="_blank" rel="noopener">Seguí mirando en YouTube</a>
      <button class="yt-end__again" type="button">Ver de nuevo</button>`;
    fin.querySelector('.yt-end__go').addEventListener('click', () => track('seguir_en_youtube', { video: id }));
    fin.querySelector('.yt-end__again').addEventListener('click', ev => {
      ev.stopPropagation(); fin.remove(); iframe.src = embedSrc(id);
    });
    caja.appendChild(fin);
  };
  window.addEventListener('message', onMsg);
}

document.querySelectorAll('.yt').forEach(btn => btn.addEventListener('click', () => {
  if (btn.querySelector('iframe')) return;
  const f = document.createElement('iframe');
  f.src = embedSrc(btn.dataset.id);
  alTerminar(f, btn.parentElement, btn.dataset.id, listaDe(btn));
  f.title = btn.getAttribute('aria-label') || 'Video de El Mundo de Chani';
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  btn.appendChild(f);
}));

// Carrusel de cuentos con flechas
document.querySelectorAll('[data-carousel]').forEach(c => {
  const track = c.querySelector('.carousel__track');
  const prev = c.querySelector('[data-dir="-1"]');
  const next = c.querySelector('[data-dir="1"]');
  const update = () => {
    prev.disabled = track.scrollLeft <= 4;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
  };
  [prev, next].forEach(b => b.addEventListener('click', () => {
    track.scrollBy({ left: Number(b.dataset.dir) * track.clientWidth * 0.9, behavior: 'smooth' });
  }));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
});

// Chani animada: aparece girando y con los botones de personajes se transforma
(() => {
  const card = document.getElementById('magicCard');
  if (!card) return;
  const faces = [...card.querySelectorAll('.magic__face')];
  const avatars = [...document.querySelectorAll('.avatar[data-face]')];
  const cap = document.getElementById('magicCaption');
  const watch = document.getElementById('watchTale');
  const modal = document.getElementById('videoModal');
  const frame = modal && modal.querySelector('.video-modal__frame');
  let n = 0, busy = false;
  const sparkle = () => { card.classList.remove('is-sparkling'); void card.offsetWidth; card.classList.add('is-sparkling'); };
  const setFace = k => {
    if (busy || k === n) return; busy = true;
    card.classList.remove('is-waiting', 'is-entering', 'is-spinning'); void card.offsetWidth;
    card.classList.add('is-spinning'); sparkle();
    avatars.forEach((a, m) => a.setAttribute('aria-pressed', m === k));
    setTimeout(() => {
      faces[n].classList.remove('is-active');
      n = k;
      faces[n].classList.add('is-active');
      card.parentElement.dataset.who = (faces[n].className.match(/magic__face--(\w+)/) || [])[1] || '';
      if (cap) { cap.textContent = faces[n].dataset.say; cap.classList.remove('is-pop'); void cap.offsetWidth; cap.classList.add('is-pop'); }
      if (watch) { watch.hidden = !faces[n].dataset.video; if (faces[n].dataset.watch) watch.textContent = faces[n].dataset.watch; }
    }, 350);
    setTimeout(() => { card.classList.remove('is-spinning'); busy = false; }, 720);
  };
  avatars.forEach(a => a.addEventListener('click', () => {
    setFace(Number(a.dataset.face));
    const grupo = a.closest('.avatars'); if (grupo) grupo.classList.remove('is-waiting');
    const tip = document.querySelector('.twin__tap'); if (tip) tip.classList.add('is-done');
  }));
  card.addEventListener('click', () => setFace((n + 1) % faces.length));
  // "Mirá el cuento" abre el video del personaje en una ventana grande
  if (watch && modal) {
    const close = () => { frame.innerHTML = ''; if (modal.open) modal.close(); };
    watch.addEventListener('click', () => {
      const f = faces[n];
      frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${f.dataset.video}?autoplay=1&rel=0&enablejsapi=1" title="${f.dataset.title}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
      alTerminar(frame.querySelector('iframe'), frame, f.dataset.video, LISTAS.cuentos);
      modal.showModal();
    });
    modal.querySelector('.video-modal__close').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    modal.addEventListener('close', () => { frame.innerHTML = ''; });
  }
  // entrada girando la primera vez que se ve
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    card.classList.add('is-waiting');
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      card.classList.remove('is-waiting');
      card.classList.add('is-entering');
      setTimeout(() => { sparkle(); card.classList.remove('is-entering'); }, 1500);
    }, { threshold: .5 });
    io.observe(card);
  }
})();

// Stickers de "Hola, soy Chani": entran en cascada con rebote al llegar a la sección
(() => {
  const stage = document.querySelector('.about__stage');
  if (!stage || !('IntersectionObserver' in window)) return;
  stage.classList.add('js-pop');
  stage.querySelectorAll('.sticker').forEach((s, i) => s.style.setProperty('--pd', (0.25 + i * 0.14).toFixed(2) + 's'));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { stage.classList.add('is-in'); io.disconnect(); }
  }), { threshold: 0.35 });
  io.observe(stage);
})();

// Descargable: el botón se habilita con un mail válido; al enviar guarda el mail y muestra la descarga
(() => {
  const form = document.getElementById('leadForm');
  if (!form) return;
  const input = document.getElementById('leadEmail');
  const button = document.getElementById('leadSubmit');
  const error = document.getElementById('leadError');
  const list = document.getElementById('downloads');
  const valido = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  try {
    const guardado = localStorage.getItem('chaniMail');
    if (guardado && valido(guardado)) { input.value = guardado; button.disabled = false; const h = document.getElementById('leadHint'); if (h) h.hidden = true; }
  } catch (err) {}
  input.addEventListener('input', () => {
    const ok = valido(input.value.trim());
    button.disabled = !ok;
    const hint = document.getElementById('leadHint');
    if (hint) hint.hidden = ok;
    if (ok) { error.hidden = true; input.classList.remove('is-invalid'); }
  });
  input.addEventListener('blur', () => {
    const v = input.value.trim();
    const mal = v !== '' && !valido(v);
    error.hidden = !mal;
    input.classList.toggle('is-invalid', mal);
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = input.value.trim().toLowerCase();
    if (!valido(email)) { error.hidden = false; input.focus(); return; }
    button.disabled = true;
    button.querySelector('.lead-form__btn-text').textContent = 'Enviando…';
    const endpoint = form.dataset.endpoint;
    if (endpoint) {
      try {
        await fetch(endpoint, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ email, origen: 'Cuaderno de Navidad Chani' }) });
      } catch (err) {}
    }
    try { localStorage.setItem('chaniMail', email); } catch (err) {}
    track('registro_mail', { origen: 'cuaderno-navidad' });
    form.hidden = true;
    list.hidden = false;
    list.querySelector('a').focus({ preventScroll: true });
  });
})();

// Botón flotante "Suscribite": aparece cuando ya no se ven los botones del hero y se esconde en el cierre/pie
(() => {
  const btn = document.getElementById('subFloat');
  const ctas = document.querySelector('.hero__ctas');
  if (!btn || !ctas || !('IntersectionObserver' in window)) return;
  const ocultos = new Set();
  const update = () => {
    const show = ocultos.has('hero') && !ocultos.has('fin');
    btn.classList.toggle('is-visible', show);
    btn.setAttribute('aria-hidden', show ? 'false' : 'true');
    btn.tabIndex = show ? 0 : -1;
  };
  new IntersectionObserver(([e]) => { e.isIntersecting ? ocultos.delete('hero') : ocultos.add('hero'); update(); }).observe(ctas);
  const fin = [document.querySelector('.closing'), document.querySelector('.footer')].filter(Boolean);
  const vis = new Set();
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); vis.size ? ocultos.add('fin') : ocultos.delete('fin'); update(); });
  fin.forEach(el => io.observe(el));
})();

// Aviso de estreno: aparece a los pocos segundos, una sola vez por video
(() => {
  const box = document.getElementById('premiere');
  if (!box) return;
  const key = 'chaniEstreno-' + box.dataset.video;
  try { if (localStorage.getItem(key)) return; } catch (err) {}
  const cerrar = () => {
    box.classList.remove('is-visible');
    document.body.classList.remove('premiere-open');
    setTimeout(() => { box.hidden = true; }, 400);
    try { localStorage.setItem(key, '1'); } catch (err) {}
  };
  let listo = false, scrolleo = false;
  const mostrar = () => {
    if (!listo || !scrolleo || !box.hidden) return;
    box.hidden = false;
    document.body.classList.add('premiere-open');
    requestAnimationFrame(() => box.classList.add('is-visible'));
  };
  setTimeout(() => { listo = true; mostrar(); }, 3000);
  const onScroll = () => { if (window.scrollY > window.innerHeight * 0.6) { scrolleo = true; window.removeEventListener('scroll', onScroll); mostrar(); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  box.querySelector('.premiere__close').addEventListener('click', cerrar);
  box.querySelector('.premiere__go').addEventListener('click', () => {
    track('click_estreno', { video: box.dataset.video });
    cerrar();
    const card = document.querySelector(box.dataset.target);
    if (!card) return;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => card.querySelector('.yt')?.click(), 700);
  });
})();

// Menú: marca la sección en la que estás
(() => {
  const links = [...document.querySelectorAll('.nav__links a[href^="#"]:not(.btn)')];
  const map = new Map();
  links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) map.set(s, a); });
  if (!map.size || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(l => { l.classList.remove('is-current'); l.removeAttribute('aria-current'); });
      const a = map.get(e.target); a.classList.add('is-current'); a.setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  map.forEach((a, s) => io.observe(s));
})();

// Botón "Escuchá / Mirá" de las tarjetas destacadas: reproduce el video de la tarjeta
document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => {
  const yt = b.closest('figure')?.querySelector('.yt');
  if (yt) yt.click();
}));

document.getElementById('year').textContent = new Date().getFullYear();
