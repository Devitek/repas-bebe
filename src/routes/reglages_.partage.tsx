import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { BackLink } from '../components/Nav'
import { Banner, Button, LoadingLine, useToast } from '../components/ui'
import { Ico } from '../components/profile/ChildSwitcher'
import { ShareIcon } from '../components/share/icons'
import { PrivacyNote, ShareConsent, ShareNote, ShareProgress } from '../components/share/ShareSteps'
import { ShareGroups, ShareNothing, ShareThanks } from '../components/share/ShareList'
import { ShareDetailSheet, ShareSendSheet } from '../components/share/ShareSheets'
import { lotIssueUrl, lotJson } from '../components/share/format'
import type { ShareItem, ShareList } from '../components/share/format'
import { getShareStatus, listShareCorrections, markShared, startShareComparison, undoShared } from '../server/share'
import { listProducts } from '../server/products'
import { errorText } from '../lib/errors'

// « Partager mes corrections » (brief n° 4, 40b à 40h) : page de détail « ‹ Réglages ».
// La comparaison tourne sur le serveur (on peut quitter la page) ; la page
// interroge son état toutes les 2 s tant qu'elle tourne.
// Fichier `reglages_.partage` : page à part entière, pas enfant de /reglages.
export const Route = createFileRoute('/reglages_/partage')({ component: SharePage })

const POLL_MS = 2000

type View =
  | { kind: 'loading' }
  | { kind: 'consent' }
  | { kind: 'progress'; done: number; total: number; listing: boolean }
  | { kind: 'failed'; missing: number }
  | { kind: 'error'; message: string }
  | { kind: 'list'; data: ShareList }

type Thanks = {
  count: number
  productIds: number[]
  previous: { productId: number; fingerprint: string; sentAt: string }[]
}

type Send = { items: ShareItem[]; url: string; fits: boolean; copied: boolean }

