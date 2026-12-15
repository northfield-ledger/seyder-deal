#!/usr/bin/env python3
"""Génère le site statique seyder-partners.com dans out/html, puis site.tgz.

Contenu : content/*.json (un fichier par page, champ "html" = corps de la page).
Pour ajouter un article : copier un JSON d'article, changer url/title/desc/published/html, relancer ce script, commit + push.
"""
import json, os, re, shutil, tarfile, html, datetime, io, glob, hashlib, gzip

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
BASE = "https://seyder-partners.com"
EMAIL = "contact@seyder-partners.com"
LOGO = "/wp-content/uploads/2026/05/design-sans-titre.png"  # même adresse que sur l’ancien site (images déjà indexées)
LINKEDIN = "https://www.linkedin.com/company/seyder-partners/"
TODAY = datetime.date.today().isoformat()
ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230A1628'/%3E%3Crect x='10' y='10' width='44' height='44' fill='none' stroke='%23C9A84C' stroke-width='2'/%3E%3Ctext x='32' y='42' font-family='Georgia,serif' font-size='28' fill='%23C9A84C' text-anchor='middle'%3ESP%3C/text%3E%3C/svg%3E"
VER = ""

NAV = [("/a-propos/", "À propos"), ("/services/", "Services"), ("/services/simulateur-lbo/", "Simulateur LBO"), ("/actualites/", "Actualités")]
SERVICES = [
    ("/services/cession-entreprise/", "Cession d’entreprise", "Préparation, valorisation, recherche d’acquéreurs, négociation et closing. Nous pilotons l’intégralité du processus pour maximiser la valeur et sécuriser la confidentialité."),
    ("/services/acquisition-croissance-externe/", "Acquisition &amp; Build-up", "Identification de cibles, approche, structuration, due diligence et intégration. Stratégies de croissance externe unitaires ou de consolidation sectorielle."),
    ("/services/lbo-mbo-obo/", "LBO, MBO &amp; OBO", "MBO, MBI, OBO : nous structurons les opérations à effet de levier et accompagnons les dirigeants dans la reprise ou la transmission de leur entreprise."),
    ("/services/levee-de-fonds/", "Levée de fonds &amp; Valorisation", "Recherche d’investisseurs, structuration financière, évaluations indépendantes et fairness opinions pour vos opérations de haut de bilan."),
    ("/services/transmission-entreprise/", "Transmission d’entreprise", "Anticiper, préparer et réussir la transmission familiale, au management ou à un tiers, avec les bons outils juridiques et fiscaux."),
    ("/services/simulateur-lbo/", "Simulateur LBO", "Modélisez gratuitement la structure, le TRI et le multiple d’une opération de LBO."),
]
CATS = [
    ("cession", "Cession &amp; transmission", r"cession|vendre|transmission|dutreil|preparer|teaser|vendor|carve|ebitda|processus"),
    ("lbo", "Acquisition &amp; LBO", r"lbo|mbo|obo|acquisition|rachat|reprise|build-up|croissance-externe|integration|management-package|audit|difficulte|restructuration"),
    ("valo", "Valorisation", r"valoris|multiples"),
    ("fin", "Financement", r"mezzanine|dette|lever|levee|financement"),
    ("jur", "Juridique &amp; documentation", r"clause|pacte|spa|garantie|lettre|data-room|due-diligence|earn-out|glossaire"),
    ("marche", "Marché &amp; conseil", r"."),
]

ORG = {
    "@type": ["Organization", "ProfessionalService"], "@id": BASE + "/#org", "name": "Seyder Partners", "legalName": "Seyder Partners SAS",
    "url": BASE + "/", "logo": BASE + LOGO, "image": BASE + LOGO, "email": EMAIL, "sameAs": [LINKEDIN], "founder": {"@type": "Person", "name": "Pierre-Marie Freulon"},
    "description": "Banque d’affaires indépendante à Paris : conseil en fusions-acquisitions pour PME et ETI (cession, acquisition, LBO, levée de fonds), opérations de 5 à 150 M€.",
    "address": {"@type": "PostalAddress", "streetAddress": "57 Boulevard Pereire", "postalCode": "75017", "addressLocality": "Paris", "addressCountry": "FR"},
    "identifier": {"@type": "PropertyValue", "propertyID": "SIREN", "value": "999976129"}, "vatID": "FR87999976129",
    "areaServed": "FR", "knowsLanguage": ["fr", "en"],
}

CUT = re.compile(r"<h3>(Contactez Seyder Partners|Parlons de votre projet|Besoin d’un accompagnement|Vous avez un projet M&amp;A|Vous envisagez une opération)|<hr/>\s*<p><em>Par Pierre-Marie")


