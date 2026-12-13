// Pictogrammes des écrans de profil (tracés repris des maquettes du brief n° 2).
const PATHS = {
  plus: <path d="M12 5v14M5 12h14" />,
  pencil: (
    <>
      <path d="M5 19l1-4L16 5l3 3L9 18z" />
      <path d="M14 7l3 3" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2.5" />
      <path d="M11 17.5h2" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 018 0v2.5" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8.5A1.5 1.5 0 015.5 7H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0120 8.5v9a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 17.5z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  menu: <path d="M5 7h14M5 12h14M5 17h9" />,
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  trash: <path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" />,
  cake: (
    <>
      <path d="M5 20v-7a2 2 0 012-2h10a2 2 0 012 2v7" />
      <path d="M4 20h16M5 15.5c2 1.3 3.3 1.3 4.7 0s2.7-1.3 4.6 0 3.3 1.3 4.7 0M12 11V8" />
      <path d="M12 4.5l.8 1.6a1 1 0 01-1.6 0z" />
    </>
  ),
}

export type ProfileIconName = keyof typeof PATHS

export function ProfileIcon({ name, size = 20 }: { name: ProfileIconName; size?: number }) {
  return (
    <svg className="pico" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  )
}
