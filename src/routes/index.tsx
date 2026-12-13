import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { msg, plural } from '@lingui/core/macro'
import type { MessageDescriptor } from '@lingui/core'
import { generateMenu, getMenuForWeek, getWeekInfo, replaceEntry, validateMenu } from '../server/menu'
import { Banner, Button, EmptyState, StatusBadge, useToast } from '../components/ui'
import { MealCell } from '../components/menu/MealCell'
import { ChildSwitcher } from '../components/profile/ChildSwitcher'
import { ReplaceSheet } from '../components/menu/ReplaceSheet'
import { PhotoLightbox } from '../components/menu/PhotoLightbox'
import { RatingSheet } from '../components/rating/RatingSheet'
import { RatePrompt, useRatePrompt } from '../components/rating/RatePrompt'
import { useRate } from '../components/rating/useRate'
import { isFallback } from '../components/menu/types'
import type { Alternative, MenuEntry } from '../components/menu/types'
import { addDaysIso, dayLabel, dayName, isoLocal, joinList, weekRangeLabel } from '../lib/dates'
import { errorText, isNetworkError } from '../lib/errors'
import { useToday } from '../lib/useToday'
import { useProfile } from '../lib/useProfile'
import { ageInMonths, useChildrenLocal } from '../lib/child'

// Semaine affichée dans l'URL (« ?semaine=2026-11-16 », un lundi) ;
// absente : la semaine en cours.
export const Route = createFileRoute('/')({
  validateSearch: (s: Record<string, unknown>): { semaine?: string } =>
    typeof s.semaine === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.semaine) ? { semaine: s.semaine } : {},
  loaderDeps: ({ search }) => ({ semaine: search.semaine }),
  loader: async ({ deps }) => {
    const [menuData, week] = await Promise.all([
      getMenuForWeek({ data: { weekStart: deps.semaine } }),
      getWeekInfo({ data: { weekStart: deps.semaine } }),
    ])
    return { menuData, week }
  },
  component: MenuPage,
})

const GROUP_LABELS: Record<string, MessageDescriptor> = { viande: msg`viande`, poisson: msg`poisson`, vege: msg`végétarien` }

type Day = { day: string; midi?: MenuEntry; soir?: MenuEntry }
type BannerState = { lead: string; text: string; retry?: () => void } | null