def load():
    pages = {}
    for f in glob.glob(os.path.join(HERE, "content", "*.json")):
        r = json.load(open(f, encoding="utf-8"))
        pages[r["url"]] = r
    return pages


def esc(s):
    return html.escape(s, quote=True)


def strip_suffix(t):
    return re.sub(r"\s+–\s+Seyder Partners$", "", html.unescape(t or "")).strip()


def head(path, title, desc, ld=None, extra="", og="website"):
    graph = [ORG] + (ld or [])
    return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="max-image-preview:large">
<meta name="theme-color" content="#0A1628">
<meta property="og:type" content="{og}">
<meta property="og:site_name" content="Seyder Partners">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{BASE}{path}">
<meta property="og:image" content="{BASE}{LOGO}">
<meta property="og:image:width" content="200">
<meta property="og:image:height" content="200">
<meta name="twitter:card" content="summary">
<meta name="twitter:image" content="{BASE}{LOGO}">
<link rel="canonical" href="{BASE}{path}">
<link rel="icon" href="{ICON}">
<link rel="apple-touch-icon" href="{LOGO}">
<link rel="alternate" type="application/rss+xml" title="Seyder Partners » Flux" href="{BASE}/feed/">
<link rel="stylesheet" href="/assets/site.css?v={VER}">
<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False)}</script>
{extra}</head>
<body>
<a class="skip" href="#main">Aller au contenu</a>
<header><div class="wrap">
<a class="brand" href="/" aria-label="Seyder Partners, accueil"><i>S</i>Seyder Partners</a>
<button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="nav"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
<nav id="nav" aria-label="Navigation principale">{''.join(f'<a href="{h}"{" aria-current=\"page\"" if path == h or (h != "/services/" and path.startswith(h)) else ""}>{l}</a>' for h, l in NAV)}<a class="cta" href="/contact/">Contact</a></nav>
</div></header>
<main id="main">
"""


def cta_band(title="Vous envisagez une opération ?", text="Cession, acquisition, LBO, levée de fonds : chaque projet est unique. Contactez-nous pour une première analyse confidentielle et sans engagement."):
    return f"""<section class="dark cta-band"><div class="wrap">
<div><span class="k">Contact</span><h2 style="margin-top:14px">{title}</h2><p>{text}</p></div>
<div class="btns" style="margin:0"><a class="btn p" href="/contact/">Prendre rendez-vous {ARROW}</a><a class="btn g" href="mailto:{EMAIL}">{EMAIL}</a></div>
</div></section>
"""


def footer(scripts=("site.js",)):
    sv = "".join(f'<a href="{u}">{t}</a>' for u, t, _ in SERVICES[:5])
    js = "".join(f'<script src="/assets/{s}?v={VER}" defer></script>' for s in scripts)
    return f"""</main>
