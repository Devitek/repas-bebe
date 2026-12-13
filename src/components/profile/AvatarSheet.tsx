import { useEffect, useRef, useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { BottomSheet, Button, useToast } from '../ui'
import { AVATARS } from '../../db/schema'
import type { Avatar } from '../../db/schema'
import { AVATAR_LABELS, avatarUrl, resizePhoto } from '../../lib/child'
import { ProfileIcon } from './icons'

// 21c · Avatar ou photo : photo facultative (gardée sur ce téléphone) et avatar
// obligatoire, c'est lui qu'on voit sur les autres appareils (arbitrage 5).
export function AvatarSheet({
  open,
  eyebrow,
  avatar,
  photo,
  onClose,
  onChoose,
}: {
  open: boolean
  /** « Profil de Noé » (ou « Nouvel enfant » sans prénom). */
  eyebrow: string
  avatar: Avatar
  photo: string | null
  onClose: () => void
  onChoose: (choice: { avatar: Avatar; photo: string | null }) => void
}) {
  const { t, i18n } = useLingui()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [selected, setSelected] = useState<Avatar>(avatar)
  const [pending, setPending] = useState<string | null>(photo)
  const [reading, setReading] = useState(false)

  // À chaque ouverture, on repart du choix courant du formulaire
  useEffect(() => {
    if (!open) return
    setSelected(avatar)
    setPending(photo)
  }, [open, avatar, photo])

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setReading(true)
    try {
      setPending(await resizePhoto(file))
    } catch {
      toast({ kind: 'erreur', message: t`Cette photo n'a pas pu être lue.` })
    } finally {
      setReading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const label = i18n._(AVATAR_LABELS[selected])

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      eyebrow={eyebrow}
      title={t`Avatar ou photo`}
      footer={
        <Button block size="xl" onClick={() => onChoose({ avatar: selected, photo: pending })} disabled={reading}>
          {t`Choisir ${label}`}
        </Button>
      }
    >
      <div className="avsheet">
        {pending && (
          <div className="avsheet__photo">
            <img className="avsheet__preview" src={pending} width={64} height={64} alt={t`Photo choisie`} />
            <Button variant="link" size="sm" onClick={() => setPending(null)}>
              <Trans>Retirer la photo</Trans>
            </Button>
          </div>
        )}
        <Button
          variant="secondary"
          block
          className="avsheet__take"
          icon={<ProfileIcon name="camera" />}
          loading={reading}
          onClick={() => fileRef.current?.click()}
        >
          <Trans>Prendre ou choisir une photo</Trans>
        </Button>
        {/* Sans l'attribut `capture` : le téléphone propose l'appareil photo ET
            la galerie (avec `capture`, Android ouvre directement l'appareil). */}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <p className="local-note">
          <ProfileIcon name="lock" size={16} />
          <span>
            <Trans>La photo reste sur ce téléphone. Ailleurs, on verra l'avatar choisi ci-dessous.</Trans>
          </span>
        </p>
        <span className="field__label avsheet__label">
          <Trans>Ou un avatar</Trans>
        </span>
        <div className="avgrid" role="radiogroup" aria-label={t`Avatar`}>
          {AVATARS.map((a) => {
            const on = a === selected
            return (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={i18n._(AVATAR_LABELS[a])}
                className={`avgrid__cell${on ? ' is-on' : ''}`}
                onClick={() => setSelected(a)}
              >
                <img src={avatarUrl(a)} alt="" width={120} height={120} draggable={false} />
              </button>
            )
          })}
        </div>
      </div>
    </BottomSheet>
  )
}
