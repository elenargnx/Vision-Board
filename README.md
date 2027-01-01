# La Renaissance Douce — 2027

Application personnelle responsive pour suivre ses habitudes, projets, économies, lectures et envies créatives.

## Lancer l’application

```sh
npm install
npm run dev
```

Sans configuration Supabase, l’application fonctionne en aperçu local et conserve les données dans le navigateur (`localStorage`).

## Connecter Supabase

1. Créer un projet Supabase et copier `.env.example` vers `.env.local`.
2. Renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` avec l’URL du projet et sa clé publique anon.
3. Appliquer `supabase/migrations/20270101000000_initial_schema.sql` dans le SQL Editor du projet.
4. Activer l’authentification par e-mail et mot de passe dans Supabase Auth.
5. Redémarrer Vite. L’inscription et la connexion apparaissent dès que les deux variables sont définies.

La migration crée les tables utilisées par l’application, active leur protection RLS par utilisateur et configure le bucket privé `vision-board`. Les téléversements sont limités aux images autorisées (8 Mo maximum), rangés dans un dossier par utilisateur et affichés au moyen d’URL signées temporaires.

## Production

```sh
npm run build
npm run preview
```
