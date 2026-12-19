/*
 * Portfolio Studio — a small CMS for this site, running entirely in the browser.
 * Reads and writes the repository through the GitHub API with your personal token,
 * previews pages with the same renderer the build uses (../src/render.js),
 * and publishes all changes as one commit. GitHub Actions then rebuilds the site.
 */
import { createRenderer, publicProjects } from '../src/render.js';

// ------------------------------------------------------------------ config
const CFG = { owner: 'novrezaridwan', repo: 'novrezaridwan.github.io', branch: 'main' };
const API = 'https://api.github.com';
const REPO = `/repos/${CFG.owner}/${CFG.repo}`;
const SITE_BASE = location.pathname.replace(/admin\/(index\.html)?$/, '') || '/';
const SITE_URL = location.origin + SITE_BASE;
const DEVICES = { desktop: 1280, tablet: 834, mobile: 390 };
const TOKEN_KEY = 'studio-token';

// ------------------------------------------------------------------ tiny helpers
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const set = (o, path, v) => { const ks = path.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] ??= {}), o); t[last] = v; };
const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const rand = (n = 5) => Math.random().toString(36).slice(2, 2 + n);
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const fileName = (p) => String(p || '').split('/').pop();
const norm = (p) => String(p || '').replace(/^\/+/, '');

