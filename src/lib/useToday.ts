import { useEffect, useState } from 'react'
import { isoLocal } from './dates'

// Date du jour dans le fuseau du navigateur. Rendu serveur : null (pas de
// mise en évidence), puis valeur réelle après hydratation — évite qu'un
// serveur en UTC désigne le mauvais jour autour de minuit.
export function useToday(): string | null {
  const [today, setToday] = useState<string | null>(null)
  useEffect(() => {
    setToday(isoLocal(new Date()))
  }, [])
  return today
}
