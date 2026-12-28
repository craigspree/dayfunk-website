/* Header, footer, flyer viewer and player: one copy, used by every page. */
{
const LINKS = [['/about/','About'],['/flyers/','Flyers'],['/mixes/','DJs & Mixes'],['/free/','Keep DayFunk Free'],['/people/','DayFunk People'],['/goods/','Goods'],['https://campdayfunk.com','Camp DayFunk']];
const EMAIL = 'https://c7d0df44d83d11ef8a624101d33dd8bd.eo.page/wx24w'; // signup page, edited in EmailOctopus
const nav = LINKS.map(([h,t]) => `<a href="${h}">${t.replace('&','&amp;')}</a>`).join('');
const svg = p => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${p}</svg>`;
const SOCIAL = [
  ['Instagram','https://www.instagram.com/itsallhappeningrightnow', svg('<g fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.4"/></g><circle cx="17.4" cy="6.6" r="1.4" fill="currentColor"/>')],
  ['Facebook','https://www.facebook.com/profile.php?id=61550852684909', svg('<path fill="currentColor" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>')],
  ['SoundCloud','https://soundcloud.com/user-467880110', svg('<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M1.5 13v3M4.7 10.5v7M7.9 11.5v6M11.1 8v9.5"/><path fill="currentColor" d="M13.4 6.4v12h6a3.5 3.5 0 0 0 .6-6.95A6.1 6.1 0 0 0 13.4 6.4Z"/>')]];
const mail = svg('<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="1.8" y="4.3" width="20.4" height="15.4" rx="2"/><path d="m2.5 6 9.5 7.5L21.5 6"/></g>');
const social = SOCIAL.map(([n,u,i]) => `<a class="${n.toLowerCase()}" href="${u}" target="_blank" rel="noopener" aria-label="DayFunk on ${n}">${i}</a>`).join('');
document.body.insertAdjacentHTML('afterbegin', `
<a class="skip" href="#main">Skip to content</a>
<header class="head"><a class="logo" href="/"><img src="/img/art/sunshine.png?v=2" alt="" width="320" height="320"><span>DAYFUNK</span></a>
  <div class="icons">${social}<a href="${EMAIL}" target="_blank" rel="noopener" aria-label="Get DayFunk emails">${mail}</a></div>
  <button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" aria-label="Main">${nav}</nav></header>`);
document.addEventListener('DOMContentLoaded', () => document.querySelector('main').insertAdjacentHTML('afterend', `
<footer><div class="bed"><p>In bed by 9:30.</p><img src="/img/art/sun-No_Beams.png?v=2" alt="" width="480" height="480"></div>
  <div class="foot"><p>Eat Street Crossing<br>2819 Nicollet Ave, Minneapolis<br><a href="https://maps.google.com/?q=2819+Nicollet+Ave+Minneapolis+MN+55408" target="_blank" rel="noopener">Directions</a></p>
  <p><a href="https://www.instagram.com/itsallhappeningrightnow" target="_blank" rel="noopener">Instagram</a><br><a href="https://www.facebook.com/profile.php?id=61550852684909" target="_blank" rel="noopener">Facebook</a><br><a href="https://soundcloud.com/user-467880110" target="_blank" rel="noopener">SoundCloud</a><br><a href="${EMAIL}" target="_blank" rel="noopener">Get our emails</a></p>
  <nav aria-label="Footer">${nav}</nav></div></footer>
<dialog id="viewer" aria-labelledby="v-name"><div class="v-art"><img id="v-img" alt=""></div><div class="v-text">
  <button class="v-close" id="v-close">Close</button><p id="v-date"></p><h2 id="v-name"></h2><p id="v-support"></p><p id="v-note"></p><div id="v-sets"></div><p id="v-prize"></p>
  <div class="v-nav"><button id="v-prev">Earlier</button><button id="v-next">Later</button></div></div></dialog>`));
/* What people tap, for Google Analytics. Same event names as the previous site. */
document.addEventListener('click', ev => {
  if (!window.gtag) return;
  const a = ev.target.closest('a[href]'), play = ev.target.closest('[data-play]');
  if (play) return gtag('event', 'soundcloud_play', {set: play.dataset.name});
  if (!a) return;
  if (a.dataset.headliner) return gtag('event', 'facebook_event_click', {headliner: a.dataset.headliner});
  const p = SOCIAL.find(([,u]) => a.href === u);
  if (p) gtag('event', 'social_click', {platform: p[0].toLowerCase(), location: a.closest('header') ? 'header' : a.closest('footer') ? 'footer' : 'page'});
  else if (a.href === EMAIL) gtag('event', 'email_signup_click');
}, true);
}
