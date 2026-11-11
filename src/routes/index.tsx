import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { generateMenu, getMenuForWeek, getWeekInfo, replaceEntry, validateMenu } from '../server/menu'
import { Banner, Button, EmptyState, StatusBadge, useToast } from '../components/ui'
import { MealCell } from '../components/menu/MealCell'
import { ReplaceSheet } from '../components/menu/ReplaceSheet'
import { PhotoLightbox } from '../components/menu/PhotoLightbox'
import { RatingSheet } from '../components/rating/RatingSheet'
import { RatePrompt, useRatePrompt } from '../components/rating/RatePrompt'
import { useRate } from '../components/rating/useRate'
import { isFallback } from '../components/menu/types'
import type { Alternative, MenuEntry } from '../components/menu/types'
import { dayLabel, dayName, joinFr, weekRangeLabel } from '../lib/dates'
import { errorText, isNetworkError } from '../lib/errors'
import { useToday } from '../lib/useToday'

export const Route = createFileRoute('/')({
  loader: async () => {
    const [menuData, week] = await Promise.all([getMenuForWeek({ data: {} }), getWeekInfo()])
    return { menuData, week }
  },
  component: MenuPage,
})

const GROUP_LABELS: Record<string, string> = { viande: 'viande', poisson: 'poisson', vege: 'végétarien' }

type Day = { day: string; midi?: MenuEntry; soir?: MenuEntry }
type BannerState = { lead: string; text: string; retry?: () => void } | null