// icons (stroke, 24px)
const I = (d, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC = {
  home: I('<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>'),
  grid: I('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  x: I('<path d="M6 6l12 12M18 6 6 18"/>'),
  grip: I('<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>', true),
  chev: I('<path d="m9 6 6 6-6 6"/>'),
  eye: I('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  eyeOff: I('<path d="M3 3l18 18M10.6 6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.7M6.6 6.6A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
  text: I('<path d="M5 6h14M12 6v13M9 19h6"/>'),
  image: I('<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m20.5 16-4.5-4.5L7 19"/>'),
  two: I('<rect x="3" y="6" width="8" height="12" rx="1.5"/><rect x="13" y="6" width="8" height="12" rx="1.5"/>'),
  video: I('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10.5 5-3v9l-5-3"/>'),
  trash: I('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
  copy: I('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  upload: I('<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>'),
  lib: I('<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>'),
  desktop: I('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
  tablet: I('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>'),
  mobile: I('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>'),
  ext: I('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  out: I('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H4"/>'),
  link: I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  ul: I('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>'),
  ol: I('<path d="M10 6h10M10 12h10M10 18h10M4 5h1.5v4M4 9h3M4 14.5c0-.8.7-1.5 1.5-1.5s1.5.6 1.5 1.3c0 1.2-3 1.7-3 3.7h3"/>'),
  clear: I('<path d="M6 6h12M12 6l-3 13M15 13l5 5M20 13l-5 5"/>'),
  refresh: I('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>'),
};
const BLOCKS = {
  text: { label: 'Text', desc: 'Headings, paragraphs and lists', icon: IC.text },
  image: { label: 'Image', desc: 'Full-width image', icon: IC.image },
  'two-images': { label: 'Two images', desc: 'Side by side', icon: IC.two },
  video: { label: 'Video', desc: 'MP4 upload or YouTube / Vimeo / Loom', icon: IC.video },
};

// ------------------------------------------------------------------ state
const S = {
  token: localStorage.getItem(TOKEN_KEY) || '',
  icons: {},
  tree: [],                 // repo paths
  site: null, siteOrig: '',
  projects: {}, projOrig: {}, // slug -> object / normalized JSON string
  deleted: new Set(),
  uploads: new Map(),       // repo path -> { blob, url, size, name }
  localUrls: new Map(),     // repo path -> blob url (kept after publish until the site redeploys)
  view: { kind: 'home', slug: null },
  device: localStorage.getItem('studio-device') || 'desktop',
  deploy: null,
};

// ------------------------------------------------------------------ GitHub API
async function gh(path, { method = 'GET', body, raw } = {}) {
  const r = await fetch(API + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + S.token,
      Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  if (!r.ok) {
    let msg = r.status + ' ' + r.statusText;
    try { msg = (await r.json()).message || msg; } catch {}
    const err = new Error(msg); err.status = r.status; throw err;
  }
  return raw ? r.text() : r.status === 204 ? null : r.json();
}
const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');
const b64utf8 = (s) => b64bytes(new TextEncoder().encode(s));
function b64bytes(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

// ------------------------------------------------------------------ data
const cleanProject = (p) => { const o = { ...p }; delete o.slug; return o; };
const projNorm = (p) => JSON.stringify(cleanProject(p));
const projectList = () => Object.values(S.projects).filter((p) => !S.deleted.has(p.slug)).sort((a, b) => ((+a.order || 999) - (+b.order || 999)) || a.slug.localeCompare(b.slug));
const isDirtyProject = (slug) => !S.projOrig[slug] || (S.projects[slug] && projNorm(S.projects[slug]) !== S.projOrig[slug]);

function changes() {
  const out = [];
  const used = JSON.stringify([S.site, Object.values(S.projects)]);
  if (JSON.stringify(S.site) !== S.siteOrig) out.push({ path: 'content/site.json', kind: 'm' });
  for (const p of Object.values(S.projects)) {
    if (S.deleted.has(p.slug)) continue;
    if (!S.projOrig[p.slug]) out.push({ path: `content/projects/${p.slug}.json`, kind: 'a', slug: p.slug });
    else if (projNorm(p) !== S.projOrig[p.slug]) out.push({ path: `content/projects/${p.slug}.json`, kind: 'm', slug: p.slug });
  }
  for (const slug of S.deleted) if (S.projOrig[slug]) out.push({ path: `content/projects/${slug}.json`, kind: 'd', slug });
  for (const [path] of S.uploads) if (used.includes(path)) out.push({ path, kind: 'a', upload: true });
  return out;
}

async function loadAll() {
  const [tree, icons] = await Promise.all([
    gh(`${REPO}/git/trees/${CFG.branch}?recursive=1`),
    fetch('../templates/icons.json', { cache: 'no-store' }).then((r) => r.json()),
  ]);
  S.icons = icons;
  S.tree = tree.tree.filter((t) => t.type === 'blob').map((t) => t.path);
  const projFiles = S.tree.filter((p) => /^content\/projects\/[^/]+\.json$/.test(p));
  const [siteTxt, ...projTxts] = await Promise.all([
    gh(`${REPO}/contents/content/site.json?ref=${CFG.branch}`, { raw: true }),
    ...projFiles.map((p) => gh(`${REPO}/contents/${encPath(p)}?ref=${CFG.branch}`, { raw: true })),
  ]);
  S.site = JSON.parse(siteTxt);
  S.siteOrig = JSON.stringify(S.site);
  S.projects = {}; S.projOrig = {}; S.deleted = new Set();
  projFiles.forEach((p, i) => {
    const slug = p.slice('content/projects/'.length, -5);
    const obj = { ...JSON.parse(projTxts[i]), slug };
    S.projects[slug] = obj;
    S.projOrig[slug] = projNorm(obj);
  });
}

// asset URL for previews / thumbnails
function assetURL(path) {
  path = norm(path);
  if (!path) return '';
  if (S.uploads.has(path)) return S.uploads.get(path).url;
  if (S.localUrls.has(path)) return S.localUrls.get(path);
  return SITE_URL + path;
}

// ------------------------------------------------------------------ media processing
async function processImage(file) {
  const base = slugify(file.name.replace(/\.[^.]+$/, '')) || 'image';
  let blob = file, ext = (file.name.split('.').pop() || 'png').toLowerCase();
  if (!/gif|svg/.test(file.type)) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / bmp.width);
    const w = Math.round(bmp.width * scale), hh = Math.round(bmp.height * scale);
    const c = document.createElement('canvas'); c.width = w; c.height = hh;
    c.getContext('2d').drawImage(bmp, 0, 0, w, hh);
    blob = await new Promise((res) => c.toBlob(res, 'image/webp', 0.88));
    ext = 'webp';
  }
  const path = `assets/img/${base.slice(0, 40)}-${rand()}.${ext}`;
  const url = URL.createObjectURL(blob);
  S.uploads.set(path, { blob, url, size: blob.size, name: fileName(path) });
  return '/' + path;
}
async function processVideo(file) {
  if (file.size > 95 * 1048576) throw new Error('Video is larger than 95 MB. GitHub cannot store it; compress it or use a YouTube/Vimeo link.');
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
  const path = `assets/video/${(slugify(file.name.replace(/\.[^.]+$/, '')) || 'video').slice(0, 40)}-${rand()}.${ext}`;
  const url = URL.createObjectURL(file);
  S.uploads.set(path, { blob: file, url, size: file.size, name: fileName(path) });
  if (file.size > 25 * 1048576) toast(`Large video (${fmtSize(file.size)}). It works, but pages load faster under ~10 MB.`);
  return '/' + path;
}

// ------------------------------------------------------------------ rich text sanitizer
const KEEP = new Set(['P', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'STRONG', 'EM', 'A', 'BR']);
const MAP = { B: 'STRONG', I: 'EM', H1: 'H2', DIV: 'P', H5: 'H4', H6: 'H4' };
function sanitize(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const walk = (node, out) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) { out.append(n.textContent); continue; }
      if (n.nodeType !== 1) continue;
      let tag = MAP[n.tagName] || n.tagName;
      if (n.tagName === 'SPAN' && /font-weight:\s*(bold|[6-9]00)/.test(n.getAttribute('style') || '')) tag = 'STRONG';
      if (KEEP.has(tag)) {
        const el = document.createElement(tag);
        if (tag === 'A') { const href = n.getAttribute('href') || ''; if (/^(https?:|mailto:|\/|#)/.test(href)) el.setAttribute('href', href); }
        walk(n, el);
        out.append(el);
      } else walk(n, out);
    }
  };
  const root = document.createElement('div');
  walk(doc.body.firstChild, root);
  // wrap stray inline content into paragraphs
  const fixed = document.createElement('div');
  let p = null;
  for (const n of [...root.childNodes]) {
    const block = n.nodeType === 1 && /^(P|H2|H3|H4|UL|OL)$/.test(n.tagName);
    if (block) { p = null; fixed.append(n); }
    else { if (n.nodeType === 3 && !n.textContent.trim() && !p) continue; if (!p) { p = document.createElement('p'); fixed.append(p); } p.append(n); }
  }
  return fixed.innerHTML.replace(/<p>(\s|<br>)*<\/p>/g, '').replace(/&nbsp;/g, ' ');
}

// ------------------------------------------------------------------ UI: toasts & modals
function toast(msg, { err = false, html = false, ms = 4000 } = {}) {
  const t = h('div', { class: 'toast' + (err ? ' err' : '') });
  if (html) t.innerHTML = msg; else t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.remove(), ms);
}
function modal({ title, sub, body, actions, wide }) {
  return new Promise((resolve) => {
    const close = (v) => { bg.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    const foot = h('div', { class: 'foot' }, ...(actions || []).map((a) => h('button', { class: 'btn ' + (a.cls || 'line'), onclick: async () => { const v = a.value ? await a.value() : a.result; if (v !== undefined && v !== false) close(v); } }, a.label)));
    const m = h('div', { class: 'modal' + (wide ? ' wide' : '') }, h('h3', {}, title), sub ? h('p', { class: 'sub' }, sub) : null, body ? h('div', { class: 'body' }, body) : null, foot);
    const bg = h('div', { class: 'modal-bg', onmousedown: (e) => { if (e.target === bg) close(null); } }, m);
    document.body.append(bg);
    document.addEventListener('keydown', onKey);
    setTimeout(() => { const f = $('input,textarea', m); if (f) f.focus(); }, 30);
  });
}
const confirmBox = (title, sub, label = 'Delete', cls = 'dark') => modal({ title, sub, actions: [{ label: 'Cancel', result: null }, { label, cls, result: true }] });

// ------------------------------------------------------------------ login
function renderLogin(err = '') {
  const app = $('#app'); app.className = '';
  const inp = h('input', { class: 'in', type: 'password', placeholder: 'github_pat_…', autocomplete: 'off', spellcheck: 'false' });
  const msg = h('div', { class: 'err' }, err);
  const go = h('button', { class: 'btn dark', style: { height: '38px' }, onclick: async () => {
    const t = inp.value.trim(); if (!t) return;
    go.disabled = true; go.textContent = 'Checking…'; msg.textContent = '';
    S.token = t;
    try {
      const repo = await gh(REPO);
      if (!repo.permissions?.push) throw new Error('This token can read the repository but cannot write to it. Give it "Contents: Read and write".');
      localStorage.setItem(TOKEN_KEY, t);
      boot();
    } catch (e) {
      S.token = ''; go.disabled = false; go.textContent = 'Sign in';
      msg.textContent = e.status === 401 ? 'That token is not valid.' : e.status === 404 ? 'This token has no access to ' + CFG.repo + '.' : e.message;
    }
  } }, 'Sign in');
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });
  const tokenURL = 'https://github.com/settings/personal-access-tokens/new';
  app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'card' },
    h('div', { class: 'logo' }, h('i')),
    h('h1', {}, 'Portfolio Studio'),
    h('p', {}, `Edit ${CFG.repo} with a live preview. Sign in once with a GitHub token; it stays only in this browser.`),
    h('ol', { html: `<li>Open <a href="${tokenURL}" target="_blank" rel="noopener"><b>GitHub → New fine-grained token</b></a>.</li><li>Repository access: <b>Only select repositories → ${CFG.repo}</b>.</li><li>Permissions: <b>Contents → Read and write</b>, and <b>Actions → Read-only</b> (shows deploy status).</li><li>Generate, copy and paste it here.</li>` }),
    h('div', { class: 'row' }, inp, go, msg),
  )));
  inp.focus();
}

// ------------------------------------------------------------------ shell
let preview; // { iframe, wrap, stage, loading }
function renderShell() {
  const app = $('#app'); app.className = '';
  app.replaceChildren(h('div', { class: 'shell' },
    h('header', { class: 'top' },
      h('div', { class: 'brand' }, h('div', { class: 'logo' }, h('i')), 'Studio'),
      h('div', { class: 'crumb', id: 'crumb' }),
      h('div', { class: 'sp' }),
      h('div', { class: 'deploy', id: 'deploy' }),
      h('div', { class: 'devices', id: 'devices' }, ...Object.keys(DEVICES).map((d) => h('button', { 'data-d': d, title: d[0].toUpperCase() + d.slice(1), html: IC[d], onclick: () => { S.device = d; localStorage.setItem('studio-device', d); layoutPreview(); paintDevices(); } }))),
      h('a', { class: 'icon-btn', id: 'open-live', target: '_blank', rel: 'noopener', title: 'Open the live page', html: IC.ext }),
      h('div', { class: 'changes', id: 'changes' }),
      h('button', { class: 'btn ghost', id: 'discard', onclick: discard }, 'Discard'),
      h('button', { class: 'btn dark', id: 'publish', onclick: publish }, 'Publish'),
      h('button', { class: 'icon-btn', title: 'Reload from GitHub', html: IC.refresh, onclick: reloadAll }),
      h('button', { class: 'icon-btn', title: 'Sign out', html: IC.out, onclick: signOut }),
    ),
    h('div', { class: 'main' },
      h('aside', { class: 'side', id: 'side' }),
      h('section', { class: 'editor', id: 'editor' }),
      h('section', { class: 'stage', id: 'stage' }),
    ),
  ));
  const iframe = h('iframe', { title: 'Preview' });
  const wrap = h('div', { class: 'frame-wrap' }, iframe);
  const loading = h('div', { class: 'loading' }, h('span', { class: 'spin' }), 'Updating preview');
  $('#stage').append(wrap, loading);
  preview = { iframe, wrap, stage: $('#stage'), loading };
  new ResizeObserver(layoutPreview).observe(preview.stage);
  window.addEventListener('message', onPreviewMessage);
  paintDevices();
}
function paintDevices() { $$('#devices button').forEach((b) => b.classList.toggle('on', b.dataset.d === S.device)); }

function paintStatus() {
  const n = changes().length;
  const c = $('#changes');
  c.className = 'changes' + (n ? '' : ' clean');
  c.replaceChildren(h('i'), n ? `${n} unpublished change${n > 1 ? 's' : ''}` : 'All published');
  $('#publish').disabled = !n;
  $('#discard').hidden = !n;
  const v = S.view;
  const crumb = $('#crumb');
  if (v.kind === 'project') { const p = S.projects[v.slug]; crumb.replaceChildren('Projects', h('span', { html: IC.chev, style: { width: '12px', opacity: '.5' } }), h('b', {}, p?.card_title || v.slug)); }
  else crumb.replaceChildren(h('b', {}, v.kind === 'home' ? 'Home & site' : 'Work page'));
  $('#open-live').href = SITE_URL + (v.kind === 'home' ? '' : v.kind === 'work' ? 'projects/' : `projects/${v.slug}/`);
  paintSide();
}

// ------------------------------------------------------------------ sidebar
function paintSide() {
  const side = $('#side');
  const scroll = side.scrollTop;
  const navItem = (kind, label, sub, icon) => h('button', { class: 'nav-item' + (S.view.kind === kind ? ' on' : ''), onclick: () => go({ kind }) },
    h('span', { class: 'ic', html: icon }), h('span', { class: 'tx' }, h('b', {}, label), h('span', {}, sub)),
    (kind === 'home' && JSON.stringify(S.site) !== S.siteOrig) ? h('span', { class: 'dirty' }) : null);
  const list = projectList();
  const items = list.map((p) => {
    const el = h('div', { class: 'nav-item' + (S.view.kind === 'project' && S.view.slug === p.slug ? ' on' : '') + (p.draft ? ' draft' : ''), 'data-slug': p.slug, role: 'button', tabindex: 0, onclick: (e) => { if (!e.target.closest('.eye')) go({ kind: 'project', slug: p.slug }); } },
      h('span', { class: 'grip', html: IC.grip, style: { width: '12px' } }),
      h('span', { class: 'th', style: { backgroundImage: p.thumbnail ? `url("${assetURL(p.thumbnail)}")` : '' } }),
      h('span', { class: 'tx' }, h('b', {}, p.card_title || p.slug), h('span', {}, p.draft ? 'Hidden' : (p.card_subtitle || ''))),
      isDirtyProject(p.slug) ? h('span', { class: 'dirty' }) : null,
      h('button', { class: 'icon-btn eye', title: p.draft ? 'Hidden — click to show' : 'Visible — click to hide', html: p.draft ? IC.eyeOff : IC.eye, onclick: () => { p.draft = !p.draft; changed(); } }),
    );
    return el;
  });
  const listEl = h('div', { id: 'plist' }, ...items);
  sortable(listEl, '.nav-item', null, (from, to) => {
    const arr = projectList(); const [m] = arr.splice(from, 1); arr.splice(to, 0, m);
    arr.forEach((p, i) => { p.order = i + 1; });
    changed();
  });
  side.replaceChildren(
    h('h4', {}, 'Pages'),
    navItem('home', 'Home & site', 'Hero, services, about, footer…', IC.home),
    navItem('work', 'Work page', 'All projects page', IC.grid),
    h('h4', {}, h('span', {}, `Projects · ${list.length}`), h('button', { class: 'btn sm line', onclick: newProject, html: IC.plus + '<span>New</span>' })),
    listEl,
  );
  side.scrollTop = scroll;
}

// ------------------------------------------------------------------ drag & drop sorting
function sortable(container, itemSel, handleSel, onMove) {
  let dragEl = null, from = -1;
  const items = () => $$(':scope > ' + itemSel, container);
  container.addEventListener('mousedown', (e) => {
    const it = e.target.closest(itemSel); if (!it || it.parentElement !== container) return;
    if (handleSel && !e.target.closest(handleSel)) return;
    if (e.target.closest('input,textarea,select,[contenteditable],button:not(.grip)')) return;
    it.draggable = true;
  });
  container.addEventListener('dragstart', (e) => {
    const it = e.target.closest(itemSel); if (!it || it.parentElement !== container || !it.draggable) return;
    e.stopPropagation();
    dragEl = it; from = items().indexOf(it); it.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'x');
  });
  container.addEventListener('dragover', (e) => {
    if (!dragEl) return; e.preventDefault(); e.stopPropagation();
    const it = e.target.closest(itemSel); items().forEach((x) => x.classList.remove('drop-before', 'drop-after'));
    if (!it || it === dragEl || it.parentElement !== container) return;
    const r = it.getBoundingClientRect();
    it.classList.add(e.clientY < r.top + r.height / 2 ? 'drop-before' : 'drop-after');
  });
  container.addEventListener('drop', (e) => {
    if (!dragEl) return; e.preventDefault(); e.stopPropagation();
    const it = e.target.closest(itemSel);
    const all = items();
    let to = from;
    if (it && it !== dragEl && it.parentElement === container) {
      const r = it.getBoundingClientRect();
      to = all.indexOf(it) + (e.clientY < r.top + r.height / 2 ? 0 : 1);
      if (to > from) to--;
    }
    end();
    if (to !== from) onMove(from, to);
  });
  const end = () => { if (dragEl) { dragEl.classList.remove('dragging'); dragEl.draggable = false; } items().forEach((x) => x.classList.remove('drop-before', 'drop-after')); dragEl = null; };
  container.addEventListener('dragend', end);
}

