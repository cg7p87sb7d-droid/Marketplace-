# Marketplace de motos

Plateforme de petites annonces de motos entre particuliers, avec modération des annonces et demande de rendez-vous.

## Version gratuite Supabase + Netlify

Cette version utilise Supabase pour la base Postgres et l’authentification, et Netlify pour l’hébergement du frontend statique. Elle ne nécessite ni FastAPI ni Postgres local.

1. Créez un projet Supabase gratuit.
2. Exécutez `supabase/schema.sql` dans l’éditeur SQL de Supabase.
3. Créez un utilisateur administrateur dans Supabase Auth, puis donnez-lui le rôle `admin` dans `app_metadata` :
   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   where email = 'votre-email@example.com';
   ```
   Remplacez l’e-mail par celui de votre compte administrateur.
4. Connectez le dépôt GitHub à Netlify. Le fichier `netlify.toml` configure le build du frontend dans `supabase-web`.
5. Ajoutez dans Netlify les variables d’environnement `SUPABASE_URL` et `SUPABASE_ANON_KEY`. Ce sont les clés publishables Supabase ; n’utilisez jamais la clé `service_role` dans le frontend.
6. Déployez le site et ouvrez l’URL Netlify. Connectez-vous avec l’e-mail et le mot de passe du compte administrateur.

## Images des annonces

Les images sont stockées en base64 dans Postgres, avec une limite de 1 Mo par image.

- Pour un nouveau projet, `supabase/schema.sql` inclut déjà les colonnes `image_data` et `image_name`.
- Pour un projet existant, exécutez `supabase/images_migration.sql` dans l’éditeur SQL de Supabase.

Le formulaire **Vendre** permet d’ajouter une image optionnelle. Les photos apparaissent dans **Annonces** après publication et dans l’administration.

## Suivi des commissions

Les rendez-vous disposent de champs `commission_rate`, `commission_amount` et `commission_status`.

- Pour un nouveau projet, `supabase/schema.sql` les inclut.
- Pour un projet existant, exécutez `supabase/commissions_migration.sql` dans l’éditeur SQL de Supabase.

Dans **Administration → Rendez-vous et contacts**, l’admin peut saisir le taux et le montant, puis marquer la commission comme facturée ou payée. Cette étape ne collecte aucun paiement ; l’encaissement Mobile Money nécessitera une intégration providers ultérieure.

## Pages légales

Les pages `terms.html`, `privacy.html` et `tax.html` sont des modèles à personnaliser et à faire valider au Bénin. Elles sont liées dans le pied de page du site.

Pour générer localement `supabase-web/config.js` :
```bash
SUPABASE_URL='https://votre-projet.supabase.co' SUPABASE_ANON_KEY='votre-cle-publishable' node supabase-web/scripts/inject-config.js
```

## Tests de la version gratuite

```bash
node --test supabase-web/tests/*.test.js
node --check supabase-web/app.js
node --check supabase-web/api.js
```

## Version Studio avec FastAPI et Postgres

1. Installer les dépendances avec `bun run install-all`.
2. Démarrer Docker pour Postgres local.
3. Définir `ADMIN_API_KEY` dans `.env` avec une valeur locale choisie par vous pour protéger le tableau de bord administrateur.
4. Lancer `mistral dev --no-open` et ouvrir l’URL affichée.

Les routes publiques sont sous `/api/v1/listings` et `/api/v1/appointments`. Les routes d’administration sont sous `/api/v1/admin` et attendent l’en-tête `X-Admin-Key`.

## Vérifications de la version Studio

- `bun run check` pour le build et les tests frontend.
- `TELEMETRY_ENABLED=false bash tools/uv.sh run --all-packages --with pytest --with pytest-asyncio pytest apps/api/tests/test_marketplace.py packages/py/db/tests/test_migration_set.py -q` pour les tests API et de migration.
