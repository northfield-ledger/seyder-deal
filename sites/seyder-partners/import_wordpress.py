#!/usr/bin/env python3
"""Import unique : transforme l'export HTML de l'ancien site WordPress.com en pages statiques (pages/…/index.html).

Garde le rendu WordPress à l'identique (balisage et styles en ligne des blocs) et retire seulement
ce qui ne fonctionne qu'hébergé chez WordPress.com : scripts, statistiques, barre d'action, partage,
« J'aime », commentaires. Les polices sont servies depuis /assets/fonts/.

Usage : python3 import_wordpress.py export.json
"""
import json, os, re, sys
from bs4 import BeautifulSoup, Comment

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "pages")
SITE = "https://seyder-partners.com"

DROP_LINK_REL = {"dns-prefetch", "EditURI", "shortlink", "search", "modulepreload", "preconnect", "pingback", "https://api.w.org/", "profile"}
DROP_META = {"generator", "msapplication-TileImage", "twitter:text:title", "bilmur:data"}


def clean(url, h):
    s = BeautifulSoup(h, "html.parser")
    head = s.head
    # scripts : on ne garde que les données structurées
    for t in s.find_all("script"):
        if t.get("type") != "application/ld+json":
            t.decompose()
    for t in s.find_all(["noscript", "iframe"]):
        t.decompose()
    for c in s.find_all(string=lambda x: isinstance(x, Comment)):
        c.extract()
    # feuilles de style externes WordPress.com (remplacées par /assets/wp.css)
    for t in s.find_all("link"):
        rel = " ".join(t.get("rel", []))
        href = t.get("href", "")
        if rel == "stylesheet" or rel in DROP_LINK_REL or "oembed" in t.get("type", "") or "Flux des commentaires" in t.get("title", "") or href.endswith("/feed/") and href != SITE + "/feed/":
            t.decompose()
    for t in s.find_all("meta"):
        k = t.get("name") or t.get("property") or t.get("id")
        if k in DROP_META or k == "bilmur" or (k == "article:publisher" and "WordPresscom" in t.get("content", "")):
            t.decompose()
    # icônes : un seul fichier
    for t in s.find_all("link", rel=["icon", "apple-touch-icon"]):
        t["href"] = re.sub(r"\?.*$", "", t["href"])
        t.attrs.pop("sizes", None)
    for t in s.find_all(["img"]):
        if "pixel.wp.com" in t.get("src", "") or "stats.wp.com" in t.get("src", ""):
            t.decompose()
    for t in s.find_all("img", src=True):
        if "/wp-content/uploads/" in t["src"]:
            t["src"] = re.sub(r"\?.*$", "", t["src"])
            t.attrs.pop("srcset", None)
    # éléments propres à WordPress.com
    for sel in ["#actionbar", "#follow-bubble", "#jp-post-flair", ".sharedaddy", "[id^=like-post-wrapper]", ".jetpack-likes-widget-wrapper",
                ".wp-block-comments", "#comments", "#respond", ".comment-respond", "#jp-relatedposts", "#wpcom-reblog", "#marketingbar", ".wp-block-jetpack-subscriptions"]:
        for t in s.select(sel):
            t.decompose()
    # polices auto-hébergées
    for st in s.find_all("style"):
        if st.string and "fonts.wp.com" in st.string:
            st.string = re.sub(r"https://fonts\.wp\.com/s/ebgaramond/v27/", "/assets/fonts/", st.string)
        if st.string and "s0.wp.com" in st.string:
            # polices du thème jamais utilisées par le site (tout est en EB Garamond)
            st.string = re.sub(r"@font-face\{[^}]*s0\.wp\.com[^}]*\}", "", st.string)
    # formulaire de contact Jetpack : on garde le formulaire, sans le message de succès ni les jetons
    for t in s.select("[id^=contact-form-success]"):
        t.decompose()
    for t in s.select("input[name=jetpack_contact_form_jwt], input[name^=contact-form], input[name=action], input[name=_wpnonce]"):
        t.decompose()
    for f in s.select("form[id^=jp-form]"):
        f["id"] = "contact-form"
        for a in ["action", "method", "data-wp-on--submit", "data-wp-interactive", "data-wp-context"]:
            f.attrs.pop(a, None)
    # page À propos : retrait de Victoire Freulon (demande du 15/12/2026)
    for h3 in s.find_all("h3"):
        if h3.get_text(strip=True) == "Victoire Freulon":
            nxt = h3.find_next_siblings()
            for sib in nxt:
                if sib.name in ("h2", "h3"):
                    break
                sib.decompose()
            h3.decompose()
    # simulateur LBO : l'ancien lien Netlify ne répond plus (404), le simulateur est intégré à la page
    for a in s.find_all("a", href=re.compile(r"seyder-partners-simulateur-lbo\.netlify\.app")):
        a["href"] = "#simulateur"
        block = a.find_parent("div", class_=re.compile(r"wp-block-buttons")) or a.find_parent("div") or a
        block.insert_after(BeautifulSoup(open(os.path.join(HERE, "src", "sim.html"), encoding="utf-8").read(), "html.parser"))
        s.body.append(BeautifulSoup('<script src="/assets/sim.js" defer></script>', "html.parser"))
    # liens absolus vers le site -> relatifs à la racine (le site marche sur n'importe quel domaine de test)
    for t in s.find_all(["a", "link"], href=True):
        if t.name == "link" and " ".join(t.get("rel", [])) in ("canonical", "alternate"):
            continue
        t["href"] = re.sub(r"^https?://(www\.)?seyder-partners\.com(?=/|$)", "", t["href"]) or "/"
        if t["href"] == "/contact":
            t["href"] = "/contact/"
    # nos ajouts : styles et script de remplacement
    head.append(BeautifulSoup('<link rel="stylesheet" href="/assets/wp.css">', "html.parser"))
    s.body.append(BeautifulSoup('<script src="/assets/wp.js" defer></script>', "html.parser"))
    out = str(s)
    out = re.sub(r"\n\s*\n+", "\n", out)
    return out


def main():
    d = json.load(open(sys.argv[1]))
    for u, h in d.items():
        p = u.replace(SITE, "") or "/"
        if not p.endswith("/"):
            p += "/"
        dst = os.path.join(OUT, p.strip("/"), "index.html")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        open(dst, "w", encoding="utf-8").write(clean(u, h))
    print(len(d), "pages")


if __name__ == "__main__":
    main()