// ------------------------------------------------------------------ navigation
function go(view) {
  S.view = view;
  renderEditor();
  paintStatus();
  renderPreview(true);
}

// ------------------------------------------------------------------ schemas
const T = (k, label, o = {}) => ({ k, t: 'text', label, ...o });
const SITE_SECTIONS = [
  { title: 'Hero', open: true, fields: [
    { k: 'hero.show_badge', t: 'toggle', label: 'Show "available" badge' }, T('hero.badge', 'Badge text'),
    T('hero.title_gray', 'Heading — gray part'), T('hero.title_black', 'Heading — black part'),
    T('hero.lead_bold', 'Intro — black part'), { k: 'hero.lead_rest', t: 'textarea', label: 'Intro — gray part' }, T('hero.button', 'Button text') ] },
  { title: 'Client logos', fields: [{ k: 'logos', t: 'images', label: 'Logos (running ticker)', hint: 'Transparent PNG/WebP, about 630×240. Drag to reorder.' }] },
  { title: 'Latest projects', fields: [T('latest.title', 'Heading'), { k: 'latest.projects', t: 'picker', label: 'Projects on Home (4)' }, T('latest.view_all', '"View all" link text')] },
  { title: 'Services', fields: [
    T('services.title_gray', 'Heading — gray part'), T('services.title_black', 'Heading — black part'), T('services.stack_title', 'Design stack title'),
    { k: 'services.tools', t: 'multi', label: 'Design stack icons', options: ['figma', 'framer', 'trello', 'jira', 'notion', 'chatgpt', 'claude'] },
    { k: 'services.items', t: 'list', label: 'Services', title: 'label', item: [{ k: 'icon', t: 'select', label: 'Icon', options: ['strategy', 'e2e', 'ai', 'dashboard', 'mobile', 'design-system'] }, T('label', 'Text')], blank: { icon: 'strategy', label: 'New service' } } ] },
  { title: 'My work history', fields: [
    T('about.history_title', 'Section title'),
    { k: 'about.jobs', t: 'list', label: 'Work history', hint: 'Newest on top — the first 3 are shown on the site. Drag to reorder.', title: 'company', sub: 'years', item: [T('company', 'Company'), T('role', 'Role'), T('years', 'Years')], blank: { company: 'Company', role: 'Role', years: '2026 – Present' } } ] },
  { title: 'About', fields: [
    T('about.title_gray', 'Heading — gray part'), T('about.title_black', 'Heading — black part'), { k: 'about.photo', t: 'image', label: 'Photo' },
    { k: 'about.bio', t: 'list', label: 'Bio paragraphs', title: 'bold', item: [{ k: 'bold', t: 'textarea', label: 'Opening (black)' }, { k: 'rest', t: 'textarea', label: 'Rest (gray)' }], blank: { bold: '', rest: '' } } ] },
  { title: 'Profile & links', fields: [T('name', 'Name'), T('role', 'Role'), { k: 'avatar', t: 'image', label: 'Avatar' }, T('email', 'Email'), T('whatsapp', 'WhatsApp / book-a-call link'), T('instagram', 'Instagram link'), T('linkedin', 'LinkedIn link'), T('location', 'Location')] },
  { title: 'Trusted by', fields: [T('trusted.label', 'Text'), T('trusted.label_bold', 'Bold word')] },
  { title: '"Interested in working together?" box', fields: [T('cta.line_gray', 'Line 1 (gray)'), T('cta.line_black', 'Line 2 (black)'), T('cta.button', 'Button text')] },
  { title: 'More projects (project pages)', fields: [T('more_projects.title', 'Heading'), T('more_projects.placeholder_gray', 'Empty card — gray'), T('more_projects.placeholder_black', 'Empty card — black')] },
  { title: 'Footer', fields: [T('footer.lets', 'First word'), { k: 'footer.words', t: 'tags', label: 'Rotating words' }, T('footer.line_gray', 'Second line (gray)'), T('footer.copyright', 'Copyright'), T('footer.big_word', 'Big word')] },
  { title: '"Speak to me" pill', fields: [T('speak.title', 'Title'), T('speak.subtitle', 'Subtitle')] },
  { title: 'Contact panel', fields: [T('contact_panel.title', 'Title'), T('contact_panel.subtitle', 'Subtitle'), T('contact_panel.call_link', 'Book-a-call link text'), T('contact_panel.name_label', 'Name label'), T('contact_panel.email_label', 'Email label'), T('contact_panel.message_label', 'Message label'), T('contact_panel.button', 'Button text'), T('contact_panel.note', 'Bottom note'), T('contact_panel.note_bold', 'Bottom note — bold'), T('contact_panel.formspree_id', 'Formspree form ID', { hint: 'From formspree.io (e.g. xyzabcd). Empty = opens the visitor\'s email app.' })] },
  { title: '404 page', fields: [T('not_found.title', 'Heading'), T('not_found.text', 'Text'), T('not_found.button', 'Button text')] },
  { title: 'SEO', fields: [T('seo_title', 'Home browser tab title'), { k: 'seo_description', t: 'textarea', label: 'Description' }] },
];
const WORK_SECTIONS = [
  { title: 'Work page', open: true, fields: [T('projects_page.title', 'Heading'), T('projects_page.subtitle', 'Subtitle'), T('projects_page.seo_title', 'Browser tab title')] },
  { title: 'Order of projects', open: true, fields: [{ t: 'note', text: 'Drag projects in the left sidebar to reorder them. Click the eye to hide or show a project.' }] },
  { title: '"Interested in working together?" box', fields: [T('cta.line_gray', 'Line 1 (gray)'), T('cta.line_black', 'Line 2 (black)'), T('cta.button', 'Button text')] },
  { title: 'Trusted by', fields: [T('trusted.label', 'Text'), T('trusted.label_bold', 'Bold word')] },
];
const PROJECT_SECTIONS = [
  { title: 'Card', open: true, fields: [T('card_title', 'Card title'), T('card_subtitle', 'Card subtitle'), { k: 'thumbnail', t: 'image', label: 'Card image', hint: '4:3, about 1600×1200.' }] },
  { title: 'Page header', open: true, fields: [T('title', 'Page title'), { row: [T('client', 'Client'), T('year', 'Year')] }, { k: 'description', t: 'rich', label: 'Intro' }, { k: 'tags', t: 'tags', label: 'Scope of work' }, { row: [T('live_url', 'Live site link', { ph: 'https://' }), T('live_label', 'Link text')] }] },
  { title: 'Page content', open: true, fields: [{ k: 'blocks', t: 'blocks' }] },
  { title: 'Settings', fields: [{ k: 'draft', t: 'toggle', label: 'Hide this project (draft)' }, T('seo_title', 'Browser tab / SEO title'), { t: 'project-actions' }] },
];

