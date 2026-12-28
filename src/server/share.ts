import { createServerFn } from '@tanstack/react-start'
import { t } from '@lingui/core/macro'
import { db } from '../db'
import { sharedSent } from '../db/schema'
import { serverI18n } from './i18n-server'
import { loadIndex, peekIndex, sharedEnabled } from './shared-store'
import { comparisonState, computeCorrections, markSent, missingCount, restoreSent, startComparison } from './share-store'
import type { SentMark } from './share-store'
import { UserError } from './errors'
import { bool, id, isoInstant, list, optional, text } from './input'

const markInput = (m: { productId: number; fingerprint: string }) => ({ productId: id(m?.productId), fingerprint: text(m.fingerprint, 64) })

// ---------- « Partager mes corrections » (Réglages) ----------

/** État de la page : base partagée, comparaison en cours, fiches OFF manquantes. */
export const getShareStatus = createServerFn().handler(async () => {
  const peek = peekIndex()
  return {
    enabled: await sharedEnabled(),
    sharedAt: peek?.at ?? null,
    comparison: comparisonState(),
    missing: await missingCount(),
  }
})

/**
 * Lance la comparaison. Base partagée désactivée : rien n'est téléchargé sans
 * `download: true` (accord explicite) ; le réglage reste désactivé.
 */
export const startShareComparison = createServerFn({ method: 'POST' })
  .validator((data: { download?: boolean }) => ({ download: optional(data?.download, bool) }))
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    if (!(await sharedEnabled()) && !data.download && !peekIndex()) return { needsConsent: true as const }
    if (!(await loadIndex({ force: true }))) throw new UserError(t(i18n)`La base partagée n'a pas pu être téléchargée, réessaie dans un instant.`)
    await startComparison()
    return { needsConsent: false as const, comparison: comparisonState() }
  })

/** Corrections du foyer, groupées (null tant que la comparaison n'est pas finie). */
export const listShareCorrections = createServerFn().handler(async () => {
  const peek = peekIndex()
  if (!peek) return { ready: false as const, reason: 'shared' as const }
  // Comparaison en cours, ou jamais lancée alors que des fiches manquent
  const comparison = comparisonState()
  if (comparison.status === 'running' || (comparison.status === 'idle' && (await missingCount()) > 0)) {
    return { ready: false as const, reason: 'off' as const }
  }
  const { items, skipped } = await computeCorrections(peek.index)
  return {
    ready: true as const,
    sharedAt: peek.at,
    items: items.filter((c) => c.group !== 'identical'),
    identical: items.filter((c) => c.group === 'identical').length,
    // Produits mis de côté : Open Food Facts n'a pas répondu pour eux
    skipped,
  }
})

/**
 * Marque un lot comme partagé (dès l'ouverture de GitHub). Renvoie l'état
 * précédent, pour « Je ne l'ai pas envoyé ».
 */
export const markShared = createServerFn({ method: 'POST' })
  .validator((data: { items: { productId: number; fingerprint: string }[] }) => ({ items: list(data?.items, markInput) }))
  .handler(async ({ data }) => {
    const before = await db.select().from(sharedSent)
    const ids = new Set(data.items.map((i) => i.productId))
    const previous = before
      .filter((r) => ids.has(r.productId))
      .map((r) => ({ productId: r.productId, fingerprint: r.fingerprint, sentAt: r.sentAt.toISOString() }))
    await markSent(data.items)
    return { previous }
  })

/** « Je ne l'ai pas envoyé » : rétablit l'état d'avant l'envoi. */
export const undoShared = createServerFn({ method: 'POST' })
  .validator((data: { productIds: number[]; previous: SentMark[] }) => ({
    productIds: list(data?.productIds, id),
    previous: list(data.previous, (p) => ({ ...markInput(p), sentAt: isoInstant(p.sentAt) })),
  }))
  .handler(async ({ data }) => {
    await restoreSent(data.productIds, data.previous)
    return { ok: true }
  })
