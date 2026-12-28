---
title: Privacy
description: What data Repas Bébé stores and what leaves your server.
---

Repas Bébé is built to keep a family's data at home.

## What is stored

Everything lives in **your** PostgreSQL database: products and barcodes, what Open Food
Facts says about them, stock, children's first names and avatars, menus, schedules, ratings, the note you may add
to a meal that was not served, and the app settings. There is no account, no analytics, no advertising and no tracking. The project has no
server collecting anything.

## What leaves your server

| Request | When | What is sent |
| --- | --- | --- |
| Open Food Facts API | An unknown barcode is scanned; you compare your corrections in **Share my corrections** (each barcode of your products, once) | The barcode |
| Shared corrections | If enabled, at most once a day; or when you ask to download it to compare your corrections | Nothing but the request itself |
| Product photos | When a page shows a photo (by the browser) | The image address |
| GitHub | You click **Suggest a correction** | What you choose to submit |

## On the phone

Each child's **photo and date of birth** are stored on the phone only (the browser's local storage),
never on the server; only the age in months is sent, to pick suitable jars (generating a menu,
replacing a jar, changing the schedule of a week or bringing a meal back), and it is not stored. The installed app also keeps a copy of the pages you opened, for offline use, and
an unfinished inventory.
Uninstalling the app or clearing the site data removes them.

## Security

The app has no authentication: anyone who can reach it can change the data. Keep it on your home
network or behind a proxy with a login. To report a vulnerability, see the
[security policy](https://github.com/Devitek/repas-bebe/security/policy).
