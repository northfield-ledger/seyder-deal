"""Maillage interne ajouté au rendu : liste des publications, pages de rubrique, liens dans les textes, « À lire aussi ».

Appelé par build.py sur la copie des pages (out/html) : les fichiers de pages/ ne sont pas modifiés.
Un nouvel article posé dans pages/AAAA/MM/JJ/slug/ est pris en compte automatiquement.
"""
import collections, html, json, math, os, re

BASE = "https://seyder-partners.com"
TAG = re.compile(r'<a href="/category/([^/"]+)/" rel="tag">(.*?)</a>')
A = "/2026/03/20/"
# expression cherchée dans les textes -> page cible (première occurrence, 6 liens au plus par article)
TERMS = [
    (r"pactes? Dutreil", A + "pacte-dutreil-transmission-entreprise/"),
    (r"apport-cession", A + "cession-entreprise-fiscalite-plus-value-2026/"),
    (r"garantie d’actif et de passif|\bGAP\b", A + "garantie-actif-passif-gap-guide/"),
    (r"vendor due diligence|\bVDD\b", A + "vendor-due-diligence-vdd/"),
    (r"management packages?", A + "management-package-lbo/"),
    (r"earn-out", A + "clause-earn-out-ma-negociation/"),
    (r"lettre d’intention|\bLOI\b", A + "lettre-intention-loi-ma-modele/"),
    (r"data room", A + "data-room-ma-guide-due-diligence/"),
    (r"due diligence", A + "due-diligence-definition-processus-checklist/"),
    (r"\bOBO\b", A + "obo-owner-buy-out-guide/"),
    (r"\bMBO\b", A + "mbo-management-buyout-guide/"),
    (r"build-up", A + "build-up-consolidation-sectorielle-strategie-ma/"),
    (r"carve-out", A + "carve-out-cession-division-filiale/"),
    (r"mezzanine", A + "financement-mezzanine-ma/"),
    (r"unitranche", A + "financement-acquisition-dette-senior-mezzanine/"),
    (r"pactes? d’actionnaires", A + "pacte-actionnaires-ma-clauses/"),
    (r"\bSPA\b", A + "spa-share-purchase-agreement-clauses/"),
    (r"teaser", A + "teaser-ma-redaction-contenu-bonnes-pratiques/"),
    (r"EBITDA normalisé|normalisation de l’EBITDA|normaliser l’EBITDA", A + "normalisation-ebitda-guide-cedants/"),
    (r"multiples? sectoriels?|multiples d’EBITDA|multiples de valorisation", A + "multiples-valorisation-secteur-france-2026/"),
    (r"méthodes de valorisation|\bDCF\b", A + "methodes-valorisation-entreprise/"),
    (r"private equity", A + "private-equity-france-panorama-tendances/"),
    (r"\bLBO\b", A + "lbo-definition-mecanisme-exemple/"),
    (r"croissance externe", "/services/acquisition-croissance-externe/"),
    (r"levées? de fonds", "/services/levee-de-fonds/"),
    (r"transmission d’entreprise", "/services/transmission-entreprise/"),
    (r"cession d’entreprise|cession d’une entreprise", "/services/cession-entreprise/"),
]
# rubrique -> page de service vers laquelle orienter le lecteur
SERVICE = {
    "cession-transmission": ("/services/cession-entreprise/", "Notre accompagnement en cession d’entreprise"),
    "valorisation": ("/services/cession-entreprise/", "Notre accompagnement en cession d’entreprise"),
    "croissance-externe": ("/services/acquisition-croissance-externe/", "Notre accompagnement en acquisition"),
    "due-diligence": ("/services/acquisition-croissance-externe/", "Notre accompagnement en acquisition"),
    "lbo-private-equity": ("/services/lbo-mbo-obo/", "Notre accompagnement en LBO, MBO et OBO"),
    "financement": ("/services/simulateur-lbo/", "Simuler votre LBO gratuitement"),
    "levee-de-fonds": ("/services/levee-de-fonds/", "Notre accompagnement en levée de fonds"),
}
ORDER = ["cession-transmission", "valorisation", "lbo-private-equity", "croissance-externe", "due-diligence", "financement",
         "levee-de-fonds", "restructuration", "marche", "guides-pratiques", "ma-insights"]


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def save(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)


