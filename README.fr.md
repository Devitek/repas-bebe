<p align="center">
  <img src=".github/assets/logo.svg" alt="" width="116" height="116">
</p>

<h1 align="center">Repas Bébé</h1>

<p align="center">Planificateur de petits pots auto-hébergé : scan, stock et menus variés.</p>

<p align="center">
  <a href="https://github.com/Devitek/repas-bebe/releases/latest"><img src="https://img.shields.io/github/v/release/Devitek/repas-bebe?style=flat-square&label=release&labelColor=141517&color=F0703A" alt="Version"></a>
  <a href="https://github.com/Devitek/repas-bebe/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Devitek/repas-bebe/ci.yml?branch=main&style=flat-square&label=ci&labelColor=141517" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Devitek/repas-bebe?style=flat-square&labelColor=141517&color=F6F5F2" alt="Licence"></a>
</p>

<p align="center">
  <a href="https://devitek.github.io/repas-bebe/fr/">Site</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#utilisation">Utilisation</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="CONTRIBUTING.md">Contribuer</a> ·
  <a href="README.md">English</a>
</p>

Repas Bébé est une petite application web pour les parents qui nourrissent leur bébé avec des petits
pots. Scanne chaque pot avec le téléphone pour garder un stock juste, et reçois un menu pour la
semaine, midi et soir, à partir de ce qu'il y a vraiment dans le placard : viandes, poissons et
végétarien alternent, et deux plats proches ne se suivent jamais. Les données produit viennent
d'[Open Food Facts](https://fr.openfoodfacts.org/). Elle tourne sur ton serveur, sans compte ni
pistage. L'interface et la [documentation](https://devitek.github.io/repas-bebe/fr/) existent en
français et en anglais.

## Installation

Avec Docker Compose : une base PostgreSQL, les migrations, et l'app sur <http://localhost:3000>.

```sh
curl -O https://raw.githubusercontent.com/Devitek/repas-bebe/main/compose.yaml
echo "POSTGRES_PASSWORD=$(openssl rand -hex 16)" > .env
docker compose up -d
```

Sers-la en HTTPS derrière un reverse proxy : les navigateurs n'autorisent la caméra, l'installation
sur téléphone et le mode hors ligne que sur des pages sécurisées. L'app n'a pas de connexion ;
garde-la sur le réseau de la maison ou derrière un proxy qui en ajoute une.

L'installation avec Node.js et ta propre base, l'accès depuis une autre machine, les sondes de santé et
les détails de l'image sont dans le
[guide d'installation](https://devitek.github.io/repas-bebe/fr/start/install/). Avant chaque mise à jour,
[sauvegarde la base](https://devitek.github.io/repas-bebe/fr/start/maintenance/).

## Utilisation

**Scanner** : onglet Scanner, vise un code-barres. Les pots connus rejoignent le stock, les inconnus
sont préremplis depuis Open Food Facts. Un pack compte tous ses pots.

**Planifier** : onglet Menu, « Générer le menu ». Remplace un pot en un geste, puis « Valider » retire
les pots du stock.

**Vérifier** : onglet Stock, « Inventaire » pour scanner tout le placard et corriger les écarts.

**Noter** : dis ce que le bébé a adoré ou pas aimé ; les favoris reviennent plus souvent.

**Plusieurs enfants** : un profil chacun, avec ses menus et ses notes, et un stock commun. La photo
et la date de naissance restent sur le téléphone.

Installe-la sur le téléphone depuis le menu du navigateur (« Installer l'application ») pour l'utiliser
hors ligne.

## Configuration

| Variable | Valeur par défaut | Description |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://repas:repas@localhost:5432/repas_bebe` | Connexion à la base PostgreSQL. |
| `PORT` | `3000` | Port d'écoute du serveur. |
| `ALLOWED_HOSTS` | vide | Noms sous lesquels l'app répond, par exemple `repas.example.com`. Recommandé. |
| `TZ` | `UTC` avec Docker | Fuseau horaire du foyer : il décide quand une semaine commence. |
| `SHARED_CORRECTIONS_URL` | `https://devitek.github.io/repas-bebe/data/corrections.json` | Base partagée, utilisée seulement si elle est activée dans l'app. |

## Base partagée

Open Food Facts se trompe souvent sur les petits pots : un nom manquant, un pack vu comme un seul pot.
Une [base de corrections](https://devitek.github.io/repas-bebe/fr/shared-data/) facultative, tenue par
la communauté, corrige ça. Elle est désactivée par défaut ; tant qu'elle l'est, ton serveur ne la
contacte que si tu demandes à comparer tes propres corrections. Propose une correction depuis une fiche produit (« Proposer une correction ») ou avec
le [formulaire de correction](https://github.com/Devitek/repas-bebe/issues/new?template=correction.yml).

## Documentation

- [Guide d'utilisation et d'installation](https://devitek.github.io/repas-bebe/fr/) (français, anglais)
- [Format du fichier de la base partagée](https://devitek.github.io/repas-bebe/fr/shared-data/format/)
- [Vie privée](https://devitek.github.io/repas-bebe/fr/project/privacy/)
- [Dossier de design](docs/design/design_handoff_repas_bebe/)

## Contribuer

Les contributions sont les bienvenues. Lis d'abord [CONTRIBUTING.md](CONTRIBUTING.md) : une issue par changement, Conventional Commits, CI au vert.

## Licence

Publié sous [licence MIT](LICENSE).

---

<p align="center">
  <a href="https://github.com/Devitek">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/devitek-wordmark-blanc.svg">
      <img src=".github/assets/devitek-wordmark-encre.svg" alt="Devitek" height="22">
    </picture>
  </a>
  <br>
  <sub>Built and maintained by <a href="https://github.com/Devitek">Devitek</a></sub>
</p>
