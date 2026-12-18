#!/usr/bin/env python3
"""
Builds the portfolio into ./_site from the editable content in ./content.

  content/site.json            texts, links and images used across the site
  content/projects/<slug>.json one file per project (the file name is the URL slug)
  assets/                      css, js, fonts, images (copied as they are)
  templates/icons.json         icon shapes

Run locally:  python3 build.py   then open _site/index.html
Optional env: BASE_PATH="/repo-name/" when the site is served from a sub-folder
              (GitHub Pages project sites). Only the 404 page needs it.
"""
import html, json, os, re, shutil, struct

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "_site")
BASE = os.environ.get("BASE_PATH", "/")
if not BASE.endswith("/"):
    BASE += "/"

SITE = json.load(open(os.path.join(ROOT, "content", "site.json"), encoding="utf-8"))
ICONS = json.load(open(os.path.join(ROOT, "templates", "icons.json"), encoding="utf-8"))
e = html.escape

# old Framer addresses that should keep working
REDIRECTS = {
    "glowmify-copy-2-copy": "fit2fly",
    "glowmify-copy": "sportto",
    "glowmify-copy-2-copy-2-copy-copy-copy": "pumpables",
    "glowmify-copy-2-copy-2": "goal-tracker",
    "glowmify-copy-2-copy-2-copy-copy-copy-copy-copy-copy-copy": "sinbad",
}


# ---------------------------------------------------------------- projects
def load_projects():
    folder = os.path.join(ROOT, "content", "projects")
    items = []
    for f in os.listdir(folder):
        if not f.endswith(".json"):
            continue
        p = json.load(open(os.path.join(folder, f), encoding="utf-8"))
        p["slug"] = f[:-5]
        if p.get("draft"):
            continue
        items.append(p)
    items.sort(key=lambda p: (float(p.get("order") or 999), p["slug"]))
    return items


PROJECTS = load_projects()
BY_SLUG = {p["slug"]: p for p in PROJECTS}


