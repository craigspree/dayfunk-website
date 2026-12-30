/* Turns the lists in /content into the HTML for each page. Two places use this file, so both always match:
   site.js in the visitor's browser, and functions/_middleware.js, which fills the page in before Cloudflare sends it.
   Nothing here may touch the page itself (no document or window). */
export default (ALL, MIX, ARTISTS, RAFFLE, PEOPLE, GOODS) => {
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const memo = f => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, f(k)); return m.get(k); }; };
/* Dates, names and the time zone are worked out by hand here. The browser's built-in tools for them (Intl, localeCompare)
   take longer to start than Cloudflare's free plan allows for a whole page, so don't use them in this file. */
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const day = (iso, o) => { const [y, m, d] = iso.split('-').map(Number); return (o.weekday ? DAYS[new Date(Date.UTC(y, m-1, d)).getUTCDay()] + ', ' : '') + MONTHS[m-1] + (o.day ? ' ' + d : '') + (o.year ? (o.day ? ', ' : ' ') + y : ''); };
const sortKey = memo(n => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,'!')); // accents off; punctuation sorts after a space and before numbers and letters
const byName = (a, b) => { const x = sortKey(a), y = sortKey(b); return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0; };
/* Hours Minneapolis is behind UTC at a given moment. US daylight saving time: second Sunday of March to first Sunday of November, changing at 2am. */
const chicagoOffset = ms => { const y = new Date(ms).getUTCFullYear(), sunday = (month, nth) => 1 + (7 - new Date(Date.UTC(y, month, 1)).getUTCDay()) % 7 + 7 * (nth - 1); return ms >= Date.UTC(y, 2, sunday(2, 2), 8) && ms < Date.UTC(y, 10, sunday(10, 1), 7) ? -5 : -6; };
const long = iso => iso.length === 7 ? month(iso) : day(iso, {month:'long', day:'numeric', year:'numeric'});
const month = ym => day(ym + '-15', {month:'long', year:'numeric'});
const INSTA = 'https://www.instagram.com/itsallhappeningrightnow';
ALL.sort((a,b) => a.date < b.date ? -1 : 1);
const EVENTS = ALL.filter(e => !e.tba); // parties with a lineup and flyer; "tba" means only the date is confirmed

/* ---- how things connect ---- */
const eventOn = d => EVENTS.find(e => e.date === d);
const key = memo(s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,''));
const alias = {}; ARTISTS.forEach(a => (a.aliases || []).forEach(x => alias[key(x)] = a.name));
const canon = memo(n => alias[key(n)] || (ARTISTS.find(a => key(a.name) === key(n)) || {name:n}).name);
const same = (a,b) => key(canon(a)) === key(canon(b));
const slug = memo(n => canon(n).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));
const artist = n => `<a href="/artist/?name=${slug(n)}">${esc(canon(n))}</a>`;
const everyone = [...new Map([...EVENTS.flatMap(e => [...e.guests, ...e.support]), ...MIX.live.map(m => m.artist), ...MIX.presents.flatMap(p => [p.artist, p.by])].map(n => [key(canon(n)), canon(n)])).values()];
const today = () => { const now = Date.now(); return new Date(now + chicagoOffset(now) * 36e5).toISOString().slice(0,10); }; // today's date in Minneapolis
const past = () => { const now = today(); return EVENTS.filter(e => e.date < now).reverse(); };
const partyName = e => e.popup ? `Pop-up at ${e.venue}` : `${e.name} party`; // pop-ups are separate from the monthly Sunday
const ratio = e => e.ratio || (e.date >= '2026-05-17' && !e.popup ? .8 : 1); // flyer width divided by height
const flyer = (d, small) => `/img/${(eventOn(d) || {}).noFlyer ? 'selfies' : 'flyers'}/${small ? 's/' : ''}${d}.jpg`;
const shotAlt = e => e.photoAlt || `Selfie with ${list(e.guests)} at DayFunk`;
const picture = e => e.noFlyer ? shotAlt(e) : `Flyer: ${e.name}`; // a party can be listed before its flyer turns up
const list = a => a.length < 2 ? a.join('') : a.slice(0,-1).join(', ') + ' and ' + a.at(-1);

