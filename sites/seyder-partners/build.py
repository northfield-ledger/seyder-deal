#!/usr/bin/env python3
"""Génère le site statique seyder-partners.com dans out/html, puis site.tgz.

Les pages sont dans pages/…/index.html : c'est le rendu de l'ancien site WordPress.com, repris à l'identique
(voir import_wordpress.py). Pour modifier un texte, éditer directement la page concernée, relancer ce script,
puis commit + push sur main : le serveur se met à jour seul en 5 minutes.
"""
import json, hashlib, os, re, shutil, sys, tarfile, io, gzip, datetime, html
from email.utils import format_datetime

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import seo
OUT = os.environ.get("SP_OUT") or os.path.join(HERE, "out")
PAGES = os.environ.get("SP_PAGES") or os.path.join(HERE, "pages")
TGZ = os.environ.get("SP_TGZ") or os.path.join(HERE, "site.tgz")
SRC = os.path.join(HERE, "src")
BASE = "https://seyder-partners.com"
LOGO = "/wp-content/uploads/2026/05/design-sans-titre.png"

NGINX = r"""# anciens liens courts WordPress (?p=123, ?page_id=123)
map $arg_p$arg_page_id $wp_short {
    default "";
    7 /;
    10 /services/;
    13 /contact/;
    20 /2026/03/20/ma-mid-cap-france-tendances-2026/;
    21 /2026/03/20/preparer-cession-entreprise-guide-dirigeants/;
    22 /2026/03/20/build-up-consolidation-sectorielle-strategie-ma/;
    23 /actualites/;
    27 /2026/03/20/cabinet-conseil-fusion-acquisition-paris/;
    29 /2026/03/20/methodes-valorisation-entreprise/;
    30 /2026/03/20/data-room-ma-guide-due-diligence/;
    31 /2026/03/20/conseiller-fusion-acquisition-role-missions/;
    32 /2026/03/20/acquisition-pme-etapes-pieges/;
    33 /2026/03/20/levee-fonds-pme-eti-guide/;
    34 /2026/03/20/strategie-croissance-externe-5-etapes/;
    36 /2026/03/20/valorisation-entreprise-methodes-multiples/;
    37 /2026/03/20/lbo-definition-mecanisme-exemple/;
    38 /2026/03/20/due-diligence-definition-processus-checklist/;
    39 /2026/03/20/banque-affaires-paris-role-services/;
    41 /2026/03/20/financement-acquisition-dette-senior-mezzanine/;
    42 /2026/03/20/comment-lever-fonds-entreprise-2026/;
    43 /2026/03/20/fusion-acquisition-guide-complet-processus/;
    44 /2026/03/20/cession-entreprise-etapes-fiscalite/;
    45 /2026/03/20/mbo-management-buyout-guide/;
    46 /2026/03/20/transmission-entreprise-guide/;
    47 /2026/03/20/rachat-entreprise-guide-repreneurs/;
    48 /2026/03/20/private-equity-france-panorama-tendances/;
    49 /2026/03/20/dette-mezzanine-fonctionnement-avantages/;
    50 /2026/03/20/restructuration-entreprise-guide/;
    65 /2026/03/20/glossaire-ma-termes-fusions-acquisitions/;
    66 /2026/03/20/barometre-ma-mid-cap-france-2026/;
    67 /2026/03/20/earn-out-ma-negociation/;
    68 /2026/03/20/garantie-actif-passif-gap-guide/;
    69 /2026/03/20/valoriser-entreprise-saas-multiples/;
    70 /2026/03/20/pacte-dutreil-transmission-entreprise/;
    72 /2026/03/20/acquisition-entreprise-difficulte-opportunites/;
    73 /2026/03/20/processus-cession-ma-timeline-etapes/;
    75 /2026/03/20/lettre-intention-loi-ma-modele/;
    76 /2026/03/20/normalisation-ebitda-guide-cedants/;
    77 /2026/03/20/audit-acquisition-etapes-cles/;
    78 /2026/03/20/management-package-lbo/;
    79 /2026/03/20/vendor-due-diligence-vdd/;
    80 /2026/03/20/clause-earn-out-ma-negociation/;
    81 /2026/03/20/financement-mezzanine-ma/;
    82 /2026/03/20/pacte-actionnaires-ma-clauses/;
    83 /2026/03/20/carve-out-cession-division-filiale/;
    84 /2026/03/20/obo-owner-buy-out-guide/;
    85 /2026/03/20/integration-post-acquisition-pmi-100-jours/;
    87 /2026/03/20/spa-share-purchase-agreement-clauses/;
    161 /mentions-legales/;
    162 /politique-confidentialite/;
    163 /a-propos/;
    175 /2026/03/20/choisir-banque-affaires-cession-pme-2026/;
    176 /2026/03/20/ia-intelligence-artificielle-fusions-acquisitions-ma/;
    177 /2026/03/20/vendre-entreprise-paris-guide-dirigeant/;
    178 /2026/03/20/multiples-valorisation-secteur-france-2026/;
    179 /2026/03/20/cession-entreprise-fiscalite-plus-value-2026/;
    180 /2026/03/20/teaser-ma-redaction-contenu-bonnes-pratiques/;
    181 /2026/03/20/reprise-entreprise-difficulte-opportunites-structuration/;
    183 /2026/03/20/esg-ma-criteres-extra-financiers-transactions/;
    184 /2026/03/20/clause-non-concurrence-ma-duree-perimetre/;
    370 /services/cession-entreprise/;
    371 /services/acquisition-croissance-externe/;
    372 /services/levee-de-fonds/;
    373 /services/lbo-mbo-obo/;
    374 /services/transmission-entreprise/;
    375 /services/simulateur-lbo/;
}
# adresses du site d'avant WordPress encore connues de Google : /Article?slug=..., /blog/..., /glossaire/...
map $arg_slug $old_article {
    default /actualites/;
    ~*altice|restructur /2026/03/20/restructuration-entreprise-guide/;
    ~*dutreil /2026/03/20/pacte-dutreil-transmission-entreprise/;
    ~*fiscalite /2026/03/20/cession-entreprise-fiscalite-plus-value-2026/;
    ~*due-diligence /2026/03/20/due-diligence-definition-processus-checklist/;
    ~*data-room /2026/03/20/data-room-ma-guide-due-diligence/;
    ~*pacte-actionnaires /2026/03/20/pacte-actionnaires-ma-clauses/;
    ~*lettre-intention|loi-ma /2026/03/20/lettre-intention-loi-ma-modele/;
    ~*saas|ma-tech /2026/03/20/valoriser-entreprise-saas-multiples/;
    ~*valorisation /2026/03/20/valorisation-entreprise-methodes-multiples/;
    ~*financement-acquisition /2026/03/20/financement-acquisition-dette-senior-mezzanine/;
    ~*levee-(de-)?fonds /2026/03/20/levee-fonds-pme-eti-guide/;
    ~*build-up /2026/03/20/build-up-consolidation-sectorielle-strategie-ma/;
    ~*integration-post|pmi /2026/03/20/integration-post-acquisition-pmi-100-jours/;
    ~*croissance-externe /2026/03/20/strategie-croissance-externe-5-etapes/;
    ~*cessions-acquisitions /2026/03/20/ma-mid-cap-france-tendances-2026/;
    ~*capital-investissement|private-equity /2026/03/20/private-equity-france-panorama-tendances/;
    ~*transmission /2026/03/20/transmission-entreprise-guide/;
    ~*carve-out /2026/03/20/carve-out-cession-division-filiale/;
    ~*earn-out /2026/03/20/earn-out-ma-negociation/;
    ~*lbo /2026/03/20/lbo-definition-mecanisme-exemple/;
    ~*acquisition /2026/03/20/acquisition-pme-etapes-pieges/;
}
map $uri $old_blog {
    default /actualites/;
    ~*altice|restructur /2026/03/20/restructuration-entreprise-guide/;
    ~*dutreil /2026/03/20/pacte-dutreil-transmission-entreprise/;
    ~*fiscalite /2026/03/20/cession-entreprise-fiscalite-plus-value-2026/;
    ~*due-diligence /2026/03/20/due-diligence-definition-processus-checklist/;
    ~*data-room /2026/03/20/data-room-ma-guide-due-diligence/;
    ~*pacte-actionnaires /2026/03/20/pacte-actionnaires-ma-clauses/;
    ~*lettre-intention|loi-ma /2026/03/20/lettre-intention-loi-ma-modele/;
    ~*saas|ma-tech /2026/03/20/valoriser-entreprise-saas-multiples/;
    ~*valorisation /2026/03/20/valorisation-entreprise-methodes-multiples/;
    ~*financement-acquisition /2026/03/20/financement-acquisition-dette-senior-mezzanine/;
    ~*levee-(de-)?fonds /2026/03/20/levee-fonds-pme-eti-guide/;
    ~*build-up /2026/03/20/build-up-consolidation-sectorielle-strategie-ma/;
    ~*integration-post|pmi /2026/03/20/integration-post-acquisition-pmi-100-jours/;
    ~*croissance-externe /2026/03/20/strategie-croissance-externe-5-etapes/;
    ~*cessions-acquisitions /2026/03/20/ma-mid-cap-france-tendances-2026/;
    ~*capital-investissement|private-equity /2026/03/20/private-equity-france-panorama-tendances/;
    ~*transmission /2026/03/20/transmission-entreprise-guide/;
    ~*carve-out /2026/03/20/carve-out-cession-division-filiale/;
    ~*earn-out /2026/03/20/earn-out-ma-negociation/;
    ~*lbo /2026/03/20/lbo-definition-mecanisme-exemple/;
    ~*acquisition /2026/03/20/acquisition-pme-etapes-pieges/;
}
map $uri $old_glossaire {
    default /2026/03/20/glossaire-ma-termes-fusions-acquisitions/;
    ~*due-diligence /2026/03/20/due-diligence-definition-processus-checklist/;
    ~*carve-out /2026/03/20/carve-out-cession-division-filiale/;
    ~*earn-out /2026/03/20/earn-out-ma-negociation/;
    ~*lbo /2026/03/20/lbo-definition-mecanisme-exemple/;
    ~*acquisition /2026/03/20/fusion-acquisition-guide-complet-processus/;
}
server {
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
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    # anciennes adresses WordPress
    if ($wp_short) { return 301 https://seyder-partners.com$wp_short; }
    if ($arg_p) { return 301 https://seyder-partners.com/actualites/; }
    location ~ ^/page/\d+/?$ { return 301 /; }
    location = /news-sitemap.xml { return 301 /sitemap.xml; }
    location = /blog/ { return 301 /actualites/; }
    location = /blog { return 301 /actualites/; }
    location = /feed/ { default_type application/rss+xml; try_files /feed/index.xml =404; }
    location = /feed { return 301 /feed/; }
    location ~ ^/comments/feed/?$ { return 301 /feed/; }
    location ~ ^(/.+/)(feed|amp|embed)/?$ { return 301 $1; }
    location ~ ^/(actualites|blog)/page/\d+/?$ { return 301 /actualites/; }
    location ~ "^/\d{4}(/\d{2}(/\d{2})?)?/?$" { return 301 /actualites/; }
    location ~* ^/article/?$ { return 301 $old_article; }
    location ~* ^/blog/. { return 301 $old_blog; }
    location ~* ^/glossaire(/|$) { return 301 $old_glossaire; }
    location ~ ^/(category/uncategorized|tag|author)(/|$) { return 301 /actualites/; }
    location ~ ^/(wp-admin|wp-login\.php|xmlrpc\.php) { return 404; }
    location = /site.webmanifest { default_type application/manifest+json; }
    location /assets/ { expires 1y; }
    location / { try_files $uri $uri/ =404; expires 5m; }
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


ICONS_HEAD = ('<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">'
              '<link rel="icon" href="/icon-96.png" type="image/png" sizes="96x96">'
              '<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">'
              '<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">'
              '<link rel="manifest" href="/site.webmanifest"><meta name="theme-color" content="#12343b">'
              f'<meta property="og:image" content="{BASE}/partage.png"><meta property="og:image:width" content="1200">'
              '<meta property="og:image:height" content="630"><meta property="og:image:alt" content="Seyder Partners, banque d’affaires indépendante à Paris">'
              f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{BASE}/partage.png">')
MANIFEST = {"name": "Seyder Partners", "short_name": "Seyder Partners", "lang": "fr", "start_url": "/", "display": "browser",
            "background_color": "#12343b", "theme_color": "#12343b",
            "icons": [{"src": f"/icon-{n}.png", "sizes": f"{n}x{n}", "type": "image/png"} for n in (192, 512)]}


def icons(h):
    """Icônes et image de partage : remplace celles de WordPress (logo de 200 px, illisible en petit)."""
    h = re.sub(r'<link\b[^>]*rel="(?:shortcut )?(?:icon|apple-touch-icon|manifest)"[^>]*>\n?', "", h)
    h = re.sub(r'<meta\b[^>]*(?:property|name)="(?:og:image[^"]*|twitter:card|twitter:image[^"]*|theme-color)"[^>]*>\n?', "", h)
    return h.replace("</head>", ICONS_HEAD + "</head>", 1)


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


def pack(src, dest):
    """Archive déterministe (dates et droits fixes) : le conteneur ne recharge que si le contenu change."""
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w") as tar:
        for root, dirs, files in os.walk(src):
            dirs.sort()
            for fn in sorted(f for f in files if f != ".DS_Store"):
                fp = os.path.join(root, fn)
                ti = tar.gettarinfo(fp, arcname=os.path.relpath(fp, src))
                ti.mtime = 0; ti.uid = ti.gid = 0; ti.uname = ti.gname = ""; ti.mode = 0o644
                with open(fp, "rb") as fh:
                    tar.addfile(ti, fh)
    with open(dest + ".tmp", "wb") as f:
        with gzip.GzipFile(filename="", fileobj=f, mode="wb", mtime=0) as gz:
            gz.write(buf.getvalue())
    os.replace(dest + ".tmp", dest)


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(PAGES, os.path.join(OUT, "html"))
    seo.apply(os.path.join(OUT, "html"))
    # styles et scripts ajoutés au rendu WordPress
    css = open(os.path.join(SRC, "cormorant.css"), encoding="utf-8").read() + open(os.path.join(SRC, "wp-navigation.css"), encoding="utf-8").read() + "\n" + open(os.path.join(SRC, "wp-fixes.css"), encoding="utf-8").read()
    write("/assets/wp.css", css)
    write("/assets/wp.js", open(os.path.join(SRC, "wp-nav.js"), encoding="utf-8").read())
    write("/assets/sim.js", open(os.path.join(SRC, "sim.js"), encoding="utf-8").read())
    for f in os.listdir(os.path.join(SRC, "fonts")):
        write("/assets/fonts/" + f, open(os.path.join(SRC, "fonts", f), "rb").read(), "wb")
    write(LOGO, open(os.path.join(SRC, "logo.png"), "rb").read(), "wb")
    for f in sorted(os.listdir(os.path.join(SRC, "icons"))):
        write("/" + f, open(os.path.join(SRC, "icons", f), "rb").read(), "wb")
    write("/site.webmanifest", json.dumps(MANIFEST, ensure_ascii=False))
    # version dans l'adresse des fichiers : le cache d'un an ne sert jamais un ancien style
    site = os.path.join(OUT, "html")
    for root, _, files in os.walk(site):
        for f in files:
            if f.endswith(".html"):
                p = os.path.join(root, f)
                h = icons(open(p, encoding="utf-8").read())
                for a in ("wp.css", "wp.js", "sim.js"):
                    v = hashlib.md5(open(os.path.join(site, "assets", a), "rb").read()).hexdigest()[:8]
                    h = h.replace(f'/assets/{a}"', f'/assets/{a}?v={v}"')
                open(p, "w", encoding="utf-8").write(h)
    # inventaire des pages (rubriques générées comprises)
    pages = []
    for root, _, files in os.walk(site):
        if "index.html" in files:
            rel = os.path.relpath(root, site).replace(os.sep, "/")
            rel = "/" if rel == "." else "/" + rel + "/"
            pages.append((rel, open(os.path.join(root, "index.html"), encoding="utf-8").read()))
    pages.sort()
    add_intro(site)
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
    pack(OUT, TGZ)
    if not os.environ.get("SP_PAGES"):
        # sources des pages en un seul fichier
        pack(PAGES, os.path.join(HERE, "pages.tgz"))
    print("ok", len(pages), "pages,", len(posts), "articles")


if __name__ == "__main__":
    main()
