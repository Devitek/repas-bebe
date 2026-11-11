import { createElement, Fragment, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { rateProduct } from '../../server/products'
import { useToast } from '../ui'
import type { Rating } from '../../db/schema'
import { RATING } from '../../lib/ratings'
import { isNetworkError } from '../../lib/errors'

const short = (name: string) => (name.length > 26 ? `${name.slice(0, 25).trimEnd()}…` : name)

// Note immédiate d'un pot + toast « Noté Bof : … · Annuler ».
export function useRate() {
  const router = useRouter()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const rate = async (product: { productId: number; name: string }, rating: Rating | null): Promise<boolean> => {
    setBusy(true)
    try {
      const { previous } = await rateProduct({ data: { productId: product.productId, rating } })
      await router.invalidate()
      if (previous !== rating) {
        const label = rating ? RATING[rating].label : null
        toast({
          kind: 'neutre',
          message: label
            ? createElement(Fragment, null, 'Noté ', createElement('b', null, label), ` : ${short(product.name)}`)
            : `Note effacée : ${short(product.name)}`,
          action: {
            label: 'Annuler',
            onClick: () =>
              void rateProduct({ data: { productId: product.productId, rating: previous } }).then(() => router.invalidate()),
          },
        })
      }
      return true
    } catch (e) {
      toast({
        kind: 'erreur',
        message: isNetworkError(e) ? 'Pas de connexion' : "La note n'a pas pu être enregistrée",
        action: { label: 'Réessayer', onClick: () => void rate(product, rating) },
      })
      return false
    } finally {
      setBusy(false)
    }
  }

  return { rate, busy }
}
