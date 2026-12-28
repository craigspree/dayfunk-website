/* Makes each page work: tabs, filters, the player and the flyer viewer. render.js turns the lists in /content into HTML. No libraries. */
import render from '/render.js';
(async () => {
const lists = await Promise.all(['events','mixes','artists','raffle','people','goods'].map(n => fetch(`/content/${n}.json`).then(r => r.json())));
const {PAGES: DRAW, EVENTS, MIX, RAFFLE, artist, esc, flyer, flyerWall, goodsShelf, list, listen, listenDates, long, picture, setRow} = render(...lists);
const $ = id => document.getElementById(id);
const smooth = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
const query = () => new URLSearchParams(location.search);
/* Cloudflare usually sends the page already filled in and marks those parts data-ready. Anything not marked is drawn here. */
const fill = html => Object.entries(html).forEach(([id, h]) => { const el = $(id); if (el.hasAttribute('data-ready')) el.removeAttribute('data-ready'); else el.innerHTML = h; });

/* ---- pages ---- */
const PAGES = {
home() {
  const {html, gone, event} = DRAW.home();
  gone.forEach(id => $(id)?.remove()); // no big flyer until a party is coming up; once it's over it joins the others in the archive
  fill(html);
  if (event && !$('google-event')) { const x = document.createElement('script'); x.type = 'application/ld+json'; x.id = 'google-event'; x.textContent = event; document.head.append(x); }
  $('listen-tabs').onclick = ev => { const b = ev.target.closest('[data-party]'); if (b) { stop(); fill(listen(b.dataset.party)); label(); $('listen-tabs').querySelector('.on').focus(); } };
  yearJumps($('strip'));
  $('prizes').addEventListener('pointerover', ev => { const b = ev.target.closest('[data-prize]'); if (b && ev.pointerType === 'mouse') prize(+b.dataset.prize); });
},
about() { fill(DRAW.about().html); },
flyers() {
  const q = query(); let year = q.get('year') || 'All';
  fill(DRAW.flyers(q).html); $('f-artist').value = q.get('artist') || '';
  const mark = () => {
    const a = $('f-artist').value;
    document.querySelectorAll('[data-fy]').forEach(b => { b.classList.toggle('on', b.dataset.fy === year); b.setAttribute('aria-pressed', b.dataset.fy === year); });
    const p = new URLSearchParams(); if (year !== 'All') p.set('year', year); if (a) p.set('artist', a);
    history.replaceState(history.state, '', location.pathname + (p.size ? '?' + p : ''));
  };
  const draw = () => { fill(flyerWall(year, $('f-artist').value)); mark(); };
  $('f-year').onclick = e => { const b = e.target.closest('[data-fy]'); if (b) { year = b.dataset.fy; draw(); } };
  $('f-artist').onchange = draw; mark();
},
mixes() {
  fill(DRAW.mixes().html);
  const more = $('booth-more'), rest = [...document.querySelectorAll('#booth a[hidden]')];
  more.hidden = !rest.length; more.textContent = `Show all ${rest.length + 8} photos`;
  more.onclick = () => { rest.forEach(a => { a.hidden = false; }); more.hidden = true; rest[0].focus({preventScroll:true}); };
},
artist() {
  const p = DRAW.artist(query()); fill(p.html);
  if (p.missing) { document.querySelector('meta[name=robots]').content = 'noindex'; return; }
  document.title = p.title; document.querySelector('.artist').classList.toggle('with-selfie', p.selfie);
  if (!document.querySelector('link[rel=canonical]')) document.head.insertAdjacentHTML('beforeend', `<link rel="canonical" href="${p.url}">`);
},
free() { fill(DRAW.free().html); },
people() { fill(DRAW.people().html); },
goods() {
  fill(DRAW.goods(query()).html);
  $('g-type').onclick = e => { const b = e.target.closest('[data-gt]'); if (b) { fill(goodsShelf(b.dataset.gt)); $('g-type').querySelector('.on').focus(); } };
}};

function prize(i) { [...$('raffle-img').children].forEach((x,n) => x.classList.toggle('on', n === i)); [...$('prizes').children].forEach((x,n) => { x.classList.toggle('on', n === i); x.setAttribute('aria-pressed', n === i); }); }
function yearJumps(el) {
  const years = [...new Set([...el.children].map(b => b.dataset.flyer.slice(0,4)))], first = y => el.querySelector(`[data-flyer^="${y}"]`);
  $('years').innerHTML = years.map(y => `<button data-year="${y}">${y}</button>`).join('');
  const mark = () => { if (!el.isConnected) return removeEventListener('resize', mark); const x = el.scrollLeft + el.clientWidth * .3; let cur = years[0]; years.forEach(y => { if (first(y).offsetLeft - el.offsetLeft <= x) cur = y; }); if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) cur = years.at(-1); document.querySelectorAll('[data-year]').forEach(b => { b.classList.toggle('on', b.dataset.year === cur); b.setAttribute('aria-pressed', b.dataset.year === cur); }); };
  $('years').onclick = e => { const b = e.target.closest('[data-year]'); if (b) el.scrollTo({left: first(b.dataset.year).offsetLeft - el.offsetLeft, behavior: smooth()}); };
  el.addEventListener('scroll', mark, {passive:true}); addEventListener('resize', mark); mark();
}

/* ---- player: opens where you pressed play, one at a time, and never follows you to another page ---- */
const label = () => document.querySelectorAll('[data-play]').forEach(b => { const on = b.classList.contains('on'); b.setAttribute('aria-label', `${on ? 'Stop' : 'Play'} ${b.dataset.name}`); });
const stop = () => { document.querySelectorAll('.embed').forEach(x => x.remove()); document.querySelectorAll('[data-play].on').forEach(b => b.classList.remove('on')); label(); };
const play = b => {
  if (b.classList.contains('on')) return stop();
  stop(); b.classList.add('on'); label();
  const f = document.createElement('div'); f.className = 'embed';
  f.innerHTML = `<iframe title="SoundCloud player: ${esc(b.dataset.name)}" allow="autoplay; encrypted-media" src="https://w.soundcloud.com/player/?url=${encodeURIComponent('https://api.soundcloud.com/tracks/' + b.dataset.play)}&color=%23f2551d&auto_play=true&show_comments=false&hide_related=true&show_reposts=false&show_teaser=false"></iframe>`;
  (b.closest('.covers') || b).after(f); f.scrollIntoView({block:'nearest', behavior: smooth()});
};

/* ---- flyer viewer ---- */
$('viewer').addEventListener('close', stop);
let at = 0;
const view = d => {
  stop();
  at = EVENTS.findIndex(e => e.date === d); const e = EVENTS[at], sets = MIX.live.filter(m => m.date === d), r = !e.popup && RAFFLE.past.find(x => x.month === d.slice(0,7));
  $('v-img').src = flyer(d); $('v-img').alt = `${picture(e)}, ${long(d)}`;
  $('v-date').textContent = e.venue ? `${long(d)}, ${e.venue}` : long(d); $('v-name').innerHTML = e.guests.length ? e.guests.map(artist).join(' &amp; ') : esc(e.name);
  $('v-support').innerHTML = e.support.length ? (e.guests.length ? 'With ' : '') + list(e.support.map(artist)) + '.' : ''; $('v-note').textContent = e.note || '';
  $('v-sets').innerHTML = sets.length ? '<h3>Recorded that day</h3>' + `<div class="set-list">${sets.map(m => setRow(m)).join('')}</div>` : '';
  $('v-prize').textContent = r ? `Raffle prize: ${r.prize}.` : '';
  $('v-prev').disabled = at === 0; $('v-next').disabled = at === EVENTS.length - 1;
  label(); if (!$('viewer').open) $('viewer').showModal(); $('viewer').scrollTop = 0;
};
$('v-close').onclick = () => $('viewer').close();
$('v-prev').onclick = () => view(EVENTS[at-1].date); $('v-next').onclick = () => view(EVENTS[at+1].date);
$('viewer').addEventListener('click', e => { if (e.target === $('viewer')) $('viewer').close(); });

/* ---- page start ---- */
const menu = o => { $('nav').classList.toggle('open', o); $('menu-btn').setAttribute('aria-expanded', o); $('menu-btn').textContent = o ? 'Close' : 'Menu'; };
const start = () => {
  PAGES[document.querySelector('main').dataset.page]?.(); label(); menu(false);
  document.querySelectorAll('.head nav a').forEach(a => a.pathname === location.pathname && a.origin === location.origin ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
};
const land = (y) => { const t = location.hash && $(location.hash.slice(1)); if (t && y == null) t.scrollIntoView({behavior:'instant'}); else scrollTo({top: y || 0, behavior:'instant'}); };
history.scrollRestoration = 'manual';
addEventListener('pagehide', () => { stop(); history.replaceState({y: scrollY}, ''); });

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-play],[data-flyer],[data-prize]');
  if (b) {
    if (b.dataset.play) play(b);
    else if (b.dataset.flyer) view(b.dataset.flyer); else prize(+b.dataset.prize);
  }
});
$('menu-btn').onclick = () => menu(!$('nav').classList.contains('open'));
addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

start(); land(history.state?.y);
/* once the font and images have settled, line a linked heading up again, unless the visitor has already moved */
if (location.hash && history.state?.y == null) { const y0 = scrollY; let moved = false; ['wheel','touchstart','keydown','pointerdown'].forEach(n => addEventListener(n, () => moved = true, {once:true, passive:true})); document.fonts.ready.then(() => setTimeout(() => moved || land(), 250)); }
})();
