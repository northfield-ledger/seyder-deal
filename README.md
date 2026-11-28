# Seyder Deal

Place de marché gratuite pour céder ou reprendre une entreprise de moins de 5 M€ dans l'UE. Site : https://seyder-deal.com

## Mettre à jour le site

1. Modifier le code.
2. `scripts/release.sh` (compile et régénère `dist/site.tgz` et `dist/version`).
3. Commit et push sur `main`.

Le serveur vérifie `dist/version` toutes les 5 minutes et se relance seul avec la nouvelle version.
Les secrets (base, jeton admin) restent dans `/docker/seyder-deal/.env` sur le serveur, jamais dans ce dépôt.
