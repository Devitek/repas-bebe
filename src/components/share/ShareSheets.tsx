import type { ReactNode } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { Banner, BottomSheet, Button, CategoryBadge, Thumb } from '../ui'
import { Ico } from '../profile/ChildSwitcher'
import { ShareIcon } from './icons'
import { fieldTitle, fieldValue, sameAsShared, shortDate, unitsLabel } from './format'
import type { ShareField, ShareItem } from './format'

function ValueRow({ label, children, mine = false }: { label: ReactNode; children: ReactNode; mine?: boolean }) {
  return (
    <div className={`share-vrow${mine ? ' is-mine' : ''}`}>
      <span className="share-vrow__label">{label}</span>
      <span className="share-vrow__value">{children}</span>
    </div>
  )
}

// Une carte par champ : Open Food Facts, Base partagée, puis Toi (en gras).
// Champ identique à la base : une seule ligne « Base partagée et toi ».
function FieldCard({ item, field }: { item: ShareItem; field: ShareField }) {
  const { i18n } = useLingui()
  const units = item.entry.codes.map((c) => c.units)
  const show = (value: string | number | null) =>
    field.field === 'category' && value !== null ? (
      <CategoryBadge category={String(value)} />
    ) : value === null ? (
      <span className="share-vrow__none">{fieldValue(i18n, field, value, units)}</span>
    ) : (
      fieldValue(i18n, field, value, units)
    )
  const same = sameAsShared(field)
  // Produit absent de la base : pas de ligne « Base partagée »
  const showShared = field.shared !== null || item.group !== 'new'
  return (
    <div className="share-field">
      <div className="share-field__title">
        <span>{fieldTitle(i18n, field)}</span>
        {same && (
          <span className="badge share-chip share-chip--succes">
            <Trans>pareil que la base</Trans>
          </span>
        )}
      </div>
      {same ? (
        <ValueRow label={<Trans>Base partagée et toi</Trans>}>{show(field.mine)}</ValueRow>
      ) : (
        <>
          <ValueRow label={<Trans>Open Food Facts</Trans>}>{show(field.off)}</ValueRow>
          {showShared && <ValueRow label={<Trans>Base partagée</Trans>}>{show(field.shared)}</ValueRow>}
          <ValueRow label={<Trans>Toi</Trans>} mine>
            {show(field.mine)}
          </ValueRow>
        </>
      )}
    </div>
  )
}

// 40e · Détail d'une correction (feuille du bas, panneau sur ordinateur)
export function ShareDetailSheet({
  item,
  checked,
  onToggle,
  onClose,
}: {
  item: ShareItem | null
  checked: boolean
  onToggle: () => void
  onClose: () => void
}) {
  const { t, i18n } = useLingui()
  const codeCount = item?.entry.codes.length ?? 0
  const groupLabel =
    item?.group === 'different'
      ? t`différente de la base`
      : item?.group === 'sent'
        ? t`déjà partagée`
        : t`nouvelle`
  const date = item?.sentAt ? shortDate(i18n, item.sentAt) : ''
  return (
    <BottomSheet
      open={!!item}
      onClose={onClose}
      eyebrow={item ? (item.brand ? `${item.brand} · ${groupLabel}` : groupLabel) : undefined}
      title={item?.name ?? ''}
      media={item ? <Thumb src={item.imageUrl} alt={item.name} size={52} /> : undefined}
    >
      {item && (
        <div className="share-detail">
          {item.group === 'different' && (
            <Banner kind="alerte" lead={t`La base partagée dit autre chose.`}>
              <Trans>Si tu l'envoies, un mainteneur comparera avec l'étiquette et tranchera.</Trans>
            </Banner>
          )}
          {item.sentAt && (
            <p className="share-help">
              {item.changedSinceSent ? (
                <Trans>Partagée le {date}, modifiée depuis.</Trans>
              ) : (
                <Trans>Partagée le {date}.</Trans>
              )}
            </p>
          )}
          {item.fields.map((f) => (
            <FieldCard key={`${f.field}-${f.code ?? ''}`} item={item} field={f} />
          ))}
          <div className="share-codes">
            <span className="share-codes__label">
              <Plural value={codeCount} one="Code-barres concerné" other="Codes-barres concernés" />
            </span>
            {item.entry.codes.map((c) => (
              <span key={c.code} className="share-codes__row">
                <span className="share-codes__code">{c.code}</span>
                <span className="share-help">{unitsLabel(i18n, c.units)}</span>
              </span>
            ))}
          </div>
          <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            className={`agecheck share-include${checked ? ' is-on' : ''}`}
            onClick={onToggle}
          >
            <span className="agecheck__box" aria-hidden="true">
              {checked && <ShareIcon name="check" size={16} />}
            </span>
            <span className="agecheck__text">
              <span className="agecheck__title">
                <Trans>Inclure dans l'envoi</Trans>
              </span>
            </span>
          </button>
        </div>
      )}
    </BottomSheet>
  )
}