# ---------------------------------------------------------------- images
def img_size(path):
    """Width/height from the file header (webp, png, jpeg, gif) without extra packages."""
    try:
        with open(path, "rb") as f:
            head = f.read(64 * 1024)
    except OSError:
        return None
    try:
        if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
            chunk = head[12:16]
            if chunk == b"VP8X":
                w = 1 + int.from_bytes(head[24:27], "little"); h = 1 + int.from_bytes(head[27:30], "little"); return w, h
            if chunk == b"VP8 ":
                w, h = struct.unpack("<HH", head[26:30]); return w & 0x3FFF, h & 0x3FFF
            if chunk == b"VP8L":
                b = head[21:25]; v = int.from_bytes(b, "little")
                return (v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1
        if head[:8] == b"\x89PNG\r\n\x1a\n":
            return struct.unpack(">II", head[16:24])
        if head[:6] in (b"GIF87a", b"GIF89a"):
            return struct.unpack("<HH", head[6:10])
        if head[:2] == b"\xff\xd8":
            i = 2
            while i < len(head):
                if head[i] != 0xFF:
                    i += 1; continue
                marker = head[i + 1]
                if marker in (0xC0, 0xC1, 0xC2):
                    h, w = struct.unpack(">HH", head[i + 5:i + 9]); return w, h
                i += 2 + struct.unpack(">H", head[i + 2:i + 4])[0]
    except Exception:
        pass
    return None


def norm(path):
    """Content stores images as 'assets/img/x.webp' (Pages CMS may add a leading slash)."""
    return (path or "").lstrip("/")


def img(path, pre, alt="", cls="", eager=False):
    path = norm(path)
    if not path:
        return ""
    size = img_size(os.path.join(ROOT, path))
    wh = f' width="{size[0]}" height="{size[1]}"' if size else ""
    c = f' class="{cls}"' if cls else ""
    lazy = "" if eager else ' loading="lazy"'
    return f'<img src="{pre}{e(path)}"{wh} alt="{e(alt)}"{c}{lazy} decoding="async">'


# ---------------------------------------------------------------- icons
def icon(name, vb="0 0 24 24"):
    return f'<svg viewBox="{vb}" fill="currentColor" aria-hidden="true">{ICONS.get(name, "")}</svg>'


PH = lambda n: icon(n, "0 0 256 256")
ARROW = icon("arrow")
CHAT = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M216,48H40A16,16,0,0,0,24,64V224a15.85,15.85,0,0,0,9.24,14.5A16.13,16.13,0,0,0,40,240a15.89,15.89,0,0,0,10.25-3.78l.09-.07L83,208H216a16,16,0,0,0,16-16V64A16,16,0,0,0,216,48Z"/></svg>'
ENVELOPE = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48Zm-8,144H40V74.19l82.59,75.71a8,8,0,0,0,10.82,0L216,74.19V192Z"/><path d="M203.43,64,128,133.15,52.57,64Z"/></svg>'
USERS = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M117.25,157.92a60,60,0,1,0-66.5,0A95.83,95.83,0,0,0,3.53,195.63a8,8,0,1,0,13.4,8.74,80,80,0,0,1,134.14,0,8,8,0,0,0,13.4-8.74A95.83,95.83,0,0,0,117.25,157.92ZM40,108a44,44,0,1,1,44,44A44.05,44.05,0,0,1,40,108Zm210.14,98.7a8,8,0,0,1-11.07-2.33A79.83,79.83,0,0,0,172,168a8,8,0,0,1,0-16,44,44,0,1,0-16.34-84.87,8,8,0,1,1-5.94-14.85,60,60,0,0,1,55.53,105.64,95.83,95.83,0,0,1,47.22,37.71A8,8,0,0,1,250.14,206.7Z"/></svg>'
TOOL_NAMES = {"figma": "Figma", "framer": "Framer", "trello": "Trello", "jira": "Jira", "notion": "Notion", "chatgpt": "ChatGPT", "claude": "Claude"}


def soc(animated=False):
    s = SITE
    ig = ' data-delay="0.3" style="transform:translateX(5px)"' if animated else ""
    li = ' data-delay="0" style="transform:translateX(20px)"' if animated else ""
    out = '<div class="soc">'
    if s.get("instagram"):
        out += f'<a href="{e(s["instagram"])}" target="_blank" rel="noopener" aria-label="Instagram"{ig}>{icon("instagram")}</a>'
    if s.get("linkedin"):
        out += f'<a href="{e(s["linkedin"])}" target="_blank" rel="noopener" aria-label="LinkedIn"{li}>{icon("linkedin")}</a>'
    return out + "</div>"


# ---------------------------------------------------------------- shared layout
def head(title, pre, desc=None, og=None):
    desc = desc or SITE.get("seo_description", "")
    ogimg = f'\n<meta property="og:image" content="{pre}{e(norm(og))}">' if og else ""
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="claude:search" content="Personal portfolio website of a product designer with case studies, services and contact details. Visitors browse a light, minimal site with a hero of tilted project cards, a project grid, case-study pages and a black footer.">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="website">{ogimg}
<link rel="icon" href="{pre}{e(norm(SITE["avatar"]))}">
<link rel="preload" href="{pre}assets/fonts/switzer-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{pre}assets/css/style.css">
</head>
<body>
'''


def nav(pre, active=""):
    on = " on" if active == "work" else ""
    return f'''<div class="pblur top" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div class="pblur bot" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<nav class="nav" id="nav" aria-label="Main">
  <a class="me" href="{pre or './'}">{img(SITE["avatar"], pre, SITE["name"], eager=True)}<span class="t14">{e(SITE["name"])}</span></a>
  <div class="links">
    <a class="t14{on}" href="{pre}projects/">Work</a>
    <a class="t14" href="{pre}#services">Services</a>
    <button class="t14 btn-c" data-quote>Contact</button>
  </div>
  <button class="dots" aria-label="Open menu"><i></i><i></i><i></i></button>
</nav>
'''


def ticker(pre):
    one = "".join(img(l, pre) for l in SITE.get("logos", []))
    return f'<div class="ticker"><div class="track">{one}{one}{one}</div></div>'


def trusted(pre):
    t = SITE["trusted"]
    return f'<section class="trusted band"><div class="in-wrap"><p class="lbl t22">{e(t["label"])} <b>{e(t["label_bold"])}</b></p>{ticker(pre)}</div></section>\n'


def cta():
    c = SITE["cta"]
    return f'''<section class="cta-sec band"><div class="wrap">
  <div class="cta-box">
    <h2 class="t32"><span class="gray">{e(c["line_gray"])}</span><br>{e(c["line_black"])}</h2>
    <a class="btn-dark icon" href="mailto:{e(SITE["email"])}">{PH("calendar")}<span class="t14">{e(c["button"])}</span></a>
  </div>
</div></section>
'''


def footer(pre):
    f, sp, q = SITE["footer"], SITE["speak"], SITE["contact_panel"]
    words = f.get("words") or ["design"]
    cyc = "".join(f'<span{" class=\"on\"" if i == 0 else ""}>{e(w)}</span>' for i, w in enumerate(words + [words[0]]))
    form_action = f' data-formspree="{e(q["formspree_id"])}"' if q.get("formspree_id") else ""
    return f'''<footer id="contact">
  <div class="wrap">
    <h2 class="lets t72"><span class="row1">{e(f["lets"])} <span class="cycle"><span class="cyc">{cyc}</span></span></span><span class="g">{e(f["line_gray"])}</span></h2>
    <div class="info">
      <div><p class="k t14">Email</p><a class="v t18" href="mailto:{e(SITE["email"])}">{e(SITE["email"])}</a></div>
      <div><p class="k t14">Location</p><p class="v t18">{e(SITE["location"])}</p></div>
      <div><p class="k t14">Social</p>{soc()}</div>
    </div>
    <p class="copy t12">{e(f["copyright"])}</p>
  </div>
  <div class="giant" aria-hidden="true">{e(f["big_word"])}</div>
</footer>
<div class="speak" id="speak">
  <div class="txt"><p class="t14">{e(sp["title"])}</p><p class="s t12">{e(sp["subtitle"])}</p></div>
  <button class="m" data-quote aria-label="Contact">{ENVELOPE}</button>
  <a class="c" href="{e(SITE["whatsapp"])}" target="_blank" rel="noopener" aria-label="Book a call">{CHAT}</a>
</div>
<div class="quote" id="quote" aria-hidden="true">
  <div class="q-bg" data-close></div>
  <aside class="q-panel" role="dialog" aria-modal="true" aria-labelledby="q-title">
    <button class="q-x" data-close aria-label="Close"><i></i><i></i></button>
    <h3 class="t32" id="q-title">{e(q["title"])}</h3>
    <p class="q-sub t14">{e(q["subtitle"])} <a href="{e(SITE["whatsapp"])}" target="_blank" rel="noopener">{e(q["call_link"])}</a></p>
    <div class="q-me">{img(SITE["avatar"], pre)}<div><p class="t14">{e(SITE["name"])}</p><a class="t12" href="mailto:{e(SITE["email"])}">{e(SITE["email"])}</a></div></div>
    <form class="q-form" id="q-form" novalidate data-email="{e(SITE["email"])}"{form_action}>
      <div class="q-row">
        <label><span class="t12">{e(q["name_label"])}</span><span class="q-in"><input id="q-name" name="name" type="text" placeholder="{e(q["name_label"])}" autocomplete="name" required></span></label>
        <label><span class="t12">{e(q["email_label"])}</span><span class="q-in"><input id="q-email" name="email" type="email" placeholder="{e(q["email_label"])}" autocomplete="email" required></span></label>
      </div>
      <label><span class="t12">{e(q["message_label"])}</span><span class="q-in q-ta"><textarea id="q-msg" name="message" rows="8"></textarea></span></label>
      <button class="q-send" type="submit"><span class="t14">{e(q["button"])}</span></button>
      <p class="q-note t12" id="q-note" hidden></p>
    </form>
    <p class="q-foot t12">{e(q["note"])} <b>{e(q["note_bold"])}</b></p>
  </aside>
</div>
<script src="{pre}assets/js/main.js" defer></script>
</body>
</html>
'''


def card(p, pre, href_pre, eager=False):
    return f'''<a class="proj" href="{href_pre}{p["slug"]}/" data-cursor="View Project">
  <div class="thumb"><div class="ic">{img(p.get("thumbnail"), pre, p.get("card_title", ""), eager=eager)}</div></div>
  <div class="meta"><div class="l"><p class="t18">{e(p.get("card_title", ""))}</p><p class="s t12">{e(p.get("card_subtitle", ""))}</p></div><span class="v t12"><span class="arr">{ARROW}{ARROW}</span>View Project</span></div>
</a>'''


def placeholder():
    m = SITE["more_projects"]
    return f'<div class="ph"><span class="ic">{USERS}</span><p class="t18">{e(m["placeholder_gray"])} <b>{e(m["placeholder_black"])}</b></p></div>'


def clean_rt(h):
    """Tidy rich text from the CMS: drop empty paragraphs/headings and stray line breaks."""
    h = h or ""
    h = h.replace("<br><br></li>", "</li>")
    h = re.sub(r"<(p|h1|h2|h3|h4|h5|h6)>(\s|<br\s*/?>|&nbsp;)*</\1>", "", h)
    h = re.sub(r"<(h[1-6])>(<br\s*/?>)+", r"<\1>", h)
    h = re.sub(r"(<br\s*/?>)+</p>", "</p>", h)
    h = re.sub(r"<li>\s*<p>(.*?)</p>\s*</li>", r"<li>\1</li>", h, flags=re.S)
    return h


def write(path, content):
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w", encoding="utf-8").write(content)


# ---------------------------------------------------------------- pages
SVC_ICON = {"strategy": "strategy", "e2e": "e2e", "ai": "ai", "dashboard": "dashboard", "mobile": "mobile", "design-system": "design-system"}


def page_home():
    pre = ""
    h, sv, ab, lt = SITE["hero"], SITE["services"], SITE["about"], SITE["latest"]
    delays = [0, .1, .5, .5, .5, .6, .7]
    offs = [-5, -10, -30, -30, -30, -35, -35]
    tools = "".join(
        f'<div class="tool" data-delay="{delays[min(i, 6)]}" style="transform:translateX({offs[min(i, 6)]}px)">{icon(t)}<span class="tip t12">{TOOL_NAMES.get(t, t)}</span></div>'
        for i, t in enumerate(sv.get("tools", [])))
    svc = "".join(f'<li><span class="ic">{icon(SVC_ICON.get(s["icon"], "strategy"))}</span><span class="t22">{e(s["label"])}</span></li>' for s in sv.get("items", []))
    jobs = "".join(f'<div class="job"><p class="t16">{e(j["company"])}</p><div class="row t12"><span>{e(j["role"])}</span><span>{e(j["years"])}</span></div></div>' for j in ab.get("jobs", [])[:3])
    bio = "".join(f'<p class="blk"{f" data-delay=\"{i * 0.2:.1f}\"" if i else ""}>{e(b["bold"])} <span>{e(b["rest"])}</span></p>' for i, b in enumerate(ab.get("bio", [])))
    featured = [BY_SLUG[s] for s in lt.get("projects", []) if s in BY_SLUG][:4]
    latest = "\n".join(card(p, pre, "projects/", eager=True) for p in featured)
    badge = f'<span class="pill fade" data-delay="0.4"><span class="dot"><i></i><i></i></span><span class="t12">{e(h["badge"])}</span></span>' if h.get("show_badge", True) else ""
    show_all = '<button class="showall" id="showall"><span class="t12">Show all</span>' + PH("caret") + '</button>' if len(ab.get("jobs", [])) > 1 else ""
    body = f'''<div class="frame" id="top">

<section class="hero band">
  <div class="wrap">
    {badge}
    <h1 class="t72" data-words data-delay="0.45"><span class="gray">{e(h["title_gray"])}</span> {e(h["title_black"])}</h1>
    <p class="lead t18 blk" data-delay="0.56">{e(h["lead_bold"])}<span> {e(h["lead_rest"])}</span></p>
    <a class="btn-dark fade" data-delay="0.4" href="mailto:{e(SITE["email"])}"><span class="av">{img(SITE["avatar"], pre, eager=True)}</span><span class="t14">{e(h["button"])}</span></a>
  </div>
</section>

<section class="logos band fade" data-delay="0.6">{ticker(pre)}</section>

<section class="latest band" id="work">
  <div class="wrap">
    <h2 class="t64 head" data-words>{e(lt["title"])}</h2>
    <div class="grid">
{latest}
    </div>
    <div class="all"><a class="t18" href="projects/">{e(lt["view_all"])} {ARROW}</a></div>
  </div>
</section>

<section class="services band" id="services">
  <div class="wrap two">
    <div>
      <h2 class="t64 h" data-words><span class="gray">{e(sv["title_gray"])}</span><br>{e(sv["title_black"])}</h2>
      <p class="stack-t t18">{e(sv["stack_title"])}</p>
      <div class="tools">{tools}</div>
    </div>
    <ul class="svc">{svc}</ul>
  </div>
</section>

<section class="about band" id="about">
  <div class="wrap">
    <h2 class="t64 h" data-words><span class="gray">{e(ab["title_gray"])}</span><br>{e(ab["title_black"])}</h2>
    <div class="cols">
      <div>
        <div class="photo" data-cursor="grow">{img(ab["photo"], pre, SITE["name"])}{soc(animated=True)}</div>
        <div class="who"><p class="t22">{e(SITE["name"])}</p><p class="r t14">{e(SITE["role"])}</p></div>
        <p class="hist-t t18">{e(ab["history_title"])}</p>
        <div class="hist" id="hist">{jobs}</div>
        {show_all}
      </div>
      <div class="bio t22">{bio}</div>
    </div>
  </div>
</section>

{trusted(pre)}
</div>
'''
    return head(SITE["seo_title"], pre, og=SITE["avatar"]) + nav(pre) + body + footer(pre)


def page_projects():
    pre = "../"
    pp = SITE["projects_page"]
    cards = "\n".join(card(p, pre, "", eager=i < 4) for i, p in enumerate(PROJECTS))
    body = f'''<div class="frame">
<section class="page-head band"><div class="col">
  <h1 class="t72" data-words data-delay="0.45">{e(pp["title"])}</h1>
  <p class="t18">{e(pp["subtitle"])}</p>
</div></section>
<section class="list band"><div class="wrap"><div class="grid">
{cards}
</div></div></section>
{trusted(pre)}{cta()}</div>
'''
    return head(pp["seo_title"], pre) + nav(pre, "work") + body + footer(pre)


def page_case(p, idx):
    pre = "../../"
    meta = ""
    if p.get("client"):
        meta += f'<p class="t14"><span>Client</span>{e(p["client"])}</p>'
    if p.get("year"):
        meta += f'<p class="t14"><span>Year</span>{e(p["year"])}</p>'
    tags = "".join(f'<span class="t12">{e(t)}</span>' for t in p.get("tags") or [])
    live = ""
    if p.get("live_url"):
        live = f'<a class="live t18" href="{e(p["live_url"])}" target="_blank" rel="noopener">{e(p.get("live_label") or "View Live Site")} {ARROW}</a>'
    blocks = []
    for b in p.get("blocks") or []:
        t = b.get("_block") or b.get("type")
        if t == "text":
            h = clean_rt(b.get("text"))
            if h.strip():
                blocks.append(f'<div class="rt">{h}</div>')
        elif t == "image" and b.get("image"):
            blocks.append(f'<div class="irow" data-cursor="grow">{img(b["image"], pre, p.get("card_title", ""))}</div>')
        elif t == "two-images" and (b.get("image") or b.get("image_2")):
            ims = "".join(img(x, pre, p.get("card_title", "")) for x in (b.get("image"), b.get("image_2")) if x)
            blocks.append(f'<div class="irow two-up" data-cursor="grow">{ims}</div>')
    case_body = '<section class="case-body band"><div class="wrap">\n' + "\n".join(blocks) + '\n</div></section>' if blocks else ""
    prev_html = card(PROJECTS[idx - 1], pre, "../") if idx > 0 else placeholder()
    next_html = card(PROJECTS[idx + 1], pre, "../") if idx + 1 < len(PROJECTS) else placeholder()
    m = SITE["more_projects"]
    body = f'''<div class="frame">
<section class="case-head band"><div class="col">
  <h1 class="t48" data-words data-delay="0.45">{e(p.get("title", ""))}</h1>
  <div class="case-meta">{meta}</div>
  <div class="case-desc t16">{clean_rt(p.get("description"))}</div>
  {'<p class="scope-t t14">Scope of Work</p><div class="tags">' + tags + '</div>' if tags else ''}
  {live}
</div></section>
{case_body}
<section class="more band"><div class="wrap">
  <h2 class="t64 head" data-words>{e(m["title"])}</h2>
  <div class="grid">
{prev_html}
{next_html}
  </div>
  <div class="all"><a class="t18" href="../">{e(SITE["latest"]["view_all"])} {ARROW}</a></div>
</div></section>
{trusted(pre)}{cta()}</div>
'''
    desc = re.sub(r"\s+", " ", re.sub("<[^>]+>", " ", p.get("description") or "")).strip()[:160]
    title = "Novreza - " + (p.get("seo_title") or p.get("title") or p["slug"])
    return head(title, pre, desc=desc, og=p.get("thumbnail")) + nav(pre) + body + footer(pre)


def page_404():
    pre = BASE
    nf = SITE["not_found"]
    body = f'''<div class="frame">
<section class="nf band"><div class="wrap">
  <div class="big">404</div>
  <h1 class="t48">{e(nf["title"])}</h1>
  <p class="t14">{e(nf["text"])}</p>
  <a class="btn-dark" href="{BASE}"><span class="t14">{e(nf["button"])}</span></a>
</div></section>
</div>
'''
    return head("404 - " + SITE["seo_title"], pre) + nav(pre) + body + footer(pre)


# ---------------------------------------------------------------- build
def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    shutil.copytree(os.path.join(ROOT, "assets"), os.path.join(OUT, "assets"))
    open(os.path.join(OUT, ".nojekyll"), "w").close()
    write("index.html", page_home())
    write("projects/index.html", page_projects())
    for i, p in enumerate(PROJECTS):
        write(f"projects/{p['slug']}/index.html", page_case(p, i))
    write("404.html", page_404())
    for old, new in REDIRECTS.items():
        if new in BY_SLUG and old not in BY_SLUG:
            write(f"projects/{old}/index.html", f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Redirecting…</title>
<link rel="canonical" href="../{new}/"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=../{new}/">
<script>location.replace('../{new}/'+(location.protocol==='file:'?'index.html':''))</script></head>
<body><a href="../{new}/">Continue</a></body></html>''')
    print(f"Built {len(PROJECTS)} projects into _site/")


if __name__ == "__main__":
    main()
