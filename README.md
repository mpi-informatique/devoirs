# Devoirs

[Ouvrir le portail](https://mpi-informatique.github.io/devoirs/) · [Préparer un devoir](https://mpi-informatique.github.io/devoirs/?preparer)

Portail Astro statique. PDF.js affiche le scan et le corrigé côte à côte, ou dans deux onglets sur téléphone. Cliquer sur une zone ou choisir son libellé dans « Aller au repère » ouvre le passage correspondant dans l’autre document. Une copie fictive permet de tester ce parcours sans compte.

## Préparer et distribuer une copie

1. Dans le dépôt privé, compiler le corrigé individuel avec la procédure habituelle. Utiliser le scan individuel préparé et le fichier `<eleve>-cor.pdf` de `build/corrections/…`. Vérifier que les deux documents concernent le même élève.
2. Dans « Espace enseignant », donner un titre et ouvrir les deux PDF. Pour chaque question ou commentaire, saisir son libellé et choisir « Tracer un lien ». Encadrer le passage **dans le corrigé**, puis **sur le scan**. La navigation de page et le zoom sont disponibles pendant la saisie. Créer un repère supplémentaire pour un autre passage.
3. Choisir un mot de passe individuel, idéalement une phrase aléatoire, et exporter le fichier `.devoir`. Il contient les deux PDF et leurs repères, chiffrés ensemble dans le navigateur (AES-256-GCM, clé dérivée avec PBKDF2-SHA-256, 600 000 itérations, sel et nonce aléatoires). Conserver le fichier et le mot de passe côté enseignant. Fermer la page efface le travail en mémoire.
4. Déposer le fichier exporté dans un partage individuel Nuage en lecture seule. Dans « Espace enseignant », « Créer un lien élève » permet d’associer le portail à l’adresse de ce partage. Transmettre le lien à l’élève et communiquer le mot de passe séparément.
5. L’élève suit le lien, télécharge son fichier sur Nuage, le sélectionne sur le portail et saisit le mot de passe de la copie. Si le partage Nuage a aussi un mot de passe, Nuage le demande lors du téléchargement. Ce parcours utilise le téléchargement ordinaire de Nuage et fonctionne indépendamment des autorisations de lecture entre domaines. Un fichier reçu par l’ENT ou déjà enregistré sur le téléphone s’ouvre de la même façon.

Les documents de travail restent dans le navigateur. GitHub Pages sert les ressources de l’application et la copie fictive. L’adresse du partage figure dans le fragment du lien élève. Les repères sont des rectangles relatifs aux pages affichées, figés avec les octets des deux PDF. Pour modifier un document, préparer une nouvelle version du devoir. Le lecteur présente les statistiques déjà imprimées dans le corrigé. L’historique entre devoirs reste une évolution ultérieure.

## Développement

Depuis la racine du dépôt, lancer `nix develop`, puis `npm ci` et `npm run dev`. La flake reprend les paquets de l’environnement MPI au même verrouillage que le site exercices. Pour vérifier la version distribuée, lancer `npm run build`, puis `npm run preview` et ouvrir le chemin `/devoirs/`.

Le workflow GitHub Actions publie la branche main sur GitHub Pages. Seuls les deux PDF fictifs de public/demo sont suivis. Les fichiers élèves et leurs mots de passe doivent rester en dehors du dépôt.