// ------------------------------------------------------------------ editor
function renderEditor() {
  const ed = $('#editor');
  const v = S.view;
  let obj, sections, title;
  if (v.kind === 'project') { obj = S.projects[v.slug]; sections = PROJECT_SECTIONS; title = obj?.card_title || v.slug; }
  else if (v.kind === 'work') { obj = S.site; sections = WORK_SECTIONS; title = 'Work page'; }
  else { obj = S.site; sections = SITE_SECTIONS; title = 'Home & site'; }
  if (!obj) { go({ kind: 'home' }); return; }
  const openState = renderEditor.open ||= {};
  const body = h('div', { class: 'ed-body' }, ...sections.map((sec) => {
    const key = v.kind + ':' + sec.title;
    const d = h('details', { class: 'sec', open: openState[key] ?? sec.open ?? false, ontoggle: () => { openState[key] = d.open; } },
      h('summary', {}, sec.title, h('span', { html: IC.chev })),
      h('div', { class: 'fields' }, ...sec.fields.map((f) => field(f, obj))));
    return d;
  }));
  const keepScroll = ed.dataset.view === v.kind + (v.slug || '') ? ed.scrollTop : 0;
  ed.dataset.view = v.kind + (v.slug || '');
  ed.replaceChildren(h('div', { class: 'ed-head' }, h('h2', {}, title),
    v.kind === 'project' ? h('a', { class: 'btn sm line', href: SITE_URL + `projects/${v.slug}/`, target: '_blank', rel: 'noopener' }, 'Live page') : null), body);
  ed.scrollTop = keepScroll;
}

function changed({ structure = false } = {}) {
  paintStatus();
  schedulePreview();
  if (structure) renderEditor();
}

function field(f, obj) {
  if (f.row) return h('div', { class: 'f row2' }, ...f.row.map((x) => field(x, obj)));
  if (f.t === 'note') return h('p', { class: 'f hint', style: { fontSize: '12px' } }, f.text);
  if (f.t === 'project-actions') return projectActions(obj);
  const val = get(obj, f.k);
  const put = (v, opts) => { set(obj, f.k, v); changed(opts); };
  const label = (extra) => h('label', {}, h('span', {}, f.label), extra || null);
  const hint = f.hint ? h('div', { class: 'hint' }, f.hint) : null;
  switch (f.t) {
    case 'text': {
      const inp = h('input', { class: 'in', value: val ?? '', placeholder: f.ph || '', oninput: (e) => { put(e.target.value); if (f.k === 'card_title') paintSide(); } });
      return h('div', { class: 'f' }, label(), inp, hint);
    }
    case 'textarea': return h('div', { class: 'f' }, label(), h('textarea', { class: 'in', rows: 3, oninput: (e) => put(e.target.value) }, val ?? ''), hint);
    case 'toggle': return h('label', { class: 'toggle' }, h('span', {}, f.label), h('input', { type: 'checkbox', checked: val !== false && !!(val ?? (f.k === 'hero.show_badge')), onchange: (e) => { put(e.target.checked); } }), h('span', { class: 'sw' }));
    case 'select': return h('div', { class: 'f' }, label(), h('select', { class: 'in', onchange: (e) => put(e.target.value) }, ...f.options.map((o) => h('option', { value: o, selected: o === val }, o))));
    case 'rich': return h('div', { class: 'f' }, label(), rich(val || '', (v) => put(v)), hint);
    case 'tags': return h('div', { class: 'f' }, label(), tags(val || [], (v) => put(v)), hint);
    case 'image': return h('div', { class: 'f' }, label(), media(val, 'image', (v) => put(v, { structure: false })), hint);
    case 'video': return h('div', { class: 'f' }, label(), media(val, 'video', (v) => put(v)), hint);
    case 'images': return h('div', { class: 'f' }, label(), imageList(val || [], (v, s) => put(v, { structure: s })), hint);
    case 'multi': return h('div', { class: 'f' }, label(), multi(val || [], f.options, (v) => put(v, { structure: true })), hint);
    case 'picker': return h('div', { class: 'f' }, label(), picker(val || [], (v) => put(v, { structure: true })), hint);
    case 'list': return h('div', { class: 'f' }, label(), listField(f, val || [], (v, s) => put(v, { structure: s })), hint);
    case 'blocks': return blocksField(val || [], (v, s) => put(v, { structure: s }));
  }
  return h('div');
}

