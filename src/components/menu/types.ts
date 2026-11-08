import type { getMenuForWeek, getAlternatives } from '../../server/menu'

export type MenuData = NonNullable<Awaited<ReturnType<typeof getMenuForWeek>>>
export type MenuEntry = MenuData['entries'][number]
export type Alternative = Awaited<ReturnType<typeof getAlternatives>>[number]

/** Pot du midi servi le soir faute de pots du soir en stock. */
export function isFallback(e: MenuEntry): boolean {
  return e.slot === 'soir' && e.productSlot === 'midi'
}
