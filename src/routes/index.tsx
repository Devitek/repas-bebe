import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { msg, plural } from '@lingui/core/macro'
import type { MessageDescriptor } from '@lingui/core'
import {
  generateMenu,
  getMenuForWeek,
  getWeekInfo,
  markNotServed,
  markServed,
  replaceEntry,
  setMealHome,
  setWeekPlanning,
  validateMenu,
} from '../server/menu'
import { Banner, Button, EmptyState, StatusBadge, useToast } from '../components/ui'
import { MealCell } from '../components/menu/MealCell'
import { ChildSwitcher } from '../components/profile/ChildSwitcher'
import { ReplaceSheet } from '../components/menu/ReplaceSheet'
import { PhotoLightbox } from '../components/menu/PhotoLightbox'
import { AwaySheet } from '../components/menu/AwaySheet'
import { NotServedSheet, SkippedSheet } from '../components/menu/NotServedSheet'
import type { SkipReason } from '../db/schema'
import type { AwayCell } from '../components/menu/AwaySheet'
import { PlanningSheet } from '../components/menu/PlanningSheet'
import { MenuIcon } from '../components/menu/icons'
import { cellHome, firstEditableDay } from '../components/menu/home'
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
import { adjustedCount, homeCount } from '../lib/planning'
import type { Slot } from '../lib/planning'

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
  const [busy, setBusy] = useState<null | 'generate' | 'validate' | 'replace' | 'home' | 'planning' | 'skip'>(null)
  const [error, setError] = useState<BannerState>(null)
  const [sheetId, setSheetId] = useState<number | null>(null)
  // Feuille ouverte sur une case « Pas servi » (32d) plutôt que la feuille du
  // repas : fixé à l'ouverture, pour que la feuille ne bascule pas pendant
  // « Finalement servi ».
  const [sheetSkipped, setSheetSkipped] = useState(false)
  // Feuille « Pas servi » (32b) : case concernée
  const [nsId, setNsId] = useState<number | null>(null)
  const [photoId, setPhotoId] = useState<number | null>(null)
  const [rateId, setRateId] = useState<number | null>(null)
  const [awayCell, setAwayCell] = useState<AwayCell | null>(null)
  const [planningOpen, setPlanningOpen] = useState(false)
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
  // Repas à la maison cette semaine (planning + ajustements) : les autres
  // cases sont « Pas à la maison », sans pot
  const home = week.home
  const allAway = homeCount(home.mask) === 0
  const homeMeals = homeCount(home.mask)
  const adjusted = adjustedCount(home.mask, home.planningMask)
  const homeOf = (e: MenuEntry) => cellHome(home, weekStart, e.day, e.slot)
  // Pots que la validation retirera du stock (les cases « Pas servi » n'en retirent pas)
  const potCount = entries.filter((e) => e.productId && !e.skipReason && homeOf(e).home).length
  // Aujourd'hui et les jours à venir (semaine non passée) se changent encore
  const fromDay = readOnly ? 7 : firstEditableDay(weekStart, today)
  const editableDay = (day: string) => !readOnly && !!today && day >= today
  // « Pas servi » : repas passé ou du jour, à la maison, avec un pot. Possible
  // aussi sur une semaine passée (le dîner de dimanche, signalé lundi).
  const canSkip = (e: MenuEntry) => !!today && e.day <= today && !!e.productId && !e.skipReason && homeOf(e).home
  const { stockTotal, reserved: reservedStock } = week

  // Changement de semaine : on referme feuilles et bandeau d'erreur
  useEffect(() => {
    setError(null)
    setSheetId(null)
    setNsId(null)
    setPhotoId(null)
    setRateId(null)
    setAwayCell(null)
    setPlanningOpen(false)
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
  const nsEntry = entries.find((e) => e.id === nsId) ?? null
  // « Il a aimé ? » ne porte jamais sur un pot non servi
  const servedEntries = useMemo(() => entries.filter((e) => !e.skipReason), [entries])
  const promptEntry = useRatePrompt(servedEntries)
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

  // « Pas à la maison » (feuille du repas) ou « Réintégrer ce repas »
  // productId : pot à remettre en réintégrant (« Annuler »)
  const setHomeMeal = (day: string, slot: Slot, isHome: boolean, productId?: number) =>
    run(
      'home',
      () =>
        setMealHome({
          data: {
            weekStart,
            day,
            slot,
            home: isHome,
            today: isoLocal(new Date()),
            ageMonths: ageMonths ?? undefined,
            productId,
          },
        }),
      isHome
        ? t`Le repas n'a pas pu être réintégré, réessaie dans un instant.`
        : t`Le repas n'a pas pu être retiré, réessaie dans un instant.`,
    )

  const reintegrate = async (day: string, slot: Slot) => {
    const ok = await setHomeMeal(day, slot, true)
    if (!ok) {
      toast({
        kind: 'erreur',
        message: t`Le repas n'a pas pu être réintégré`,
        action: { label: t`Réessayer`, onClick: () => void reintegrate(day, slot) },
      })
      return
    }
    setAwayCell(null)
    toast({ kind: 'succes', message: t`↺ Repas réintégré` })
  }

  const markAway = async (entry: MenuEntry) => {
    const hadPot = !!entry.productId && status === 'validated'
    const ok = await setHomeMeal(entry.day, entry.slot, false)
    if (!ok) {
      toast({
        kind: 'erreur',
        message: t`Le repas n'a pas pu être retiré`,
        action: { label: t`Réessayer`, onClick: () => void markAway(entry) },
      })
      return
    }
    setSheetId(null)
    toast({
      kind: 'neutre',
      message: hadPot ? t`Pas à la maison · pot remis en stock` : t`Repas marqué « Pas à la maison »`,
      action: {
        label: t`Annuler`,
        onClick: () => void setHomeMeal(entry.day, entry.slot, true, entry.productId ?? undefined),
      },
    })
  }

  // « Pas servi » (32b) : la case passe aussitôt en « Pas servi » ; si le menu
  // est validé, le pot revient dans le stock (toast 32c, « Annuler »).
  // Rappelé sur une case déjà non servie : seuls le motif et la note changent.
  const notServed = async (entry: MenuEntry, reason: SkipReason, note: string) => {
    const editing = !!entry.skipReason
    const wasValidated = status === 'validated'
    let stock = null as number | null
    const ok = await run(
      'skip',
      async () => {
        const res = await markNotServed({
          data: { entryId: entry.id, reason, note: note || null, today: isoLocal(new Date()) },
        })
        stock = res?.entries.find((x) => x.id === entry.id)?.productStock ?? null
      },
      t`Le repas n'a pas pu être marqué « Pas servi », réessaie dans un instant.`,
    )
    if (!ok) {
      toast({
        kind: 'erreur',
        message: t`Le repas n'a pas pu être marqué « Pas servi »`,
        action: { label: t`Réessayer`, onClick: () => void notServed(entry, reason, note) },
      })
      return
    }
    setNsId(null)
    if (editing) {
      toast({ kind: 'neutre', message: t`Motif enregistré` })
      return
    }
    const pot = entry.productName ?? ''
    const inStock = stock
    toast({
      kind: 'neutre',
      message: wasValidated ? (
        <>
          <Trans>Pot remis en stock</Trans>
          <span className="menu-toast__sub">
            {inStock !== null ? <Trans>{pot} · {inStock} en stock</Trans> : pot}
          </span>
        </>
      ) : (
        t`Repas marqué « Pas servi »`
      ),
      action: {
        label: t`Annuler`,
        onClick: () =>
          void run(
            'skip',
            () => markServed({ data: { entryId: entry.id } }),
            t`« Pas servi » n'a pas pu être annulé, réessaie dans un instant.`,
          ),
      },
    })
  }

  // « Finalement servi » (32d) : le pot est de nouveau retiré du stock si le
  // menu est validé ; « Annuler » remet le motif et la note.
  const served = async (entry: MenuEntry) => {
    const reason = entry.skipReason
    const note = entry.skipNote
    const wasValidated = status === 'validated'
    const ok = await run(
      'skip',
      () => markServed({ data: { entryId: entry.id } }),
      t`Le repas n'a pas pu être marqué servi, réessaie dans un instant.`,
    )
    if (!ok) {
      toast({
        kind: 'erreur',
        message: t`Le repas n'a pas pu être marqué servi`,
        action: { label: t`Réessayer`, onClick: () => void served(entry) },
      })
      return
    }
    setSheetId(null)
    toast({
      kind: 'neutre',
      message: wasValidated ? t`Finalement servi · pot retiré du stock` : t`Finalement servi`,
      action: reason
        ? {
            label: t`Annuler`,
            onClick: () =>
              void run(
                'skip',
                () => markNotServed({ data: { entryId: entry.id, reason, note, today: isoLocal(new Date()) } }),
                t`« Finalement servi » n'a pas pu être annulé, réessaie dans un instant.`,
              ),
          }
        : undefined,
    })
  }

  const applyPlanning = async (planningId: number) => {
    const name = week.plannings.find((p) => p.id === planningId)?.name ?? ''
    const ok = await run(
      'planning',
      () =>
        setWeekPlanning({
          data: { weekStart, planningId, today: isoLocal(new Date()), ageMonths: ageMonths ?? undefined },
        }),
      t`Le planning n'a pas pu être changé, réessaie dans un instant.`,
    )
    if (!ok) {
      toast({
        kind: 'erreur',
        message: t`Le planning n'a pas pu être changé`,
        action: { label: t`Réessayer`, onClick: () => void applyPlanning(planningId) },
      })
      return
    }
    setPlanningOpen(false)
    toast({ kind: 'succes', message: t`✓ Planning « ${name} » appliqué` })
  }

  // Une seule feuille à la fois
  const openSheet = (id: number) => {
    setAwayCell(null)
    setPlanningOpen(false)
    setNsId(null)
    setSheetSkipped(!!entries.find((e) => e.id === id)?.skipReason)
    setSheetId(id)
  }
  const openAway = (cell: AwayCell) => {
    setSheetId(null)
    setNsId(null)
    setPlanningOpen(false)
    setAwayCell(cell)
  }
  const openPlanning = () => {
    setSheetId(null)
    setNsId(null)
    setAwayCell(null)
    setPlanningOpen(true)
  }
  // Feuille « Pas servi » (32b), depuis la feuille du repas ou « Modifier le motif ou la note »
  const openNotServed = (id: number) => {
    setSheetId(null)
    setAwayCell(null)
    setPlanningOpen(false)
    setNsId(id)
  }
  // « Réintégrer un repas » (semaine sans repas à la maison) : premier repas à venir
  const firstUpcoming = () => {
    if (!today) return
    const day = today > weekStart ? today : weekStart
    openAway({ day, slot: 'midi', adjusted: false, editable: true })
  }

  // Pastille du planning de la semaine (non cliquable sur une semaine passée)
  const planningLabel = home.planningName ?? t`Planning supprimé`
  const planningPill = (className = '') => {
    const content = (
      <>
        <MenuIcon name="home" size={16} />
        <span className="sr-only">
          <Trans>Planning de la semaine :</Trans>
        </span>
        <span className="plan-pill__name">{planningLabel}</span>
        {adjusted > 0 && (
          <span className="plan-pill__adj">
            <Plural value={adjusted} one="· # ajustement" other="· # ajustements" />
          </span>
        )}
        {!readOnly && <MenuIcon name="down" size={16} />}
      </>
    )
    return readOnly ? (
      <span className={`plan-pill is-static ${className}`}>{content}</span>
    ) : (
      <button
        type="button"
        className={`plan-pill${planningOpen ? ' is-open' : ''} ${className}`}
        onClick={openPlanning}
        aria-haspopup="dialog"
      >
        {content}
      </button>
    )
  }

  // Case repas : « Pas à la maison » (planning ou exclu cette semaine), réintégrée, ou normale
  const mealCell = (e: MenuEntry, desktop: boolean) => {
    const h = homeOf(e)
    const editable = editableDay(e.day)
    const away = h.home ? null : { adjusted: h.planned, planningName: home.planningName }
    const selected = away ? awayCell?.day === e.day && awayCell.slot === e.slot : sheetId === e.id || nsId === e.id
    return (
      <MealCell
        key={e.id}
        entry={e}
        selected={selected}
        showSlotLabel={!desktop}
        childAgeMonths={ageMonths}
        away={away}
        reintegrated={h.home && !h.planned}
        onAway={
          away && editable ? () => openAway({ day: e.day, slot: e.slot, adjusted: h.planned, editable }) : undefined
        }
        onReplace={
          // Semaine passée : seulement « Pas servi » (ou sa feuille), pas de remplacement
          !readOnly
            ? () => openSheet(e.id)
            : e.skipReason
              ? () => openSheet(e.id)
              : canSkip(e)
                ? () => openNotServed(e.id)
                : undefined
        }
        skipOnly={readOnly}
        onZoom={() => setPhotoId(e.id)}
        onRate={() => setRateId(e.id)}
      />
    )
  }

  const actions = (desktop: boolean) =>
    readOnly || allAway ? null : status === 'draft' ? (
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
    <div className={`menu-page${sheetEntry || nsEntry || awayCell || planningOpen ? ' has-panel' : ''}`}>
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
            {planningPill('plan-pill--desk')}
            {!isCurrent && (
              <Link to="/" search={{}} className="weeknav__today weeknav__today--desk">
                <Trans>Revenir à cette semaine</Trans>
              </Link>
            )}
            <div className="menu-head__actions">{actions(true)}</div>
          </div>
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
            {planningPill()}
          </div>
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
        ) : allAway && !readOnly ? (
          <div className="menu-empty">
            <EmptyState
              illustration="menu"
              title={t`Aucun repas à la maison cette semaine`}
              action={
                <Button size="xl" block icon={<MenuIcon name="home" size={20} />} onClick={openPlanning}>
                  <Trans>Changer le planning</Trans>
                </Button>
              }
              secondary={
                <Button variant="link" className="menu-empty__link" onClick={firstUpcoming} disabled={!today}>
                  <Trans>Réintégrer un repas</Trans>
                </Button>
              }
            >
              <Trans>
                Les 14 repas de {childName} sont marqués « Pas à la maison ». Aucun pot n'est prévu, rien n'est retiré du
                stock.
              </Trans>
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
                  <Plural value={reservedStock} one="# déjà prévu" other="# déjà prévus" /> dans un autre menu.
                </Trans>
              ) : (
                <Trans>
                  Il y a <Plural value={stockTotal} one="# pot" other="# pots" /> en stock.
                </Trans>
              )}{' '}
              {homeMeals === 14 ? (
                <Trans>Génère un menu : 14 pots, midi et soir, du lundi au dimanche.</Trans>
              ) : (
                <Trans>
                  Génère un menu : <Plural value={homeMeals} one="# pot" other="# pots" />, pour les repas à la maison.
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
                    {[d.midi, d.soir].map((e) => e && mealCell(e, false))}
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
                        {e && mealCell(e, true)}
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
        entry={sheetSkipped ? null : sheetEntry}
        validated={status === 'validated'}
        busy={busy === 'replace' || busy === 'home'}
        ageMonths={ageMonths}
        childName={childName}
        today={today}
        onAway={sheetEntry && editableDay(sheetEntry.day) ? () => void markAway(sheetEntry) : undefined}
        onNotServed={sheetEntry && canSkip(sheetEntry) ? () => openNotServed(sheetEntry.id) : undefined}
        onPick={(alt) => sheetEntry && void replace(sheetEntry, alt)}
        onClose={() => setSheetId(null)}
      />
      <SkippedSheet
        entry={sheetSkipped ? sheetEntry : null}
        validated={status === 'validated'}
        busy={busy === 'skip'}
        onEdit={!sheetEntry ? undefined : () => openNotServed(sheetEntry.id)}
        onServed={!sheetEntry ? undefined : () => void served(sheetEntry)}
        onClose={() => setSheetId(null)}
      />
      <NotServedSheet
        entry={nsEntry}
        validated={status === 'validated'}
        childName={childName}
        busy={busy === 'skip'}
        onSubmit={(reason, note) => nsEntry && void notServed(nsEntry, reason, note)}
        onClose={() => setNsId(null)}
      />
      <AwaySheet
        cell={awayCell}
        planningName={home.planningName}
        childName={childName}
        menuStatus={status}
        busy={busy === 'home'}
        onReintegrate={() => awayCell && void reintegrate(awayCell.day, awayCell.slot)}
        onClose={() => setAwayCell(null)}
      />
      <PlanningSheet
        open={planningOpen}
        onClose={() => setPlanningOpen(false)}
        weekStart={weekStart}
        childName={childName}
        home={home}
        plannings={week.plannings}
        menuStatus={status}
        entries={entries}
        fromDay={fromDay}
        busy={busy === 'planning'}
        onApply={(id) => void applyPlanning(id)}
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
                if (id !== null) openSheet(id)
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