function SendStep({ n, title, sub }: { n: number; title: ReactNode; sub: ReactNode }) {
  return (
    <li className="share-send__step">
      <span className="share-send__num" aria-hidden="true">
        {n}
      </span>
      <span className="share-step__text">
        <span className="share-step__title">{title}</span>
        <span className="share-step__sub">{sub}</span>
      </span>
    </li>
  )
}

// 40f · Avant d'ouvrir GitHub (formulaire prérempli, ou « lot trop long » : lot copié)
export function ShareSendSheet({
  open,
  count,
  fits,
  copied,
  onCopy,
  onOpenGithub,
  onClose,
  opening,
}: {
  open: boolean
  count: number
  /** Le lot tient dans l'adresse du formulaire. */
  fits: boolean
  /** Lot trop long : copié dans le presse-papiers (false : la copie a échoué). */
  copied: boolean
  onCopy: () => void
  onOpenGithub: () => void
  onClose: () => void
  opening: boolean
}) {
  const { t } = useLingui()
  // Accolade du texte JSON : variable, pour ne pas la confondre avec un paramètre du message
  const brace = '{'
  const footer = fits ? (
    <Button size="xl" block onClick={onOpenGithub} loading={opening}>
      <Trans>Ouvrir GitHub</Trans>
      <Ico name="ext" size={18} />
    </Button>
  ) : (
    <>
      <Button variant="secondary" size="xl" className="share-send__copy" icon={<ShareIcon name="copy" size={18} />} onClick={onCopy}>
        <Trans>Recopier</Trans>
      </Button>
      <Button size="xl" onClick={onOpenGithub} loading={opening}>
        <Trans>Ouvrir le formulaire</Trans>
        <Ico name="ext" size={18} />
      </Button>
    </>
  )
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      eyebrow={<Plural value={count} one="Partager # correction" other="Partager # corrections" />}
      title={t`Dernière étape, sur GitHub`}
      footer={<div className="share-send__footer">{footer}</div>}
    >
      <div className="share-send">
        {!fits &&
          (copied ? (
            <Banner kind="succes" lead={t`Le lot est copié.`}>
              <Trans>
                Il était trop long pour passer dans le lien : colle-le dans le formulaire qui s'ouvre (c'est un texte JSON
                qui commence par « {brace} »).
              </Trans>
            </Banner>
          ) : (
            <Banner kind="alerte" lead={t`Le lot n'a pas pu être copié.`}>
              <Trans>Touche « Recopier », puis colle-le dans le formulaire qui s'ouvre.</Trans>
            </Banner>
          ))}
        <ol className="share-send__steps">
          {fits ? (
            <SendStep
              n={1}
              title={<Trans>GitHub s'ouvre avec un formulaire déjà rempli</Trans>}
              sub={
                <Plural value={count} one="Ta correction y est, rien d'autre." other="Tes # corrections y sont, rien d'autre." />
              }
            />
          ) : (
            <SendStep
              n={1}
              title={<Trans>GitHub s'ouvre avec un formulaire vide</Trans>}
              sub={<Trans>Colle le lot dans la grande case, puis vérifie qu'il y est en entier.</Trans>}
            />
          )}
          <SendStep
            n={2}
            title={<Trans>Tu le relis, puis tu l'envoies</Trans>}
            sub={<Trans>Un clic sur « Submit new issue ».</Trans>}
          />
          <SendStep
            n={3}
            title={<Trans>Un mainteneur relit</Trans>}
            sub={<Trans>Les corrections rejoignent la base une fois validées.</Trans>}
          />
        </ol>
        <div className="share-note share-note--top">
          <span className="share-note__icon">
            <ShareIcon name="users" size={18} />
          </span>
          <span className="share-note__text">
            <Trans>
              <b>Il te faut un compte GitHub</b>, gratuit. C'est là que vit le projet : chaque correction y est relue en
              public.
            </Trans>{' '}
            <a href="https://github.com/signup" target="_blank" rel="noreferrer">
              <Trans>Créer un compte</Trans>
            </a>
          </span>
        </div>
      </div>
    </BottomSheet>
  )
}