/* ---- shared pieces ---- */
const strip = evs => evs.map(e => `<button data-flyer="${e.date}" style="--a:${ratio(e)}"><img src="${flyer(e.date,1)}" alt="Flyer: ${esc(e.name)}" loading="lazy" width="${Math.round(760 * ratio(e))}" height="760"><span><b>${esc(e.name)}</b>${long(e.date)}</span></button>`).join('');
const covers = () => MIX.presents.map(p => `<button data-play="${p.soundcloud}" data-name="${esc(p.title)}"><img src="/img/mixes/${p.cover}.jpg" alt="" loading="lazy" width="1000" height="1000"><span>${icon}<span><b>${esc(p.title)}</b>Mixed by ${esc(p.by)}<br>${length(p.minutes)}</span></span></button>`).join('');
const goodsItem = g => g.beneficiary
  ? `<figure class="fund"><img src="/img/goods/${g.image}.jpg" alt="${esc(g.name)}" loading="lazy"><figcaption><b>${esc(g.name)}</b>DayFunk People fundraiser<br>Benefits: ${esc(g.beneficiary)}<br>${esc(g.contribution)}</figcaption></figure>`
  : `<figure class="${g.photo ? 'photo' : g.artwork ? 'artwork' : ''}"><img src="/img/goods/${g.image}.jpg" alt="${g.photo ? esc(g.name) : ''}" loading="lazy"><figcaption>${esc(g.name)}</figcaption></figure>`;
const length = n => n < 60 ? `${n} min` : `${Math.floor(n/60)} hr${n % 60 ? ` ${n % 60} min` : ''}`;
const icon = '<i class="pp" aria-hidden="true"></i>';
const setRow = (m, title, sub) => `<button class="set" data-play="${m.soundcloud}" data-name="${esc(m.title || m.artist + ', ' + long(m.date))}">${icon}<b>${esc(title || m.artist)}</b><span>${sub ? esc(sub) + ', ' : ''}${length(m.minutes)}</span></button>`;
const setsOn = d => MIX.live.filter(m => m.date === d);
const prizeName = r => esc(r.prize);

const ways = examples => PEOPLE.ways.map(w => { const last = PEOPLE.past.find(p => p.kind.includes(w.name)); return `<div><h3>${esc(w.name)}</h3><p>${esc(w.text)}</p><p class="eg">${examples && last ? esc(last.short) : `<b>Your part:</b> ${esc(w.join)}`}</p></div>`; }).join('');

/* everyone who has played: the same list on About and on DJs & Mixes */
const roster = () => {
  const guests = [...new Set([...EVENTS].reverse().flatMap(e => e.guests).map(canon))];
  const played = guests.map(n => { const a = ARTISTS.find(x => x.name === n), f = (a && a.from) || (EVENTS.findLast(e => e.guests.some(g => same(g,n)) && e.guests.length === 1) || {}).from || ''; return `<a href="/artist/?name=${slug(n)}"><b>${esc(n)}</b><span>${esc(f)}</span></a>`; }).join('');
  const rest = everyone.filter(n => !guests.some(g => same(g,n))).sort(byName);
  return {guests: played, locals: rest.map(n => `<a href="/artist/?name=${slug(n)}"><b>${esc(n)}</b>${MIX.live.some(m => same(m.artist,n)) ? '<span>Hear a set</span>' : ''}</a>`).join('')};
};