// Corrections que le parent a décochées (« garder pour moi ») : gardées sur
// cet appareil, par empreinte (une correction modifiée redevient cochée).
const KEPT_KEY = 'repas-bebe:share-kept'
const keptKey = (i: ShareItem) => `${i.productId}:${i.fingerprint}`
function readKept(): Set<string> {
  try {
    const raw = localStorage.getItem(KEPT_KEY)
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}
function writeKept(kept: Set<string>) {
  try {
    localStorage.setItem(KEPT_KEY, JSON.stringify([...kept]))
  } catch {
    // Stockage indisponible (navigation privée) : le choix vaut pour la visite
  }
}

/** Cochées par défaut : nouvelles et différentes, sauf celles gardées pour soi. */
function defaultSelection(items: ShareItem[]): Set<number> {
  const kept = readKept()
  return new Set(items.filter((i) => i.group !== 'sent' && !kept.has(keptKey(i))).map((i) => i.productId))
}

function SharePage() {
  const { t, i18n } = useLingui()
  const navigate = useNavigate()
  const toast = useToast()
  const [view, setView] = useState<View>({ kind: 'loading' })
  const [sharedAt, setSharedAt] = useState<string | null>(null)
  const [products, setProducts] = useState<number | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [detailId, setDetailId] = useState<number | null>(null)
  const [send, setSend] = useState<Send | null>(null)
  const [opening, setOpening] = useState(false)
  const [thanks, setThanks] = useState<Thanks | null>(null)
  const [undoing, setUndoing] = useState(false)
  const [busy, setBusy] = useState(false)

  const alive = useRef(true)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Lancement automatique de la comparaison : une fois par visite (pas de boucle)
  const autoStarted = useRef(false)
  const sharedRetried = useRef(false)

  const back = () => void navigate({ to: '/reglages', hash: 'base' })

  const showList = useCallback(async () => {
    setView((v) => (v.kind === 'progress' ? { ...v, listing: true } : v))
    const res = await listShareCorrections()
    if (!alive.current) return
    if (res.ready) {
      setSharedAt(res.sharedAt)
      setSelected(defaultSelection(res.items))
      setView({ kind: 'list', data: res })
      return
    }
    // Base pas téléchargée (accord demandé si elle est désactivée), ou fiches
    // manquantes : lancer la comparaison (une fois par visite pour les fiches)
    if ((res.reason === 'shared' && !sharedRetried.current) || !autoStarted.current) {
      if (res.reason === 'shared') sharedRetried.current = true
      autoStarted.current = true
      await start(false)
    } else {
      const s = await getShareStatus()
      if (alive.current) setView({ kind: 'failed', missing: s.missing })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const poll = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      let s: Awaited<ReturnType<typeof getShareStatus>>
      try {
        s = await getShareStatus()
      } catch {
        // Coupure passagère : on réessaie au prochain tour
        if (alive.current) poll()
        return
      }
      if (!alive.current) return
      setSharedAt(s.sharedAt)
      if (s.comparison.status === 'running') {
        setView({ kind: 'progress', done: s.comparison.done, total: s.comparison.total, listing: false })
        poll()
      } else if (s.missing > 0) {
        setView({ kind: 'failed', missing: s.missing })
      } else {
        try {
          await showList()
        } catch (e) {
          if (alive.current) setView({ kind: 'error', message: errorText(i18n, e) })
        }
      }
    }, POLL_MS)
  }, [showList, i18n])

  async function start(download: boolean) {
    const res = await startShareComparison({ data: { download } })
    if (!alive.current) return
    if (res.needsConsent) {
      setView({ kind: 'consent' })
      return
    }
    const c = res.comparison
    if (c.status === 'running') {
      setView({ kind: 'progress', done: c.done, total: c.total, listing: false })
      poll()
    } else {
      setView({ kind: 'progress', done: c.total, total: c.total, listing: true })
      await showList()
    }
  }

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn()
    } catch (e) {
      if (alive.current) setView({ kind: 'error', message: errorText(i18n, e) })
    }
  }

  // Premier affichage : état de la comparaison, puis liste ou lancement
  useEffect(() => {
    alive.current = true
    listProducts()
      .then((p) => alive.current && setProducts(p.length))
      .catch(() => {})
    void run(async () => {
      const s = await getShareStatus()
      if (!alive.current) return
      setSharedAt(s.sharedAt)
      if (s.comparison.status === 'running') {
        setView({ kind: 'progress', done: s.comparison.done, total: s.comparison.total, listing: false })
        poll()
      } else if (s.sharedAt === null || s.missing > 0) {
        autoStarted.current = true
        await start(false)
      } else {
        await showList()
      }
    })
    return () => {
      alive.current = false
      if (timer.current) clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const reload = () => run(showList)

  const download = async () => {
    setBusy(true)
    try {
      await start(true)
    } catch (e) {
      toast({ kind: 'erreur', message: errorText(i18n, e) })
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  const retry = () => {
    setView({ kind: 'loading' })
    void run(() => start(false))
  }

  // ---------- Liste ----------
  const items = view.kind === 'list' ? view.data.items : []
  const chosen = items.filter((i) => selected.has(i.productId))
  const chosenCount = chosen.length

  const toggle = (id: number) => {
    const item = items.find((i) => i.productId === id)
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      // Choix « garder pour moi » mémorisé pour les nouvelles et les différentes
      if (item && item.group !== 'sent') {
        const kept = readKept()
        if (next.has(id)) kept.delete(keptKey(item))
        else kept.add(keptKey(item))
        writeKept(kept)
      }
      return next
    })
  }

  const copyLot = async (list: ShareItem[]): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(lotJson(list, true))
      return true
    } catch {
      return false
    }
  }

  // « Partager N corrections » : prépare l'adresse ; lot trop long → copié
  const prepare = async () => {
    if (chosen.length === 0) return
    const { url, fits } = lotIssueUrl(chosen)
    const copied = fits ? true : await copyLot(chosen)
    setSend({ items: chosen, url, fits, copied })
  }

  const recopy = async () => {
    if (!send) return
    const copied = await copyLot(send.items)
    setSend({ ...send, copied })
    toast(copied ? { kind: 'succes', message: t`Lot copié` } : { kind: 'erreur', message: t`Le lot n'a pas pu être copié` })
  }

  // « Ouvrir GitHub » : le lot est marqué partagé dès l'ouverture
  const openGithub = async () => {
    if (!send) return
    window.open(send.url, '_blank', 'noopener,noreferrer')
    setOpening(true)
    try {
      const res = await markShared({
        data: { items: send.items.map((i) => ({ productId: i.productId, fingerprint: i.fingerprint })) },
      })
      setThanks({ count: send.items.length, productIds: send.items.map((i) => i.productId), previous: res.previous })
      setSend(null)
      window.scrollTo({ top: 0 })
      await reload()
    } catch (e) {
      toast({ kind: 'erreur', message: errorText(i18n, e) })
    } finally {
      if (alive.current) setOpening(false)
    }
  }

  // « Je ne l'ai pas envoyé » : retour à l'état d'avant
  const undo = async () => {
    if (!thanks) return
    setUndoing(true)
    try {
      await undoShared({ data: { productIds: thanks.productIds, previous: thanks.previous } })
      setThanks(null)
      await reload()
    } catch (e) {
      toast({ kind: 'erreur', message: errorText(i18n, e) })
    } finally {
      if (alive.current) setUndoing(false)
    }
  }

  // ---------- Rendu ----------
  let sub: ReactNode = null
  let body: ReactNode
  let bar: ReactNode = null

  switch (view.kind) {
    case 'loading':
      body = (
        <LoadingLine>
          <Trans>Chargement…</Trans>
        </LoadingLine>
      )
      break
    case 'progress':
      sub =
        products !== null ? (
          <Trans>On cherche ce que tu as corrigé à la main sur tes {products} produits.</Trans>
        ) : (
          <Trans>On cherche ce que tu as corrigé à la main sur tes produits.</Trans>
        )
      body = (
        <div className="share-stack">
          <ShareProgress done={view.done} total={view.total} sharedAt={sharedAt} listing={view.listing} />
          <Banner kind="info" lead={t`Tu peux quitter cette page.`}>
            <Trans>
              La comparaison continue sur ton serveur, et ta liste t'attendra ici, sur ce téléphone comme sur les autres.
            </Trans>
          </Banner>
          <ShareNote>
            <Trans>
              <b>Rien n'est envoyé pendant la comparaison.</b> L'app lit seulement Open Food Facts et la base partagée.
            </Trans>
          </ShareNote>
        </div>
      )
      bar = (
        <Button variant="secondary" size="xl" block onClick={back}>
          <Trans>Revenir aux Réglages</Trans>
        </Button>
      )
      break
    case 'consent':
      body = <ShareConsent />
      bar = (
        <Button
          size="xl"
          block
          icon={<ShareIcon name="download" size={18} />}
          onClick={() => void download()}
          loading={busy}
          loadingLabel={t`Téléchargement…`}
        >
          <Trans>Télécharger pour comparer</Trans>
        </Button>
      )
      break
    case 'failed': {
      const missingCodes = view.missing
      body = (
        <div className="share-stack">
          <Banner
            kind="erreur"
            lead={t`Open Food Facts n'a pas répondu pour tous les codes.`}
            action={
              <Button variant="link" size="sm" onClick={retry}>
                <Trans>Réessayer</Trans>
              </Button>
            }
          >
            <Plural
              value={missingCodes}
              one="# code reste à comparer. Réessaie dans un moment."
              other="# codes restent à comparer. Réessaie dans un moment."
            />
          </Banner>
          <ShareNote>
            <Trans>
              <b>Rien n'est envoyé pendant la comparaison.</b> L'app lit seulement Open Food Facts et la base partagée.
            </Trans>
          </ShareNote>
        </div>
      )
      break
    }
    case 'error':
      body = (
        <Banner
          kind="erreur"
          lead={view.message}
          action={
            <Button variant="link" size="sm" onClick={retry}>
              <Trans>Réessayer</Trans>
            </Button>
          }
        />
      )
      break
    case 'list': {
      const { identical } = view.data
      const found = items.length + identical
      if (items.length === 0) {
        body = (
          <>
            {thanks && <ShareThanks count={thanks.count} onUndo={() => void undo()} undoing={undoing} />}
            <ShareNothing identical={identical} />
          </>
        )
        break
      }
      if (!thanks) {
        sub = (
          <>
            {products !== null ? (
              <Plural
                value={found}
                one={`# correction trouvée sur tes ${products} produits.`}
                other={`# corrections trouvées sur tes ${products} produits.`}
              />
            ) : (
              <Plural value={found} one="# correction trouvée." other="# corrections trouvées." />
            )}{' '}
            <Trans>Décoche ce que tu préfères garder pour toi.</Trans>
          </>
        )
      }
      body = (
        <>
          {thanks && <ShareThanks count={thanks.count} onUndo={() => void undo()} undoing={undoing} />}
          <PrivacyNote />
          <ShareGroups
            items={items}
            identical={identical}
            selected={selected}
            onToggle={toggle}
            onOpen={setDetailId}
          />
        </>
      )
      bar =
        chosen.length > 0 ? (
          <Button size="xl" block icon={<Ico name="share" size={20} />} onClick={() => void prepare()}>
            <Plural value={chosenCount} one="Partager # correction" other="Partager # corrections" />
          </Button>
        ) : (
          <Button size="xl" block disabled sub={t`rien de coché`}>
            <Trans>Partager</Trans>
          </Button>
        )
      break
    }
  }

  const detail = items.find((i) => i.productId === detailId) ?? null

  return (
    <div className={`share${bar ? ' has-bar' : ''}`}>
      <div className="share__top">
        <BackLink label={t`Réglages`} onClick={back} />
      </div>
      <h1 className="share__title">
        <Trans>Partager mes corrections</Trans>
      </h1>
      {sub && <p className="share__sub">{sub}</p>}
      <div className="share__body">{body}</div>
      {bar && <div className="share__bar">{bar}</div>}

      <ShareDetailSheet
        item={detail}
        checked={detail ? selected.has(detail.productId) : false}
        onToggle={() => detail && toggle(detail.productId)}
        onClose={() => setDetailId(null)}
      />
      <ShareSendSheet
        open={!!send}
        count={send?.items.length ?? 0}
        fits={send?.fits ?? true}
        copied={send?.copied ?? false}
        onCopy={() => void recopy()}
        onOpenGithub={() => void openGithub()}
        onClose={() => setSend(null)}
        opening={opening}
      />
    </div>
  )
}