<footer><div class="wrap">
<div class="cols">
<div><a class="brand" href="/"><i>S</i>Seyder Partners</a><p style="margin:0;max-width:340px">Banque d’affaires indépendante. Conseil en fusions-acquisitions pour dirigeants de PME et ETI.</p><p style="margin:16px 0 0">57 Boulevard Pereire<br>75017 Paris, France</p></div>
<div><b>Services</b>{sv}</div>
<div><b>Cabinet</b><a href="/a-propos/">À propos</a><a href="/actualites/">Actualités</a><a href="/services/simulateur-lbo/">Simulateur LBO</a><a href="/contact/">Contact</a></div>
<div><b>Contact</b><a href="mailto:{EMAIL}">{EMAIL}</a><a href="{LINKEDIN}" rel="noopener">LinkedIn</a></div>
</div>
<div class="legal"><span>© {datetime.date.today().year} Seyder Partners SAS · RCS Paris 999 976 129 · Capital 20 000 € · TVA FR87999976129</span><span><a href="/mentions-legales/">Mentions légales</a><a href="/politique-confidentialite/">Confidentialité</a></span></div>
</div></footer>
{js}
</body>
</html>
"""


def crumb(items):
    out = '<div class="crumb"><a href="/">Accueil</a>'
    for u, t in items:
        out += f'<span>/</span>' + (f'<a href="{u}">{t}</a>' if u else f'<span style="margin:0">{t}</span>')
    return out + "</div>"


def bc_ld(items):
    els = [{"@type": "ListItem", "position": 1, "name": "Accueil", "item": BASE + "/"}]
    for i, (u, t) in enumerate(items):
        els.append({"@type": "ListItem", "position": i + 2, "name": html.unescape(re.sub("<[^>]+>", "", t)), "item": BASE + u})
    return {"@type": "BreadcrumbList", "itemListElement": els}


def phead(kick, h1, lead, items, meta=""):
    return f"""<section class="dark phead"><div class="wrap">
{crumb(items)}
<h1>{h1}</h1>
{f'<p class="lead">{lead}</p>' if lead else ''}{meta}
</div></section>
"""


def aside_box(toc=None):
    t = ""
    if toc:
        t = '<nav class="toc" aria-label="Sommaire"><b>Sommaire</b>' + "".join(f'<a href="#{i}">{x}</a>' for i, x in toc) + "</nav>"
    return f"""<aside><div class="box"><span class="k">Seyder Partners</span><h3 style="margin-top:12px">Un projet de cession, d’acquisition ou de LBO ?</h3><p>Première analyse confidentielle et sans engagement, avec un associé.</p><a class="btn p" href="/contact/">Nous contacter {ARROW}</a></div>{t}</aside>"""


def add_ids(body):
    """Ajoute des ancres aux h2 et retourne (html, sommaire)."""
    toc, seen = [], set()

    def rep(m):
        txt = re.sub("<[^>]+>", "", m.group(1))
        base = re.sub(r"[^a-z0-9]+", "-", html.unescape(txt).lower().translate(str.maketrans("àâäéèêëîïôöùûüç’'", "aaaeeeeiioouuuc--"))).strip("-")[:60] or "s"
        i, k = base, 2
        while i in seen:
            i, k = f"{base}-{k}", k + 1
        seen.add(i)
        toc.append((i, txt))
        return f'<h2 id="{i}">{m.group(1)}</h2>'
    return re.sub(r"<h2>(.*?)</h2>", rep, body), toc


# ---------------------------------------------------------------- articles
def is_post(u):
    return re.match(r"^/\d{4}/\d{2}/\d{2}/", u) is not None


def cat_of(u):
    slug = u.rstrip("/").split("/")[-1]
    for k, label, rx in CATS:
        if re.search(rx, slug):
            return k, label


def post_body(r):
    b = r["html"]
    m = CUT.search(b)
    if m:
        b = b[:m.start()]
    b = re.sub(r"(<hr/>\s*)+$", "", b.strip())
    b = re.sub(r"^<p>", '<p class="intro">', b, count=1)
    return b


def fr_date(iso):
    d = datetime.date.fromisoformat(iso[:10])
    mo = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"][d.month - 1]
    return f"{d.day} {mo} {d.year}"


def article(r, posts):
    u = r["url"]
    t = strip_suffix(r["title"])
    body, toc = add_ids(post_body(r))
    words = len(re.sub("<[^>]+>", " ", body).split())
    k, label = cat_of(u)
    rel = [p for p in posts if p["url"] != u and cat_of(p["url"])[0] == k][:3]
    if len(rel) < 3:
        rel += [p for p in posts if p["url"] != u and p not in rel][:3 - len(rel)]
    items = [("/actualites/", "Actualités"), (None, label)]
    ld = [bc_ld([("/actualites/", "Actualités"), (u, t)]), {
        "@type": "Article", "headline": t, "description": r["desc"], "mainEntityOfPage": BASE + u, "inLanguage": "fr-FR",
        "datePublished": r.get("published"), "dateModified": r.get("modified") or r.get("published"),
        "author": {"@type": "Person", "name": "Pierre-Marie Freulon", "url": BASE + "/a-propos/"}, "publisher": {"@id": BASE + "/#org"}, "image": BASE + LOGO}]
    meta = f'<p class="meta">{fr_date(r["published"])} · {max(1, round(words / 220))} min de lecture · Pierre-Marie Freulon</p>'
    s = head(u, r["title"], r["desc"], ld, og="article")
    s += phead(label, t, "", items, meta)
    s += f"""<div class="wrap body"><article class="prose">
{body}
<hr/>
<h3>Vous envisagez une opération M&amp;A ?</h3>
<p>Seyder Partners accompagne les dirigeants de PME et ETI dans leurs projets de <a href="/services/">cession, acquisition et levée de fonds</a>. Découvrez <a href="/a-propos/">notre approche</a> ou <a href="/contact/">prenez contact</a> pour un échange confidentiel.</p>
<div class="byline"><i>PF</i><div><b>Pierre-Marie Freulon</b>Fondateur et Managing Partner de Seyder Partners, banque d’affaires indépendante à Paris.</div></div>
</article>
{aside_box(toc if len(toc) > 2 else None)}
</div>
<section class="cream"><div class="wrap"><div class="head"><h2>À lire aussi</h2><a class="lnk" href="/actualites/">Toutes les publications</a></div>
<div class="posts">{''.join(card(p) for p in rel)}</div></div></section>
"""
    return s + cta_band() + footer()


def card(p):
    t = strip_suffix(p["title"])
    ex = html.unescape(p["desc"])
    if len(ex) > 170:
        ex = ex[:165].rsplit(" ", 1)[0] + "…"
    k, label = cat_of(p["url"])
    key = (t + " " + ex).lower()
    import unicodedata
    key = "".join(c for c in unicodedata.normalize("NFD", key) if unicodedata.category(c) != "Mn")
    return f'<a class="post" href="{p["url"]}" data-post="{esc(key)}" data-cat="{k}"><span class="meta">{label}</span><h3>{esc(t)}</h3><p>{esc(ex)}</p></a>'


def listing(posts):
    u = "/actualites/"
    title = "Actualités – Seyder Partners"
    desc = "Insights M&A par Seyder Partners : analyses du marché, guides pratiques sur la cession, l’acquisition, le LBO, la valorisation et le financement des PME et ETI."
    s = head(u, title, desc, [bc_ld([(u, "Actualités")]), {"@type": "CollectionPage", "name": "Actualités", "url": BASE + u}])
    s += phead("Actualités", "Guides et analyses M&amp;A", "Cession, acquisition, LBO, valorisation, financement : nos analyses pour les dirigeants et actionnaires de PME et ETI.", [(None, "Actualités")])
    tags = '<button type="button" data-cat="" aria-pressed="true">Tout</button>' + "".join(f'<button type="button" data-cat="{k}" aria-pressed="false">{l}</button>' for k, l, _ in CATS)
    s += f"""<section><div class="wrap">
