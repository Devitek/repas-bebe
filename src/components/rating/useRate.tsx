import { useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { useRouter } from '@tanstack/react-router'
import { rateProduct } from '../../server/products'
import { useToast } from '../ui'
import type { Rating } from '../../db/schema'
import { RATING } from '../../lib/ratings'
import { isNetworkError } from '../../lib/errors'

const short = (name: string) => (name.length > 26 ? `${name.slice(0, 25).trimEnd()}…` : name)

// Note immédiate d'un pot + toast « Noté Bof : … · Annuler ».
export function useRate() {
  const { t, i18n } = useLingui()
  const router = useRouter()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const undo = async (productId: number, previous: Rating | null) => {
    try {
      await rateProduct({ data: { productId, rating: previous } })
      await router.invalidate()
    } catch (e) {
      failed(e, () => void undo(productId, previous))
    }
  }

  const failed = (e: unknown, retry: () => void) =>
    toast({
      kind: 'erreur',
      message: isNetworkError(e) ? t`Pas de connexion` : t`La note n'a pas pu être enregistrée`,
      action: { label: t`Réessayer`, onClick: retry },
    })

  const rate = async (product: { productId: number; name: string }, rating: Rating | null): Promise<boolean> => {
    setBusy(true)
    try {
      const { previous } = await rateProduct({ data: { productId: product.productId, rating } })
      await router.invalidate()
      if (previous !== rating) {
        const label = rating ? i18n._(RATING[rating].label) : null
        const name = short(product.name)
        toast({
          kind: 'neutre',
          message: label ? (
            <Trans>
              Noté <b>{label}</b> : {name}
            </Trans>
          ) : (
            t`Note effacée : ${name}`
          ),
          action: {
            label: t`Annuler`,
            onClick: () => void undo(product.productId, previous),
          },
        })
      }
      return true
    } catch (e) {
      failed(e, () => void rate(product, rating))
      return false
    } finally {
      setBusy(false)
    }
  }

  return { rate, busy }
}