def autolink(body, self_url, limit=6):
    """Pose les liens dans les paragraphes, jamais dans un titre, un lien existant ou un encadré de contact."""
    used, n = set(re.findall(r'href="([^"]+)"', body)) | {self_url}, 0

    def para(m):
        nonlocal n
        if "<a " in m[0] or "@" in m[0] or "<em>" in m[0]:
            return m[0]
        parts, here = re.split(r"(<[^>]+>)", m[0]), 0
        for rx, url in TERMS:
            if n >= limit or here >= 2:
                break
            if url in used:
                continue
            for i, t in enumerate(parts):
                if t.startswith("<"):
                    continue
                k = re.search(rx, t, re.I)
                if k:
                    parts[i:i + 1] = [t[:k.start()], f'<a href="{url}">', "\0" + k[0], "</a>", t[k.end():]]
                    # le texte du lien ne doit pas être relié une seconde fois
                    parts[i + 2] = "<\0" + k[0] + ">"
                    used.add(url); n += 1; here += 1
                    break
        return re.sub(r"<\0(.*?)>", r"\1", "".join(parts))
    return re.sub(r"(?s)<p\b[^>]*>.*?</p>|<li\b[^>]*>.*?</li>", para, body)


def closeness(arts):
    """Proximité des textes deux à deux (cosinus tf-idf), le titre comptant triple."""
    vec = []
    for a in arts:
        body = re.search(r'(?s)<div class="entry-content.*?is-style-wide"/>', a["html"])[0]
        txt = html.unescape(re.sub(r"<[^>]+>", " ", body + (" " + a["title"]) * 3)).lower()
        vec.append(collections.Counter(re.findall(r"[a-zà-ÿ]{4,}|lbo|mbo|obo|spa|gap|esg|arr", txt)))
    df = collections.Counter(w for v in vec for w in v)
    out = []
    for v in vec:
        t = {w: (1 + math.log(c)) * math.log(len(vec) / df[w]) for w, c in v.items()}
        n = math.sqrt(sum(x * x for x in t.values())) or 1
        out.append({w: x / n for w, x in t.items()})
    return lambda i, j: sum(x * out[j].get(w, 0) for w, x in out[i].items())


def items(arts):
    return '<ul class="sp-list">' + "".join(
        f'<li><a href="{a["url"]}">{a["title"]}</a><span>{a["desc"]}</span></li>' for a in arts) + "</ul>"


def ld(url, name, desc, arts, crumbs):
    g = [{"@type": "CollectionPage", "@id": BASE + url, "url": BASE + url, "name": name, "description": desc, "inLanguage": "fr-FR",
          "isPartOf": {"@id": BASE + "/#website"}, "publisher": {"@id": BASE + "/#organization"},
          "mainEntity": {"@type": "ItemList", "itemListElement": [
              {"@type": "ListItem", "position": i, "url": BASE + a["url"], "name": html.unescape(a["title"])} for i, a in enumerate(arts, 1)]}},
         {"@type": "BreadcrumbList", "itemListElement": [
             {"@type": "ListItem", "position": i, "name": n, "item": BASE + u} for i, (n, u) in enumerate(crumbs, 1)]}]
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False) + "</script>"