<input id="q" class="search" type="search" placeholder="Rechercher un sujet (ex. earn-out, LBO, valorisation)" aria-label="Rechercher une publication">
<div class="tags" role="group" aria-label="Thèmes">{tags}</div>
<div class="posts">{''.join(card(p) for p in posts)}</div>
<p id="none" hidden>Aucune publication ne correspond à cette recherche.</p>
</div></section>
"""
    return s + cta_band() + footer()


# ---------------------------------------------------------------- pages
def page(r, h1, lead, items, body=None, scripts=("site.js",), before="", band=True):
    u = r["url"]
    b, toc = add_ids(body if body is not None else r["html"])
    s = head(u, r["title"], r["desc"], [bc_ld([(x or u, y) for x, y in items])])
    s += phead("", h1, lead, items)
    s += before
    s += f'<div class="wrap body"><div class="prose">\n{b}\n</div>\n{aside_box(toc if len(toc) > 2 else None)}\n</div>\n'
    return s + (cta_band() if band else "") + footer(scripts)


def first_p(b):
    m = re.match(r"\s*<p>(.*?)</p>\s*", b, re.S)
    return (m.group(1), b[m.end():]) if m else ("", b)


def home(P, posts):
    r = P["/"]
    s = head("/", r["title"], r["desc"], [{"@type": "WebSite", "@id": BASE + "/#site", "url": BASE + "/", "name": "Seyder Partners", "inLanguage": "fr-FR", "publisher": {"@id": BASE + "/#org"}}])
    s += f"""<section class="dark hero"><div class="wrap">
<span class="k">Banque d’affaires indépendante · Paris</span>
<h1>Conseil en fusions-acquisitions pour dirigeants ambitieux.</h1>
<p class="lead">Cessions, acquisitions, LBO, levées de fonds : Seyder Partners accompagne les entrepreneurs et actionnaires de PME et ETI françaises dans les moments décisifs de la vie de leur entreprise.</p>
<div class="btns"><a class="btn p" href="/contact/">Prendre rendez-vous {ARROW}</a><a class="btn g" href="/services/">Nos services</a></div>
<div class="stats">
<div><b>Indépendance totale</b><span>Aucun lien capitalistique avec un groupe financier. Nos recommandations sont guidées uniquement par votre intérêt.</span></div>
<div><b>5 à 150 M€</b><span>Segment mid-market : la taille d’opérations sur laquelle nous intervenons.</span></div>
<div><b>Alignement d’intérêts</b><span>Rémunération principalement au succès. Nous réussissons quand vous réussissez.</span></div>
</div>
</div></section>

<section><div class="wrap split rv">
<div><span class="k">Le cabinet</span><h2 style="margin-top:14px">Un conseil sur-mesure, sans conflit d’intérêt.</h2></div>
<div><p>Fondé par Pierre-Marie Freulon, Seyder Partners est une banque d’affaires spécialisée en fusions-acquisitions, dédiée aux opérations mid-market. Notre structure indépendante nous permet d’agir exclusivement dans l’intérêt de nos clients.</p>
<p>Chaque mandat est pris en charge personnellement par un associé. Nous travaillons sur un nombre limité d’opérations simultanées pour garantir un niveau d’implication et de qualité maximal.</p>
<a class="lnk" href="/a-propos/">En savoir plus sur le cabinet</a></div>
</div></section>