// ---- rich text
function rich(value, onChange, ph = 'Write something…') {
  const ce = h('div', { class: 'ce', contenteditable: 'true', 'data-ph': ph, html: value });
  const emit = debounce(() => onChange(sanitize(ce.innerHTML)), 150);
  const cmd = (c, v) => { ce.focus(); document.execCommand(c, false, v); emit(); paint(); };
  const btns = [
    ['P', 'Paragraph', () => cmd('formatBlock', 'P'), 'p'],
    ['H2', 'Heading', () => cmd('formatBlock', 'H2'), 'h2'],
    ['H3', 'Subheading', () => cmd('formatBlock', 'H3'), 'h3'],
    0,
    ['<b>B</b>', 'Bold', () => cmd('bold'), 'bold'],
    ['<i>I</i>', 'Italic', () => cmd('italic'), 'italic'],
    [IC.link, 'Link', () => { const u = prompt('Link URL (https://…)'); if (u) cmd('createLink', u); }],
    0,
    [IC.ul, 'Bullet list', () => cmd('insertUnorderedList'), 'ul'],
    [IC.ol, 'Numbered list', () => cmd('insertOrderedList'), 'ol'],
    0,
    [IC.clear, 'Clear formatting', () => { cmd('removeFormat'); cmd('formatBlock', 'P'); }],
  ];
  const tb = h('div', { class: 'tb' }, ...btns.map((b) => b === 0 ? h('span', { class: 'sep' }) : h('button', { type: 'button', title: b[1], html: b[0], 'data-s': b[3] || '', onmousedown: (e) => { e.preventDefault(); b[2](); } })));
  const paint = () => {
    if (!ce.contains(document.getSelection()?.anchorNode)) return;
    const block = (document.queryCommandValue('formatBlock') || '').toLowerCase();
    $$('button', tb).forEach((b) => {
      const s = b.dataset.s; if (!s) return;
      b.classList.toggle('on', s === 'bold' ? document.queryCommandState('bold') : s === 'italic' ? document.queryCommandState('italic') : s === 'ul' ? document.queryCommandState('insertUnorderedList') : s === 'ol' ? document.queryCommandState('insertOrderedList') : block === s);
    });
  };
  ce.addEventListener('input', emit);
  ce.addEventListener('keyup', paint);
  ce.addEventListener('mouseup', paint);
  ce.addEventListener('paste', (e) => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    const clean = html ? sanitize(html) : text.split(/\n{2,}/).map((p) => `<p>${p.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\n/g, '<br>')}</p>`).join('');
    document.execCommand('insertHTML', false, clean);
    emit();
  });
  ce.addEventListener('blur', () => { const s = sanitize(ce.innerHTML); if (s !== ce.innerHTML) ce.innerHTML = s; onChange(s); });
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch {}
  return h('div', { class: 'rte' }, tb, ce);
}

// ---- tags
function tags(list, onChange) {
  list = [...list];
  const wrap = h('div', { class: 'tags-in' });
  const inp = h('input', { placeholder: 'Add and press Enter' });
  const paint = () => {
    wrap.replaceChildren(...list.map((t, i) => h('span', { class: 'chip' }, t, h('button', { type: 'button', html: IC.x, onclick: () => { list.splice(i, 1); onChange([...list]); paint(); } }))), inp);
    chipsSort();
  };
  const chipsSort = () => sortable(wrap, '.chip', null, (a, b) => { const [m] = list.splice(a, 1); list.splice(b, 0, m); onChange([...list]); paint(); });
  inp.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ',') && inp.value.trim()) { e.preventDefault(); list.push(inp.value.trim()); inp.value = ''; onChange([...list]); paint(); inp.focus(); }
    else if (e.key === 'Backspace' && !inp.value && list.length) { list.pop(); onChange([...list]); paint(); inp.focus(); }
  });
  wrap.addEventListener('click', (e) => { if (e.target === wrap) inp.focus(); });
  paint();
  return wrap;
}

// ---- media (image / video)
function media(value, kind, onChange) {
  const el = h('div', { class: 'media' });
  const fileIn = h('input', { type: 'file', accept: kind === 'image' ? 'image/*' : 'video/mp4,video/webm,video/quicktime', hidden: true, onchange: (e) => e.target.files[0] && take(e.target.files[0]) });
  const take = async (file) => {
    try {
      if (kind === 'image' && !file.type.startsWith('image/')) throw new Error('Please choose an image file.');
      if (kind === 'video' && !file.type.startsWith('video/')) throw new Error('Please choose a video file (MP4 recommended).');
      el.style.opacity = '.5';
      const path = kind === 'image' ? await processImage(file) : await processVideo(file);
      value = path; onChange(path); paint();
    } catch (err) { toast(err.message, { err: true }); }
    el.style.opacity = '';
  };
  const paint = () => {
    const p = norm(value);
    const up = S.uploads.get(p);
    const pv = h('div', { class: 'pv', style: kind === 'image' && p ? { backgroundImage: `url("${assetURL(p)}")` } : {} });
    if (kind === 'video' && p) pv.append(h('video', { src: assetURL(p), muted: true, playsinline: true, preload: 'metadata' }));
    if (!p) pv.innerHTML = kind === 'image' ? IC.image : IC.video;
    el.className = 'media' + (p ? '' : ' empty');
    el.replaceChildren(pv,
      h('div', { class: 'meta' }, h('b', {}, p ? fileName(p) : (kind === 'image' ? 'No image' : 'No video')), h('span', {}, p ? (up ? `New · ${fmtSize(up.size)}` : 'In repository') : 'Drop a file or upload')),
      h('div', { class: 'acts' },
        h('button', { class: 'icon-btn', type: 'button', title: 'Upload', html: IC.upload, onclick: () => fileIn.click() }),
        kind === 'image' ? h('button', { class: 'icon-btn', type: 'button', title: 'Choose from library', html: IC.lib, onclick: async () => { const p2 = await library(); if (p2) { value = p2; onChange(p2); paint(); } } }) : null,
        p ? h('button', { class: 'icon-btn', type: 'button', title: 'Remove', html: IC.trash, onclick: () => { value = ''; onChange(''); paint(); } }) : null),
      fileIn);
  };
  el.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); el.classList.add('over'); } });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); e.stopPropagation(); el.classList.remove('over'); take(e.dataTransfer.files[0]); });
  paint();
  return el;
}
async function library() {
  const imgs = [...new Set([...S.tree.filter((p) => /^assets\/img\/.+\.(webp|png|jpe?g|gif|svg|avif)$/i.test(p)), ...S.uploads.keys()].filter((p) => p.startsWith('assets/img/')))];
  const q = h('input', { class: 'in', placeholder: 'Search by file name' });
  const grid = h('div', { class: 'lib' });
  let resolveFn;
  const paint = () => grid.replaceChildren(...imgs.filter((p) => p.toLowerCase().includes(q.value.toLowerCase())).map((p) => h('button', { title: fileName(p), style: { backgroundImage: `url("${assetURL(p)}")` }, onclick: () => resolveFn('/' + p) })));
  q.addEventListener('input', paint); paint();
  return new Promise((res) => {
    const pending = modal({ title: 'Image library', sub: `${imgs.length} images in the repository`, body: h('div', {}, q, grid), wide: true, actions: [{ label: 'Cancel', result: null }] });
    resolveFn = (v) => { $('.modal-bg')?.remove(); res(v); };
    pending.then((v) => res(v ?? null));
  });
}

