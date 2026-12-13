import type { ReactNode } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { EmptyState, Thumb } from '../ui'
import { buttonClass } from '../ui/Button'
import { CATEGORY } from '../../lib/categories'
import { ShareIcon } from './icons'
import { Ico } from '../profile/ChildSwitcher'
import { chipsOf, exploreUrl, shortDate } from './format'
import type { Chip, ShareItem } from './format'

export function ShareChip({ chip }: { chip: Chip }) {
  if (chip.kind === 'cat' && chip.category) {
    const c = CATEGORY[chip.category]
    return (
      <span className="badge share-chip" style={{ background: c.bg, color: c.ink }}>
        {chip.text}
      </span>
    )
  }
  if (chip.kind === 'soir') return <span className="badge badge--soir share-chip">{chip.text}</span>
  return <span className={`badge share-chip share-chip--${chip.kind}`}>{chip.text}</span>
}

/** « partagée le 2 nov. » (et « modifiée depuis » si la correction a changé). */
function SentTag({ item }: { item: ShareItem }) {
  const { i18n } = useLingui()
  if (!item.sentAt) return null
  const date = shortDate(i18n, item.sentAt)
  return (
    <span className="share-tag">
      {item.changedSinceSent ? <Trans>partagée le {date}, modifiée depuis</Trans> : <Trans>partagée le {date}</Trans>}
    </span>
  )
}

// Une ligne par produit : case (zone de 44 px), vignette, nom, marque, puces, chevron.
// La case coche ou décoche ; le reste de la ligne ouvre le détail (40e).
function ShareRow({
  item,
  checked,
  onToggle,
  onOpen,
}: {
  item: ShareItem
  checked: boolean
  onToggle: () => void
  onOpen: () => void
}) {
  const { t, i18n } = useLingui()
  const sent = item.group === 'sent'
  const chips = chipsOf(i18n, item)
  const name = item.name
  return (
    <div className={`share-row${sent ? ' is-sent' : ''}`}>
      <label className="share-row__check">
        <input
          type="checkbox"
          className="share-check__input"
          checked={checked}
          onChange={onToggle}
          aria-label={t`Inclure ${name} dans l'envoi`}
        />
        <span className={`share-check${checked ? ' is-on' : ''}`} aria-hidden="true">
          {checked && <ShareIcon name="check" size={16} />}
        </span>
      </label>
      <button type="button" className="share-row__open" onClick={onOpen}>
        <Thumb src={item.imageUrl} alt={item.name} size={44} dimmed={sent} />
        <span className="share-row__text">
          <span className="share-row__title">{item.name}</span>
          {item.brand && <span className="share-row__brand">{item.brand}</span>}
          <span className="share-row__chips">
            {chips.map((c) => (
              <ShareChip key={c.key} chip={c} />
            ))}
            <SentTag item={item} />
          </span>
        </span>
        <span className="share-row__chev" aria-hidden="true">
          <ShareIcon name="right" />
        </span>
      </button>
    </div>
  )
}

function Group({
  title,
  count,
  help,
  alert = false,
  children,
}: {
  title: string
  count: number
  help?: ReactNode
  alert?: boolean
  children: ReactNode
}) {
  return (
    <section className="share-group">
      <h2 className="sect-title share-group__title">
        {alert && (
          <span className="share-group__alert" aria-hidden="true">
            !
          </span>
        )}
        {title} · {count}
      </h2>
      {help && <p className="share-group__help">{help}</p>}
      <div className="share-list">{children}</div>
    </section>
  )
}