<section class="cream"><div class="wrap rv">
<div class="head"><div><h2>Nos expertises</h2><p style="margin-top:10px">Les opérations que nous conduisons, de la préparation au closing.</p></div><a class="lnk" href="/services/">Voir le détail de nos services</a></div>
<div class="grid g2">{''.join(f'<a class="cell" href="{u}"><span class="n">0{i + 1}</span><h3>{t}</h3><p>{d}</p><span class="lnk">En savoir plus</span></a>' for i, (u, t, d) in enumerate(SERVICES[:4]))}</div>
</div></section>

<section><div class="wrap rv">
<h2>Secteurs d’intervention</h2>
<div class="grid g4">
<div class="cell"><h3>Tech &amp; SaaS</h3><p>Éditeurs logiciels, ESN, SaaS B2B, data, cybersécurité, IA</p></div>
<div class="cell"><h3>Santé &amp; Medtech</h3><p>Cliniques, laboratoires, dispositifs médicaux, biotech, e-santé</p></div>
<div class="cell"><h3>Services &amp; Conseil</h3><p>Cabinets de conseil, ingénierie, facilities, services B2B, formation</p></div>
<div class="cell"><h3>Industrie</h3><p>Manufacturing, sous-traitance, cleantech, transition énergétique</p></div>
</div></div></section>

<section class="dark"><div class="wrap rv">
<h2>Notre approche</h2><p class="lead" style="max-width:640px">De la lettre d’intention au closing, un associé à vos côtés.</p>
<div class="stats" style="margin-top:56px">
<div><b>Alignement total</b><span>Honoraires de succès indexés sur la conclusion de l’opération. Notre rémunération est directement liée à la création de valeur pour nos clients.</span></div>
<div><b>Confidentialité absolue</b><span>La discrétion est au cœur de notre métier. Chaque information est traitée avec le plus haut niveau de confidentialité, protégée par des NDA stricts.</span></div>
<div><b>Rigueur d’exécution</b><span>Nous maîtrisons chaque étape du processus M&amp;A : documentation rigoureuse, réactivité et attention au détail.</span></div>
</div></div></section>

<section class="cream"><div class="wrap rv">
<div class="head"><div><span class="k">Outil gratuit</span><h2 style="margin-top:14px">Simulateur LBO</h2></div><p>Modélisez la structure de financement, le TRI et le multiple d’une opération de LBO en quelques secondes.</p></div>
<div class="btns"><a class="btn p" href="/services/simulateur-lbo/">Lancer le simulateur {ARROW}</a></div>
</div></section>

<section><div class="wrap rv">
<div class="head"><div><h2>Dernières publications</h2></div><a class="lnk" href="/actualites/">Toutes nos publications</a></div>
<div class="posts">{''.join(card(p) for p in posts[:6])}</div>
</div></section>
"""
    return s + cta_band() + footer()


def contact(P):
    r = P["/contact/"]
    items = [(None, "Contact")]
    s = head("/contact/", r["title"], r["desc"], [bc_ld([("/contact/", "Contact")])])
    s += phead("Contact", "Parlons de votre projet.", "Vous envisagez une opération de cession, d’acquisition, de LBO ou de levée de fonds ? Écrivez-nous pour une première analyse confidentielle et sans engagement.", items)
    s += f"""<div class="wrap body"><div>
