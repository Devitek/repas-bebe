<p align="center">
  <img src=".github/assets/logo.svg" alt="" width="116" height="116">
</p>

<h1 align="center">Repas Bébé</h1>

<p align="center">Self-hosted baby food planner: scan jars, track stock, plan varied menus.</p>

<p align="center">
  <a href="https://github.com/Devitek/repas-bebe/releases/latest"><img src="https://img.shields.io/github/v/release/Devitek/repas-bebe?style=flat-square&label=release&labelColor=141517&color=F0703A" alt="Release"></a>
  <a href="https://github.com/Devitek/repas-bebe/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Devitek/repas-bebe/ci.yml?branch=main&style=flat-square&label=ci&labelColor=141517" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Devitek/repas-bebe?style=flat-square&labelColor=141517&color=F6F5F2" alt="License"></a>
</p>

<p align="center">
  <a href="https://devitek.github.io/repas-bebe/">Website</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="README.fr.md">Français</a>
</p>

Repas Bébé is a small web app for parents who feed their baby from jars. Scan each jar with the
phone camera to keep the stock right, and get a weekly menu, lunch and dinner, built from what is
really in the cupboard: meat, fish and vegetarian alternate, and two similar dishes never follow each
other. Product data comes from [Open Food Facts](https://world.openfoodfacts.org/). It runs on your
own server, with no account and no tracking. The interface and the
[documentation](https://devitek.github.io/repas-bebe/) are in English and French.

## Installation

With Docker Compose: a PostgreSQL database, the migrations, and the app on port 3000.

```sh
curl -O https://raw.githubusercontent.com/Devitek/repas-bebe/main/compose.yaml
echo "POSTGRES_PASSWORD=$(openssl rand -hex 16)" > .env
docker compose up -d
```

Serve it over HTTPS behind a reverse proxy: browsers only allow the camera, the phone installation
and offline mode on secure pages. The app has no login; keep it on your home network or behind a
proxy that adds one.

Running it with Node.js and your own PostgreSQL, the health checks and the image details are in the
[installation guide](https://devitek.github.io/repas-bebe/start/install/).

## Usage

**Scan**: Scanner tab, point the camera at a barcode. Known jars go into the stock; unknown ones are
filled in from Open Food Facts. Packs count all their jars.

**Plan**: Menu tab, « Générer le menu ». Replace any jar in one tap, then « Valider » takes the jars
out of the stock.

**Check**: Stock tab, « Inventaire » to scan the whole cupboard and fix the differences.

**Rate**: tell what the baby loved or disliked; favourites come back more often.

**Several children**: one profile each, with their own menus and ratings, and a shared stock. The
photo and date of birth stay on the phone.

Install it on the phone from the browser menu (« Installer l'application ») to use it offline.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://repas:repas@localhost:5432/repas_bebe` | PostgreSQL connection string. |
| `PORT` | `3000` | Port the server listens on. |
| `SHARED_CORRECTIONS_URL` | `https://devitek.github.io/repas-bebe/data/corrections.json` | Shared corrections, used only when enabled in the app. |

## Shared corrections

Open Food Facts often gets baby food wrong: a missing name, a pack seen as one jar. An optional,
community-maintained [corrections database](https://devitek.github.io/repas-bebe/shared-data/) fixes
that. It is off by default; while it is off, your server never contacts it. Suggest a fix from a
product page (« Proposer une correction ») or with the
[correction form](https://github.com/Devitek/repas-bebe/issues/new?template=correction.yml).

## Documentation

- [User and installation guide](https://devitek.github.io/repas-bebe/) (English, French)
- [Shared corrections file format](https://devitek.github.io/repas-bebe/shared-data/format/)
- [Privacy](https://devitek.github.io/repas-bebe/project/privacy/)
- [Design handoff](docs/design/design_handoff_repas_bebe/) (French)

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first: one issue per change, Conventional Commits, green CI.

## License

Released under the [MIT License](LICENSE).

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