// 40d · Liste en groupes : Nouvelles, Différente de la base, Déjà partagées
export function ShareGroups({
  items,
  identical,
  selected,
  onToggle,
  onOpen,
}: {
  items: ShareItem[]
  identical: number
  selected: Set<number>
  onToggle: (id: number) => void
  onOpen: (id: number) => void
}) {
  const { t } = useLingui()
  const row = (i: ShareItem) => (
    <ShareRow
      key={i.productId}
      item={i}
      checked={selected.has(i.productId)}
      onToggle={() => onToggle(i.productId)}
      onOpen={() => onOpen(i.productId)}
    />
  )
  const fresh = items.filter((i) => i.group === 'new')
  const different = items.filter((i) => i.group === 'different')
  const sent = items.filter((i) => i.group === 'sent')
  return (
    <>
      {fresh.length > 0 && (
        <Group title={t`Nouvelles`} count={fresh.length}>
          {fresh.map(row)}
        </Group>
      )}
      {different.length > 0 && (
        <Group
          title={t`Différente de la base`}
          count={different.length}
          alert
          help={<Trans>La base partagée dit autre chose. Un mainteneur comparera avec l'étiquette et tranchera.</Trans>}
        >
          {different.map(row)}
        </Group>
      )}
      {sent.length > 0 && (
        <Group
          title={t`Déjà partagées`}
          count={sent.length}
          help={<Trans>Par ton foyer, depuis n'importe quel appareil. Recoche-les si tu les as changées depuis.</Trans>}
        >
          {sent.map(row)}
        </Group>
      )}
      {identical > 0 && (
        <p className="share-identical">
          <ShareIcon name="check" size={16} />
          <span>
            <Plural
              value={identical}
              one="# correction est déjà dans la base partagée, à l'identique."
              other="# corrections sont déjà dans la base partagée, à l'identique."
            />
          </span>
        </p>
      )}
    </>
  )
}

// 40g · Carte de remerciement, avec « Je ne l'ai pas envoyé »
export function ShareThanks({ count, onUndo, undoing }: { count: number; onUndo: () => void; undoing: boolean }) {
  const { i18n } = useLingui()
  return (
    <div className="share-thanks" role="status">
      <div className="share-thanks__head">
        <span className="share-thanks__icon" aria-hidden="true">
          <ShareIcon name="check" size={18} />
        </span>
        <span className="share-thanks__title">
          <Plural value={count} one="Merci ! # correction partagée" other="Merci ! # corrections partagées" />
        </span>
      </div>
      <p className="share-thanks__text">
        <Plural
          value={count}
          one="Un mainteneur va la relire. Elle arrivera dans la base partagée une fois validée."
          other="Un mainteneur va les relire. Elles arriveront dans la base partagée une fois validées."
        />
      </p>
      <div className="share-thanks__links">
        <a className="share-thanks__explore" href={exploreUrl(i18n.locale)} target="_blank" rel="noreferrer">
          <Trans>Voir la base partagée</Trans>
          <Ico name="ext" size={16} />
        </a>
        <button type="button" className="share-thanks__undo" onClick={onUndo} disabled={undoing}>
          <Trans>Je ne l'ai pas envoyé</Trans>
        </button>
      </div>
    </div>
  )
}

// 40h · Rien à partager
export function ShareNothing({ identical }: { identical: number }) {
  const { i18n } = useLingui()
  return (
    <>
      <EmptyState
        illustration="placard"
        title={
          identical > 0 ? (
            <Trans>Tout ce que tu as corrigé est déjà dans la base partagée. Merci !</Trans>
          ) : (
            <Trans>Tu n'as encore rien corrigé à la main.</Trans>
          )
        }
        action={
          <a className={buttonClass('secondary', 'md', false, 'share-empty__explore')} href={exploreUrl(i18n.locale)} target="_blank" rel="noreferrer">
            <Ico name="book" size={20} />
            <Trans>Voir la base partagée</Trans>
            <Ico name="ext" size={16} />
          </a>
        }
      >
        {identical > 0 && (
          <Plural
            value={identical}
            one="# correction de tes pots y est déjà."
            other="# corrections de tes pots y sont déjà."
          />
        )}
      </EmptyState>
      <p className="share-help share-help--center">
        <Trans>Corrige un pot (nom, marque, âge…) et il apparaîtra ici.</Trans>
      </p>
    </>
  )
}
