import { useRouter } from '@tanstack/react-router'
import { useLingui } from '@lingui/react/macro'
import { Segmented } from './ui/Segmented'
import { LOCALES, isLocale, writeLocaleCookie } from '../lib/i18n'
import type { Locale } from '../lib/i18n'

// Choix de la langue, mémorisé sur l'appareil (cookie). Emplacement provisoire,
// en attendant l'écran Réglages (brief n° 2).
export function LanguageSwitch() {
  const { t, i18n } = useLingui()
  const router = useRouter()
  const current: Locale = isLocale(i18n.locale) ? i18n.locale : 'fr'

  const change = (locale: Locale) => {
    writeLocaleCookie(locale)
    // Relance la route racine : nouvelle langue, données rechargées
    void router.invalidate()
  }

  return (
    <section className="shared-card" aria-label={t`Langue`}>
      <span className="switchrow__title">{t`Langue`}</span>
      <Segmented
        label={t`Langue de l'application`}
        value={current}
        onChange={change}
        options={(Object.keys(LOCALES) as Locale[]).map((value) => ({ value, label: LOCALES[value] }))}
      />
    </section>
  )
}