function MenuPage() {
  const { menuData, week } = Route.useLoaderData()
  const router = useRouter()
  const toast = useToast()
  const today = useToday()
  const [busy, setBusy] = useState<null | 'generate' | 'validate' | 'replace'>(null)
  const [error, setError] = useState<BannerState>(null)
  const [sheetId, setSheetId] = useState<number | null>(null)
  const [photoId, setPhotoId] = useState<number | null>(null)
  const [rateId, setRateId] = useState<number | null>(null)
  const { rate, busy: rating } = useRate()

  const status = menuData ? menuData.menu.status : 'none'
  const entries = menuData?.entries ?? []
  const weekStart = menuData?.menu.weekStart ?? week.weekStart
  const potCount = entries.filter((e) => e.productId).length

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
  const fallbackDays = entries.filter(isFallback).map((e) => dayName(e.day))

  // Exécute une action ; une erreur s'affiche en bandeau en tête du menu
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
              lead: 'Pas de connexion.',
              text: `${failText}, réessaie dans un instant.`,
              retry: () => void run(kind, fn, failText),
            }
          : { lead: 'Impossible.', text: errorText(e) },
      )
      return false
    } finally {
      setBusy(null)
    }
  }

  const generate = () => run('generate', () => generateMenu({ data: {} }), "Le menu n'a pas pu être régénéré")
  const validate = async () => {
    if (!menuData) return
    const ok = await run('validate', () => validateMenu({ data: { menuId: menuData.menu.id } }), "Le menu n'a pas pu être validé")
    if (ok) toast({ kind: 'succes', message: `✓ Menu validé · ${potCount} pots retirés du stock` })
  }

  const replace = async (entry: MenuEntry, alt: Alternative) => {
    const previous = entry.productId
    const ok = await run(
      'replace',
      () => replaceEntry({ data: { entryId: entry.id, productId: alt.productId } }),
      "Le pot n'a pas pu être remplacé",
    )
    if (!ok) {
      // La feuille est ouverte par-dessus le bandeau : on prévient aussi par toast
      toast({
        kind: 'erreur',
        message: "Le pot n'a pas pu être remplacé",
        action: { label: 'Réessayer', onClick: () => void replace(entry, alt) },
      })
      return
    }
    setSheetId(null)
    toast({
      kind: 'neutre',
      message: 'Pot remplacé',
      action: previous
        ? {
            label: 'Annuler',
            onClick: () =>
              void run(
                'replace',
                () => replaceEntry({ data: { entryId: entry.id, productId: previous } }),
                "Le remplacement n'a pas pu être annulé",
              ),
          }
        : undefined,
    })
  }

  const actions = (desktop: boolean) =>
    status === 'draft' ? (
      <>
        <Button
          variant="secondary"
          size={desktop ? 'sm' : 'md'}
          className="menu-actions__regen"
          onClick={generate}
          loading={busy === 'generate'}
          loadingLabel="Génération…"
          disabled={!!busy}
        >
          ↻ Régénérer
        </Button>
        <Button
          size={desktop ? 'sm' : 'md'}
          className="menu-actions__validate"
          onClick={validate}
          loading={busy === 'validate'}
          loadingLabel="Validation…"
          disabled={!!busy || potCount === 0}
        >
          Valider · retirer {potCount} pots
        </Button>
      </>
    ) : status === 'none' ? (
      <Button
        size={desktop ? 'sm' : 'xl'}
        block={!desktop}
        onClick={generate}
        loading={busy === 'generate'}
        loadingLabel="Génération…"
      >
        Générer le menu
      </Button>
    ) : null

  return (
    <div className={`menu-page${sheetEntry ? ' has-panel' : ''}`}>
      <div className="menu-main">
        <header className="menu-head">
          <div className="weeknav">
            <button type="button" className="weeknav__arrow" disabled aria-label="Semaine précédente (bientôt)">
              ‹
            </button>
            <div className="weeknav__titles">
              <span className="weeknav__range">{weekRangeLabel(weekStart)}</span>
              <h1 className="weeknav__title">Menu de la semaine</h1>
            </div>
            <button type="button" className="weeknav__arrow" disabled aria-label="Semaine suivante (bientôt)">
              ›
            </button>
            {status !== 'none' && <StatePill status={status} className="menu-head__pill-desk" />}
            <div className="menu-head__actions">{actions(true)}</div>
          </div>
          {status !== 'none' && (
            <div className="menu-head__status">
              <StatePill status={status} />
              <span>Touche un pot pour le changer</span>
            </div>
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
                    Réessayer
                  </Button>
                )
              }
            >
              {error.text}
            </Banner>
          )}
          {(menuData?.missingLunchGroups.length ?? 0) > 0 && (
            <Banner kind="alerte" lead="Variété limitée :">
              aucun pot {menuData!.missingLunchGroups.map((g) => GROUP_LABELS[g] ?? g).join(' ni ')} en stock pour
              le midi. Certains pots reviennent plusieurs fois.
            </Banner>
          )}
          {fallbackDays.length > 0 && (
            <Banner kind="alerte" lead="Plus assez de pots du soir :">
              des pots végétariens du midi les remplacent {joinFr(fallbackDays)}. Pense à en racheter !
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

        {status === 'none' ? (
          <div className="menu-empty">
            <EmptyState
              illustration="menu"
              title="Pas encore de menu cette semaine"
              secondary={
                <Link to="/scan" className="menu-empty__link">
                  Ou scanner d'abord des pots
                </Link>
              }
            >
              Il y a {week.stockTotal} pot{week.stockTotal > 1 ? 's' : ''} en stock. Génère un menu : 14 pots, midi et
              soir, du lundi au dimanche.
            </EmptyState>
          </div>
        ) : (
          <>
            {/* Mobile : cartes jour */}
            <div className="days">
              {days.map((d) => {
                const isToday = d.day === today
                return (
                  <section key={d.day} className={`day${isToday ? ' is-today' : ''}`} aria-label={dayLabel(d.day)}>
                    <h2 className="day__title">
                      {dayLabel(d.day)}
                      {isToday && <StatusBadge kind="aujourdhui" />}
                    </h2>
                    {[d.midi, d.soir].map(
                      (e) =>
                        e && (
                          <MealCell
                            key={e.id}
                            entry={e}
                            selected={sheetId === e.id}
                            onReplace={() => setSheetId(e.id)}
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
            <div className="week-grid" role="table" aria-label="Menu de la semaine">
              <div className="week-grid__head" role="row">
                <span role="columnheader" className="week-grid__corner" />
                <span role="columnheader">☀ Midi</span>
                <span role="columnheader">☾ Soir</span>
              </div>
              {days.map((d) => {
                const isToday = d.day === today
                return (
                  <div key={d.day} role="row" className={`week-grid__row${isToday ? ' is-today' : ''}`}>
                    <div role="rowheader" className="week-grid__day">
                      <span>{dayLabel(d.day)}</span>
                      {isToday && <StatusBadge kind="aujourdhui" />}
                    </div>
                    {[d.midi, d.soir].map((e, i) => (
                      <div role="cell" key={e?.id ?? i} className="week-grid__cell">
                        {e && (
                          <MealCell
                            entry={e}
                            selected={sheetId === e.id}
                            showSlotLabel={false}
                            onReplace={() => setSheetId(e.id)}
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

      {status !== 'validated' && <div className="menu-actions">{actions(false)}</div>}

      <ReplaceSheet
        entry={sheetEntry}
        validated={status === 'validated'}
        busy={busy === 'replace'}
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
        onReplace={() => {
          const id = photoId
          setPhotoId(null)
          setSheetId(id)
        }}
      />
    </div>
  )
}

function StatePill({ status, className = '' }: { status: 'draft' | 'validated'; className?: string }) {
  return status === 'draft' ? (
    <span className={`state-pill state-pill--draft ${className}`}>Brouillon</span>
  ) : (
    <span className={`state-pill state-pill--valid ${className}`}>✓ Validé — stock décompté</span>
  )
}
