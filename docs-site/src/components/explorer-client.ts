// Île sans framework de l'explorateur : filtre, trie et affiche les données
// calculées au build (explorer-data.ts). Vue cartes (41a-c), vue tableau
// (42a-f, `?view=table`).

import type { Item, Row } from './explorer-data'

type Strings = Record<string, string | string[]>
type Payload = { lang: string; items: Item[]; t: Strings; suggestUrl: string }
type SortKey = 'product' | 'type' | 'conf'

const PAGE = 50

export function initExplorer(root: HTMLElement) {
  const payloadEl = root.querySelector('[data-payload]')
  if (!payloadEl?.textContent) return
  const { lang, items, t, suggestUrl } = JSON.parse(payloadEl.textContent) as Payload
  const s = (k: string) => t[k] as string
  const a = (k: string) => t[k] as string[]

  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!
  const q = $<HTMLInputElement>('[data-q]')
  const clearBtn = $<HTMLButtonElement>('[data-clear]')
  const cat = $<HTMLSelectElement>('[data-cat]')
  const brand = $<HTMLSelectElement>('[data-brand]')
  const sortSel = $<HTMLSelectElement>('[data-sort]')
  const countEl = $<HTMLElement>('[data-count]')
  const statusEl = $<HTMLElement>('[data-status]')
  const results = $<HTMLElement>('[data-results]')
  const moreEl = $<HTMLElement>('[data-more]')
  const icons = $<HTMLTemplateElement>('[data-icons]').content
  const icon = (name: string) => icons.querySelector(`[data-icon="${name}"]`)!.cloneNode(true) as Element

  const state = {
    q: '',
    cat: '',
    slot: '',
    brand: '',
    type: '',
    view: (new URLSearchParams(location.search).get('view') === 'table' ? 'table' : 'cards') as 'cards' | 'table',
    sort: 'product' as SortKey,
    desc: false,
    shown: PAGE,
    open: new Set<number>(),
  }

  // ---------- Petits outils DOM ----------
  type Child = Node | string | null | undefined | false
  function h(tag: string, attrs: Record<string, string | boolean | undefined> = {}, ...children: Child[]) {
    const el = document.createElement(tag)
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === false) continue
      el.setAttribute(k, v === true ? '' : v)
    }
    for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c)
    return el
  }
  const dots = (n: number) => h('span', { class: 'ex-dots', 'aria-hidden': 'true' }, ...[0, 1, 2, 3, 4].map((i) => h('i', { class: i < n ? '' : 'o' })))
  const code = (c: string) => h('span', { class: 'code' }, c)
  const extLink = (href: string, text: string, cls = '') =>
    h('a', { class: cls, href, target: '_blank', rel: 'noopener' }, text, ' ', icon('ext'), h('span', { class: 'vh' }, ` ${s('newWindow')}`))
  // Anglais : « 0 products » ; français : « 0 produit »
  const plural = (n: number, one: string, many: string) => ((lang === 'fr' ? n > 1 : n !== 1) ? many : one)
  const confText = (n: number) => `${n} ${plural(n, s('confirmation'), s('confirmations'))}`
  const normalize = (v: string) =>
    v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe')

  // ---------- Filtrage et tri ----------
  const rowsOf = (it: Item) => (state.view === 'table' && state.type ? it.rows.filter((r) => r.type === state.type) : it.rows)
  function filtered() {
    const needle = normalize(state.q.trim())
    const digits = needle.replace(/\s+/g, '')
    let list = items.filter(
      (it) =>
        (!needle || it.search.includes(needle) || (/^\d+$/.test(digits) && it.codes.some((c) => c.code.includes(digits)))) &&
        (!state.cat || it.category === state.cat) &&
        (!state.slot || it.slot === state.slot) &&
        (!state.brand || it.brand === state.brand),
    )
    if (state.view === 'table') list = list.filter((it) => rowsOf(it).length > 0)
    const byName = (x: Item, y: Item) => x.name.localeCompare(y.name, lang)
    const hasAdd = (it: Item) => (rowsOf(it).some((r) => r.type === 'add') ? 0 : 1)
    const dir = state.desc ? -1 : 1
    if (state.sort === 'product') list.sort((x, y) => dir * byName(x, y))
    else if (state.sort === 'conf') list.sort((x, y) => dir * (x.conf - y.conf) || byName(x, y))
    else list.sort((x, y) => dir * (hasAdd(x) - hasAdd(y)) || byName(x, y))
    return list
  }
  const TYPE_ORDER = { add: 0, chg: 1, null: 2 } as Record<string, number>
  function orderedRows(it: Item) {
    const rows = rowsOf(it)
    if (state.sort !== 'type') return rows
    const dir = state.desc ? -1 : 1
    return [...rows].sort((x, y) => dir * (TYPE_ORDER[String(x.type)] - TYPE_ORDER[String(y.type)]))
  }

  // ---------- Cartes ----------
  function card(it: Item) {
    const open = state.open.has(it.id)
    const detailId = `ex-d-${lang}-${it.id}`
    const chips = it.chips.length
      ? it.chips.map((c) => h('span', { class: `chip ${c.cls}` }, c.text))
      : [h('span', { class: 'ex-note' }, s('nothing'))]
    const codes: Node[] = []
    for (const c of it.codes) {
      codes.push(code(c.code))
      if (c.times) codes.push(h('span', {}, c.times))
    }
    const toggle = h(
      'button',
      { type: 'button', class: 'ex-toggle', 'aria-expanded': String(open), 'aria-controls': detailId },
      open ? s('hideDetails') : s('details'),
      chevron(open),
    )
    toggle.addEventListener('click', () => {
      if (state.open.has(it.id)) state.open.delete(it.id)
      else state.open.add(it.id)
      const next = card(it)
      article.replaceWith(next)
      next.querySelector<HTMLButtonElement>('.ex-toggle')?.focus()
    })
    const article = h(
      'article',
      { class: `ex-card${open ? ' open' : ''}` },
      h('h2', { class: 'ex-name' }, it.name),
      h('div', { class: 'ex-conf' }, dots(it.conf), h('span', {}, confText(it.conf))),
      it.brand ? h('div', { class: 'ex-brand' }, it.brand) : null,
      h('div', { class: 'ex-chips' }, h('span', { class: 'ex-k' }, s('corrects')), ...chips),
      h('div', { class: 'ex-codes' }, ...codes),
      toggle,
      open ? detail(it, detailId) : h('div', { id: detailId, hidden: true }),
    )
    return article
  }
  function chevron(up: boolean) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('class', 'ic')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    p.setAttribute('d', up ? 'M7 14l5-5 5 5' : 'M7 10l5 5 5-5')
    svg.append(p)
    return svg
  }
  function detail(it: Item, id: string) {
    const fieldRows = it.rows.filter((r) => r.field !== 'units')
    const value = (r: Row) => r.detail ?? r.after
    const staleRows = it.rows.filter((r) => r.stale)
    const n = it.conf
    return h(
      'div',
      { class: 'ex-detail', id },
      fieldRows.length
        ? h(
            'div',
            {},
            h('h3', {}, s('whatCorrects')),
            h(
              'table',
              { class: 'ex-table' },
              h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, s('field')), h('th', { scope: 'col' }, s('corrected')))),
              h(
                'tbody',
                {},
                ...fieldRows.map((r) =>
                  h(
                    'tr',
                    {},
                    h('td', {}, r.label),
                    h(
                      'td',
                      {},
                      value(r),
                      r.type === 'add' ? h('span', { class: 'ex-note' }, ` ${s('missing')}`) : null,
                      r.stale ? h('span', { class: 'tp stale' }, s('stale')) : null,
                    ),
                  ),
                ),
              ),
            ),
          )
        : null,
      h(
        'div',
        {},
        h('h3', {}, s('barcodes')),
        h(
          'table',
          { class: 'ex-table' },
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, s('barcode')), h('th', { scope: 'col' }, s('jars')))),
          h(
            'tbody',
            {},
            ...it.codes.map((c) => {
              const r = it.rows.find((x) => x.field === 'units' && x.code === c.code)
              return h(
                'tr',
                {},
                h('td', {}, code(c.code)),
                h(
                  'td',
                  {},
                  c.jars,
                  r?.stale ? h('span', { class: 'tp stale' }, s('stale')) : null,
                ),
              )
            }),
          ),
        ),
        it.codes.length > 1 ? h('p', { class: 'ex-note ex-after' }, s('linkedNote')) : null,
      ),
      ...staleRows.map((r) => staleBox(r)),
      h(
        'div',
        {},
        h('h3', {}, s('confirmations')),
        h(
          'p',
          { class: 'ex-households' },
          dots(n),
          ' ',
          h('strong', {}, `${n} ${plural(n, a('households')[0], a('households')[1])}`),
          n > 1 ? a('householdsText')[0] : a('householdsText')[1],
        ),
      ),
      h('div', { class: 'ex-links' }, extLink(it.offUrl, s('openOff'), 'ex-btn'), extLink(it.reportUrl, s('report'), 'ex-btn acc')),
    )
  }

  function staleBox(r: Row) {
    const [pre, post, rest] = a('staleNote')
    return h(
      'div',
      { class: 'notebox' },
      h('span', { class: 'i', 'aria-hidden': 'true' }, 'i'),
      h(
        'div',
        {},
        h('strong', {}, `${pre}${r.after}${post}`),
        rest,
        r.removeUrl ? extLink(r.removeUrl, s('suggestRemoving')) : null,
      ),
    )
  }

  // ---------- Tableau ----------
  function sortTh(label: string, key: SortKey, cls: string) {
    const on = state.sort === key
    const th = h(
      'th',
      { scope: 'col', class: cls, 'aria-sort': on ? (state.desc ? 'descending' : 'ascending') : undefined },
      h('button', { type: 'button', class: 'sort' }, label, h('span', { class: 'ar', 'aria-hidden': 'true' }, on ? (state.desc ? '↓' : '↑') : '↕')),
    )
    th.querySelector('button')!.addEventListener('click', () => {
      if (state.sort === key) state.desc = !state.desc
      else {
        state.sort = key
        state.desc = key === 'conf'
      }
      sorted(`th.${cls.split(' ')[0]} button`)
    })
    return th
  }
  function typePill(type: Row['type']) {
    if (!type) return null
    return h(
      'span',
      { class: `tp ${type}` },
      h('span', { 'aria-hidden': 'true' }, type === 'add' ? '+' : '↻'),
      type === 'add' ? s('tAdded') : s('tChanged'),
    )
  }
  function table(list: Item[]) {
    const head = h(
      'thead',
      {},
      h(
        'tr',
        {},
        sortTh(s('colProduct'), 'product', 'c-prod'),
        h('th', { scope: 'col', class: 'c-b4' }, s('colBefore'), ' ', h('span', { class: 'src' }, s('colBeforeSrc'))),
        h('th', { scope: 'col', class: 'c-at' }, s('colAfter'), ' ', h('span', { class: 'src' }, s('colAfterSrc'))),
        sortTh(s('colType'), 'type', 'c-ty'),
        sortTh(s('colConf'), 'conf', 'c-cf'),
      ),
    )
    const bodies = list.map((it) => {
      const g = h(
        'tr',
        { class: 'g' },
        h(
          'th',
          { scope: 'rowgroup', colspan: '4' },
          h('span', { class: 'pn' }, it.name),
          it.brand ? h('span', { class: 'pb' }, it.brand) : null,
          h('span', { class: 'pc' }, ...it.codes.map((c) => code(c.code))),
        ),
        h(
          'td',
          { class: 'cfc' },
          h('span', { class: 'cf' }, dots(it.conf), String(it.conf), h('span', { class: 'cw' }, ` ${plural(it.conf, s('confirmation'), s('confirmations'))}`)),
        ),
      )
      const rows: Node[] = []
      for (const r of orderedRows(it)) {
        let before: Node
        if (r.beforeKind === 'none') before = h('span', { class: 'none' }, s('none'))
        else if (r.beforeKind === 'unknown')
          before = h('span', { class: 'unk' }, h('span', { 'aria-hidden': 'true' }, '—'), h('span', { class: 'vh' }, s('unknown')))
        else before = h('span', {}, r.before ?? '', r.guess ? h('span', { class: 'guess' }, s('guess')) : null)
        rows.push(
          h(
            'tr',
            { class: `f${r.stale ? ' stale' : ''}` },
            h('th', { scope: 'row' }, r.label, r.code ? h('br') : null, r.code ? code(r.code) : null),
            h('td', { class: 'b4', 'data-label': s('before') }, h('div', { class: 'bf' }, before)),
            h(
              'td',
              { class: 'at', 'data-label': s('after') },
              h('div', { class: 'af' }, h('span', { class: 'arr', 'aria-hidden': 'true' }, '→'), h('span', {}, r.after)),
            ),
            h('td', { class: 'ty' }, h('div', { class: 'tys' }, typePill(r.type), r.stale ? h('span', { class: 'tp stale' }, s('stale')) : null)),
            h('td', { class: 'cfc' }),
          ),
        )
        if (r.stale) rows.push(h('tr', { class: 'note' }, h('td', { colspan: '5' }, staleBox(r))))
      }
      return h('tbody', {}, g, ...rows)
    })
    return h('table', { class: 'ct' }, h('caption', { class: 'vh' }, s('caption')), head, ...bodies)
  }

  // ---------- Aucun résultat ----------
  function empty() {
    const query = state.q.trim()
    const filtersOn = !!(state.cat || state.slot || state.brand || (state.view === 'table' && state.type))
    const [pre, post] = a('noMatch')
    const clear = h('button', { type: 'button', class: 'ex-btn' }, query ? s('clearSearch') : s('clearFilters'))
    clear.addEventListener('click', () => {
      if (query) {
        q.value = ''
        state.q = ''
        q.focus()
      } else resetFilters()
      update()
    })
    return h(
      'div',
      {},
      h(
        'div',
        { class: 'ex-empty' },
        h('div', { class: 'jar' }, icon('jar')),
        h('h2', {}, query ? `${pre}${query}${post}` : s('noMatchFilters')),
        h('p', {}, s('noMatchText')),
        h('div', { class: 'ex-links' }, extLink(suggestUrl, s('suggest'), 'ex-btn acc'), query || filtersOn ? clear : null),
      ),
      h('p', { class: 'ex-note ex-help' }, s('searchHelp')),
    )
  }
  function resetFilters() {
    cat.value = ''
    brand.value = ''
    state.cat = state.brand = state.slot = state.type = ''
    for (const r of root.querySelectorAll<HTMLInputElement>('[data-slot], [data-type]')) r.checked = r.value === ''
  }

  // ---------- Affichage ----------
  function bold(n: number) {
    return h('b', {}, String(n))
  }
  function render() {
    const list = filtered()
    root.dataset.view = state.view
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-view-btn]'))
      b.setAttribute('aria-pressed', String(b.dataset.viewBtn === state.view))
    sortSel.value = state.sort
    clearBtn.hidden = !state.q

    countEl.replaceChildren()
    if (state.view === 'table') {
      const n = list.reduce((acc, it) => acc + rowsOf(it).length, 0)
      countEl.append(bold(n), ` ${plural(n, s('change'), s('changes'))} ${s('in')} `, bold(list.length), ` ${plural(list.length, s('product'), s('products'))}`)
    } else countEl.append(bold(list.length), ` ${plural(list.length, s('product'), s('products'))}`)

    const page = list.slice(0, state.shown)
    if (!list.length) results.replaceChildren(empty())
    else if (state.view === 'table') results.replaceChildren(table(page))
    else results.replaceChildren(h('div', { class: 'ex-list' }, ...page.map(card)))

    moreEl.replaceChildren()
    if (list.length) {
      if (page.length >= list.length) {
        const [one, many] = a('allShown')
        moreEl.append(h('span', {}, list.length > 1 ? many.replace('{n}', String(list.length)) : one))
      } else {
        const left = Math.min(PAGE, list.length - page.length)
        const [one, many] = a('more')
        const btn = h('button', { type: 'button', class: 'ex-btn' }, left > 1 ? many.replace('{n}', String(left)) : one)
        btn.addEventListener('click', () => {
          state.shown += PAGE
          render()
        })
        moreEl.append(
          h('span', {}, s('showing').replace('{a}', String(page.length)).replace('{b}', String(list.length))),
          btn,
        )
      }
    }
  }
  function update() {
    state.shown = PAGE
    statusEl.textContent = ''
    render()
  }
  function sorted(focusSel?: string) {
    const msg =
      state.sort === 'conf'
        ? state.desc
          ? s('sortedConf')
          : s('sortedConfAsc')
        : state.sort === 'type'
          ? state.desc
            ? s('sortedTypeDesc')
            : s('sortedType')
          : state.desc
            ? s('sortedProductDesc')
            : s('sortedProduct')
    render()
    statusEl.textContent = msg
    if (focusSel) root.querySelector<HTMLElement>(focusSel)?.focus()
  }

  // ---------- Événements ----------
  q.addEventListener('input', () => {
    state.q = q.value
    update()
  })
  clearBtn.addEventListener('click', () => {
    q.value = ''
    state.q = ''
    q.focus()
    update()
  })
  cat.addEventListener('change', () => {
    state.cat = cat.value
    update()
  })
  brand.addEventListener('change', () => {
    state.brand = brand.value
    update()
  })
  for (const r of root.querySelectorAll<HTMLInputElement>('[data-slot]'))
    r.addEventListener('change', () => {
      state.slot = r.value
      update()
    })
  for (const r of root.querySelectorAll<HTMLInputElement>('[data-type]'))
    r.addEventListener('change', () => {
      state.type = r.value
      update()
    })
  sortSel.addEventListener('change', () => {
    state.sort = sortSel.value as SortKey
    state.desc = state.sort === 'conf'
    sorted()
  })
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-view-btn]'))
    b.addEventListener('click', () => {
      state.view = b.dataset.viewBtn === 'table' ? 'table' : 'cards'
      const url = new URL(location.href)
      if (state.view === 'table') url.searchParams.set('view', 'table')
      else url.searchParams.delete('view')
      history.replaceState(history.state, '', url)
      update()
    })

  render()
}
