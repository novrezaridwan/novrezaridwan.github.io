/*
 * Portfolio renderer — turns content (site.json + projects/*.json) into page HTML.
 * Shared by build.mjs (Node, builds the real site) and /admin (live preview),
 * so the preview is exactly what gets published.
 *
 * createRenderer({ site, projects, icons, src?, size?, base? }) -> { home(), work(), project(slug), notFound(), redirect(to) }
 *   site      content/site.json
 *   projects  array of project objects, each with .slug (file name without .json)
 *   icons     templates/icons.json
 *   src(path, pre)  optional: returns the URL for an asset path (admin uses it for not-yet-published uploads)
 *   size(path)      optional: [width, height] of an image file, or null
 *   base      URL path the site is served from (only used by the 404 page), e.g. "/" or "/repo/"
 */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
export const norm = (p) => String(p || '').replace(/^\/+/, '');

export const REDIRECTS = {
  'glowmify-copy-2-copy': 'fit2fly',
  'glowmify-copy': 'sportto',
  'glowmify-copy-2-copy-2-copy-copy-copy': 'pumpables',
  'glowmify-copy-2-copy-2': 'goal-tracker',
  'glowmify-copy-2-copy-2-copy-copy-copy-copy-copy-copy-copy': 'sinbad',
};

export const TOOL_NAMES = { figma: 'Figma', framer: 'Framer', trello: 'Trello', jira: 'Jira', notion: 'Notion', chatgpt: 'ChatGPT', claude: 'Claude' };
export const SERVICE_ICONS = ['strategy', 'e2e', 'ai', 'dashboard', 'mobile', 'design-system'];

/** Visible, ordered projects (drafts removed, sorted by `order` then slug). */
export function publicProjects(list) {
  return list
    .filter((p) => !p.draft)
    .sort((a, b) => (num(a.order) - num(b.order)) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}
const num = (v) => (v === '' || v == null || isNaN(+v) ? 999 : +v);

/** Tidy rich text: drop empty paragraphs/headings and stray line breaks. */
export function cleanRT(h) {
  h = String(h || '');
  h = h.replace(/<br><br><\/li>/g, '</li>');
  h = h.replace(/<(p|h1|h2|h3|h4|h5|h6)>(\s|<br\s*\/?>|&nbsp;)*<\/\1>/g, '');
  h = h.replace(/<(h[1-6])>(<br\s*\/?>)+/g, '<$1>');
  h = h.replace(/(<br\s*\/?>)+<\/p>/g, '</p>');
  h = h.replace(/<li>\s*<p>([\s\S]*?)<\/p>\s*<\/li>/g, '<li>$1</li>');
  return h;
}

/** YouTube / Vimeo / Loom page URL -> embeddable URL (or null). */
export function embedURL(u) {
  u = String(u || '').trim();
  let m;
  if ((m = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/))) return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`;
  if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return `https://player.vimeo.com/video/${m[1]}?dnt=1`;
  if ((m = u.match(/loom\.com\/(?:share|embed)\/([\w-]+)/))) return `https://www.loom.com/embed/${m[1]}`;
  return null;
}

