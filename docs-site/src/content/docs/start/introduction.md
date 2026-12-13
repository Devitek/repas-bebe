---
title: Introduction
description: What Repas Bébé does, for whom, and how it works.
---

Repas Bébé is a small web app you host yourself to manage **baby food jars**: what is in the
cupboard, and what the baby eats this week, at lunch and at dinner. It was built for one family and
released as open source so that others can run it too.

## What it does

- **Stock by scanning.** Scan the barcode of a jar or a pack with the phone camera; the stock goes up
  by the right number of jars. A jar and its pack (two different barcodes) are recognised as the same
  product, with a single stock.
- **A weekly menu.** One jar for lunch and one for dinner, Monday to Sunday, generated from the real
  stock: about three meats (varied), two fishes and two vegetarian lunches, never the same kind or two
  similar dishes two days in a row. Evening jars (always vegetarian) are kept for dinner.
- **Adjust by hand.** Replace any jar in one tap, see why a jar fits less well, rate what the baby
  liked, prepare next week in advance.
- **Keep the stock right.** Validate the menu to take its jars out of the stock, or run a full
  [inventory](/repas-bebe/guides/inventory/) to compare the app with the cupboard.

## How it works

The app is a [TanStack Start](https://tanstack.com/start) server (React) with a
[PostgreSQL](https://www.postgresql.org/) database, shipped as one Docker image. Product names,
brands and photos come from [Open Food Facts](https://world.openfoodfacts.org/), the open food
products database. Optionally, a [shared corrections database](/repas-bebe/shared-data/) fixes what
Open Food Facts gets wrong for baby food.

There is **no account and no authentication**: run it on your home network, or put it behind your own
reverse proxy and login. See [Install](/repas-bebe/start/install/).

## Language

The interface is available in English and French: it follows the browser's language, and can be
changed in the app (Settings → Language). This documentation is available in English and French.
Translating the app into another language is a welcome
[contribution](https://github.com/Devitek/repas-bebe/blob/main/CONTRIBUTING.md#translations).