/* ---- what goes in each page: {id of the element: its HTML} ---- */
const flyerWall = (year, a) => {
  const hits = past().filter(e => !e.noFlyer && (year === 'All' || e.date.startsWith(year)) && (!a || [...e.guests, ...e.support].some(n => slug(n) === a)));
  return {wall: hits.length ? strip(hits) + '<i></i>' : '<p class="none">No flyers match. Try another year or artist.</p>', 'f-count': `${hits.length} ${hits.length === 1 ? 'flyer' : 'flyers'}`};
};
const goodsShelf = cur => {
  const types = ['Everything', ...new Set(GOODS.map(g => g.type))];
  return {'g-type': types.map(t => `<button data-gt="${esc(t)}" class="${t === cur ? 'on' : ''}" aria-pressed="${t === cur}">${esc(t)}</button>`).join(''), catalog: GOODS.filter(g => cur === 'Everything' || g.type === cur).map(goodsItem).join('')};
};
const listenDates = () => { const now = today(); return [...new Set(MIX.live.map(m => m.date))].filter(d => eventOn(d) && d < now).slice(0, 4); };
const listen = d => {
  const ev = eventOn(d);
  return {
    'listen-tabs': listenDates().map(x => `<button data-party="${x}" class="${x === d ? 'on' : ''}" aria-pressed="${x === d}">${eventOn(x).popup ? 'Pop-up' : day(x, {month:'long'})}</button>`).join(''),
    'listen-art': `<button data-flyer="${d}"><img src="${flyer(d)}" alt="Flyer: ${esc(ev.name)}, ${long(d)}"></button>`,
    'listen-title': esc(`${partyName(ev)}, ${long(d)}`),
    'listen-sets': setsOn(d).map(m => setRow(m)).join('')
  };
};
/* Tells Google about the next monthly party. Built from events.json, so there is nothing to keep in step by hand. */
const googleEvent = e => {
  const off = chicagoOffset(Date.parse(e.date + 'T18:00:00Z')) === -5 ? '-05:00' : '-06:00';
  return JSON.stringify({'@context':'https://schema.org', '@type':'MusicEvent', name:`DayFunk featuring ${e.name}`, description:`Free daytime house music party at ${e.venue} in Minneapolis with ${list([...e.guests, ...e.support])}. All ages, no cover.`,
    image:`https://dayfunk.com${flyer(e.date)}`, url:e.link || 'https://dayfunk.com/', startDate:`${e.date}T14:00:00${off}`, endDate:`${e.date}T20:00:00${off}`, eventStatus:'https://schema.org/EventScheduled', eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode', isAccessibleForFree:true,
    location:{'@type':'Place', name:e.venue, address:{'@type':'PostalAddress', ...(e.venue === 'Eat Street Crossing' ? {streetAddress:'2819 Nicollet Ave', postalCode:'55408'} : {}), addressLocality:'Minneapolis', addressRegion:'MN', addressCountry:'US'}},
    performer:[...e.guests, ...e.support].map(name => ({'@type':'Person', name})), organizer:{'@type':'Organization', name:'DayFunk', url:'https://dayfunk.com'},
    offers:{'@type':'Offer', price:'0', priceCurrency:'USD', availability:'https://schema.org/InStock', url:e.link || 'https://dayfunk.com/'}});
};

