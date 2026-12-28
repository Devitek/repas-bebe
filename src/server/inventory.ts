import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { serverI18n } from './i18n-server'
import { checkInventory, computeInventory, correctStocks } from './inventory-store'
import type { InventoryInput } from './inventory-store'
import { id, isoDate, list, servedInput } from './input'

// Le nombre de pots a son propre message : voir checkInventory
const inventoryInput = (data: InventoryInput): InventoryInput => ({
  counts: list(data?.counts, (c) => ({ productId: id(c?.productId), count: c.count as number })),
  keepIds: list(data.keepIds, id),
  today: isoDate(data.today),
  served: servedInput(data.served),
})

// Récapitulatif avant d'appliquer (aucune écriture).
export const previewInventory = createServerFn({ method: 'POST' })
  .validator(inventoryInput)
  .handler(({ data }) => computeInventory(db, checkInventory(serverI18n(), data)))

// Applique les corrections de stock en une transaction.
export const applyInventory = createServerFn({ method: 'POST' })
  .validator(inventoryInput)
  .handler(({ data }) => correctStocks(checkInventory(serverI18n(), data)))
