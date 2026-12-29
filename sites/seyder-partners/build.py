#!/usr/bin/env python3
"""Génère le site statique seyder-partners.com dans out/html, puis site.tgz.

Les pages sont dans pages/…/index.html : c'est le rendu de l'ancien site WordPress.com, repris à l'identique
(voir import_wordpress.py). Pour modifier un texte, éditer directement la page concernée, relancer ce script,
puis commit + push sur main : le serveur se met à jour seul en 5 minutes.
"""
import os, re, shutil, tarfile, io, gzip, datetime, html
from email.utils import format_datetime

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
PAGES = os.path.join(HERE, "pages")
SRC = os.path.join(HERE, "src")
BASE = "https://seyder-partners.com"
LOGO = "/wp-content/uploads/2026/05/design-sans-titre.png"

NGINX = r"""server {
    listen 80 default_server;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;
    charset utf-8;
    absolute_redirect off;
    server_tokens off;
    if ($host = www.seyder-partners.com) { return 301 https://seyder-partners.com$request_uri; }
    gzip on;
    gzip_types text/css application/javascript application/xml text/plain image/svg+xml application/json application/rss+xml;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    # anciennes adresses WordPress
    if ($arg_p) { return 301 /; }
    location = /blog/ { return 301 /actualites/; }
    location = /blog { return 301 /actualites/; }
    location = /feed/ { default_type application/rss+xml; try_files /feed/index.xml =404; }
    location = /feed { return 301 /feed/; }
    location ~ ^/comments/feed/?$ { return 301 /feed/; }
    location ~ ^(/.+/)(feed|amp|embed)/?$ { return 301 $1; }
    location ~ ^/(actualites|blog)/page/\d+/?$ { return 301 /actualites/; }
    location ~ "^/\d{4}(/\d{2}(/\d{2})?)?/?$" { return 301 /actualites/; }
    location ~ ^/(category|tag|author)/ { return 301 /actualites/; }
    location ~ ^/(wp-admin|wp-login\.php|xmlrpc\.php) { return 404; }
    location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
    location / { try_files $uri $uri/ =404; add_header Cache-Control "public, max-age=300"; }
    error_page 404 /404.html;
}
"""


def write(rel, data, mode="w"):
    fp = os.path.join(OUT, "html", rel.lstrip("/"))
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    with open(fp, mode, **({} if "b" in mode else {"encoding": "utf-8"})) as f:
        f.write(data)


def meta(h, prop):
    m = re.search(r'<meta[^>]+(?:property|name)="%s"[^>]+content="([^"]*)"' % re.escape(prop), h)
    return html.unescape(m.group(1)) if m else None


INTRO_HEAD = ('<link rel="preload" href="/assets/fonts/cormorant-garamond-latin-400-italic.woff2" as="font" type="font/woff2" crossorigin>'
              '<script>try{if(sessionStorage.getItem("sp-intro"))document.documentElement.classList.add("sp-seen");'
              'else sessionStorage.setItem("sp-intro","1")}catch(e){}</script>')
INTRO_BODY = ('<div id="sp-intro" aria-hidden="true"><svg viewBox="0 0 300 220"><text x="150" y="170" text-anchor="middle">SP</text></svg>'
              '<div class="sp-line"></div><div class="sp-name">Seyder <span>Partners</span></div></div>')


