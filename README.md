# Devoirs
FictifNuage2026!Demo
[Ouvrir le portail](https://mpi-informatique.github.io/devoirs/) · [Préparer un devoir](https://mpi-informatique.github.io/devoirs/?preparer)

Portail Astro statique. PDF.js affiche le scan et le corrigé côte à côte, ou dans deux onglets sur téléphone. Cliquer sur une zone ou choisir son libellé dans « Aller au repère » ouvre le passage correspondant dans l’autre document. Une copie fictive permet de tester ce parcours sans compte.

## Préparer et distribuer une copie

1. Dans le dépôt privé, compiler le corrigé individuel avec la procédure habituelle. Utiliser le scan individuel préparé et le fichier `<eleve>-cor.pdf` de `build/corrections/…`. Vérifier que les deux documents concernent le même élève.
2. Dans « Espace enseignant », donner un titre et ouvrir le scan, la copie corrigée individuelle, l’énoncé et le corrigé du devoir. Pour chaque question ou commentaire, saisir son libellé et choisir « Tracer un lien ». Choisir l’onglet **Énoncé**, **Corrigé** ou **Copie**. Encadrer le passage **dans ce document**, puis **sur le scan**. La navigation de page et le zoom sont disponibles pendant la saisie. Créer un repère supplémentaire pour un autre passage.
3. Choisir un mot de passe individuel, idéalement une phrase aléatoire, et exporter le fichier `.devoir`. Il contient les quatre PDF et leurs repères, chiffrés ensemble dans le navigateur (AES-256-GCM, clé dérivée avec PBKDF2-SHA-256, 600 000 itérations, sel et nonce aléatoires). Conserver le fichier et le mot de passe côté enseignant. Fermer la page efface le travail en mémoire.
4. Déposer le fichier chiffré sur Nuage et partager **le fichier** en lecture seule. Le dossier peut rester privé. Créer un lien élève depuis ce partage dans l’espace enseignant. Envoyer ce lien et communiquer séparément le mot de passe de la copie.
5. L’élève ouvre son lien et saisit le mot de passe. Le navigateur récupère le devoir et le déchiffre en mémoire. Pour cette ouverture directe, le relais doit pouvoir télécharger le conteneur chiffré depuis le lien Nuage. Un partage qui exige en plus une connexion Nuage ou un mot de passe de partage utilise le parcours manuel. Si la lecture directe échoue, le portail affiche le lien Nuage et un sélecteur de fichier local. L’élève n’envoie aucun fichier au serveur.

## Relais Nuage et GitHub Pages

Le navigateur tente une lecture directe du partage si aucun relais n’est configuré. Les règles de partage entre domaines de l’instance Nuage peuvent la bloquer. Le [relais](relay/worker.js) effectue le téléchargement côté serveur, accepte uniquement les liens de partage HTTPS Nuage et vérifie la signature du format de fichier. Le déchiffrement s’effectue sur l’appareil de l’élève.

Pour activer le relais en production, publier le Worker avec `wrangler deploy --config relay/wrangler.jsonc` dans le compte Cloudflare de l’établissement ou de l’enseignant. Renseigner son URL HTTPS dans la variable GitHub Actions `PUBLIC_NUAGE_RELAY` puis relancer la publication Pages. Tester avec un **partage de fichier chiffré fictif** depuis la véritable instance Nuage. Le relais local est inclus dans `npm run local`.

## Essai privé sur la machine de l’enseignant

Après `npm run build`, lancer `DEVOIR_LOCAL=/chemin/prive/copie.devoir npm run local` dans le shell Nix puis ouvrir [la copie locale](http://127.0.0.1:4392/devoirs/#local). Le serveur écoute uniquement sur la boucle locale et sert ce fichier chiffré à la demande. L’onglet **Copie** contient la correction individuelle, **Énoncé** et **Corrigé** les documents communs. Le scan reste à gauche sur ordinateur. Sur téléphone, les boutons **Scan** et **Documents** changent de panneau.

Les documents de travail restent dans le navigateur. GitHub Pages sert les ressources de l’application et la copie fictive. L’adresse du partage figure dans le fragment du lien élève. Les repères sont des rectangles relatifs aux pages affichées, figés avec les octets des PDF. Pour modifier un document, préparer une nouvelle version du devoir. Le lecteur présente les statistiques déjà imprimées dans le corrigé. L’historique entre devoirs reste une évolution ultérieure.

## Développement

Depuis la racine du dépôt, lancer `nix develop`, puis `npm ci` et `npm run dev`. La flake reprend les paquets de l’environnement MPI au même verrouillage que le site exercices. Pour vérifier la version distribuée, lancer `npm run build`, puis `npm run preview` et ouvrir le chemin `/devoirs/`.

Le workflow GitHub Actions publie la branche main sur GitHub Pages. Seuls les PDF fictifs de public/demo sont suivis. Les fichiers élèves et leurs mots de passe doivent rester en dehors du dépôt.

Le moteur de rendu partagé est maintenu dans [exercices/shared](https://github.com/mpi-informatique/exercices/blob/main/shared/src/pdf-canvas.ts). La préparation utilise le checkout voisin pour développer conjointement les deux sites ou la révision fixée dans [scripts/assets.js](scripts/assets.js) pour compiler ce dépôt seul.

## Dossier annuel Nuage sans espace enseignant

Créer un dossier privé par élève et un sous-dossier par devoir (son nom apparaît dans la barre du portail). Déposer dans chacun `scan.pdf`, `copie.pdf`, `enonce.pdf` et `corrige.pdf`. Un tableau facultatif `reperes.json` contient les liens au format du manifeste. Partager le dossier annuel en lecture seule, avec un mot de passe individuel. Ajouter au lien du portail `#dossier=` suivi de l’URL de partage Nuage. Le relais doit être activé. Il envoie le mot de passe du partage à l’instance via WebDAV HTTPS pour chaque lecture. Le navigateur le garde en mémoire jusqu’au rechargement. Réserver ce formulaire au mot de passe du partage élève. Le mode historique de préparation reste disponible sous `?preparer`.

Dans un dossier annuel, **Numériser** ouvre la prise de vues multipage sur les téléphones compatibles. Le portail réduit les photos puis dépose un PDF distinct nommé `depot-<identifiant>.pdf` dans le devoir sélectionné. Pour recevoir les scans, autoriser la création de fichiers sur le partage individuel (permissions personnalisées). Conserver les droits de lecture pour les documents du devoir. Un dossier de devoir peut recevoir une copie avant publication de son corrigé.