export function createRenderer({ site, projects, icons, src, size, base = '/' }) {
  const S = site;
  const P = publicProjects(projects);
  const BY = Object.fromEntries(P.map((p) => [p.slug, p]));
  const url = (path, pre) => (src ? src(norm(path), pre) : pre + norm(path));
  if (!base.endsWith('/')) base += '/';

  // ---------------------------------------------------------------- primitives
  function img(path, pre, alt = '', { cls = '', eager = false } = {}) {
    path = norm(path);
    if (!path) return '';
    const wh = size ? size(path) : null;
    return `<img src="${esc(url(path, pre))}"${wh ? ` width="${wh[0]}" height="${wh[1]}"` : ''} alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''}${eager ? '' : ' loading="lazy"'} decoding="async">`;
  }
  const icon = (name, vb = '0 0 24 24') => `<svg viewBox="${vb}" fill="currentColor" aria-hidden="true">${icons[name] || ''}</svg>`;
  const PH = (n) => icon(n, '0 0 256 256');
  const ARROW = icon('arrow');
  const CHAT = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M216,48H40A16,16,0,0,0,24,64V224a15.85,15.85,0,0,0,9.24,14.5A16.13,16.13,0,0,0,40,240a15.89,15.89,0,0,0,10.25-3.78l.09-.07L83,208H216a16,16,0,0,0,16-16V64A16,16,0,0,0,216,48Z"/></svg>';
  const ENVELOPE = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48Zm-8,144H40V74.19l82.59,75.71a8,8,0,0,0,10.82,0L216,74.19V192Z"/><path d="M203.43,64,128,133.15,52.57,64Z"/></svg>';
  const USERS = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M117.25,157.92a60,60,0,1,0-66.5,0A95.83,95.83,0,0,0,3.53,195.63a8,8,0,1,0,13.4,8.74,80,80,0,0,1,134.14,0,8,8,0,0,0,13.4-8.74A95.83,95.83,0,0,0,117.25,157.92ZM40,108a44,44,0,1,1,44,44A44.05,44.05,0,0,1,40,108Zm210.14,98.7a8,8,0,0,1-11.07-2.33A79.83,79.83,0,0,0,172,168a8,8,0,0,1,0-16,44,44,0,1,0-16.34-84.87,8,8,0,1,1-5.94-14.85,60,60,0,0,1,55.53,105.64,95.83,95.83,0,0,1,47.22,37.71A8,8,0,0,1,250.14,206.7Z"/></svg>';

  function soc(animated = false) {
    const ig = animated ? ' data-delay="0.3" style="transform:translateX(5px)"' : '';
    const li = animated ? ' data-delay="0" style="transform:translateX(20px)"' : '';
    let o = '<div class="soc">';
    if (S.instagram) o += `<a href="${esc(S.instagram)}" target="_blank" rel="noopener" aria-label="Instagram"${ig}>${icon('instagram')}</a>`;
    if (S.linkedin) o += `<a href="${esc(S.linkedin)}" target="_blank" rel="noopener" aria-label="LinkedIn"${li}>${icon('linkedin')}</a>`;
    return o + '</div>';
  }

  // ---------------------------------------------------------------- layout
  function head(title, pre, desc, og) {
    desc = desc || S.seo_description || '';
    og = og || S.share_image;
    const abs = (v) => S.site_url ? S.site_url.replace(/\/+$/, '') + '/' + norm(v) : url(v, pre);
    const ogimg = og ? `\n<meta property="og:image" content="${esc(abs(og))}">\n<meta name="twitter:card" content="summary_large_image">` : '';
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="claude:search" content="Personal portfolio website of a product designer with case studies, services and contact details. Visitors browse a light, minimal site with a hero of tilted project cards, a project grid, case-study pages and a black footer.">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">${ogimg}
<link rel="icon" href="${esc(url(S.avatar, pre))}">
<link rel="preload" href="${pre}assets/fonts/switzer-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${pre}assets/css/style.css">
</head>
<body>
`;
  }

  function nav(pre, active = '') {
    const on = active === 'work' ? ' on' : '';
    return `<div class="pblur top" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div class="pblur bot" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<nav class="nav" id="nav" aria-label="Main">
  <a class="me" href="${pre || './'}">${img(S.avatar, pre, S.name, { eager: true })}<span class="t14">${esc(S.name)}</span></a>
  <div class="links">
    <a class="t14${on}" href="${pre}projects/">Work</a>
    <a class="t14" href="${pre}#services">Services</a>
    <button class="t14 btn-c" data-quote>Contact</button>
  </div>
  <button class="dots" aria-label="Open menu"><i></i><i></i><i></i></button>
</nav>
`;
  }

  function ticker(pre) {
    const one = (S.logos || []).map((l) => img(l, pre)).join('');
    return `<div class="ticker"><div class="track">${one}${one}${one}</div></div>`;
  }
  function trusted(pre) {
    const t = S.trusted;
    return `<section class="trusted band"><div class="in-wrap"><p class="lbl t22">${esc(t.label)} <b>${esc(t.label_bold)}</b></p>${ticker(pre)}</div></section>\n`;
  }
  function cta() {
    const c = S.cta;
    return `<section class="cta-sec band"><div class="wrap">
  <div class="cta-box">
    <h2 class="t32"><span class="gray">${esc(c.line_gray)}</span><br>${esc(c.line_black)}</h2>
    <a class="btn-dark icon" href="mailto:${esc(S.email)}">${PH('calendar')}<span class="t14">${esc(c.button)}</span></a>
  </div>
</div></section>
`;
  }

  function footer(pre) {
    const f = S.footer, sp = S.speak, q = S.contact_panel;
    const words = f.words && f.words.length ? f.words : ['design'];
    const cyc = words.concat([words[0]]).map((w, i) => `<span${i === 0 ? ' class="on"' : ''}>${esc(w)}</span>`).join('');
    const fs = q.formspree_id ? ` data-formspree="${esc(q.formspree_id)}"` : '';
    return `<footer id="contact">
  <div class="wrap">
    <h2 class="lets t72"><span class="row1">${esc(f.lets)} <span class="cycle"><span class="cyc">${cyc}</span></span></span><span class="g">${esc(f.line_gray)}</span></h2>
    <div class="info">
      <div><p class="k t14">Email</p><a class="v t18" href="mailto:${esc(S.email)}">${esc(S.email)}</a></div>
      <div><p class="k t14">Location</p><p class="v t18">${esc(S.location)}</p></div>
      <div><p class="k t14">Social</p>${soc()}</div>
    </div>
    <p class="copy t12">${esc(f.copyright)}</p>
  </div>
  <div class="giant" aria-hidden="true">${esc(f.big_word)}</div>
</footer>
<div class="speak" id="speak">
  <div class="txt"><p class="t14">${esc(sp.title)}</p><p class="s t12">${esc(sp.subtitle)}</p></div>
  <button class="m" data-quote aria-label="Contact">${ENVELOPE}</button>
  <a class="c" href="${esc(S.whatsapp)}" target="_blank" rel="noopener" aria-label="Book a call">${CHAT}</a>
</div>
<div class="quote" id="quote" aria-hidden="true">
  <div class="q-bg" data-close></div>
  <aside class="q-panel" role="dialog" aria-modal="true" aria-labelledby="q-title">
    <button class="q-x" data-close aria-label="Close"><i></i><i></i></button>
    <h3 class="t32" id="q-title">${esc(q.title)}</h3>
    <p class="q-sub t14">${esc(q.subtitle)} <a href="${esc(S.whatsapp)}" target="_blank" rel="noopener">${esc(q.call_link)}</a></p>
    <div class="q-me">${img(S.avatar, pre)}<div><p class="t14">${esc(S.name)}</p><a class="t12" href="mailto:${esc(S.email)}">${esc(S.email)}</a></div></div>
    <form class="q-form" id="q-form" novalidate data-email="${esc(S.email)}"${fs}>
      <div class="q-row">
        <label><span class="t12">${esc(q.name_label)}</span><span class="q-in"><input id="q-name" name="name" type="text" placeholder="${esc(q.name_label)}" autocomplete="name" required></span></label>
        <label><span class="t12">${esc(q.email_label)}</span><span class="q-in"><input id="q-email" name="email" type="email" placeholder="${esc(q.email_label)}" autocomplete="email" required></span></label>
      </div>
      <label><span class="t12">${esc(q.message_label)}</span><span class="q-in q-ta"><textarea id="q-msg" name="message" rows="8"></textarea></span></label>
      <button class="q-send" type="submit"><span class="t14">${esc(q.button)}</span></button>
      <p class="q-note t12" id="q-note" hidden></p>
    </form>
    <p class="q-foot t12">${esc(q.note)} <b>${esc(q.note_bold)}</b></p>
  </aside>
</div>
<script src="${pre}assets/js/main.js" defer></script>
</body>
</html>
`;
  }

  function card(p, pre, hrefPre, eager = false) {
    return `<a class="proj" href="${hrefPre}${p.slug}/" data-cursor="View Project">
  <div class="thumb"><div class="ic">${img(p.thumbnail, pre, p.card_title || '', { eager })}</div></div>
  <div class="meta"><div class="l"><p class="t18">${esc(p.card_title || '')}</p><p class="s t12">${esc(p.card_subtitle || '')}</p></div><span class="v t12"><span class="arr">${ARROW}${ARROW}</span>View Project</span></div>
</a>`;
  }
  function placeholder() {
    const m = S.more_projects;
    return `<div class="ph"><span class="ic">${USERS}</span><p class="t18">${esc(m.placeholder_gray)} <b>${esc(m.placeholder_black)}</b></p></div>`;
  }

  // ---------------------------------------------------------------- blocks
  function video(b, pre, alt) {
    const cap = b.caption ? `<p class="cap t12">${esc(b.caption)}</p>` : '';
    if (b.video) {
      const poster = b.poster ? ` poster="${esc(url(b.poster, pre))}"` : '';
      const snd = b.sound ? `<button type="button" class="vsnd" aria-label="Turn sound on" data-cursor="grow"><svg class="off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="m22 9-6 6M16 9l6 6"/></svg><svg class="on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg><span>Sound on</span></button>` : '';
      return `<figure class="vrow${b.sound ? ' has-snd' : ''}" data-cursor="grow"><div class="vbox"><video src="${esc(url(b.video, pre))}"${poster} autoplay muted loop playsinline preload="metadata" aria-label="${esc(alt)}"></video>${snd}</div>${cap}</figure>`;
    }
    const e = embedURL(b.url);
    if (e) return `<figure class="vrow embed"><div class="frame16"><iframe src="${esc(e)}" title="${esc(alt)}" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>${cap}</figure>`;
    return '';
  }
  function block(b, pre, alt) {
    const t = b._block || b.type;
    if (t === 'text') { const h = cleanRT(b.text); return h.trim() ? `<div class="rt">${h}</div>` : ''; }
    if (t === 'image' && b.image) return `<div class="irow" data-cursor="grow">${img(b.image, pre, alt)}</div>`;
    if (t === 'two-images' && (b.image || b.image_2)) return `<div class="irow two-up" data-cursor="grow">${[b.image, b.image_2].filter(Boolean).map((x) => img(x, pre, alt)).join('')}</div>`;
    if (t === 'video') return video(b, pre, alt);
    return '';
  }

  // ---------------------------------------------------------------- pages
  function home() {
    const pre = '';
    const h = S.hero, sv = S.services, ab = S.about, lt = S.latest;
    const delays = [0, 0.1, 0.5, 0.5, 0.5, 0.6, 0.7];
    const offs = [-5, -10, -30, -30, -30, -35, -35];
    const tools = (sv.tools || []).map((t, i) => `<div class="tool" data-delay="${delays[Math.min(i, 6)]}" style="transform:translateX(${offs[Math.min(i, 6)]}px)">${icon(t)}<span class="tip t12">${TOOL_NAMES[t] || t}</span></div>`).join('');
    const svc = (sv.items || []).map((s) => `<li><span class="ic">${icon(SERVICE_ICONS.includes(s.icon) ? s.icon : 'strategy')}</span><span class="t22">${esc(s.label)}</span></li>`).join('');
    const jobs = (ab.jobs || []).slice(0, 3).map((j) => `<div class="job"><p class="t16">${esc(j.company)}</p><div class="row t12"><span>${esc(j.role)}</span><span>${esc(j.years)}</span></div></div>`).join('');
    const bio = (ab.bio || []).map((b, i) => `<p class="blk"${i ? ` data-delay="${(i * 0.2).toFixed(1)}"` : ''}>${esc(b.bold)} <span>${esc(b.rest)}</span></p>`).join('');
    const featured = (lt.projects || []).map((s) => BY[s]).filter(Boolean).slice(0, 4);
    const latest = featured.map((p) => card(p, pre, 'projects/', true)).join('\n');
    const badge = h.show_badge !== false ? `<span class="pill fade" data-delay="0.4"><span class="dot"><i></i><i></i></span><span class="t12">${esc(h.badge)}</span></span>` : '';
    const showAll = (ab.jobs || []).length > 1 ? `<button class="showall" id="showall"><span class="t12">Show all</span>${PH('caret')}</button>` : '';
    const body = `<div class="frame" id="top">

<section class="hero band">
  <div class="wrap">
    ${badge}
    <h1 class="t72" data-words data-delay="0.45"><span class="gray">${esc(h.title_gray)}</span> ${esc(h.title_black)}</h1>
    <p class="lead t18 blk" data-delay="0.56">${esc(h.lead_bold)}<span> ${esc(h.lead_rest)}</span></p>
    <a class="btn-dark fade" data-delay="0.4" href="mailto:${esc(S.email)}"><span class="av">${img(S.avatar, pre, '', { eager: true })}</span><span class="t14">${esc(h.button)}</span></a>
  </div>
</section>

<section class="logos band fade" data-delay="0.6">${ticker(pre)}</section>

<section class="latest band" id="work">
  <div class="wrap">
    <h2 class="t64 head" data-words>${esc(lt.title)}</h2>
    <div class="grid">
${latest}
    </div>
    <div class="all"><a class="t18" href="projects/">${esc(lt.view_all)} ${ARROW}</a></div>
  </div>
</section>

<section class="services band" id="services">
  <div class="wrap two">
    <div>
      <h2 class="t64 h" data-words><span class="gray">${esc(sv.title_gray)}</span><br>${esc(sv.title_black)}</h2>
      <p class="stack-t t18">${esc(sv.stack_title)}</p>
      <div class="tools">${tools}</div>
    </div>
    <ul class="svc">${svc}</ul>
  </div>
</section>

<section class="about band" id="about">
  <div class="wrap">
    <h2 class="t64 h" data-words><span class="gray">${esc(ab.title_gray)}</span><br>${esc(ab.title_black)}</h2>
    <div class="cols">
      <div>
        <div class="photo" data-cursor="grow">${img(ab.photo, pre, S.name)}${soc(true)}</div>
        <div class="who"><p class="t22">${esc(S.name)}</p><p class="r t14">${esc(S.role)}</p></div>
        <p class="hist-t t18">${esc(ab.history_title)}</p>
        <div class="hist" id="hist">${jobs}</div>
        ${showAll}
      </div>
      <div class="bio t22">${bio}</div>
    </div>
  </div>
</section>

${trusted(pre)}
</div>
`;
    return head(S.seo_title, pre, null, S.share_image || S.avatar) + nav(pre) + body + footer(pre);
  }

  function work() {
    const pre = '../';
    const pp = S.projects_page;
    const cards = P.map((p, i) => card(p, pre, '', i < 4)).join('\n');
    const body = `<div class="frame">
<section class="page-head band"><div class="col">
  <h1 class="t72" data-words data-delay="0.45">${esc(pp.title)}</h1>
  <p class="t18">${esc(pp.subtitle)}</p>
</div></section>
<section class="list band"><div class="wrap"><div class="grid">
${cards}
</div></div></section>
${trusted(pre)}${cta()}</div>
`;
    return head(pp.seo_title, pre) + nav(pre, 'work') + body + footer(pre);
  }

  /** Project page. Works for drafts too (admin preview) — prev/next come from the public list. */
  function project(slug, override) {
    const pre = '../../';
    const p = override || BY[slug] || projects.find((x) => x.slug === slug);
    if (!p) return '';
    let idx = P.findIndex((x) => x.slug === p.slug);
    const prevP = idx > 0 ? P[idx - 1] : (idx === -1 ? P[P.length - 1] : null);
    const nextP = idx >= 0 && idx + 1 < P.length ? P[idx + 1] : null;
    let meta = '';
    if (p.client) meta += `<p class="t14"><span>Client</span>${esc(p.client)}</p>`;
    if (p.year) meta += `<p class="t14"><span>Year</span>${esc(p.year)}</p>`;
    const tags = (p.tags || []).filter(Boolean).map((t) => `<span class="t12">${esc(t)}</span>`).join('');
    const live = p.live_url ? `<a class="live t18" href="${esc(p.live_url)}" target="_blank" rel="noopener">${esc(p.live_label || 'View Live Site')} ${ARROW}</a>` : '';
    const blocks = (p.blocks || []).map((b) => block(b, pre, p.card_title || '')).filter(Boolean);
    const caseBody = blocks.length ? `<section class="case-body band"><div class="wrap">\n${blocks.join('\n')}\n</div></section>` : '';
    const m = S.more_projects;
    const body = `<div class="frame">
<section class="case-head band"><div class="col">
  <h1 class="t48" data-words data-delay="0.45">${esc(p.title || '')}</h1>
  <div class="case-meta">${meta}</div>
  <div class="case-desc t16">${cleanRT(p.description)}</div>
  ${tags ? `<p class="scope-t t14">Scope of Work</p><div class="tags">${tags}</div>` : ''}
  ${live}
</div></section>
${caseBody}
<section class="more band"><div class="wrap">
  <h2 class="t64 head" data-words>${esc(m.title)}</h2>
  <div class="grid">
${prevP ? card(prevP, pre, '../') : placeholder()}
${nextP ? card(nextP, pre, '../') : placeholder()}
  </div>
  <div class="all"><a class="t18" href="../">${esc(S.latest.view_all)} ${ARROW}</a></div>
</div></section>
${trusted(pre)}${cta()}</div>
`;
    const desc = String(p.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
    return head('Novreza - ' + (p.seo_title || p.title || p.slug), pre, desc, p.thumbnail) + nav(pre) + body + footer(pre);
  }

  function notFound() {
    const pre = base;
    const nf = S.not_found;
    const body = `<div class="frame">
<section class="nf band"><div class="wrap">
  <div class="big">404</div>
  <h1 class="t48">${esc(nf.title)}</h1>
  <p class="t14">${esc(nf.text)}</p>
  <a class="btn-dark" href="${base}"><span class="t14">${esc(nf.button)}</span></a>
</div></section>
</div>
`;
    return head('404 - ' + S.seo_title, pre) + nav(pre) + body + footer(pre);
  }

  function redirect(to) {
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Redirecting…</title>
<link rel="canonical" href="../${to}/"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=../${to}/">
<script>location.replace('../${to}/'+(location.protocol==='file:'?'index.html':''))</script></head>
<body><a href="../${to}/">Continue</a></body></html>`;
  }

  return { home, work, project, notFound, redirect, projects: P };
}