def add_intro(root):
    """Animation d'ouverture (une fois par session) ajoutée au rendu de chaque page."""
    import re
    for dp, _, fs in os.walk(root):
        for f in fs:
            if not f.endswith(".html"):
                continue
            p = os.path.join(dp, f)
            h = open(p, encoding="utf-8").read()
            h = h.replace("</head>", INTRO_HEAD + "</head>", 1)
            h = re.sub(r"(<body[^>]*>)", lambda m: m.group(1) + INTRO_BODY, h, count=1)
            open(p, "w", encoding="utf-8").write(h)


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(PAGES, os.path.join(OUT, "html"))
    # styles et scripts ajoutés au rendu WordPress
    css = open(os.path.join(SRC, "cormorant.css"), encoding="utf-8").read() + open(os.path.join(SRC, "wp-navigation.css"), encoding="utf-8").read() + "\n" + open(os.path.join(SRC, "wp-fixes.css"), encoding="utf-8").read()
    write("/assets/wp.css", css)
    write("/assets/wp.js", open(os.path.join(SRC, "wp-nav.js"), encoding="utf-8").read())
    write("/assets/sim.js", open(os.path.join(SRC, "sim.js"), encoding="utf-8").read())
    for f in os.listdir(os.path.join(SRC, "fonts")):
        write("/assets/fonts/" + f, open(os.path.join(SRC, "fonts", f), "rb").read(), "wb")
    add_intro(os.path.join(OUT, "html"))
    write(LOGO, open(os.path.join(SRC, "logo.png"), "rb").read(), "wb")
    # inventaire des pages
    pages = []
    for root, _, files in os.walk(PAGES):
        if "index.html" in files:
            rel = os.path.relpath(root, PAGES).replace(os.sep, "/")
            rel = "/" if rel == "." else "/" + rel + "/"
            pages.append((rel, open(os.path.join(root, "index.html"), encoding="utf-8").read()))
    pages.sort()
    posts = sorted([(u, h) for u, h in pages if re.match(r"^/\d{4}/\d{2}/\d{2}/", u)], key=lambda x: (meta(x[1], "article:published_time") or "", x[0]), reverse=True)
    # sitemap
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    for u, h in pages:
        lm = meta(h, "article:modified_time")
        sm += f"<url><loc>{BASE}{u}</loc>{f'<lastmod>{lm[:10]}</lastmod>' if lm else ''}</url>\n"
    write("/sitemap.xml", sm + "</urlset>\n")
    write("/robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n")
    # flux RSS (même adresse que sous WordPress)
    rss = f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Seyder Partners</title><link>{BASE}/</link><description>Banque d’affaires indépendante à Paris</description><language>fr-FR</language>\n'
    for u, h in posts:
        t = re.sub(r"\s+–\s+Seyder Partners$", "", html.unescape(re.search(r"<title>(.*?)</title>", h, re.S).group(1)).strip())
        d = meta(h, "description") or ""
        pub = meta(h, "article:published_time")
        dt = format_datetime(datetime.datetime.fromisoformat(pub)) if pub else ""
        rss += f"<item><title>{html.escape(t)}</title><link>{BASE}{u}</link><guid>{BASE}{u}</guid><pubDate>{dt}</pubDate><description>{html.escape(d)}</description></item>\n"
    write("/feed/index.xml", rss + "</channel></rss>\n")
    # page 404 : en-tête et pied du site, message au centre
    home = dict(pages)["/"]
    m = re.search(r"(?s)(.*?<main[^>]*>).*?(</main>.*)", home)
    p404 = m.group(1) + '<div class="wp-block-group has-global-padding is-layout-constrained" style="padding:6rem 1.5rem"><h2>Page introuvable</h2><p>Cette page n’existe pas ou a été déplacée.</p><p><a href="/">Retour à l’accueil →</a> · <a href="/actualites/">Nos publications →</a></p></div>' + m.group(2)
    p404 = re.sub(r"<title>.*?</title>", "<title>Page introuvable – Seyder Partners</title>", p404, flags=re.S).replace("<head>", '<head>\n<meta name="robots" content="noindex">', 1)
    p404 = re.sub(r'<link href="[^"]*" rel="canonical"/?>|<link rel="canonical"[^>]*>', "", p404)
    write("/404.html", p404)
    with open(os.path.join(OUT, "nginx.conf"), "w") as f:
        f.write(NGINX)
    # archive déterministe (pas de mtime) pour que le conteneur ne recharge que si le contenu change
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w") as tar:
        for root, dirs, files in os.walk(OUT):
            dirs.sort()
            for fn in sorted(files):
                fp = os.path.join(root, fn)
                ti = tar.gettarinfo(fp, arcname=os.path.relpath(fp, OUT))
                ti.mtime = 0; ti.uid = ti.gid = 0; ti.uname = ti.gname = ""
                with open(fp, "rb") as fh:
                    tar.addfile(ti, fh)
    with open(os.path.join(HERE, "site.tgz"), "wb") as f:
        with gzip.GzipFile(fileobj=f, mode="wb", mtime=0) as gz:
            gz.write(buf.getvalue())
    print("ok", len(pages), "pages,", len(posts), "articles")


if __name__ == "__main__":
    main()