<h2>Décrivez votre projet</h2>
<form id="cf" class="form">
<label>Nom complet<input name="nom" required autocomplete="name"></label>
<label>Société<input name="societe" autocomplete="organization"></label>
<label>Téléphone<input name="tel" type="tel" autocomplete="tel"></label>
<label>Type d’opération envisagée<select name="type"><option>Cession d’entreprise</option><option>Acquisition / Croissance externe</option><option>LBO / MBO / OBO</option><option>Levée de fonds</option><option>Valorisation / Conseil stratégique</option><option>Autre</option></select></label>
<label class="full">Décrivez brièvement votre projet<textarea name="message" required></textarea></label>
<div class="full"><button class="btn p" type="submit" style="border:0;cursor:pointer">Préparer mon e-mail {ARROW}</button>
<p class="note" style="margin-top:12px">Le bouton ouvre votre messagerie avec un e-mail pré-rempli adressé à {EMAIL} : rien n’est enregistré sur ce site. Voir notre <a href="/politique-confidentialite/">politique de confidentialité</a>.</p></div>
</form>
</div>
<aside><div class="box"><span class="k">Coordonnées directes</span>
<div class="facts" style="margin-top:20px">
<div><b style="color:rgba(255,255,255,.6)">E-mail</b><a href="mailto:{EMAIL}" style="color:var(--gold)">{EMAIL}</a></div>
<div><b style="color:rgba(255,255,255,.6)">Adresse</b>57 Boulevard Pereire<br>75017 Paris, France</div>
<div><b style="color:rgba(255,255,255,.6)">LinkedIn</b><a href="{LINKEDIN}" rel="noopener" style="color:var(--gold)">Seyder Partners</a></div>
<div><b style="color:rgba(255,255,255,.6)">Interlocuteur</b>Pierre-Marie Freulon, Managing Partner</div>
</div>
<p style="margin-top:24px">Toutes les informations communiquées sont traitées avec la plus stricte confidentialité. Un accord de non-divulgation (NDA) peut être signé préalablement à tout échange détaillé sur votre projet.</p>
</div></aside>
</div>
<section class="cream" style="padding:56px 0"><div class="wrap"><div class="grid g3" style="margin:0">
<div class="cell"><h3>24 h</h3><p>Délai de réponse</p></div>
<div class="cell"><h3>100 %</h3><p>Confidentialité des échanges</p></div>
<div class="cell"><h3>0 €</h3><p>Première consultation sans engagement</p></div>
</div></div></section>
"""
    return s + footer()


SIM = """<section class="cream" style="padding:clamp(40px,6vw,72px) 0"><div class="wrap">
<div id="sim" class="sim" aria-label="Simulateur LBO">
<div class="in">
<fieldset><legend>Valorisation</legend>
<label for="ebitda">EBITDA normalisé (M€)<input id="ebitda" type="number" step="0.1" value="5"></label>
<label for="em">Multiple d’entrée (x)<input id="em" type="number" step="0.1" value="7"></label>
<label for="fees">Frais de transaction (% VE)<input id="fees" type="number" step="0.1" value="3"></label>
<label for="n">Durée de détention (ans)<input id="n" type="number" step="1" min="1" max="10" value="5"></label>
<label for="xm">Multiple de sortie (x)<input id="xm" type="number" step="0.1" value="7"></label>
</fieldset>
<fieldset><legend>Financement</legend>
<label for="sx">Dette senior (x EBITDA)<input id="sx" type="number" step="0.1" value="3"></label>
<label for="sr">Taux senior (%)<input id="sr" type="number" step="0.1" value="6"></label>
<label for="sy">Amortissement senior (ans)<input id="sy" type="number" step="1" min="1" value="7"></label>
<label for="mx">Mezzanine (x EBITDA)<input id="mx" type="number" step="0.1" value="0.5"></label>
<label for="mr">Taux mezzanine (%)<input id="mr" type="number" step="0.1" value="10"></label>
<label for="sw">Cash sweep (% excédent)<input id="sw" type="number" step="5" min="0" max="100" value="0"></label>
</fieldset>
<fieldset><legend>Exploitation</legend>
<label for="g">Croissance EBITDA (%/an)<input id="g" type="number" step="0.5" value="5"></label>
<label for="da">Amortissements (% EBITDA)<input id="da" type="number" step="1" value="15"></label>
<label for="cx">CAPEX (% EBITDA)<input id="cx" type="number" step="1" value="15"></label>
<label for="bfr">BFR (% de la hausse d’EBITDA)<input id="bfr" type="number" step="5" value="30"></label>
<label for="tax">Impôt sur les sociétés (%)<input id="tax" type="number" step="0.5" value="25"></label>
</fieldset>
</div>
<p id="warn" class="warn" role="status"></p>
<div class="out" aria-live="polite">
<div class="kpi"><span>Valeur d’entreprise d’entrée</span><b id="k-ev">–</b></div>
<div class="kpi"><span>Equity investi</span><b id="k-eq">–</b></div>
<div class="kpi"><span>Multiple (MOIC)</span><b id="k-moic">–</b></div>
<div class="kpi"><span>TRI equity</span><b id="k-irr">–</b></div>
</div>
<div class="more">
<div><h3>Structure du montage</h3><div id="bar" class="bar"></div><div id="leg" class="legend"></div>
<h3 style="margin-top:28px">Création de valeur</h3><div id="vc" class="legend"></div></div>
<div><h3>Flux de trésorerie et dette (M€)</h3><div class="scroll"><table id="tab"></table></div>
<p style="font-size:13px;color:var(--mute);margin-top:14px">Hypothèses : dette senior amortie linéairement, mezzanine remboursée in fine à la sortie, trésorerie excédentaire conservée (ou affectée au remboursement anticipé de la senior selon le cash sweep), pas de dividendes intermédiaires. TRI = MOIC^(1/n) − 1. Estimations indicatives, sans valeur de conseil en investissement.</p></div>
</div>
</div>
</div></section>
"""


def simulator(P):
    r = P["/services/simulateur-lbo/"]
    b = r["html"]
    b = re.sub(r'\s*<a href="https://seyder-partners-simulateur-lbo\.netlify\.app">.*?</a>\s*', "\n", b)
    b = b.replace('<a href="/contact/">Discutons de votre projet →</a>', '<p><a href="/contact/">Discutons de votre projet →</a></p>')
    b = b.replace("En 2025, les taux seniors", "À titre indicatif, les taux seniors")
    items = [("/services/", "Services"), (None, "Simulateur LBO")]
    return page(r, "Simulateur LBO gratuit", "Modélisez la valorisation, la structure de financement, le TRI et le multiple d’une opération de LBO. Les résultats se mettent à jour à chaque modification.", items,
                body=b, scripts=("site.js", "sim.js"), before=SIM)


def services_index(P):
    r = P["/services/"]
    lead, b = first_p(r["html"])
    b = re.sub(r'<h2>Discutons de votre projet\.</h2>.*$', "", b, flags=re.S)
    grid = f'<section class="cream" style="padding:clamp(48px,7vw,88px) 0"><div class="wrap"><div class="grid g3" style="margin:0">' + "".join(
        f'<a class="cell" href="{u}"><h3>{t}</h3><p>{d}</p><span class="lnk">En savoir plus</span></a>' for u, t, d in SERVICES) + "</div></div></section>"
    return page(r, "Nos services", lead, [(None, "Services")], body=b, before=grid)


def generic(P, u, items, h1=None, band=True, fix=None):
    r = P[u]
    lead, b = first_p(r["html"])
    if fix:
        b = fix(b)
    return page(r, h1 or esc(r.get("h1") or strip_suffix(r["title"])), lead, items, body=b, band=band)


def about_fix(b):
    b = b.replace("une banque d’affaires spécialisée en fusions-acquisitions indépendant, dédié aux", "une banque d’affaires indépendante spécialisée en fusions-acquisitions, dédiée aux")
    return re.sub(r'<h2>Discutons de votre projet\.</h2>.*$', "", b, flags=re.S)


def legal_fix(b):
    b = b.replace("Le site <strong>seyder-partners.com</strong> (et son miroir seyderpartners.wordpress.com) est édité par :", "Le site <strong>seyder-partners.com</strong> est édité par :")
    b = re.sub(r"<h2>3\. Hébergement</h2>\s*<p>.*?</p>", "<h2>3. Hébergement</h2>\n<p>Le site est hébergé par :<br/><strong>Hostinger International Ltd.</strong><br/>61 Lordou Vironos Street, 6023 Larnaca, Chypre<br/>Site : <a href=\"https://www.hostinger.fr\">hostinger.fr</a></p>", b, flags=re.S)
    return b


def privacy_fix(b):
    b = b.replace("<strong>Données de navigation :</strong> adresse IP, type de navigateur, pages consultées, date et heure de connexion", "<strong>Données techniques :</strong> adresse IP et type de navigateur, enregistrés dans les journaux techniques du serveur à des fins de sécurité")
    b = b.replace("Les données de navigation sont conservées pendant 13 mois maximum.", "Les journaux techniques du serveur sont conservés au maximum 12 mois.")
    b = re.sub(r"<h2>7\. Transferts hors UE</h2>\s*<p>.*?</p>", "<h2>7. Transferts hors UE</h2>\n<p>Le site est hébergé dans l’Union européenne par Hostinger International Ltd. Aucune donnée collectée via le site n’est transférée hors de l’Union européenne.</p>", b, flags=re.S)
    b = re.sub(r"<h2>9\. Cookies</h2>\s*<p>.*?</p>", "<h2>9. Cookies</h2>\n<p>Le site ne dépose aucun cookie et n’utilise aucun outil de mesure d’audience ni traceur tiers. Le formulaire de contact n’enregistre aucune donnée : il prépare un e-mail dans votre propre messagerie.</p>", b, flags=re.S)
    return b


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
    gzip_types text/css application/javascript application/xml text/plain image/svg+xml application/json;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    # anciennes adresses WordPress
    location = /blog/ { return 301 /actualites/; }
    location = /blog { return 301 /actualites/; }
    if ($arg_p) { return 301 /; }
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


def write(path, content):
    full = os.path.join(OUT, "html", path.strip("/"), "index.html") if path.endswith("/") else os.path.join(OUT, "html", path.lstrip("/"))
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(content)


def main():
    global VER
    src = os.path.join(HERE, "src")
    assets = {n: open(os.path.join(src, n), encoding="utf-8").read() for n in ("site.css", "site.js", "sim.js")}
    VER = hashlib.sha1("".join(assets.values()).encode()).hexdigest()[:8]
    P = load()
    posts = sorted([r for u, r in P.items() if is_post(u)], key=lambda r: (r["published"], r["url"]), reverse=True)
    shutil.rmtree(OUT, ignore_errors=True)
    write("/", home(P, posts))
    write("/actualites/", listing(posts))
    write("/contact/", contact(P))
    write("/services/", services_index(P))
    write("/services/simulateur-lbo/", simulator(P))
    for u, t, _ in SERVICES[:5]:
        write(u, generic(P, u, [("/services/", "Services"), (None, t)], h1=esc(P[u]["h1"])))
    write("/a-propos/", generic(P, "/a-propos/", [(None, "À propos")], h1="Une nouvelle génération de banque d’affaires.", fix=about_fix))
    write("/mentions-legales/", generic(P, "/mentions-legales/", [(None, "Mentions légales")], h1="Mentions légales", band=False, fix=legal_fix))
    write("/politique-confidentialite/", generic(P, "/politique-confidentialite/", [(None, "Politique de confidentialité")], h1="Politique de confidentialité", band=False, fix=privacy_fix))
    for r in posts:
        write(r["url"], article(r, posts))
    for n, c in assets.items():
        write("/assets/" + n, c)
    logo = open(os.path.join(src, "logo.png"), "rb").read()
    for lp in (LOGO, "/assets/logo.png"):
        fp = os.path.join(OUT, "html", lp.lstrip("/"))
        os.makedirs(os.path.dirname(fp), exist_ok=True)
        open(fp, "wb").write(logo)
    from email.utils import format_datetime
    rss = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Seyder Partners</title><link>' + BASE + '/</link><description>Banque d’affaires indépendante à Paris</description><language>fr-FR</language>\n'
    for r in posts:
        dt = datetime.datetime.fromisoformat(r["published"])
        rss += f"<item><title>{esc(strip_suffix(r['title']))}</title><link>{BASE}{r['url']}</link><guid>{BASE}{r['url']}</guid><pubDate>{format_datetime(dt)}</pubDate><description>{esc(html.unescape(r['desc']))}</description></item>\n"
    write("/feed/index.xml", rss + "</channel></rss>\n")
    urls = ["/", "/a-propos/", "/services/"] + [u for u, _, _ in SERVICES] + ["/actualites/", "/contact/", "/mentions-legales/", "/politique-confidentialite/"] + [r["url"] for r in posts]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    for u in urls:
        lm = P[u].get("modified") if u in P and P[u].get("modified") else None
        sm += f"<url><loc>{BASE}{u}</loc>{f'<lastmod>{lm[:10]}</lastmod>' if lm else ''}</url>\n"
    write("/sitemap.xml", sm + "</urlset>\n")
    write("/robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n")
    llms = "# Seyder Partners\n\n> Seyder Partners SAS est une banque d’affaires indépendante à Paris (57 boulevard Pereire, 75017). Conseil en fusions-acquisitions pour dirigeants de PME et ETI : cession, acquisition, LBO/MBO/OBO, levée de fonds, valorisation. Opérations de 5 à 150 M€. Fondateur : Pierre-Marie Freulon.\n\n## Services\n"
    llms += "".join(f"- [{html.unescape(t)}]({BASE}{u})\n" for u, t, _ in SERVICES)
    llms += "\n## Publications\n" + "".join(f"- [{strip_suffix(r['title'])}]({BASE}{r['url']})\n" for r in posts)
    llms += f"\nContact : {EMAIL}\n"
    write("/llms.txt", llms)
    write("/404.html", head("/404.html", "Page introuvable – Seyder Partners", "Page introuvable").replace('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"')
          + phead("", "Page introuvable", "Cette page n’existe pas ou a été déplacée.", [(None, "404")]) + '<section><div class="wrap"><a class="btn p" href="/">Retour à l’accueil</a> <a class="btn g" href="/actualites/" style="margin-left:8px">Nos publications</a></div></section>' + footer())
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
    print("ok", VER, sum(len(f) for _, _, f in os.walk(OUT)), "fichiers")


if __name__ == "__main__":
    main()
