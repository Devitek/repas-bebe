import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  date,
  jsonb,
  timestamp,
  pgEnum,
  primaryKey,
  uniqueIndex,
  check,
} from 'drizzle-orm/pg-core'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

// Catégorie protéique du pot (pour la rotation du midi)
export const categoryEnum = pgEnum('category', [
  'vege',
  'boeuf',
  'poulet',
  'dinde',
  'canard',
  'veau',
  'porc',
  'agneau',
  'poisson',
  'autre',
])

// Créneau du pot : midi ou soir (les pots "soir" sont spécifiques)
export const slotEnum = pgEnum('meal_slot', ['midi', 'soir'])

export const menuStatusEnum = pgEnum('menu_status', ['draft', 'validated'])

// Repas prévu mais pas servi : repas sauté, ou autre chose donné (fait maison,
// repas dehors, pot hors stock…)
export const skipReasonEnum = pgEnum('skip_reason', ['repas_saute', 'autre_chose'])

// Note du pot (« Il a aimé ? ») : une note par enfant et par produit, pas par
// repas servi
export const ratingEnum = pgEnum('rating', ['adore', 'bof', 'pas_aime'])

// Avatars illustrés des profils (public/avatars/<nom>.svg, brief n° 2)
export const AVATARS = [
  'renard',
  'ours',
  'lapin',
  'chat',
  'hibou',
  'grenouille',
  'baleine',
  'pingouin',
  'fraise',
  'panda',
] as const
export const avatarEnum = pgEnum('avatar', AVATARS)

// Profils enfants. Le prénom et l'avatar sont partagés entre les appareils ;
// la photo et la date de naissance restent sur le téléphone (jamais en base).
export const children = pgTable('children', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  avatar: avatarEnum('avatar').notNull().default('renard'),
  // Planning suivi par chaque nouvelle semaine (null : tous les repas à la maison)
  defaultPlanningId: integer('default_planning_id').references((): AnyPgColumn => plannings.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Plannings nommés d'un enfant (« Semaine nounou », « Vacances ») : quels
// repas il prend à la maison. home_mask : 14 bits, bit (jour × 2 + créneau),
// lundi = jour 0, midi = 0, soir = 1 (src/lib/planning.ts).
export const plannings = pgTable('plannings', {
  id: serial('id').primaryKey(),
  childId: integer('child_id')
    .notNull()
    .references(() => children.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  homeMask: integer('home_mask').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Planning d'une semaine pour un enfant, et ses ajustements : home_mask est le
// résultat (planning + cases réintégrées ou exclues cette semaine). Sans ligne,
// la semaine suit le planning par défaut.
export const weekPlans = pgTable(
  'week_plans',
  {
    childId: integer('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    weekStart: date('week_start').notNull(),
    planningId: integer('planning_id').references(() => plannings.id, { onDelete: 'set null' }),
    homeMask: integer('home_mask').notNull(),
  },
  (t) => [primaryKey({ columns: [t.childId, t.weekStart] })],
)

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    brand: text('brand'),
    imageUrl: text('image_url'),
    // Contenance d'un pot (« 200 g »), déduite d'Open Food Facts
    unitSize: text('unit_size'),
    category: categoryEnum('category').notNull(),
    slot: slotEnum('slot').notNull(),
    stock: integer('stock').notNull().default(0),
    // Âge recommandé (« dès 8 mois ») : null = inconnu, le pot reste proposé
    minAgeMonths: integer('min_age_months'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [check('products_stock_check', sql`${t.stock} >= 0`)],
)

// Un code-barres pointe vers un produit avec une quantité
// (pot unitaire = 1, pack de 2 = 2, etc.)
export const barcodes = pgTable(
  'barcodes',
  {
    code: text('code').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    unitsPerPack: integer('units_per_pack').notNull().default(1),
  },
  (t) => [check('barcodes_units_per_pack_check', sql`${t.unitsPerPack} BETWEEN 1 AND 12`)],
)

// Ce qu'un enfant pense d'un pot. Absence de ligne = pas de note, proposé
// dans les menus.
export const childProducts = pgTable(
  'child_products',
  {
    childId: integer('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    rating: ratingEnum('rating'),
    // false : jamais tiré au sort dans ses menus, mais proposé dans « Remplacer »
    inMenus: boolean('in_menus').notNull().default(true),
    // true : tiré au sort même si l'enfant est plus jeune que l'âge du pot
    ageAllowed: boolean('age_allowed').notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.childId, t.productId] })],
)

// Un menu par enfant et par semaine
export const menus = pgTable(
  'menus',
  {
    id: serial('id').primaryKey(),
    childId: integer('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    weekStart: date('week_start').notNull(), // lundi de la semaine
    status: menuStatusEnum('status').notNull().default('draft'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('menus_child_id_week_start_unique').on(t.childId, t.weekStart)],
)

export const menuEntries = pgTable(
  'menu_entries',
  {
    id: serial('id').primaryKey(),
    menuId: integer('menu_id')
      .notNull()
      .references(() => menus.id, { onDelete: 'cascade' }),
    day: date('day').notNull(),
    slot: slotEnum('slot').notNull(),
    productId: integer('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    // « Pas servi » : motif (null = servi ou à venir) et note facultative. Le pot
    // reste noté sur la case ; s'il avait été décompté, il est revenu en stock.
    skipReason: skipReasonEnum('skip_reason'),
    skipNote: text('skip_note'),
  },
  (t) => [uniqueIndex('menu_entries_menu_id_day_slot_unique').on(t.menuId, t.day, t.slot)],
)

// Rapprochements refusés (« ce ne sont pas les mêmes produits ») :
// la paire n'est plus jamais proposée à la fusion. product_a < product_b.
export const dismissedDuplicates = pgTable(
  'dismissed_duplicates',
  {
    productA: integer('product_a')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    productB: integer('product_b')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.productA, t.productB] })],
)

// Ce que disait Open Food Facts d'un code-barres (fiche brute, null : inconnu
// d'OFF). Rempli au scan et par la comparaison « Partager mes corrections ».
export const offSnapshots = pgTable('off_snapshots', {
  code: text('code').primaryKey(),
  product: jsonb('product'),
  fetchedAt: timestamp('fetched_at').notNull().defaultNow(),
})

// Corrections déjà partagées par ce foyer (une par produit) : empreinte de la
// correction envoyée, pour la reproposer si elle a changé depuis.
export const sharedSent = pgTable('shared_sent', {
  productId: integer('product_id')
    .primaryKey()
    .references(() => products.id, { onDelete: 'cascade' }),
  fingerprint: text('fingerprint').notNull(),
  sentAt: timestamp('sent_at').notNull().defaultNow(),
})

// Réglages de l'instance (clé → valeur JSON)
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
})

export type Product = typeof products.$inferSelect
export type Category = Product['category']
export type Rating = (typeof ratingEnum.enumValues)[number]
export type Avatar = (typeof AVATARS)[number]
export type SkipReason = (typeof skipReasonEnum.enumValues)[number]
export type Child = typeof children.$inferSelect
export type Planning = typeof plannings.$inferSelect
export type Menu = typeof menus.$inferSelect
export type MenuEntry = typeof menuEntries.$inferSelect

/** Produit vu par un enfant : sa note, « Proposer dans les menus », l'autorisation d'âge. */
export type ChildProduct = Product & { rating: Rating | null; inMenus: boolean; ageAllowed: boolean }