function MenuPage() {
  const { menuData, week } = Route.useLoaderData()
  const { t, i18n } = useLingui()
  const router = useRouter()
  const toast = useToast()
  const today = useToday()
  const [busy, setBusy] = useState<null | 'generate' | 'validate' | 'replace'>(null)
  const [error, setError] = useState<BannerState>(null)
  const [sheetId, setSheetId] = useState<number | null>(null)
  const [photoId, setPhotoId] = useState<number | null>(null)
  const [rateId, setRateId] = useState<number | null>(null)
  const { rate, busy: rating } = useRate()
  // Âge de l'enfant courant, calculé sur le téléphone (la date de naissance
  // n'en sort pas) et envoyé seulement pour le tirage et « Remplacer ».
  // Les données locales ne sont lues qu'après le montage : `mounted` évite
  // de conclure trop tôt à une date absente (bandeau qui clignote).
  const { current } = useProfile()
  const local = useChildrenLocal()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const birthDate = current ? local[current.id]?.birthDate : undefined
  const ageMonths = mounted && birthDate ? ageInMonths(birthDate, isoLocal(new Date())) : null
  const childName = current?.name ?? ''
  const showAgeBanner = mounted && !!current && !birthDate && week.agedProducts > 0 && !week.isPast

  const status = menuData ? menuData.menu.status : 'none'
  const entries = menuData?.entries ?? []
  const weekStart = week.weekStart
  const readOnly = week.isPast
  const isCurrent = weekStart === week.currentWeekStart
  const potCount = entries.filter((e) => e.productId).length
  const { stockTotal, reserved: reservedStock } = week

  // Changement de semaine : on referme feuilles et bandeau d'erreur
  useEffect(() => {
    setError(null)
    setSheetId(null)
    setPhotoId(null)
    setRateId(null)
  }, [weekStart])

  // Lien vers une autre semaine (la semaine en cours = URL sans paramètre)
  const weekSearch = (w: string) => (w === week.currentWeekStart ? {} : { semaine: w })
  const prevWeek = addDaysIso(weekStart, -7)
  const nextWeek = addDaysIso(weekStart, 7)
  const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
  const prevLabel = lower(weekRangeLabel(i18n, prevWeek))
  const nextLabel = lower(weekRangeLabel(i18n, nextWeek))
  const weekLabel = lower(weekRangeLabel(i18n, weekStart))

  const days = useMemo(() => {
    const map = new Map<string, Day>()
    for (const e of entries) {
      const d = map.get(e.day) ?? { day: e.day }
      if (e.slot === 'midi') d.midi = e
      else d.soir = e
      map.set(e.day, d)
    }
    return [...map.values()].sort((a, b) => a.day.localeCompare(b.day))
  }, [entries])

  const sheetEntry = entries.find((e) => e.id === sheetId) ?? null
  const photoEntry = entries.find((e) => e.id === photoId) ?? null
  const rateEntry = entries.find((e) => e.id === rateId) ?? null
  const promptEntry = useRatePrompt(entries)
  // Pots réservés par d'autres menus non validés : ceux de cet enfant (autres
  // semaines) en un bandeau, puis un bandeau par menu d'un autre enfant.
  const reserved = menuData?.reservedWeeks ?? []
  const ownReserved = reserved.filter((w) => w.sameChild)
  const otherReserved = reserved.filter((w) => !w.sameChild)
  const reservedCount = ownReserved.reduce((n, w) => n + w.count, 0)
  const reservedWeeks = joinList(
    i18n,
    ownReserved.map((w) => lower(weekRangeLabel(i18n, w.weekStart))),
  )
  const reservedLead = (n: number) =>
    i18n._(msg({ message: plural(n, { one: '# pot déjà prévu', other: '# pots déjà prévus' }) }))
  const fallbackDays = entries.filter(isFallback).map((e) => dayName(i18n, e.day))
  const fallbackList = joinList(i18n, fallbackDays)

  // Exécute une action ; une erreur s'affiche en bandeau en tête du menu.
  // `failText` : phrase complète du bandeau « Pas de connexion. ».
  const run = async (kind: NonNullable<typeof busy>, fn: () => Promise<unknown>, failText: string) => {
    setBusy(kind)
    setError(null)
    try {
      await fn()
      await router.invalidate()
      return true
    } catch (e) {
      setError(
        isNetworkError(e)
          ? {
              lead: t`Pas de connexion.`,
              text: failText,
              retry: () => void run(kind, fn, failText),
            }
          : { lead: t`Impossible.`, text: errorText(i18n, e) },
      )
      return false
    } finally {
      setBusy(null)
    }
  }

  const generate = () =>
    run(
      'generate',
      () => generateMenu({ data: { weekStart, ageMonths: ageMonths ?? undefined } }),
      t`Le menu n'a pas pu être régénéré, réessaie dans un instant.`,
    )
  const validate = async () => {
    if (!menuData) return
    const ok = await run(
      'validate',
      () => validateMenu({ data: { menuId: menuData.menu.id } }),
      t`Le menu n'a pas pu être validé, réessaie dans un instant.`,
    )
    if (ok) {
      toast({
        kind: 'succes',
        message: i18n._(
          msg({
            message: plural(potCount, {
              one: '✓ Menu validé · # pot retiré du stock',
              other: '✓ Menu validé · # pots retirés du stock',
            }),
          }),
        ),
      })
    }
  }

  const replace = async (entry: MenuEntry, alt: Alternative) => {
    const previous = entry.productId
    const ok = await run(
      'replace',
      () =>
        replaceEntry({ data: { entryId: entry.id, productId: alt.productId, ageMonths: ageMonths ?? undefined } }),
      t`Le pot n'a pas pu être remplacé, réessaie dans un instant.`,
    )
    if (!ok) {
      // La feuille est ouverte par-dessus le bandeau : on prévient aussi par toast
      toast({
        kind: 'erreur',
        message: t`Le pot n'a pas pu être remplacé`,
        action: { label: t`Réessayer`, onClick: () => void replace(entry, alt) },
      })
      return
    }
    setSheetId(null)
    toast({
      kind: 'neutre',
      message: t`Pot remplacé`,
      action: previous
        ? {
            label: t`Annuler`,
            onClick: () =>
              void run(
                'replace',
                () => replaceEntry({ data: { entryId: entry.id, productId: previous, ageMonths: ageMonths ?? undefined } }),
                t`Le remplacement n'a pas pu être annulé, réessaie dans un instant.`,
              ),
          }
        : undefined,
    })
  }

  const actions = (desktop: boolean) =>
    readOnly ? null : status === 'draft' ? (
      <>
        <Button
          variant="secondary"
          size={desktop ? 'sm' : 'md'}
          className="menu-actions__regen"
          onClick={generate}
          loading={busy === 'generate'}
          loadingLabel={t`Génération…`}
          disabled={!!busy}
        >
          <Trans>↻ Régénérer</Trans>
        </Button>
        <Button
          size={desktop ? 'sm' : 'md'}
          className="menu-actions__validate"
          onClick={validate}
          loading={busy === 'validate'}
          loadingLabel={t`Validation…`}
          disabled={!!busy || potCount === 0}
        >
          <Plural value={potCount} one="Valider · retirer # pot" other="Valider · retirer # pots" />
        </Button>
      </>
    ) : status === 'none' ? (
      <Button
        size={desktop ? 'sm' : 'xl'}
        block={!desktop}
        onClick={generate}
        loading={busy === 'generate'}
        loadingLabel={t`Génération…`}
      >
        <Trans>Générer le menu</Trans>
      </Button>
    ) : null

  return (
    <div className={`menu-page${sheetEntry ? ' has-panel' : ''}`}>
      <div className="menu-main">
        <header className="menu-head">
          {/* Mobile : enfant courant au-dessus des flèches (sur ordinateur, dans la barre du haut) */}
          <div className="menu-head__child">
            <ChildSwitcher place="menu" />
          </div>
          <div className="weeknav">
            <Link
              to="/"
              search={weekSearch(prevWeek)}
              className="weeknav__arrow"
              aria-label={t`Semaine précédente : ${prevLabel}`}
            >
              ‹
            </Link>
            <div className="weeknav__titles">
              <span className="weeknav__range">{weekRangeLabel(i18n, weekStart)}</span>
              <h1 className="weeknav__title">
                <Trans>Menu de la semaine</Trans>
              </h1>
            </div>
            <Link
              to="/"
              search={weekSearch(nextWeek)}
              className="weeknav__arrow"
              aria-label={t`Semaine suivante : ${nextLabel}`}
            >
              ›
            </Link>
            {readOnly ? (
              <span className="state-pill state-pill--past menu-head__pill-desk">
                <Trans>Semaine passée</Trans>
              </span>
            ) : (
              status !== 'none' && <StatePill status={status} className="menu-head__pill-desk" />
            )}
            {!isCurrent && (
              <Link to="/" search={{}} className="weeknav__today weeknav__today--desk">
                <Trans>Revenir à cette semaine</Trans>
              </Link>
            )}
            <div className="menu-head__actions">{actions(true)}</div>
          </div>
          {(status !== 'none' || !isCurrent) && (
            <div className="menu-head__status">
              {readOnly ? (
                <span className="state-pill state-pill--past">
                  <Trans>Semaine passée</Trans>
                </span>
              ) : (
                status !== 'none' && <StatePill status={status} />
              )}
              {status !== 'none' && readOnly && (
                <span>
                  <Trans>Lecture seule</Trans>
                </span>
              )}
            </div>
          )}
          {!isCurrent && (
            <Link to="/" search={{}} className="weeknav__today weeknav__today--mobile">
              <Trans>Revenir à cette semaine</Trans>
            </Link>
          )}
        </header>

        <div className="menu-banners">
          {error && (
            <Banner
              kind="erreur"
              lead={error.lead}
              action={
                error.retry && (
                  <Button variant="link" size="sm" className="banner__retry" onClick={error.retry} disabled={!!busy}>
                    <Trans>Réessayer</Trans>
                  </Button>
                )
              }
            >
              {error.text}
            </Banner>
          )}
          {showAgeBanner && current && (
            <Banner kind="info" lead={t`Âge de ${childName} inconnu sur cet appareil.`}>
              <Trans>
                Les pots ne sont pas filtrés selon son âge.{' '}
                <Link to="/enfants/$id" params={{ id: String(current.id) }} className="menu-banners__link">
                  Ajouter sa date de naissance
                </Link>
              </Trans>
            </Banner>
          )}
          {(menuData?.missingLunchGroups.length ?? 0) > 0 && (
            <Banner kind="alerte" lead={t`Variété limitée :`}>
              <MissingGroups groups={menuData!.missingLunchGroups} />
            </Banner>
          )}
          {status === 'draft' && ownReserved.length > 0 && (
            <Banner kind="info" lead={reservedLead(reservedCount)}>
              <Trans>
                dans le menu non validé de la {reservedWeeks} : ils ne sont pas proposés ici tant que ce menu n'est pas
                validé.
              </Trans>
            </Banner>
          )}
          {status === 'draft' &&
            otherReserved.map((w) => {
              const childName = w.childName
              const otherWeek = lower(weekRangeLabel(i18n, w.weekStart))
              return (
                <Banner key={`${w.childId}:${w.weekStart}`} kind="info" lead={reservedLead(w.count)}>
                  {w.weekStart === weekStart ? (
                    <Trans>
                      dans le menu non validé de {childName} : ils ne sont pas proposés ici tant que ce menu n'est pas
                      validé.
                    </Trans>
                  ) : (
                    <Trans>
                      dans le menu non validé de {childName} pour la {otherWeek} : ils ne sont pas proposés ici tant que
                      ce menu n'est pas validé.
                    </Trans>
                  )}
                </Banner>
              )
            })}
          {!readOnly && fallbackDays.length > 0 && (
            <Banner kind="alerte" lead={t`Plus assez de pots du soir :`}>
              <Trans>des pots végétariens du midi les remplacent {fallbackList}. Pense à en racheter !</Trans>
            </Banner>
          )}
        </div>

        {promptEntry && (
          <RatePrompt
            entry={promptEntry}
            busy={rating}
            onRate={(r) => void rate({ productId: promptEntry.productId!, name: promptEntry.productName! }, r)}
          />
        )}

        {status === 'none' && readOnly ? (
          <div className="menu-empty">
            <EmptyState
              illustration="menu"
              title={t`Pas de menu cette semaine-là`}
              secondary={
                <Link to="/" search={{}} className="menu-empty__link">
                  <Trans>Revenir à cette semaine</Trans>
                </Link>
              }
            >
              <Trans>Aucun menu n'a été préparé pour la {weekLabel}.</Trans>
            </EmptyState>
          </div>
        ) : status === 'none' ? (
          <div className="menu-empty">
            <EmptyState
              illustration="menu"
              title={t`Pas encore de menu cette semaine`}
              secondary={
                <Link to="/scan" className="menu-empty__link">
                  <Trans>Ou scanner d'abord des pots</Trans>
                </Link>
              }
            >
              {reservedStock > 0 ? (
                <Trans>
                  Il y a <Plural value={stockTotal} one="# pot" other="# pots" /> en stock, dont{' '}
                  <Plural value={reservedStock} one="# déjà prévu" other="# déjà prévus" /> dans un autre menu. Génère un
                  menu : 14 pots, midi et soir, du lundi au dimanche.
                </Trans>
              ) : (
                <Trans>
                  Il y a <Plural value={stockTotal} one="# pot" other="# pots" /> en stock. Génère un menu : 14 pots, midi
                  et soir, du lundi au dimanche.
                </Trans>
              )}
            </EmptyState>
          </div>
        ) : (
          <>
            {/* Mobile : cartes jour */}
            <div className="days">
              {days.map((d) => {
                const isToday = d.day === today
                return (
                  <section key={d.day} className={`day${isToday ? ' is-today' : ''}`} aria-label={dayLabel(i18n, d.day)}>
                    <h2 className="day__title">
                      {dayLabel(i18n, d.day)}
                      {isToday && <StatusBadge kind="aujourdhui" />}
                    </h2>
                    {[d.midi, d.soir].map(
                      (e) =>
                        e && (
                          <MealCell
                            key={e.id}
                            entry={e}
                            selected={sheetId === e.id}
                            childAgeMonths={ageMonths}
                            onReplace={readOnly ? undefined : () => setSheetId(e.id)}
                            onZoom={() => setPhotoId(e.id)}
                            onRate={() => setRateId(e.id)}
                          />
                        ),
                    )}
                  </section>
                )
              })}
            </div>

            {/* Ordinateur : grille jours × créneaux */}
            <div className="week-grid" role="table" aria-label={t`Menu de la semaine`}>
              <div className="week-grid__head" role="row">
                <span role="columnheader" className="week-grid__corner" />
                <span role="columnheader">
                  ☀ <Trans>Midi</Trans>
                </span>
                <span role="columnheader">
                  ☾ <Trans>Soir</Trans>
                </span>
              </div>
              {days.map((d) => {
                const isToday = d.day === today
                return (
                  <div key={d.day} role="row" className={`week-grid__row${isToday ? ' is-today' : ''}`}>
                    <div role="rowheader" className="week-grid__day">
                      <span>{dayLabel(i18n, d.day)}</span>
                      {isToday && <StatusBadge kind="aujourdhui" />}
                    </div>
                    {[d.midi, d.soir].map((e, i) => (
                      <div role="cell" key={e?.id ?? i} className="week-grid__cell">
                        {e && (
                          <MealCell
                            entry={e}
                            selected={sheetId === e.id}
                            showSlotLabel={false}
                            childAgeMonths={ageMonths}
                            onReplace={readOnly ? undefined : () => setSheetId(e.id)}
                            onZoom={() => setPhotoId(e.id)}
                            onRate={() => setRateId(e.id)}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {status !== 'validated' && !readOnly && <div className="menu-actions">{actions(false)}</div>}

      <ReplaceSheet
        entry={sheetEntry}
        validated={status === 'validated'}
        busy={busy === 'replace'}
        ageMonths={ageMonths}
        childName={childName}
        onPick={(alt) => sheetEntry && void replace(sheetEntry, alt)}
        onClose={() => setSheetId(null)}
      />
      <RatingSheet
        target={
          rateEntry?.productId
            ? {
                productId: rateEntry.productId,
                name: rateEntry.productName!,
                brand: rateEntry.productBrand,
                imageUrl: rateEntry.productImage,
                rating: rateEntry.productRating,
              }
            : null
        }
        busy={rating}
        onClose={() => setRateId(null)}
        onRate={async (r) => {
          if (!rateEntry?.productId) return
          if (await rate({ productId: rateEntry.productId, name: rateEntry.productName! }, r)) setRateId(null)
        }}
      />
      <PhotoLightbox
        entry={photoEntry}
        onClose={() => setPhotoId(null)}
        onReplace={
          readOnly
            ? undefined
            : () => {
                const id = photoId
                setPhotoId(null)
                setSheetId(id)
              }
        }
      />
    </div>
  )
}

function StatePill({ status, className = '' }: { status: 'draft' | 'validated'; className?: string }) {
  return status === 'draft' ? (
    <span className={`state-pill state-pill--draft ${className}`}>
      <Trans>Brouillon</Trans>
    </span>
  ) : (
    <span className={`state-pill state-pill--valid ${className}`}>
      <Trans>✓ Validé — stock décompté</Trans>
    </span>
  )
}

// « aucun pot viande ni poisson en stock pour le midi. … » : une phrase par
// nombre de types manquants (la négation « ni » ne passe pas par joinList).
function MissingGroups({ groups }: { groups: string[] }) {
  const { i18n } = useLingui()
  const [a, b, c] = groups.map((g) => (GROUP_LABELS[g] ? i18n._(GROUP_LABELS[g]) : g))
  if (c) {
    return (
      <Trans>
        aucun pot {a} ni {b} ni {c} en stock pour le midi. Certains pots reviennent plusieurs fois.
      </Trans>
    )
  }
  if (b) {
    return (
      <Trans>
        aucun pot {a} ni {b} en stock pour le midi. Certains pots reviennent plusieurs fois.
      </Trans>
    )
  }
  return <Trans>aucun pot {a} en stock pour le midi. Certains pots reviennent plusieurs fois.</Trans>
}
