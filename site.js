/* Reads the lists in /content and draws each page from them. No libraries. */
(async () => {
const [ALL, MIX, ARTISTS, RAFFLE, PEOPLE, GOODS] = await Promise.all(['events','mixes','artists','raffle','people','goods'].map(n => fetch(`/content/${n}.json`).then(r => r.json())));
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day = (iso, o) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', o);
const long = iso => iso.length === 7 ? month(iso) : day(iso, {month:'long', day:'numeric', year:'numeric'});
const month = ym => day(ym + '-15', {month:'long', year:'numeric'});
const INSTA = 'https://www.instagram.com/itsallhappeningrightnow';
const smooth = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
ALL.sort((a,b) => a.date < b.date ? -1 : 1);
const EVENTS = ALL.filter(e => !e.tba); // parties with a lineup and flyer; "tba" means only the date is confirmed

/* ---- how things connect ---- */
const eventOn = d => EVENTS.find(e => e.date === d);
const key = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'');
const alias = {}; ARTISTS.forEach(a => (a.aliases || []).forEach(x => alias[key(x)] = a.name));
const canon = n => alias[key(n)] || (ARTISTS.find(a => key(a.name) === key(n)) || {name:n}).name;
const same = (a,b) => key(canon(a)) === key(canon(b));
const slug = n => canon(n).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const artist = n => `<a href="/artist/?name=${slug(n)}">${esc(canon(n))}</a>`;
const everyone = [...new Map([...EVENTS.flatMap(e => [...e.guests, ...e.support]), ...MIX.live.map(m => m.artist), ...MIX.presents.flatMap(p => [p.artist, p.by])].map(n => [key(canon(n)), canon(n)])).values()];
const today = () => new Intl.DateTimeFormat('en-CA', {timeZone:'America/Chicago', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
const past = () => EVENTS.filter(e => e.date < today()).reverse();
const partyName = e => e.popup ? `Pop-up at ${e.venue}` : `${e.name} party`; // pop-ups are separate from the monthly Sunday
const ratio = e => e.ratio || (e.date >= '2026-05-17' && !e.popup ? .8 : 1); // flyer width divided by height
const flyer = (d, small) => `/img/${(eventOn(d) || {}).noFlyer ? 'selfies' : 'flyers'}/${small ? 's/' : ''}${d}.jpg?v=2`;
const shotAlt = e => e.photoAlt || `Selfie with ${list(e.guests)} at DayFunk`;
const picture = e => e.noFlyer ? shotAlt(e) : `Flyer: ${e.name}`; // a party can be listed before its flyer turns up
const list = a => a.length < 2 ? a.join('') : a.slice(0,-1).join(', ') + ' and ' + a.at(-1);

/* ---- shared pieces ---- */
const strip = evs => evs.map(e => `<button data-flyer="${e.date}" style="--a:${ratio(e)}"><img src="${flyer(e.date,1)}" alt="Flyer: ${esc(e.name)}" loading="lazy" width="${Math.round(760 * ratio(e))}" height="760"><span><b>${esc(e.name)}</b>${long(e.date)}</span></button>`).join('');
const covers = () => MIX.presents.map(p => `<button data-play="${p.soundcloud}" data-name="${esc(p.title)}"><img src="/img/mixes/${p.cover}.jpg?v=2" alt="" loading="lazy" width="1000" height="1000"><span>${icon}<span><b>${esc(p.title)}</b>Mixed by ${esc(p.by)}<br>${length(p.minutes)}</span></span></button>`).join('');
const goodsItem = g => g.beneficiary
  ? `<figure class="fund"><img src="/img/goods/${g.image}.jpg?v=2" alt="${esc(g.name)}" loading="lazy"><figcaption><b>${esc(g.name)}</b>DayFunk People fundraiser<br>Benefits: ${esc(g.beneficiary)}<br>${esc(g.contribution)}</figcaption></figure>`
  : `<figure class="${g.photo ? 'photo' : g.artwork ? 'artwork' : ''}"><img src="/img/goods/${g.image}.jpg?v=2" alt="${g.photo ? esc(g.name) : ''}" loading="lazy"><figcaption>${esc(g.name)}</figcaption></figure>`;
const length = n => n < 60 ? `${n} min` : `${Math.floor(n/60)} hr${n % 60 ? ` ${n % 60} min` : ''}`;
const icon = '<i class="pp" aria-hidden="true"></i>';
const setRow = (m, title, sub) => `<button class="set" data-play="${m.soundcloud}" data-name="${esc(m.title || m.artist + ', ' + long(m.date))}">${icon}<b>${esc(title || m.artist)}</b><span>${sub ? esc(sub) + ', ' : ''}${length(m.minutes)}</span></button>`;
const setsOn = d => MIX.live.filter(m => m.date === d);
const prizeName = r => esc(r.prize);

const ways = examples => PEOPLE.ways.map(w => { const last = PEOPLE.past.find(p => p.kind.includes(w.name)); return `<div><h3>${esc(w.name)}</h3><p>${esc(w.text)}</p><p class="eg">${examples && last ? esc(last.short) : `<b>Your part:</b> ${esc(w.join)}`}</p></div>`; }).join('');

/* everyone who has played: the same list on About and on DJs & Mixes */
const roster = () => {
  const guests = [...new Set([...EVENTS].reverse().flatMap(e => e.guests).map(canon))];
  $('guests').innerHTML = guests.map(n => { const a = ARTISTS.find(x => x.name === n), f = (a && a.from) || (EVENTS.findLast(e => e.guests.some(g => same(g,n)) && e.guests.length === 1) || {}).from || ''; return `<a href="/artist/?name=${slug(n)}"><b>${esc(n)}</b><span>${esc(f)}</span></a>`; }).join('');
  const rest = everyone.filter(n => !guests.some(g => same(g,n))).sort((a,b) => a.localeCompare(b));
  $('locals').innerHTML = rest.map(n => `<a href="/artist/?name=${slug(n)}"><b>${esc(n)}</b>${MIX.live.some(m => same(m.artist,n)) ? '<span>Hear a set</span>' : ''}</a>`).join('');
};

/* ---- pages ---- */
const PAGES = {
home() {
  const soon = ALL.find(e => e.date >= today()), next = soon && !soon.tba ? soon : null, e = next;
  const full = d => day(d, {weekday:'long', month:'long', day:'numeric'}).replace(/ (\d+)$/, '\u00a0$1'), nice = e && full(e.date), hours = e && (e.popup ? e.time || '' : '2–8pm');
  const c = soon && soon.date.replaceAll('-',''), after = soon && new Date(Date.parse(soon.date) + 864e5).toISOString().slice(0,10).replaceAll('-','');
  const ics = soon && 'data:text/calendar;charset=utf-8,' + encodeURIComponent(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DayFunk//EN','BEGIN:VEVENT',`UID:${soon.date}@dayfunk.com`,`DTSTAMP:${c}T000000Z`,
    ...(next && !next.popup ? [`DTSTART;TZID=America/Chicago:${c}T140000`,`DTEND;TZID=America/Chicago:${c}T200000`,`SUMMARY:DayFunk with ${next.name}`,`LOCATION:${next.venue}\\, Minneapolis`] : [`DTSTART;VALUE=DATE:${c}`,`DTEND;VALUE=DATE:${after}`,`SUMMARY:${next ? next.name : 'DayFunk'}`]),'END:VEVENT','END:VCALENDAR'].join('\r\n'));
  const cal = soon ? `<a class="more" href="${ics}" download="dayfunk-${soon.date}.ics">Add to calendar</a>` : '';
  const follow = `<a class="btn" href="${INSTA}" target="_blank" rel="noopener">Follow DayFunk</a>`;
  $('next').innerHTML = `<p>Next ${next && next.popup ? 'pop-up' : 'party'}</p>` + (next
    ? `<strong>${nice}</strong><p><b>${esc(e.name)}</b>${hours ? ', ' + esc(hours) : ''} at ${esc(e.venue)}. Free, all ages.</p><div class="acts"><a class="btn" href="#party">See the party</a>${cal}</div>`
    : soon ? `<strong>${full(soon.date)}</strong><p>Free, all ages. Lineup to be announced.</p><div class="acts">${follow}${cal}</div>`
    : `<strong>Date to be announced</strong><p>Follow along for the date and lineup.</p><div class="acts">${follow}</div>`);
  /* The big flyer is only for a party that's coming up. Once it's over it joins the others in the archive. */
  if (next) $('party').innerHTML = `<picture>${e.wide ? `<source width="1920" height="1080" media="(min-width:761px)" srcset="/img/flyers/${e.date}-wide.jpg?v=2">` : ''}<img width="1080" height="${Math.round(1080 / ratio(e))}" src="${flyer(e.date)}" alt="Flyer: ${esc(e.name)}, ${nice}"></picture>
    <div class="party-row"><h2 id="party-h">${nice}</h2>
    <p>${hours ? esc(hours) + ' at ' : ''}${esc(e.venue)}${e.popup ? '' : ', 2819 Nicollet Ave'}. Free, all ages.</p>
    <div class="acts">${e.link ? `<a class="btn light" href="${esc(e.link)}" target="_blank" rel="noopener" data-headliner="${esc(e.name)}">Event details</a>` : ''}${cal}</div></div>`;
  else $('party').remove();
  if (next && !next.popup) googleEvent(next);

  const dates = [...new Set(MIX.live.map(m => m.date))].filter(d => eventOn(d) && d < today()).slice(0, 4);
  const pick = d => {
    const ev = eventOn(d);
    $('listen-tabs').innerHTML = dates.map(x => `<button data-party="${x}" class="${x === d ? 'on' : ''}" aria-pressed="${x === d}">${eventOn(x).popup ? 'Pop-up' : day(x, {month:'long'})}</button>`).join('');
    $('listen-art').innerHTML = `<button data-flyer="${d}"><img src="${flyer(d)}" alt="Flyer: ${esc(ev.name)}, ${long(d)}"></button>`;
    $('listen-title').textContent = `${partyName(ev)}, ${long(d)}`;
    $('listen-sets').innerHTML = setsOn(d).map(m => setRow(m)).join('');
  };
  $('listen-tabs').onclick = ev => { const b = ev.target.closest('[data-party]'); if (b) { stop(); pick(b.dataset.party); $('listen-tabs').querySelector('.on').focus(); } };
  pick(dates[0]); $('listen-all').textContent = `All ${MIX.live.length} recorded sets`;
  $('covers').innerHTML = covers();


  $('ways').innerHTML = ways(true);
  if (PEOPLE.upcoming) $('ppl-next').innerHTML = `<p class="ppl-now"><b>Happening next: ${esc(PEOPLE.upcoming.title)}.</b> ${esc(PEOPLE.upcoming.text)}</p>`;
  $('strip').innerHTML = strip(past().filter(e => !e.noFlyer)); yearJumps($('strip'));
  const pr = RAFFLE.past.filter(r => ['scarf','disco','2026-02','hat'].includes(r.image));
  $('raffle-img').innerHTML = pr.map((r,i) => `<img src="/img/raffle/${r.image}.jpg?v=2" alt="${prizeName(r)}" loading="lazy" class="${i ? '' : 'on'}">`).join('');
  $('prizes').innerHTML = pr.map((r,i) => `<button data-prize="${i}" class="${i ? '' : 'on'}" aria-pressed="${!i}"><b>${prizeName(r).split(',')[0].replace('Tyree','Tyree LP')}</b><span>${month(r.month)}</span></button>`).join('');
  $('prizes').addEventListener('pointerover', ev => { const b = ev.target.closest('[data-prize]'); if (b && ev.pointerType === 'mouse') prize(+b.dataset.prize); });
  $('shelf').innerHTML = GOODS.filter(g => g.home).map(g => `<a href="/goods/?type=${encodeURIComponent(g.type)}"><img src="/img/goods/${g.image}.jpg?v=2" alt="" loading="lazy"><span>${esc(g.home)}</span></a>`).join(''); // one of each kind; the full collection is on /goods/
},
about() {
  roster();
  const pops = past().filter(e => e.popup);
  $('popups').innerHTML = pops.map(e => `<button data-flyer="${e.date}"><img src="${flyer(e.date,1)}" alt="Artwork for the pop-up at ${esc(e.venue)}" loading="lazy" width="760" height="760"><span><b>${esc(e.venue)}</b>${long(e.date)}</span></button>`).join('');
  $('years-list').innerHTML = ['2023-07-16','2024-07-14','2025-07-13','2026-07-26'].map((d,i) => { const e = eventOn(d); return `<button data-flyer="${d}"><b>${['The first party','One year','Two years','Three years'][i]}</b><span>${long(d)}${i ? ' with ' + esc(e.name) : ''}</span></button>`; }).join('');
},
flyers() {
  const all = past().filter(e => !e.noFlyer), years = [...new Set(all.map(e => e.date.slice(0,4)))], q = new URLSearchParams(location.search);
  const people = [...new Set(all.flatMap(e => [...e.guests, ...e.support]).map(canon))].sort((a,b) => a.localeCompare(b));
  $('f-artist').innerHTML = '<option value="">Everyone</option>' + people.map(n => `<option value="${slug(n)}">${esc(n)}</option>`).join('');
  $('f-year').innerHTML = ['All', ...years].map(y => `<button data-fy="${y}">${y}</button>`).join('');
  let year = q.get('year') || 'All'; $('f-artist').value = q.get('artist') || '';
  const draw = () => {
    const a = $('f-artist').value;
    const hits = all.filter(e => (year === 'All' || e.date.startsWith(year)) && (!a || [...e.guests, ...e.support].some(n => slug(n) === a)));
    $('wall').innerHTML = hits.length ? strip(hits) + '<i></i>' : '<p class="none">No flyers match. Try another year or artist.</p>';
    $('f-count').textContent = `${hits.length} ${hits.length === 1 ? 'flyer' : 'flyers'}`;
    document.querySelectorAll('[data-fy]').forEach(b => { b.classList.toggle('on', b.dataset.fy === year); b.setAttribute('aria-pressed', b.dataset.fy === year); });
    const p = new URLSearchParams(); if (year !== 'All') p.set('year', year); if (a) p.set('artist', a);
    history.replaceState(history.state, '', location.pathname + (p.size ? '?' + p : ''));
  };
  $('f-year').onclick = e => { const b = e.target.closest('[data-fy]'); if (b) { year = b.dataset.fy; draw(); } };
  $('f-artist').onchange = draw; draw();
},
mixes() {
  const dates = [...new Set(MIX.live.map(m => m.date))];
  $('sets').innerHTML = dates.map(d => { const e = eventOn(d); return `<div class="set-row"><button class="set-art" data-flyer="${d}"><img src="${flyer(d,1)}" alt="Flyer: ${esc(e.name)}" loading="lazy" width="${Math.round(760 * ratio(e))}" height="760"></button>
    <div><h2>${esc(partyName(e))}</h2><p>${long(d)}</p><div class="set-list">${setsOn(d).map(m => setRow(m)).join('')}</div></div></div>`; }).join('');
  $('covers').innerHTML = covers();
  $('tracks').innerHTML = MIX.presents.map(p => `<details><summary>${esc(p.title)} tracklist</summary>${p.quote ? `<blockquote>“${esc(p.quote)}” <cite>${esc(p.by)}</cite></blockquote>` : ''}<ol>${p.tracks.map(t => `<li>${esc(t)}</li>`).join('')}</ol></details>`).join('');
  $('booth').innerHTML = past().filter(e => e.selfie).map((e,i) => `<a${i > 7 ? ' hidden' : ''} href="/artist/?name=${slug(canon(e.guests[0]))}"><img src="/img/selfies/s/${e.date}.jpg?v=2" alt="${esc(shotAlt(e))}" loading="lazy" width="800" height="600"><span><b>${esc(list(e.guests))}</b>${long(e.date)}</span></a>`).join('');
  const more = $('booth-more'), rest = [...document.querySelectorAll('#booth a[hidden]')];
  more.hidden = !rest.length; more.textContent = `Show all ${rest.length + 8} photos`;
  more.onclick = () => { rest.forEach(a => { a.hidden = false; }); more.hidden = true; rest[0].focus({preventScroll:true}); };
  roster();
},
artist() {
  const s = new URLSearchParams(location.search).get('name') || '', n = everyone.find(x => slug(x) === s);
  if (!n) { document.querySelector('meta[name=robots]').content = 'noindex'; $('a-body').innerHTML = '<h1>We couldn’t find that artist.</h1><p class="lede"><a href="/mixes/">See the DJs</a></p>'; return; }
  document.title = `${n} at DayFunk`;
  document.head.insertAdjacentHTML('beforeend', `<link rel="canonical" href="https://dayfunk.com/artist/?name=${s}">`);
  const info = ARTISTS.find(a => a.name === n) || {}, played = [...EVENTS].reverse().filter(e => [...e.guests, ...e.support].some(x => same(x,n)));
  const lead = played.filter(e => e.guests.some(x => same(x,n))), live = MIX.live.filter(m => same(m.artist,n)), pres = MIX.presents.filter(p => same(p.artist,n)), made = MIX.presents.filter(p => same(p.by,n));
  const from = info.from || (lead.find(e => e.from && e.guests.length === 1) || {}).from;
  const art = (lead[0] || played[0]), pop = live[0] && !art;
  const selfies = lead.filter(e => e.selfie);
  document.querySelector('.artist').classList.toggle('with-selfie', selfies.length > 0);
  $('a-art').innerHTML = selfies.length ? selfies.map(e => `<figure class="selfie"><img src="/img/selfies/${e.date}.jpg?v=2" alt="${esc(shotAlt(e))}" width="1500" height="${e.square ? 1500 : 1125}"><figcaption>At DayFunk, ${long(e.date)}</figcaption></figure>`).join('') : art ? `<button data-flyer="${art.date}"><img src="${flyer(art.date)}" alt="Flyer: ${esc(art.name)}, ${long(art.date)}"></button>` : pop ? '<img src="/img/mixes/popup.jpg?v=2" alt="DayFunk pop-up artwork">' : made[0] ? `<img src="/img/mixes/${made[0].cover}.jpg?v=2" alt="">` : '';
  $('a-body').innerHTML = `<h1><em>${esc(n)}</em></h1>${from ? `<p class="lede">${esc(from)}</p>` : ''}${info.bio ? `<p class="bio">${esc(info.bio)}</p><p class="src">${esc(info.source)}</p>` : ''}
    ${live.length ? `<h2>Sets at DayFunk</h2><div class="set-list">${live.map(m => setRow(m, long(m.date))).join('')}</div>` : ''}
    ${[...pres, ...made].length ? `<h2>DayFunk Presents</h2><div class="set-list">${[...pres, ...made].map(p => setRow(p, p.title, 'mixed by ' + p.by)).join('')}</div>` : ''}
    ${played.length ? `<h2>Parties</h2><div class="rows">${played.map(e => `<button data-flyer="${e.date}"><b>${esc(e.name)}</b><span>${long(e.date)}</span></button>`).join('')}</div>` : ''}
    ${selfies.length && !art.noFlyer ? `<button class="a-flyer" data-flyer="${art.date}"><img src="/img/flyers/s/${art.date}.jpg?v=2" alt="Flyer: ${esc(art.name)}, ${long(art.date)}"></button>` : ''}
    <p><a class="more" href="/mixes/">All DJs &amp; Mixes</a></p>`;
},
free() {
  $('prize-wall').innerHTML = RAFFLE.past.map(r => { const e = EVENTS.find(x => !x.popup && x.date.startsWith(r.month)); return `<figure><img src="/img/raffle/${r.image}.jpg?v=2" alt="" loading="lazy"><figcaption><b>${prizeName(r)}</b>${e ? `<button class="link" data-flyer="${e.date}">${month(r.month)}, ${esc(e.name)}</button>` : month(r.month)}</figcaption></figure>`; }).join('');
},
people() {
  $('ways').innerHTML = ways(false);
  const needs = `<h3>Most needed when we collect food</h3><p class="needs">${PEOPLE.needed.map((x,i,a) => `<span>${esc(x)}${i < a.length-1 ? ',' : '.'}</span>`).join(' ')}</p>`;
  $('upcoming').innerHTML = (PEOPLE.upcoming ? `<h2>Next: ${esc(PEOPLE.upcoming.title)}</h2><p class="lede">${esc(PEOPLE.upcoming.text)}</p>` : '<h2>Be part of the next one</h2><p class="lede">The next cause is still to be announced. Follow along and you’ll know how to help.</p>') + `<a class="btn" href="${INSTA}" target="_blank" rel="noopener">Follow DayFunk</a>` + needs;
  $('roundups').innerHTML = PEOPLE.past.map(p => `<article><img src="${p.image}" alt="Artwork for ${esc(p.title)}" loading="lazy"><div><p>${long(p.date)}</p><h3>${esc(p.title)}</h3>${p.total ? `<p class="total">${esc(p.total)}</p>` : ''}<p>${esc(p.text)}</p>${eventOn(p.date) ? `<button class="link" data-flyer="${p.date}">See the party</button>` : ''}</div></article>`).join('');
  $('fund').innerHTML = GOODS.filter(g => g.beneficiary).map(goodsItem).join('');
},
goods() {
  const types = ['Everything', ...new Set(GOODS.map(g => g.type))]; let cur = new URLSearchParams(location.search).get('type') || 'Everything';
  const draw = () => { $('g-type').innerHTML = types.map(t => `<button data-gt="${esc(t)}" class="${t === cur ? 'on' : ''}" aria-pressed="${t === cur}">${esc(t)}</button>`).join(''); $('catalog').innerHTML = GOODS.filter(g => cur === 'Everything' || g.type === cur).map(goodsItem).join(''); };
  $('g-type').onclick = e => { const b = e.target.closest('[data-gt]'); if (b) { cur = b.dataset.gt; draw(); $('g-type').querySelector('.on').focus(); } }; draw();
}};

function prize(i) { [...$('raffle-img').children].forEach((x,n) => x.classList.toggle('on', n === i)); [...$('prizes').children].forEach((x,n) => { x.classList.toggle('on', n === i); x.setAttribute('aria-pressed', n === i); }); }
/* Tells Google about the next monthly party. Built from events.json, so there is nothing to keep in step by hand. */
function googleEvent(e) {
  const off = new Intl.DateTimeFormat('en-US', {timeZone:'America/Chicago', timeZoneName:'longOffset'}).formatToParts(new Date(e.date + 'T18:00:00Z')).find(p => p.type === 'timeZoneName').value.replace('GMT','');
  const x = document.createElement('script'); x.type = 'application/ld+json';
  x.textContent = JSON.stringify({'@context':'https://schema.org', '@type':'MusicEvent', name:`DayFunk featuring ${e.name}`, description:`Free daytime house music party at ${e.venue} in Minneapolis with ${list([...e.guests, ...e.support])}. All ages, no cover.`,
    image:`https://dayfunk.com${flyer(e.date)}`, url:e.link || 'https://dayfunk.com/', startDate:`${e.date}T14:00:00${off}`, endDate:`${e.date}T20:00:00${off}`, eventStatus:'https://schema.org/EventScheduled', eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode', isAccessibleForFree:true,
    location:{'@type':'Place', name:e.venue, address:{'@type':'PostalAddress', ...(e.venue === 'Eat Street Crossing' ? {streetAddress:'2819 Nicollet Ave', postalCode:'55408'} : {}), addressLocality:'Minneapolis', addressRegion:'MN', addressCountry:'US'}},
    performer:[...e.guests, ...e.support].map(name => ({'@type':'Person', name})), organizer:{'@type':'Organization', name:'DayFunk', url:'https://dayfunk.com'},
    offers:{'@type':'Offer', price:'0', priceCurrency:'USD', availability:'https://schema.org/InStock', url:e.link || 'https://dayfunk.com/'}});
  document.head.append(x);
}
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
