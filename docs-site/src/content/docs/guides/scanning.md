---
title: Scanning jars
description: Add jars to the stock with the camera, packs, unknown products and quick fixes.
---

![Scanning a known jar](../../../assets/shots/en/scan.png)

## Scan a jar

On the **Scanner** tab, **Start the camera** and point it at the barcode. As soon
as a code is read, the picture freezes and the phone vibrates: the jar is added once, never twice.
**Scan the next jar** starts again. You can always type the barcode instead;
its last digit is checked to catch typos. The app reads product barcodes only: EAN-8, EAN-13 and UPC-A.

The camera needs HTTPS (see [Install](/repas-bebe/start/install/)).

## Known jar

The stock goes up by the number of jars of that barcode: 1 for a single jar, 2 for a pack of two…
**Correctly classified?** lets you fix the slot (lunch or dinner) and the category on
the spot; dinner jars are always vegetarian.

## Unknown barcode

The app looks the barcode up on [Open Food Facts](https://world.openfoodfacts.org/) and fills in the
name, brand, photo and number of jars ("2 x 200 g" means a pack of 2). The **recommended age** (« dès 8 mois », from
8 months) is read from Open Food Facts when it is there. The category and the slot are
guessed from the French product name ("canard" means duck, "du soir" means a dinner jar); check them before saving.

- **Jar and pack of the same product.** A jar and its pack usually have barcodes that differ by one
  digit. When the app recognises the other format already in stock, it offers to attach the new barcode
  to it: one product, one stock.
- **Missing data.** Open Food Facts sometimes has no name for a product: copy it from the label. The
  jar size (« 200 g ») is prefilled when Open Food Facts gives it, and can be typed or corrected.
- **Shared corrections.** If you enabled the [shared database](/repas-bebe/shared-data/), its
  corrections are used first.

## Duplicates

If the same product was registered twice (before the jar/pack detection, for instance), the **Stock**
tab shows it under **Likely duplicates**: merge them (barcodes and stock are combined) or answer **Not the
same** and the pair is never suggested again.
