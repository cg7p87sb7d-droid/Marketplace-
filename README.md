# Marketplace de motos

Plateforme de petites annonces de motos entre particuliers, avec modération des annonces et demande de rendez-vous.

## Développement local

1. Installer les dépendances avec `bun run install-all`.
2. Démarrer Docker pour Postgres local.
3. Définir `ADMIN_API_KEY` dans `.env` avec une valeur locale choisie par vous pour protéger le tableau de bord administrateur.
4. Lancer `mistral dev --no-open` et ouvrir l’URL affichée.

Les routes publiques sont sous `/api/v1/listings` et `/api/v1/appointments`. Les routes d’administration sont sous `/api/v1/admin` et attendent l’en-tête `X-Admin-Key`.

## Vérifications

- `bun run check` pour le build et les tests frontend.
- `TELEMETRY_ENABLED=false bash tools/uv.sh run --all-packages --with pytest --with pytest-asyncio pytest apps/api/tests/test_marketplace.py packages/py/db/tests/test_migration_set.py -q` pour les tests API et de migration.
