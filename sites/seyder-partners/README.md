# seyder-partners.com

Site statique (HTML/CSS/JS, sans cookies ni traceurs), servi par nginx sur le VPS, comme seyder-finance.com.

- `content/*.json` : le texte de chaque page (repris de l'ancien site WordPress.com le 15/12/2026 via `import_wordpress.py`).
- `src/` : styles, script du site, simulateur LBO.
- `build.py` : génère `out/html` puis `site.tgz`.

## Mettre à jour

1. Modifier `content/…json` ou `src/…`.
2. `python3 build.py`
3. Commit et push sur `main` (avec `site.tgz`). Le conteneur vérifie le dépôt toutes les 5 minutes et se met à jour seul.

## Installation sur le VPS (une seule fois)

Créer un projet Docker avec `docker-compose.yml` (même réseau Traefik que seyder-finance), puis pointer le DNS chez OVH :
`seyder-partners.com` A → 187.127.227.49 et `www` CNAME → seyder-partners.com. Ne pas toucher aux MX (mail OVH).
