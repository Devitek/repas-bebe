import { useEffect, useState } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { Button, useToast } from '../ui'
import { exportProducts, getSharedSettings, setSharedCorrections } from '../../server/shared'
import { DOCS_URL } from '../../lib/project'
import { isNetworkError } from '../../lib/errors'

// Base partagée des corrections Open Food Facts : interrupteur (opt-in) et
// export des produits pour proposer des corrections.
export function SharedDataCard() {
  const { t, i18n } = useLingui()
  const toast = useToast()
  const [state, setState] = useState<{ enabled: boolean; products: number | null } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getSharedSettings()
      .then((s) => setState({ enabled: s.enabled, products: s.products }))
      .catch(() => setState(null))
  }, [])

  const toggle = async () => {
    if (!state) return
    setBusy(true)
    try {
      const res = await setSharedCorrections({ data: { enabled: !state.enabled } })
      setState(res)
      if (res.enabled && res.products === null) {
        toast({ kind: 'erreur', message: t`Base partagée activée, mais pas encore téléchargée` })
      }
    } catch (e) {
      toast({ kind: 'erreur', message: isNetworkError(e) ? t`Pas de connexion` : t`Le réglage n'a pas pu être enregistré` })
    } finally {
      setBusy(false)
    }
  }

  const download = async () => {
    try {
      const json = await exportProducts()
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'repas-bebe-produits.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      toast({ kind: 'erreur', message: isNetworkError(e) ? t`Pas de connexion` : t`L'export n'a pas pu être fait` })
    }
  }

  if (!state) return null
  const productCount = state.products ?? 0
  const docsUrl = `${DOCS_URL}${i18n.locale === 'fr' ? 'fr/' : ''}shared-data/`
  return (
    <section className="shared-card" aria-label={t`Base partagée des corrections`}>
      <button
        type="button"
        role="switch"
        aria-checked={state.enabled}
        className="switchrow"
        disabled={busy}
        onClick={() => void toggle()}
      >
        <span className="switchrow__text">
          <span className="switchrow__title">
            <Trans>Utiliser la base partagée</Trans>
          </span>
          <span className="switchrow__help">
            <Trans>
              Corrections d'Open Food Facts relues par la communauté (nom, catégorie, créneau, pots par pack). Désactivée,
              l'app ne contacte jamais le site qui la publie.
            </Trans>
            {state.enabled && state.products !== null && (
              <b>
                {' '}
                <Plural value={productCount} one="# produit corrigé." other="# produits corrigés." />
              </b>
            )}
          </span>
        </span>
        <span className="switch" aria-hidden="true">
          <span className="switch__knob" />
        </span>
      </button>
      <div className="shared-card__links">
        <a href={docsUrl} target="_blank" rel="noreferrer">
          <Trans>Comment ça marche</Trans>
        </a>
        <Button variant="link" size="sm" onClick={() => void download()}>
          <Trans>Exporter mes produits (JSON)</Trans>
        </Button>
      </div>
    </section>
  )
}