def apply(root):
    arts = []
    for dp, _, fs in os.walk(root):
        rel = "/" + os.path.relpath(dp, root).replace(os.sep, "/") + "/"
        if "index.html" in fs and re.match(r"^/\d{4}/\d{2}/\d{2}/", rel):
            p = os.path.join(dp, "index.html"); h = read(p)
            arts.append({"url": rel, "path": p, "html": h, "cats": TAG.findall(h),
                         "title": re.search(r'(?s)<h1[^>]*wp-block-post-title[^>]*>(.*?)</h1>', h)[1],
                         "desc": re.search(r'<meta content="([^"]*)" name="description"', h)[1]})
    arts.sort(key=lambda a: a["url"])
    bycat, names = collections.OrderedDict(), {}
    for a in arts:
        for s, n in a["cats"]:
            bycat.setdefault(s, []).append(a); names[s] = n
    slugs = sorted(bycat, key=lambda s: ORDER.index(s) if s in ORDER else 99)
    rank = {s: i for i, s in enumerate(slugs)}
    inbound = collections.Counter()
    near = closeness(arts)
    for i, a in enumerate(arts):
        cats = sorted((s for s, _ in a["cats"]), key=rank.get)
        # sujets les plus proches d'abord ; un article déjà beaucoup cité laisse un peu la place aux autres
        rel = [arts[j] for j in sorted((j for j in range(len(arts)) if j != i),
                                       key=lambda j: (-near(i, j) * 0.88 ** inbound[arts[j]["url"]], arts[j]["url"]))[:4]]
        for b in rel:
            inbound[b["url"]] += 1
        svc = ("/services/transmission-entreprise/", "Notre accompagnement en transmission") if re.search("transmission|dutreil|obo-", a["url"]) else next((SERVICE[s] for s in cats if s in SERVICE), ("/services/", "Découvrir nos services"))
        block = ('<aside class="sp-related"><h2>À lire aussi</h2>' + items(rel).replace("<span>", "<span hidden>")
                 + f'<p><a href="{svc[0]}">{svc[1]} →</a></p></aside>')
        h = a["html"]
        i = h.index("<main"); i = h.index('<div class="entry-content', i); j = h.index('<hr class="wp-block-separator has-alpha-channel-opacity is-style-wide"/>', i)
        k = h.index("</div>", h.index("prenez contact</a>", j))
        a["out"] = h[:i] + autolink(h[i:j], a["url"]) + h[j:k] + re.sub(r"<span hidden>.*?</span>", "", block) + h[k:]
    for a in arts:
        save(a["path"], a["out"])
    # page Actualités : liste complète par rubrique (un article n'y figure qu'une fois)
    lp = os.path.join(root, "actualites", "index.html"); shell = read(lp)
    seen, out = set(), '<nav class="sp-cats" aria-label="Rubriques">' + "".join(
        f'<a href="/category/{s}/">{names[s]}</a>' for s in slugs) + "</nav>"
    for s in slugs:
        new = [a for a in bycat[s] if a["url"] not in seen]
        if new:
            seen |= {a["url"] for a in new}
            out += f'<h2 class="wp-block-heading">{names[s]}</h2>' + items(new)
    rest = [a for a in arts if a["url"] not in seen]
    if rest:
        out += '<h2 class="wp-block-heading">Autres publications</h2>' + items(rest)
    desc = html.unescape(re.search(r'<meta content="([^"]*)" name="description"', shell)[1])
    home, act = ("Accueil", "/"), ("Actualités", "/actualites/")
    save(lp, shell.replace("<!--sp:articles-->", out).replace("</head>", ld("/actualites/", "Actualités et guides M&A", desc, arts, [home, act]) + "</head>", 1))
    # pages de rubrique, aux mêmes adresses que sous WordPress
    for s in slugs:
        n, url, c = names[s], f"/category/{s}/", len(bycat[s])
        plain = html.unescape(n)
        d = f"{plain} : {c} articles et guides de Seyder Partners pour les dirigeants de PME et ETI."
        h = shell.replace("/actualites/", url)
        h = re.sub(r"(?s)<title>.*?</title>", lambda m: f"<title>{n} : articles et guides – Seyder Partners</title>", h, count=1)
        h = re.sub(r'<meta content="[^"]*" (name="description"|property="og:description")', lambda m: f'<meta content="{html.escape(d)}" {m[1]}', h)
        h = re.sub(r'<meta content="[^"]*" property="og:title"', lambda m: f'<meta content="{n}" property="og:title"', h)
        h = re.sub(r"(?s)(<h1 class=\"wp-block-heading\"[^>]*>).*?</h1>\s*<p.*?</p>", lambda m: f"{m[1]}{n}</h1>", h, count=1)
        svc = SERVICE.get(s, ("/services/", "Découvrir nos services"))
        body = items(bycat[s]) + f'<p class="sp-more"><a href="{svc[0]}">{svc[1]} →</a><br/><a href="/actualites/">Toutes les publications →</a></p>'
        h = h.replace("<!--sp:articles-->", body)
        # le pied de page garde son lien vers la liste complète
        f = h.rindex("<footer"); h = h[:f] + h[f:].replace(url, "/actualites/")
        save(os.path.join(root, "category", s, "index.html"), h.replace("</head>", ld(url, plain, d, bycat[s], [home, act, (plain, url)]) + "</head>", 1))
    print("maillage :", len(arts), "articles,", len(slugs), "rubriques")
