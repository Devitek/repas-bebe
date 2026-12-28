import { useEffect, useId, useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { BarcodeField, BottomSheet, Button, Stepper } from '../ui'
import { useCamera } from '../scan/useCamera'
import { addBarcode, moveBarcode, replaceBarcode } from '../../server/products'
import { canonicalEan, digitsOnly, eanStatus } from '../../lib/ean'
import { isNetworkError } from '../../lib/errors'

export type CodeSheetMode =
  | { kind: 'add' }
  | { kind: 'edit'; code: string; units: number; rescan?: boolean }

// Ajouter / modifier / rescanner un code-barres. S'applique immédiatement
// (hors brouillon). Erreurs : code invalide, code déjà utilisé par un autre
// produit (→ « Déplacer le code ici » ou « Fusionner les deux produits »).
export function CodeSheet({
  mode,
  productId,
  productName,
  onClose,
  onDone,
  onMergeRequest,
}: {
  mode: CodeSheetMode | null
  productId: number
  productName: string
  onClose: () => void
  onDone: (message: string) => void
  onMergeRequest: (other: { id: number; name: string }) => void
}) {
  const { t } = useLingui()
  const INVALID = t`Ce code ne semble pas valide : le dernier chiffre ne correspond pas. Compare avec l'étiquette.`
  const camId = `code-cam-${useId().replace(/:/g, '')}`
  const [value, setValue] = useState('')
  const [units, setUnits] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [taken, setTaken] = useState<{ id: number; name: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [shown, setShown] = useState<CodeSheetMode | null>(mode)
  const camera = useCamera(camId, (code) => {
    setValue(canonicalEan(code) ?? digitsOnly(code))
    setError(null)
    setTaken(null)
  })

  // Réinitialise à chaque ouverture ; « Rescanner » démarre la caméra
  useEffect(() => {
    if (!mode) {
      void camera.stop()
      return
    }
    setShown(mode)
    setValue(mode.kind === 'edit' && !mode.rescan ? mode.code : '')
    setUnits(mode.kind === 'edit' ? mode.units : 1)
    setError(null)
    setTaken(null)
    if (mode.kind === 'edit' && mode.rescan) {
      // laisse la feuille se monter avant de lancer la caméra
      const timer = setTimeout(() => void camera.start(), 60)
      return () => clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  const m = mode ?? shown
  if (!m) return null
  const isPack = m.kind === 'edit' && m.units > 1
  const title =
    m.kind === 'add'
      ? t`Ajouter un code-barres`
      : m.rescan
        ? isPack
          ? t`Rescanner le code du pack`
          : t`Rescanner le code du pot unitaire`
        : isPack
          ? t`Modifier le code du pack`
          : t`Modifier le code du pot unitaire`
  const status = eanStatus(value)
  const localError = status === 'invalid' ? INVALID : null
  const canSave = !!canonicalEan(value) && !busy

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      const res =
        m.kind === 'add'
          ? await addBarcode({ data: { productId, code: value, unitsPerPack: units } })
          : await replaceBarcode({ data: { productId, oldCode: m.code, newCode: value } })
      if (res.status === 'invalid') setError(INVALID)
      else if (res.status === 'taken') {
        if (res.takenBy.id === productId) setError(t`Ce code est déjà rattaché à « ${productName} ».`)
        else {
          setTaken(res.takenBy)
          const otherName = res.takenBy.name
          setError(t`Ce code appartient déjà à « ${otherName} ». Tu veux le déplacer ici, ou fusionner les deux produits ?`)
        }
      } else {
        await camera.stop()
        onDone(m.kind === 'add' ? t`Code-barres ajouté` : t`Code-barres modifié`)
      }
    } catch (e) {
      setError(isNetworkError(e) ? t`Pas de connexion : réessaie dans un instant.` : t`Le code n'a pas pu être enregistré.`)
    } finally {
      setBusy(false)
    }
  }

  const move = async () => {
    setBusy(true)
    try {
      await moveBarcode({
        data: {
          productId,
          code: value,
          unitsPerPack: m.kind === 'add' ? units : undefined,
          replaceCode: m.kind === 'edit' ? m.code : undefined,
        },
      })
      await camera.stop()
      onDone(t`Code-barres déplacé ici`)
    } catch {
      setError(t`Pas de connexion : réessaie dans un instant.`)
    } finally {
      setBusy(false)
    }
  }

  const close = () => {
    void camera.stop()
    onClose()
  }

  const cam = camera.state
  return (
    <BottomSheet
      open={!!mode}
      onClose={close}
      title={title}
      footer={
        taken ? (
          <div className="sheet__stack">
            <Button size="md" onClick={move} loading={busy}>
              <Trans>Déplacer le code ici</Trans>
            </Button>
            <Button variant="confirm" onClick={() => onMergeRequest(taken)} disabled={busy}>
              <Trans>Fusionner les deux produits</Trans>
            </Button>
            <Button variant="link" onClick={close} disabled={busy}>
              <Trans>Annuler</Trans>
            </Button>
          </div>
        ) : (
          <>
            <Button variant="secondary" className="sheet__cancel" onClick={close}>
              <Trans>Annuler</Trans>
            </Button>
            <Button onClick={save} disabled={!canSave} loading={busy} loadingLabel={t`Enregistrement…`}>
              <Trans>Enregistrer le code</Trans>
            </Button>
          </>
        )
      }
    >
      <div className={`codecam codecam--${cam}`}>
        <div id={camId} className="cam__video" />
        {cam === 'idle' && (
          <Button variant="secondary" size="sm" onClick={() => void camera.start()}>
            <Trans>Scanner avec la caméra</Trans>
          </Button>
        )}
        {cam === 'starting' && <span className="codecam__hint"><Trans>Démarrage de la caméra…</Trans></span>}
        {cam === 'live' && <span className="codecam__frame" aria-hidden="true" />}
        {cam === 'paused' && <span className="cam__tag"><Trans>code lu · image figée</Trans></span>}
        {cam === 'denied' && <span className="codecam__hint"><Trans>Caméra indisponible : tape le code dessous.</Trans></span>}
      </div>
      <BarcodeField
        value={value}
        onChange={(v) => {
          setValue(v)
          setError(null)
          setTaken(null)
        }}
        label={t`Code-barres`}
        hideLabel
        validate={false}
        error={error ?? localError}
        autoFocus={m.kind === 'add'}
        onEnter={() => canSave && void save()}
      />
      {m.kind === 'add' && (
        <div className="codecount">
          <span className="field__label"><Trans>Pots avec ce code</Trans></span>
          <Stepper value={units} onChange={setUnits} min={1} max={12} prefix="×" label={t`Pots avec ce code`} />
        </div>
      )}
    </BottomSheet>
  )
}
