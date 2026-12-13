import { useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { Banner, Button } from '../ui'
import { ChildAvatar } from '../ChildAvatar'
import { ageLabel } from '../../lib/child'
import { AgeBox, AgeSheet, ageFit, useKidAges } from './AgeSheet'

// Fiche produit, carte « Âge recommandé » (34a, 34b) : sélecteur, puis la
// situation de CHAQUE enfant, quel que soit l'enfant courant (arbitrage n° 6).
// Tout passe par le brouillon de la fiche.
export function AgeCard({
  productName,
  value,
  allowed,
  modified,
  ageModified,
  onChange,
  onAllow,
}: {
  productName: string
  value: number | null
  /** id de l'enfant → autorisé malgré l'âge */
  allowed: Record<number, boolean>
  /** « ● modifié » sur la carte (âge ou autorisation) */
  modified: boolean
  /** contour accent du sélecteur */
  ageModified: boolean
  onChange: (months: number | null) => void
  onAllow: (childId: number, allowed: boolean) => void
}) {
  const { t, i18n } = useLingui()
  const kids = useKidAges()
  const [sheet, setSheet] = useState(false)

  return (
    <section className="pcard agecard">
      <div className="pcard__head">
        <h2 className="pcard__title">
          <Trans>Âge recommandé</Trans>
        </h2>
        {modified && (
          <span className="field__modified">
            <Trans>● modifié</Trans>
          </span>
        )}
      </div>
      <AgeBox value={value} modified={ageModified} onClick={() => setSheet(true)} />

      {value == null ? (
        <>
          <Banner kind="alerte" lead={t`Âge inconnu :`}>
            <Trans>ce pot est proposé à tous les enfants. Recopie l'âge de l'étiquette (« dès 8 mois »…).</Trans>
          </Banner>
          <Button variant="secondary" block className="agecard__fill" onClick={() => setSheet(true)}>
            <span aria-hidden="true">✎ </span>
            <Trans>Renseigner l'âge</Trans>
          </Button>
        </>
      ) : (
        <>
          <p className="pcard__help">
            <Trans>Touche pour corriger.</Trans>
          </p>
          <div className="kids">
            {kids.map((k) => {
              const fit = ageFit(value, k.months)
              const name = k.child.name
              const age = k.months != null ? ageLabel(i18n, k.months) : null
              const on = !!allowed[k.child.id]
              return (
                <div className="kid" key={k.child.id}>
                  <div className="kid-line">
                    <ChildAvatar child={k.child} size={36} />
                    <div className="kid-line__text">
                      <span className="kid-line__name">{age ? t`${name} · ${age}` : name}</span>
                      <span className="kid-line__status">
                        {fit === 'young' ? (
                          <Trans>Trop jeune pour ce pot : pas tiré au sort, sauf si tu l'autorises.</Trans>
                        ) : fit === 'ok' ? (
                          <Trans>Adapté à son âge, rien à autoriser.</Trans>
                        ) : (
                          <Trans>Âge inconnu sur ce téléphone : ce pot lui est proposé.</Trans>
                        )}
                      </span>
                    </div>
                    {fit === 'ok' && (
                      <span className="kid-line__ok" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </div>
                  {fit !== 'ok' && (
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      className={`agecheck${on ? ' is-on' : ''}`}
                      onClick={() => onAllow(k.child.id, !on)}
                    >
                      <span className="agecheck__box" aria-hidden="true">
                        {on ? '✓' : ''}
                      </span>
                      <span className="agecheck__text">
                        <span className="agecheck__title">
                          <Trans>Autoriser dans les menus de {name}</Trans>
                        </span>
                        <span className="agecheck__sub">
                          <Trans>Il pourra être tiré au sort malgré son âge.</Trans>
                        </span>
                      </span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}

      <AgeSheet open={sheet} productName={productName} value={value} onClose={() => setSheet(false)} onValidate={onChange} />
    </section>
  )
}
