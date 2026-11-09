import { BottomSheet, Button, Thumb } from './ui'
import { formatBarcode } from '../lib/ean'

export type MergeSide = {
  id: number
  name: string
  imageUrl: string | null
  stock: number
  codes: { code: string; unitsPerPack: number }[]
}

// Confirmation de fusion : les deux produits (code, ×N, stock) et le résultat.
export function MergeSheet({
  keep,
  drop,
  loading,
  onConfirm,
  onClose,
}: {
  keep: MergeSide | null
  drop: MergeSide | null
  loading: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  const open = !!keep && !!drop
  const codes = (keep?.codes.length ?? 0) + (drop?.codes.length ?? 0)
  const pots = (keep?.stock ?? 0) + (drop?.stock ?? 0)
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Fusionner ces deux produits ?"
      footer={
        <>
          <Button variant="secondary" className="sheet__cancel" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button variant="confirm" onClick={onConfirm} loading={loading} loadingLabel="Fusion…">
            Fusionner
          </Button>
        </>
      }
    >
      {keep && drop && (
        <>
          <div className="merge-list">
            {[keep, drop].map((p) => (
              <div className="merge-item" key={p.id}>
                <Thumb src={p.imageUrl} alt={p.name} size={44} />
                <div className="merge-item__text">
                  <span className="merge-item__name">{p.name}</span>
                  <span className="merge-item__codes">
                    {p.codes.length > 0
                      ? p.codes.map((c) => `${formatBarcode(c.code)} · ×${c.unitsPerPack}`).join(' / ')
                      : 'aucun code-barres'}{' '}
                    · {p.stock} en stock
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="merge-result">
            Résultat : <b>un seul produit</b>, {codes} code{codes > 1 ? 's' : ''}-barres, <b>{pots} pot{pots > 1 ? 's' : ''}</b>{' '}
            en stock. Le nom gardé : « {keep.name} » (modifiable ensuite).
          </div>
        </>
      )}
    </BottomSheet>
  )
}