// ---- list of images (logos)
function imageList(list, onChange) {
  list = [...list];
  const wrap = h('div', { class: 'list' });
  const paint = () => {
    wrap.replaceChildren(...list.map((p, i) => h('div', { class: 'item' }, h('div', { class: 'item-h' },
      h('span', { class: 'grip', html: IC.grip }),
      h('span', { class: 'mini', style: { backgroundImage: `url("${assetURL(p)}")`, backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center', backgroundColor: '#fafafa' } }),
      h('span', { class: 'ttl' }, fileName(p)),
      h('button', { class: 'icon-btn', type: 'button', html: IC.trash, onclick: () => { list.splice(i, 1); onChange([...list], false); paint(); } })))),
      h('div', { class: 'add-row' }, h('button', { class: 'btn sm line', type: 'button', html: IC.plus + '<span>Add logo</span>', onclick: () => fileIn.click() }), h('button', { class: 'btn sm ghost', type: 'button', html: IC.lib + '<span>From library</span>', onclick: async () => { const p = await library(); if (p) { list.push(p); onChange([...list], false); paint(); } } })));
  };
  const fileIn = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async (e) => { for (const f of e.target.files) list.push(await processImage(f)); onChange([...list], false); paint(); } });
  sortable(wrap, '.item', '.grip', (a, b) => { const [m] = list.splice(a, 1); list.splice(b, 0, m); onChange([...list], false); paint(); });
  paint();
  return h('div', {}, wrap, fileIn);
}

// ---- multi toggle (tools)
function multi(list, options, onChange) {
  const sel = new Set(list);
  return h('div', { class: 'add-row' }, ...options.map((o) => h('button', { type: 'button', class: 'btn sm ' + (sel.has(o) ? 'dark' : 'line'), onclick: () => { const next = sel.has(o) ? list.filter((x) => x !== o) : [...list, o]; onChange(options.filter((x) => next.includes(x))); } }, o)));
}

// ---- featured projects picker
function picker(list, onChange) {
  const all = projectList().filter((p) => !p.draft);
  const vals = [0, 1, 2, 3].map((i) => list[i] || '');
  return h('div', { class: 'picks' }, ...vals.map((v, i) => {
    const p = S.projects[v];
    return h('div', { class: 'pick' },
      h('span', { class: 'th', style: { backgroundImage: p?.thumbnail ? `url("${assetURL(p.thumbnail)}")` : '' } }),
      h('select', { class: 'in', onchange: (e) => { const n = [...vals]; n[i] = e.target.value; onChange(n.filter(Boolean)); } },
        h('option', { value: '' }, '— Choose a project —'),
        ...all.map((x) => h('option', { value: x.slug, selected: x.slug === v }, x.card_title || x.slug))));
  }));
}

// ---- generic list of objects
function listField(f, list, onChange) {
  list = clone(list);
  const wrap = h('div', { class: 'list' });
  const openSet = listField.open ||= new WeakMap();
  const paint = () => {
    wrap.replaceChildren(...list.map((it, i) => {
      const body = h('div', { class: 'item-b' }, ...f.item.map((sub) => field(sub, new Proxy(it, {}))));
      // fields write directly into `it`; propagate
      body.addEventListener('input', () => onChange(clone(list), false));
      body.addEventListener('change', () => { onChange(clone(list), false); paint(); });
      const el = h('div', { class: 'item closed' },
        h('div', { class: 'item-h' },
          h('span', { class: 'grip', html: IC.grip }),
          h('span', { class: 'ttl', onclick: () => el.classList.toggle('closed') }, String(it[f.title] || 'Untitled').slice(0, 60), f.sub && it[f.sub] ? h('span', {}, it[f.sub]) : null),
          h('button', { class: 'icon-btn', type: 'button', title: 'Remove', html: IC.trash, onclick: () => { list.splice(i, 1); onChange(clone(list), false); paint(); } })),
        body);
      return el;
    }), h('div', { class: 'add-row' }, h('button', { class: 'btn sm line', type: 'button', html: IC.plus + '<span>Add</span>', onclick: () => { list.push(clone(f.blank)); onChange(clone(list), false); paint(); wrap.children[list.length - 1]?.classList.remove('closed'); } })));
  };
  sortable(wrap, '.item', '.grip', (a, b) => { const [m] = list.splice(a, 1); list.splice(b, 0, m); onChange(clone(list), false); paint(); });
  paint();
  return wrap;
}

// ---- page content blocks
const blockOpen = new WeakSet();
function blocksField(blocks, onChange) {
  // blocks is the live array inside the project object
  const wrap = h('div', { class: 'list' });
  const emit = (structure) => onChange(blocks, structure);
  const summary = (b) => {
    const t = b._block;
    if (t === 'text') { const m = String(b.text || '').match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/); const txt = (m ? m[1] : String(b.text || '')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); return txt.slice(0, 60) || 'Empty text'; }
    if (t === 'image') return b.image ? fileName(b.image) : 'No image yet';
    if (t === 'two-images') return [b.image, b.image_2].filter(Boolean).map(fileName).join(' + ') || 'No images yet';
    if (t === 'video') return b.video ? fileName(b.video) : b.url || 'No video yet';
    return t;
  };
  const thumb = (b) => b.image ? assetURL(b.image) : b.poster ? assetURL(b.poster) : '';
  const body = (b) => {
    const t = b._block;
    const local = (f) => field(f, b);
    if (t === 'text') return [local({ k: 'text', t: 'rich' })];
    if (t === 'image') return [local({ k: 'image', t: 'image', label: 'Image', hint: 'Full width. Any ratio (16:9 or 4:3 look best).' })];
    if (t === 'two-images') return [local({ k: 'image', t: 'image', label: 'Left image' }), local({ k: 'image_2', t: 'image', label: 'Right image', hint: 'Square images look best side by side.' })];
    if (t === 'video') {
      const mode = b.url && !b.video ? 'link' : 'file';
      const seg = h('div', { class: 'devices', style: { width: 'max-content' } },
        h('button', { type: 'button', class: mode === 'file' ? 'on' : '', style: { width: 'auto', padding: '0 10px' }, onclick: () => { b._mode = 'file'; delete b.url; emit(true); } }, 'Upload MP4'),
        h('button', { type: 'button', class: mode === 'link' ? 'on' : '', style: { width: 'auto', padding: '0 10px' }, onclick: () => { b._mode = 'link'; delete b.video; delete b.poster; b.url = b.url || ''; emit(true); } }, 'YouTube / Vimeo / Loom link'));
      const parts = [seg];
      if (mode === 'file' && b._mode !== 'link') parts.push(local({ k: 'video', t: 'video', label: 'Video file', hint: 'Plays muted and loops, like an image. Keep it short (10–20 s) and under ~10 MB.' }), local({ k: 'poster', t: 'image', label: 'Poster image (optional)', hint: 'Shown while the video loads.' }), local({ k: 'sound', t: 'toggle', label: 'Show “Sound on” button (for videos with music/voice)' }));
      else parts.push(local({ k: 'url', t: 'text', label: 'Video link', ph: 'https://www.youtube.com/watch?v=…' }));
      parts.push(local({ k: 'caption', t: 'text', label: 'Caption (optional)' }));
      return parts;
    }
    return [];
  };
  const paint = () => {
    wrap.replaceChildren(...blocks.map((b, i) => {
      const B = BLOCKS[b._block] || BLOCKS.text;
      const th = thumb(b);
      const el = h('div', { class: 'item' + (blockOpen.has(b) ? '' : ' closed') },
        h('div', { class: 'item-h' },
          h('span', { class: 'grip', html: IC.grip, title: 'Drag to reorder' }),
          h('span', { class: 'kind', html: B.icon }),
          h('span', { class: 'ttl', onclick: () => { blockOpen.has(b) ? blockOpen.delete(b) : blockOpen.add(b); el.classList.toggle('closed'); } }, summary(b), h('span', {}, B.label)),
          th ? h('span', { class: 'mini', style: { backgroundImage: `url("${th}")` } }) : null,
          h('button', { class: 'icon-btn', type: 'button', title: 'Duplicate', html: IC.copy, onclick: () => { const c = clone(b); blocks.splice(i + 1, 0, c); blockOpen.add(c); emit(true); } }),
          h('button', { class: 'icon-btn', type: 'button', title: 'Delete block', html: IC.trash, onclick: async () => { if (await confirmBox('Delete this block?', summary(b))) { blocks.splice(i, 1); emit(true); } } })),
        h('div', { class: 'item-b' }, ...body(b)));
      return el;
    }), addMenu());
  };
  const addMenu = () => {
    const btn = h('button', { class: 'btn sm line', type: 'button', html: IC.plus + '<span>Add block</span>' });
    const wrapM = h('div', { class: 'add-menu' }, btn);
    btn.onclick = (e) => {
      e.stopPropagation();
      if ($('.menu', wrapM)) { $('.menu', wrapM).remove(); return; }
      const m = h('div', { class: 'menu', style: { bottom: '34px', left: '0' } }, ...Object.entries(BLOCKS).map(([k, B]) => h('button', { type: 'button', onclick: () => {
        const nb = k === 'text' ? { _block: 'text', text: '<h2>New section</h2><p></p>' } : k === 'image' ? { _block: 'image', image: '' } : k === 'two-images' ? { _block: 'two-images', image: '', image_2: '' } : { _block: 'video', video: '', caption: '' };
        blocks.push(nb); blockOpen.add(nb); m.remove(); emit(true);
        setTimeout(() => $('#editor').scrollTo({ top: $('#editor').scrollHeight, behavior: 'smooth' }), 50);
      } }, h('span', { class: 'kind', html: B.icon }), h('span', {}, h('b', {}, B.label), h('span', {}, B.desc)))));
      wrapM.append(m);
      setTimeout(() => document.addEventListener('click', () => m.remove(), { once: true }));
    };
    return h('div', { class: 'add-row', style: { marginTop: '4px' } }, wrapM);
  };
  sortable(wrap, '.item', '.grip', (a, b) => { const [m] = blocks.splice(a, 1); blocks.splice(b, 0, m); emit(true); });
  paint();
  return wrap;
}