const PAGES = {
home() {
  const html = {};
  const soon = ALL.find(e => e.date >= today()), next = soon && !soon.tba ? soon : null, e = next;
  const full = d => day(d, {weekday:'long', month:'long', day:'numeric'}).replace(/ (\d+)$/, '\u00a0$1'), nice = e && full(e.date), hours = e && (e.popup ? e.time || '' : '2–8pm');
  const c = soon && soon.date.replaceAll('-',''), after = soon && new Date(Date.parse(soon.date) + 864e5).toISOString().slice(0,10).replaceAll('-','');
  const ics = soon && 'data:text/calendar;charset=utf-8,' + encodeURIComponent(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DayFunk//EN','BEGIN:VEVENT',`UID:${soon.date}@dayfunk.com`,`DTSTAMP:${c}T000000Z`,
    ...(next && !next.popup ? [`DTSTART;TZID=America/Chicago:${c}T140000`,`DTEND;TZID=America/Chicago:${c}T200000`,`SUMMARY:DayFunk with ${next.name}`,`LOCATION:${next.venue}\\, Minneapolis`] : [`DTSTART;VALUE=DATE:${c}`,`DTEND;VALUE=DATE:${after}`,`SUMMARY:${next ? next.name : 'DayFunk'}`]),'END:VEVENT','END:VCALENDAR'].join('\r\n'));
  const cal = soon ? `<a class="more" href="${ics}" download="dayfunk-${soon.date}.ics">Add to calendar</a>` : '';
  const follow = `<a class="btn" href="${INSTA}" target="_blank" rel="noopener">Follow DayFunk</a>`;
  html.next = `<p>Next ${next && next.popup ? 'pop-up' : 'party'}</p>` + (next
    ? `<strong>${nice}</strong><p><b>${esc(e.name)}</b>${hours ? ', ' + esc(hours) : ''} at ${esc(e.venue)}. Free, all ages.</p><div class="acts"><a class="btn" href="#party">See the party</a>${cal}</div>`
    : soon ? `<strong>${full(soon.date)}</strong><p>Free, all ages. Lineup to be announced.</p><div class="acts">${follow}${cal}</div>`
    : `<strong>Date to be announced</strong><p>Follow along for the date and lineup.</p><div class="acts">${follow}</div>`);
  /* The big flyer is only for a party that's coming up. Once it's over it joins the others in the archive. */
  if (next) html.party = `<picture>${e.wide ? `<source width="1920" height="1080" media="(min-width:761px)" srcset="/img/flyers/${e.date}-wide.jpg">` : ''}<img width="1080" height="${Math.round(1080 / ratio(e))}" src="${flyer(e.date)}" alt="Flyer: ${esc(e.name)}, ${nice}"></picture>
    <div class="party-row"><h2 id="party-h">${nice}</h2>
    <p>${hours ? esc(hours) + ' at ' : ''}${esc(e.venue)}${e.popup ? '' : ', 2819 Nicollet Ave'}. Free, all ages.</p>
    <div class="acts">${e.link ? `<a class="btn light" href="${esc(e.link)}" target="_blank" rel="noopener" data-headliner="${esc(e.name)}">Event details</a>` : ''}${cal}</div></div>`;
  Object.assign(html, listen(listenDates()[0]));
  html['listen-all'] = `All ${MIX.live.length} recorded sets`;
  html.covers = covers();
  html.ways = ways(true);
  if (PEOPLE.upcoming) html['ppl-next'] = `<p class="ppl-now"><b>Happening next: ${esc(PEOPLE.upcoming.title)}.</b> ${esc(PEOPLE.upcoming.text)}</p>`;
  html.strip = strip(past().filter(e => !e.noFlyer));
  const pr = RAFFLE.past.filter(r => ['scarf','disco','2026-02','hat'].includes(r.image));
  html['raffle-img'] = pr.map((r,i) => `<img src="/img/raffle/${r.image}.jpg" alt="${prizeName(r)}" loading="lazy" class="${i ? '' : 'on'}">`).join('');
  html.prizes = pr.map((r,i) => `<button data-prize="${i}" class="${i ? '' : 'on'}" aria-pressed="${!i}"><b>${prizeName(r).split(',')[0].replace('Tyree','Tyree LP')}</b><span>${month(r.month)}</span></button>`).join('');
  html.shelf = GOODS.filter(g => g.home).map(g => `<a href="/goods/?type=${encodeURIComponent(g.type)}"><img src="/img/goods/${g.image}.jpg" alt="" loading="lazy"><span>${esc(g.home)}</span></a>`).join(''); // one of each kind; the full collection is on /goods/
  return {html, gone: next ? [] : ['party'], event: next && !next.popup ? googleEvent(next) : ''};
},
about() {
  const pops = past().filter(e => e.popup);
  return {html: {...roster(),
    popups: pops.map(e => `<button data-flyer="${e.date}"><img src="${flyer(e.date,1)}" alt="Artwork for the pop-up at ${esc(e.venue)}" loading="lazy" width="760" height="760"><span><b>${esc(e.venue)}</b>${long(e.date)}</span></button>`).join(''),
    'years-list': ['2023-07-16','2024-07-14','2025-07-13','2026-07-26'].map((d,i) => { const e = eventOn(d); return `<button data-flyer="${d}"><b>${['The first party','One year','Two years','Three years'][i]}</b><span>${long(d)}${i ? ' with ' + esc(e.name) : ''}</span></button>`; }).join('')
  }};
},
flyers(q) {
  const all = past().filter(e => !e.noFlyer), years = [...new Set(all.map(e => e.date.slice(0,4)))];
  const people = [...new Set(all.flatMap(e => [...e.guests, ...e.support]).map(canon))].sort(byName), a = q.get('artist') || '';
  return {html: {
    'f-artist': '<option value="">Everyone</option>' + people.map(n => `<option value="${slug(n)}">${esc(n)}</option>`).join(''),
    'f-year': ['All', ...years].map(y => `<button data-fy="${y}">${y}</button>`).join(''),
    ...flyerWall(q.get('year') || 'All', people.some(n => slug(n) === a) ? a : '')
  }};
},
mixes() {
  const dates = [...new Set(MIX.live.map(m => m.date))];
  return {html: {...roster(),
    sets: dates.map(d => { const e = eventOn(d); return `<div class="set-row"><button class="set-art" data-flyer="${d}"><img src="${flyer(d,1)}" alt="Flyer: ${esc(e.name)}" loading="lazy" width="${Math.round(760 * ratio(e))}" height="760"></button>
    <div><h2>${esc(partyName(e))}</h2><p>${long(d)}</p><div class="set-list">${setsOn(d).map(m => setRow(m)).join('')}</div></div></div>`; }).join(''),
    covers: covers(),
    tracks: MIX.presents.map(p => `<details><summary>${esc(p.title)} tracklist</summary>${p.quote ? `<blockquote>“${esc(p.quote)}” <cite>${esc(p.by)}</cite></blockquote>` : ''}<ol>${p.tracks.map(t => `<li>${esc(t)}</li>`).join('')}</ol></details>`).join(''),
    booth: past().filter(e => e.selfie).map((e,i) => `<a${i > 7 ? ' hidden' : ''} href="/artist/?name=${slug(canon(e.guests[0]))}"><img src="/img/selfies/s/${e.date}.jpg" alt="${esc(shotAlt(e))}" loading="lazy" width="800" height="600"><span><b>${esc(list(e.guests))}</b>${long(e.date)}</span></a>`).join('')
  }};
},
artist(q) {
  const s = q.get('name') || '', n = everyone.find(x => slug(x) === s);
  if (!n) return {missing: true, html: {'a-body': '<h1>We couldn’t find that artist.</h1><p class="lede"><a href="/mixes/">See the DJs</a></p>'}};
  const info = ARTISTS.find(a => a.name === n) || {}, played = [...EVENTS].reverse().filter(e => [...e.guests, ...e.support].some(x => same(x,n)));
  const lead = played.filter(e => e.guests.some(x => same(x,n))), live = MIX.live.filter(m => same(m.artist,n)), pres = MIX.presents.filter(p => same(p.artist,n)), made = MIX.presents.filter(p => same(p.by,n));
  const from = info.from || (lead.find(e => e.from && e.guests.length === 1) || {}).from;
  const art = (lead[0] || played[0]), pop = live[0] && !art;
  const selfies = lead.filter(e => e.selfie);
  const picture = selfies.length ? selfies.map(e => `<figure class="selfie"><img src="/img/selfies/${e.date}.jpg" alt="${esc(shotAlt(e))}" width="1500" height="${e.square ? 1500 : 1125}"><figcaption>At DayFunk, ${long(e.date)}</figcaption></figure>`).join('') : art && art.noFlyer ? `<figure class="selfie"><img src="${flyer(art.date)}" alt="${esc(shotAlt(art))}" width="1500" height="${art.square ? 1500 : 1125}"><figcaption>${esc(shotAlt(art))}, ${long(art.date)}</figcaption></figure>` : art ? `<button data-flyer="${art.date}"><img src="${flyer(art.date)}" alt="Flyer: ${esc(art.name)}, ${long(art.date)}"></button>` : pop ? '<img src="/img/mixes/popup.jpg" alt="DayFunk pop-up artwork">' : made[0] ? `<img src="/img/mixes/${made[0].cover}.jpg" alt="">` : '';
  const body = `<h1><em>${esc(n)}</em></h1>${from ? `<p class="lede">${esc(from)}</p>` : ''}${info.bio ? `<p class="bio">${esc(info.bio)}</p><p class="src">${esc(info.source)}</p>` : ''}
    ${live.length ? `<h2>Sets at DayFunk</h2><div class="set-list">${live.map(m => setRow(m, long(m.date))).join('')}</div>` : ''}
    ${[...pres, ...made].length ? `<h2>DayFunk Presents</h2><div class="set-list">${[...pres, ...made].map(p => setRow(p, p.title, 'mixed by ' + p.by)).join('')}</div>` : ''}
    ${played.length ? `<h2>Parties</h2><div class="rows">${played.map(e => `<button data-flyer="${e.date}"><b>${esc(e.name)}</b><span>${long(e.date)}</span></button>`).join('')}</div>` : ''}
    ${selfies.length && !art.noFlyer ? `<button class="a-flyer" data-flyer="${art.date}"><img src="/img/flyers/s/${art.date}.jpg" alt="Flyer: ${esc(art.name)}, ${long(art.date)}"></button>` : ''}
    <p><a class="more" href="/mixes/">All DJs &amp; Mixes</a></p>`;
  return {html: {'a-art': picture, 'a-body': body}, selfie: selfies.length > 0 || !!(art && art.noFlyer), title: `${n} at DayFunk`, url: `https://dayfunk.com/artist/?name=${s}`, about: info.bio || `${n}: artist profile, sets and flyers from DayFunk.`};
},
free() {
  return {html: {'prize-wall': RAFFLE.past.map(r => { const e = EVENTS.find(x => !x.popup && x.date.startsWith(r.month)); return `<figure><img src="/img/raffle/${r.image}.jpg" alt="" loading="lazy"><figcaption><b>${prizeName(r)}</b>${e ? `<button class="link" data-flyer="${e.date}">${month(r.month)}, ${esc(e.name)}</button>` : month(r.month)}</figcaption></figure>`; }).join('')}};
},
people() {
  const needs = `<h3>Most needed when we collect food</h3><p class="needs">${PEOPLE.needed.map((x,i,a) => `<span>${esc(x)}${i < a.length-1 ? ',' : '.'}</span>`).join(' ')}</p>`;
  return {html: {
    ways: ways(false),
    upcoming: (PEOPLE.upcoming ? `<h2>Next: ${esc(PEOPLE.upcoming.title)}</h2><p class="lede">${esc(PEOPLE.upcoming.text)}</p>` : '<h2>Be part of the next one</h2><p class="lede">The next cause is still to be announced. Follow along and you’ll know how to help.</p>') + `<a class="btn" href="${INSTA}" target="_blank" rel="noopener">Follow DayFunk</a>` + needs,
    roundups: PEOPLE.past.map(p => `<article><img src="${p.image}" alt="Artwork for ${esc(p.title)}" loading="lazy"><div><p>${long(p.date)}</p><h3>${esc(p.title)}</h3>${p.total ? `<p class="total">${esc(p.total)}</p>` : ''}<p>${esc(p.text)}</p>${eventOn(p.date) ? `<button class="link" data-flyer="${p.date}">See the party</button>` : ''}</div></article>`).join(''),
    fund: GOODS.filter(g => g.beneficiary).map(goodsItem).join('')
  }};
},
goods(q) {
  return {html: goodsShelf(q.get('type') || 'Everything')};
}};

return {PAGES, EVENTS, MIX, RAFFLE, artist, artistLinks: () => everyone.map(n => `https://dayfunk.com/artist/?name=${slug(n)}`).sort(), esc, flyer, flyerWall, goodsShelf, list, listen, listenDates, long, picture, setRow};
};
