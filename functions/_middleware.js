/* Fills each page in from the lists in /content before Cloudflare sends it, so search engines and AI tools that don't
   run JavaScript can read it. Visitors get exactly the same page. _routes.json limits this to pages and the sitemap.
   If anything here goes wrong, the plain page is sent and site.js fills it in, as it did before this file existed. */
import render from '../render.js';

const LISTS = ['events','mixes','artists','raffle','people','goods'];
let site; // the finished lists, kept between visits; every publish starts fresh
/* Keep only a finished result here, never a load in progress: sharing one between visits can leave the others hanging. */
async function load(env, url) {
  if (site) return site;
  const lists = await Promise.all(LISTS.map(async n => {
    const r = await env.ASSETS.fetch(new URL(`/content/${n}.json`, url));
    if (!r.ok) throw new Error(`${n}.json: ${r.status}`);
    return r.json();
  }));
  return site = render(...lists);
}

export async function onRequest({request, env, next}) {
  if (request.method !== 'GET') return next();
  /* Always read the full page: "not modified" would only mean the template is the same, not the lists. */
  const plain = new Request(request); plain.headers.delete('if-none-match'); plain.headers.delete('if-modified-since');
  const res = await next(plain);
  if (res.status !== 200) return res;
  const text = await res.text();
  try {
    const url = new URL(request.url), R = await load(env, url);
    return url.pathname === '/sitemap.xml' ? sitemap(text, res, R) : await page(text, res, R, url);
  } catch (e) {
    console.error('Sent the plain page:', e.message);
    return reply(text, res);
  }
}

const reply = (body, res, status = 200) => {
  const out = new Response(body, {status, headers: res.headers});
  ['etag','last-modified','content-length'].forEach(h => out.headers.delete(h));
  return out;
};

/* sitemap.xml plus any artist it doesn't list yet */
function sitemap(xml, res, R) {
  const add = R.artistLinks().filter(u => !xml.includes(`<loc>${u}</loc>`));
  return reply(xml.replace('</urlset>', add.map(u => `  <url>\n    <loc>${u}</loc>\n  </url>\n`).join('') + '</urlset>'), res);
}

async function page(text, res, R, url) {
  const name = url.pathname.split('/')[1] || 'home', p = R.PAGES[name](url.searchParams), w = new HTMLRewriter();
  for (const [id, html] of Object.entries(p.html)) w.on(`#${id}`, {element: el => { el.setInnerContent(html, {html: true}); el.setAttribute('data-ready', ''); }});
  (p.gone || []).forEach(id => w.on(`#${id}`, {element: el => { el.remove(); }}));
  const set = (sel, value) => w.on(sel, {element: el => { el.setAttribute('content', value); }});
  if (p.event) w.on('head', {element: el => { el.append(`<script type="application/ld+json" id="google-event">${p.event.replaceAll('<', '\\u003c')}</script>`, {html: true}); }});
  if (p.missing) set('meta[name=robots]', 'noindex');
  if (p.title) {
    w.on('title', {element: el => { el.setInnerContent(p.title); }});
    set('meta[property="og:title"]', p.title); set('meta[name=description]', p.about); set('meta[property="og:description"]', p.about);
    w.on('head', {element: el => { el.append(`<link rel="canonical" href="${p.url}"><meta property="og:url" content="${p.url}">`, {html: true}); }});
    if (p.selfie) w.on('section.artist', {element: el => { el.setAttribute('class', 'artist with-selfie'); }});
  }
  return reply(await w.transform(new Response(text)).text(), res, p.missing ? 404 : 200);
}
