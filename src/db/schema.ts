import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  date,
  timestamp,
  pgEnum,
  primaryKey,
} from 'drizzle-orm/pg-core'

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

// Note du pot (« Il a aimé ? ») : une note par produit, pas par repas servi
export const ratingEnum = pgEnum('rating', ['adore', 'bof', 'pas_aime'])

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  brand: text('brand'),
  imageUrl: text('image_url'),
  // Contenance d'un pot (« 200 g »), déduite d'Open Food Facts
  unitSize: text('unit_size'),
  category: categoryEnum('category').notNull(),
  slot: slotEnum('slot').notNull(),
  stock: integer('stock').notNull().default(0),
  rating: ratingEnum('rating'),
  // false : jamais tiré au sort dans les menus, mais proposé dans « Remplacer »
  inMenus: boolean('in_menus').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Un code-barres pointe vers un produit avec une quantité
// (pot unitaire = 1, pack de 2 = 2, etc.)
export const barcodes = pgTable('barcodes', {
  code: text('code').primaryKey(),
  productId: integer('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  unitsPerPack: integer('units_per_pack').notNull().default(1),
})

export const menus = pgTable('menus', {
  id: serial('id').primaryKey(),
  weekStart: date('week_start').notNull(), // lundi de la semaine
  status: menuStatusEnum('status').notNull().default('draft'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const menuEntries = pgTable('menu_entries', {
  id: serial('id').primaryKey(),
  menuId: integer('menu_id')
    .notNull()
    .references(() => menus.id, { onDelete: 'cascade' }),
  day: date('day').notNull(),
  slot: slotEnum('slot').notNull(),
  productId: integer('product_id').references(() => products.id, {
    onDelete: 'set null',
  }),
})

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

// Réglages de l'instance (clé → valeur JSON)
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
})

export type Product = typeof products.$inferSelect
export type Category = Product['category']
export type Rating = NonNullable<Product['rating']>
