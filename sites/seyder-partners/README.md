# seyder-partners.com

Copie statique fidèle de l'ancien site WordPress.com (même design, mêmes textes, mêmes adresses, mêmes balises SEO),
servie par nginx sur le VPS comme seyder-finance.com. Sans cookies ni statistiques.

- `pages/…/index.html` : les pages du site, à éditer directement (rendu WordPress d'origine).
- `src/` : polices EB Garamond, styles et script ajoutés (menu mobile, formulaire de contact par e-mail, simulateur LBO).
- `import_wordpress.py` : import unique depuis l'export de l'ancien site (déjà fait, ne pas relancer sans raison : il écraserait les retouches).
- `build.py` : génère `out/html` (+ sitemap, robots.txt, flux RSS, page 404, nginx.conf) puis `site.tgz`.
- `seo.py` : appelé par `build.py` ; génère la liste `/actualites/`, les pages `/category/…/`, les liens dans les textes et les blocs « À lire aussi ». Un nouvel article est pris en compte automatiquement.

## Mettre à jour

1. Modifier une page dans `pages/`.
2. `python3 build.py`
3. Commit et push sur `main` (avec `site.tgz`). Le conteneur vérifie le dépôt toutes les 5 minutes et se met à jour seul.

## Installation sur le VPS (une seule fois)

Créer un projet Docker avec `docker-compose.yml` (même réseau Traefik que seyder-finance), puis pointer le DNS chez OVH :
`seyder-partners.com` A → 187.127.227.49 et `www` CNAME → seyder-partners.com. Ne pas toucher aux MX (mail OVH).
