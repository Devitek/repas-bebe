import { Plural, Trans, useLingui } from '@lingui/react/macro'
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
  const { t } = useLingui()
  const open = !!keep && !!drop
  const codes = (keep?.codes.length ?? 0) + (drop?.codes.length ?? 0)
  const pots = (keep?.stock ?? 0) + (drop?.stock ?? 0)
  const keepName = keep?.name ?? ''
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t`Fusionner ces deux produits ?`}
      footer={
        <>
          <Button variant="secondary" className="sheet__cancel" onClick={onClose} disabled={loading}>
            <Trans>Annuler</Trans>
          </Button>
          <Button variant="confirm" onClick={onConfirm} loading={loading} loadingLabel={t`Fusion…`}>
            <Trans>Fusionner</Trans>
          </Button>
        </>
      }
    >
      {keep && drop && (
        <>
          <div className="merge-list">
            {[keep, drop].map((p) => {
              const codeList = p.codes.map((c) => `${formatBarcode(c.code)} · ×${c.unitsPerPack}`).join(' / ')
              const stock = p.stock
              return (
                <div className="merge-item" key={p.id}>
                  <Thumb src={p.imageUrl} alt={p.name} size={44} />
                  <div className="merge-item__text">
                    <span className="merge-item__name">{p.name}</span>
                    <span className="merge-item__codes">
                      {p.codes.length > 0 ? (
                        <Trans>
                          {codeList} · {stock} en stock
                        </Trans>
                      ) : (
                        <Trans>aucun code-barres · {stock} en stock</Trans>
                      )}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="merge-result">
            <Trans>
              Résultat : <b>un seul produit</b>, <Plural value={codes} one="# code-barres" other="# codes-barres" />,{' '}
              <b>
                <Plural value={pots} one="# pot" other="# pots" />
              </b>{' '}
              en stock. Le nom gardé : « {keepName} » (modifiable ensuite).
            </Trans>
          </div>
        </>
      )}
    </BottomSheet>
  )
}
