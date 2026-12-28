import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { serverI18n } from './i18n-server'
import { checkInventory, computeInventory, correctStocks } from './inventory-store'
import type { InventoryInput } from './inventory-store'

// Récapitulatif avant d'appliquer (aucune écriture).
export const previewInventory = createServerFn({ method: 'POST' })
  .validator((data: InventoryInput) => data)
  .handler(({ data }) => computeInventory(db, checkInventory(serverI18n(), data)))

// Applique les corrections de stock en une transaction.
export const applyInventory = createServerFn({ method: 'POST' })
  .validator((data: InventoryInput) => data)
  .handler(({ data }) => correctStocks(checkInventory(serverI18n(), data)))