// ---- project actions (slug / delete)
function projectActions(p) {
  return h('div', { class: 'f' },
    h('label', {}, 'Page address'),
    h('div', { class: 'hint' }, SITE_URL + 'projects/', h('b', {}, p.slug), '/'),
    h('div', { class: 'add-row' },
      h('button', { class: 'btn sm line', type: 'button', onclick: () => renameProject(p) }, 'Change address'),
      h('button', { class: 'btn sm danger', type: 'button', html: IC.trash + '<span>Delete project</span>', onclick: () => deleteProject(p) })));
}
async function askSlug(title, sub, initial, label) {
  const inp = h('input', { class: 'in', value: initial });
  const err = h('div', { class: 'hint', style: { color: 'var(--red)' } });
  return modal({ title, sub, body: h('div', { class: 'f' }, h('label', {}, 'Address (letters, numbers and dashes)'), inp, err), actions: [{ label: 'Cancel', result: null }, { label, cls: 'dark', value: () => {
    const s = slugify(inp.value);
    if (!s) { err.textContent = 'Please enter an address.'; return false; }
    if (S.projects[s] && !S.deleted.has(s)) { err.textContent = 'Another project already uses this address.'; return false; }
    return s;
  } }] });
}
async function renameProject(p) {
  const s = await askSlug('Change page address', 'Links to the old address will stop working.', p.slug, 'Change');
  if (!s || s === p.slug) return;
  const old = p.slug;
  const np = { ...clone(p), slug: s };
  S.projects[s] = np;
  if (S.projOrig[old]) S.deleted.add(old); else delete S.projects[old];
  S.site.latest.projects = (S.site.latest.projects || []).map((x) => (x === old ? s : x));
  go({ kind: 'project', slug: s });
}
async function deleteProject(p) {
  if (!(await confirmBox(`Delete "${p.card_title || p.slug}"?`, 'It is removed from the site when you publish. To only hide it, use "Hide this project" instead.'))) return;
  if (S.projOrig[p.slug]) S.deleted.add(p.slug); else delete S.projects[p.slug];
  S.site.latest.projects = (S.site.latest.projects || []).filter((x) => x !== p.slug);
  go({ kind: 'home' });
}
async function newProject() {
  const title = h('input', { class: 'in', placeholder: 'e.g. Acme • Singapore' });
  const slugIn = h('input', { class: 'in', placeholder: 'acme' });
  let touched = false;
  title.addEventListener('input', () => { if (!touched) slugIn.value = slugify(title.value.split('•')[0]); });
  slugIn.addEventListener('input', () => { touched = true; });
  const err = h('div', { class: 'hint', style: { color: 'var(--red)' } });
  const res = await modal({ title: 'New project', sub: 'It starts hidden, so you can finish it before it goes live.', body: h('div', {}, h('div', { class: 'f' }, h('label', {}, 'Card title'), title), h('div', { class: 'f', style: { marginTop: '12px' } }, h('label', {}, 'Page address'), slugIn, err)),
    actions: [{ label: 'Cancel', result: null }, { label: 'Create', cls: 'dark', value: () => {
      const s = slugify(slugIn.value || title.value);
      if (!title.value.trim()) { err.textContent = 'Please enter a title.'; return false; }
      if (!s) { err.textContent = 'Please enter an address.'; return false; }
      if (S.projects[s] && !S.deleted.has(s)) { err.textContent = 'Another project already uses this address.'; return false; }
      return { s, t: title.value.trim() };
    } }] });
  if (!res) return;
  const min = Math.min(1, ...projectList().map((p) => +p.order || 1));
  S.deleted.delete(res.s);
  S.projects[res.s] = { title: res.t, order: min - 1, draft: true, card_title: res.t, card_subtitle: '', thumbnail: '', client: '', year: String(new Date().getFullYear()), description: '', tags: [], live_url: '', live_label: 'View Live Site', seo_title: res.t, blocks: [{ _block: 'text', text: '<h2>Overview</h2><p>Describe the project…</p>' }], slug: res.s };
  go({ kind: 'project', slug: res.s });
}

// ------------------------------------------------------------------ preview
let renderedOnce = false;
const schedulePreview = debounce(() => renderPreview(false), 250);
function layoutPreview() {
  if (!preview) return;
  const W = DEVICES[S.device];
  const sw = preview.stage.clientWidth - 32, sh = preview.stage.clientHeight - 32;
  const scale = Math.min(1, sw / W);
  // CSS zoom (not transform: scale) so backdrop blur inside the page renders correctly
  preview.wrap.style.width = W + 'px';
  preview.wrap.style.height = sh / scale + 'px';
  preview.wrap.style.zoom = scale;
  preview.wrap.style.transform = 'translateX(-50%)';
  preview.iframe.style.width = W + 'px';
  preview.iframe.style.height = sh / scale + 'px';
}
function renderPreview(reset) {
  if (!preview) return;
  const list = Object.values(S.projects).filter((p) => !S.deleted.has(p.slug));
  const R = createRenderer({ site: S.site, projects: list, icons: S.icons, base: SITE_BASE, src: (path, pre) => assetURL(path) || pre + path });
  const v = S.view;
  let html, base;
  if (v.kind === 'project') { html = R.project(v.slug, S.projects[v.slug]); base = SITE_URL + `projects/${v.slug}/`; }
  else if (v.kind === 'work') { html = R.work(); base = SITE_URL + 'projects/'; }
  else { html = R.home(); base = SITE_URL; }
  const calm = renderedOnce && !reset ? '<style>.w,.blk,.fade,.tool,.photo .soc a{opacity:1!important;filter:none!important;transform:none!important;transition:none!important}</style>' : '';
  const glue = `<base href="${base}">${calm}<script>
document.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var href=a.getAttribute('href')||'';if(/^(mailto:|tel:|#)/.test(href))return;e.preventDefault();parent.postMessage({studio:'nav',url:a.href},'*')},true);
addEventListener('scroll',function(){parent.postMessage({studio:'scroll',y:scrollY},'*')},{passive:true});
<\/script>`;
  html = html.replace('<head>', '<head>' + glue);
  const y = reset ? 0 : (renderPreview.y || 0);
  preview.loading.classList.add('on');
  preview.iframe.onload = () => {
    preview.loading.classList.remove('on');
    try { if (y) preview.iframe.contentWindow.scrollTo(0, y); } catch {}
    renderedOnce = true;
  };
  preview.iframe.srcdoc = html;
  layoutPreview();
}
function onPreviewMessage(e) {
  const d = e.data || {};
  if (d.studio === 'scroll') renderPreview.y = d.y;
  if (d.studio !== 'nav') return;
  let u; try { u = new URL(d.url); } catch { return; }
  if (u.origin !== location.origin || !u.pathname.startsWith(SITE_BASE)) { window.open(d.url, '_blank', 'noopener'); return; }
  const rest = u.pathname.slice(SITE_BASE.length);
  const m = rest.match(/^projects\/([^/]+)\/?/);
  if (m && S.projects[m[1]]) go({ kind: 'project', slug: m[1] });
  else if (/^projects\/?$/.test(rest)) go({ kind: 'work' });
  else if (rest === '' || rest === 'index.html') { go({ kind: 'home' }); if (u.hash === '#services') setTimeout(() => preview.iframe.contentWindow?.document.getElementById('services')?.scrollIntoView(), 400); }
}

// ------------------------------------------------------------------ publish
async function publish() {
  const ch = changes();
  if (!ch.length) return;
  const msg = h('input', { class: 'in', value: ch.length === 1 && ch[0].slug ? `Update ${S.projects[ch[0].slug]?.card_title || ch[0].slug}` : 'Update portfolio content' });
  const ok = await modal({ title: `Publish ${ch.length} change${ch.length > 1 ? 's' : ''}`, sub: 'Saved to GitHub as one commit. The site updates about 1–2 minutes later.',
    body: h('div', {}, h('div', { class: 'files' }, ...ch.map((c) => h('div', {}, h('span', { class: 'st ' + c.kind }, c.kind === 'a' ? '+' : c.kind === 'd' ? '−' : '•'), c.path))), h('div', { class: 'f', style: { marginTop: '12px' } }, h('label', {}, 'Note (commit message)'), msg)),
    actions: [{ label: 'Cancel', result: null }, { label: 'Publish', cls: 'dark', result: true }] });
  if (!ok) return;
  const steps = h('div', { class: 'steps' });
  const step = (t) => { $$('div', steps).forEach((d) => { d.classList.add('done'); d.firstChild.replaceWith(h('span', { html: '✓', style: { width: '14px', color: 'var(--green)', fontWeight: '700' } })); }); steps.append(h('div', {}, h('span', { class: 'spin' }), t)); };
  const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal' }, h('h3', {}, 'Publishing…'), h('div', { class: 'body' }, steps)));
  document.body.append(bg);
  try {
    step('Preparing files');
    const ref = await gh(`${REPO}/git/ref/heads/${CFG.branch}`);
    const head = ref.object.sha;
    const commit = await gh(`${REPO}/git/commits/${head}`);
    const tree = [];
    let n = 0;
    for (const c of ch) {
      if (c.kind === 'd') { tree.push({ path: c.path, mode: '100644', type: 'blob', sha: null }); continue; }
      let content;
      if (c.upload) { step(`Uploading ${fileName(c.path)} (${fmtSize(S.uploads.get(c.path).size)})`); content = b64bytes(new Uint8Array(await S.uploads.get(c.path).blob.arrayBuffer())); }
      else if (c.path === 'content/site.json') content = b64utf8(JSON.stringify(S.site, null, 2) + '\n');
      else content = b64utf8(JSON.stringify(cleanProject(S.projects[c.slug]), null, 2) + '\n');
      const blob = await gh(`${REPO}/git/blobs`, { method: 'POST', body: { content, encoding: 'base64' } });
      tree.push({ path: c.path, mode: '100644', type: 'blob', sha: blob.sha });
      n++;
    }
    step('Saving commit');
    const newTree = await gh(`${REPO}/git/trees`, { method: 'POST', body: { base_tree: commit.tree.sha, tree } });
    const newCommit = await gh(`${REPO}/git/commits`, { method: 'POST', body: { message: msg.value.trim() || 'Update portfolio content', tree: newTree.sha, parents: [head] } });
    await gh(`${REPO}/git/refs/heads/${CFG.branch}`, { method: 'PATCH', body: { sha: newCommit.sha } });
    // success: the current state becomes the published state
    S.siteOrig = JSON.stringify(S.site);
    for (const slug of S.deleted) { delete S.projects[slug]; delete S.projOrig[slug]; }
    S.deleted = new Set();
    for (const p of Object.values(S.projects)) S.projOrig[p.slug] = projNorm(p);
    for (const [path, u] of S.uploads) { S.localUrls.set(path, u.url); S.tree.push(path); }
    S.uploads = new Map();
    bg.remove();
    toast('Published! The live site updates in about 1–2 minutes.');
    paintStatus(); renderEditor();
    watchDeploy(newCommit.sha);
  } catch (e) {
    bg.remove();
    toast('Publish failed: ' + e.message + (e.status === 403 || e.status === 404 ? ' — check that the token has "Contents: Read and write".' : ''), { err: true, ms: 9000 });
  }
}

async function watchDeploy(sha) {
  const el = $('#deploy');
  const paint = (state, text, href) => el.replaceChildren(state === 'run' ? h('span', { class: 'spin' }) : h('span', { class: state === 'ok' ? 'ok' : 'bad' }), href ? h('a', { href, target: '_blank', rel: 'noopener' }, text) : text);
  paint('run', 'Deploying…');
  const t0 = Date.now();
  while (Date.now() - t0 < 10 * 60 * 1000) {
    await new Promise((r) => setTimeout(r, 6000));
    let runs;
    try { runs = await gh(`${REPO}/actions/runs?branch=${CFG.branch}&per_page=10`); }
    catch { paint('ok', 'Published · live in ~2 min', SITE_URL); return; }
    const run = runs.workflow_runs.find((r) => r.head_sha === sha);
    if (!run) continue;
    if (run.status === 'completed') {
      if (run.conclusion === 'success') { paint('ok', 'Live', SITE_URL); toast('Your changes are live.'); }
      else paint('bad', 'Deploy failed — see GitHub', run.html_url);
      return;
    }
    paint('run', run.status === 'queued' ? 'Queued…' : 'Deploying…');
  }
}

// ------------------------------------------------------------------ discard / reload / sign out
async function discard() {
  if (!(await confirmBox('Discard all unpublished changes?', 'Your edits since the last publish will be lost.', 'Discard'))) return;
  S.site = JSON.parse(S.siteOrig);
  const keep = {};
  for (const [slug, str] of Object.entries(S.projOrig)) keep[slug] = { ...JSON.parse(str), slug };
  S.projects = keep; S.deleted = new Set();
  for (const u of S.uploads.values()) URL.revokeObjectURL(u.url);
  S.uploads = new Map();
  if (S.view.kind === 'project' && !S.projects[S.view.slug]) S.view = { kind: 'home' };
  go(S.view);
}
async function reloadAll() {
  if (changes().length && !(await confirmBox('Reload from GitHub?', 'Unpublished changes will be lost.', 'Reload'))) return;
  boot();
}
function signOut() {
  if (changes().length && !confirm('You have unpublished changes. Sign out anyway?')) return;
  localStorage.removeItem(TOKEN_KEY);
  S.token = '';
  renderLogin();
}
window.addEventListener('beforeunload', (e) => { if (S.site && changes().length) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); publish(); } });

// ------------------------------------------------------------------ boot
async function boot() {
  if (!S.token) return renderLogin();
  $('#app').className = 'booting';
  $('#app').replaceChildren(h('div', { class: 'boot' }, h('span', { class: 'spin' })));
  try {
    await loadAll();
  } catch (e) {
    if (e.status === 401) { localStorage.removeItem(TOKEN_KEY); S.token = ''; return renderLogin('Your token expired or was revoked. Please sign in again.'); }
    return renderLogin('Could not load the repository: ' + e.message);
  }
  renderShell();
  const hash = location.hash.slice(1);
  if (hash.startsWith('project-') && S.projects[hash.slice(8)]) S.view = { kind: 'project', slug: hash.slice(8) };
  go(S.view.kind === 'project' && !S.projects[S.view.slug] ? { kind: 'home' } : S.view);
}
boot();
