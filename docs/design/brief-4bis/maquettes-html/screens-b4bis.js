/* Brief n° 4 bis · Explorateur : toutes les modifications en tableau */
window.SCREENS = window.SCREENS || {};
(function () {
  const S = window.SCREENS;
  const add = (id, slug, render, o = {}) => { S[id] = { brief: 41, id, slug, render, mode: 'page', widths: [1280, 390], ...o }; };
  const K = () => window.SITEKIT;

  /* 8 produits, 12 modifications */
  const NONE = '<span class="none">Not on Open Food Facts</span>';
  const P = [
    { n: 'Poulet, petits pois et riz', b: 'Acme Bébé', codes: ['3000000000014', '3000000000021'], conf: 3, rows: [
      ['Name', '', NONE, 'Poulet, petits pois et riz', 'add'],
      ['Jars per barcode', '3000000000021', '1 jar', 'Pack of 2 jars', 'chg'],
      ['Jar and pack', '', 'Two separate products', 'One product', 'chg']] },
    { n: 'Lasagnes bolognaise', b: 'Globex Kids', codes: ['3000000000137'], conf: 1, rows: [
      ['Recommended age', '', NONE, 'From 12 months', 'add'],
      ['Category', '', 'Vegetarian<span class="guess">guessed from the name</span>', 'Beef', 'chg']] },
    { n: 'Douceur du soir carotte et patate douce', b: 'Acme Bébé', codes: ['3000000000106'], conf: 5, rows: [
      ['Meal', '', 'Lunch<span class="guess">guessed from the name</span>', 'Dinner', 'chg']] },
    { n: 'Lentilles corail et potiron', b: 'Globex Kids', codes: ['3000000000069'], conf: 2, rows: [
      ['Jars per barcode', '3000000000069', '1 jar', 'Pack of 2 jars', 'chg']] },
    { n: 'Jambon et haricots verts', b: 'Globex Kids', codes: ['3000000000090'], conf: 1, rows: [
      ['Name', '', 'Jambon haricots verts bio 200g', 'Jambon et haricots verts', 'chg'],
      ['Category', '', 'Vegetarian<span class="guess">guessed from the name</span>', 'Pork / ham', 'chg']] },
    { n: 'Saumon, épinards et petites pâtes', b: 'Initech Baby', codes: ['3000000000052'], conf: 4, rows: [
      ['Recommended age', '', NONE, 'From 12 months', 'add', 'stale']] },
    { n: 'Carottes, patate douce', b: 'Acme Bébé', codes: ['3000000000038'], conf: 2, rows: [
      ['Recommended age', '', NONE, 'From 4 months', 'add']] },
    { n: 'Bœuf, carottes et pommes de terre', b: 'Globex Kids', codes: ['3000000000083'], conf: 1, rows: [
      ['Jar size', '', '400 g', '200 g', 'chg']] },
  ];
  const TYPE = { add: '<span class="tp add"><span aria-hidden="true">+</span>Added</span>', chg: '<span class="tp chg"><span aria-hidden="true">↻</span>Changed</span>' };
  const STALE_NOTE = `<div class="notebox"><span aria-hidden="true" style="font-weight:800">i</span><div><strong>Open Food Facts now says “From 12 months” too</strong>, so this correction no longer changes anything. It stays listed until a maintainer removes it. <a>Suggest removing it ↗</a></div></div>`;

  function table(products, o = {}) {
    const sortTh = (label, key, extra = '') => {
      const on = o.sort === key;
      const ar = on ? (o.dir === 'desc' ? '↓' : '↑') : '↕';
      return `<th scope="col"${on ? ` aria-sort="${o.dir === 'desc' ? 'descending' : 'ascending'}"` : ''}${extra}><button class="sort">${label}<span class="ar" aria-hidden="true">${ar}</span></button></th>`;
    };
    const head = `<thead><tr>${sortTh('Product · field', 'product', ' style="width:24%"')}<th scope="col" style="width:26%">Before <span style="text-transform:none;font-weight:500;letter-spacing:0;color:var(--sl-color-gray-3)">(Open Food Facts)</span></th><th scope="col" style="width:26%">After <span style="text-transform:none;font-weight:500;letter-spacing:0;color:var(--sl-color-gray-3)">(shared database)</span></th>${sortTh('Type', 'type', ' style="width:11%"')}${sortTh('Confirmations', 'conf', ' style="width:13%;text-align:right"')}</tr></thead>`;
    const body = products.map(p => {
      const rows = p.rows.filter(r => !o.type || r[4] === o.type);
      if (!rows.length) return '';
      const g = `<tr class="g"><th scope="rowgroup" colspan="4"><span class="pn">${p.n}</span><span class="pb">${p.b}</span><span class="pc">${p.codes.map(c => `<span class="code">${c}</span>`).join('')}</span></th>
        <td class="cfc"><span class="cf">${K().dots(p.conf)}${p.conf}<span class="vh cw"> confirmation${p.conf > 1 ? 's' : ''}</span></span></td></tr>`;
      const f = rows.map(r => {
        const stale = r[5] === 'stale';
        return `<tr class="f ${stale ? 'stale' : ''}"><th scope="row">${r[0]}${r[1] ? `<br><span class="code">${r[1]}</span>` : ''}</th>
          <td class="b4" data-label="Before"><div class="bf">${r[2]}</div></td>
          <td class="at" data-label="After"><div class="af"><span class="arr" aria-hidden="true">→</span><span>${r[3]}</span></div></td>
          <td class="ty"><div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px">${TYPE[r[4]]}${stale ? '<span class="tp stale">No longer needed</span>' : ''}</div></td><td class="cfc"></td></tr>
          ${stale && o.notes !== false ? `<tr class="note"><td colspan="5">${STALE_NOTE}</td></tr>` : ''}`;
      }).join('');
      return `<tbody>${g}${f}</tbody>`;
    }).join('');
    return `<table class="ct"><caption class="vh">Changes made by the shared database, grouped by product</caption>${head}${body}</table>`;
  }
  function filters(o = {}) {
    const SI = K().SI;
    const typeSeg = `<span class="ex-fl">Type</span><span class="ex-seg type" role="radiogroup" aria-label="Type"><span class="${!o.type ? 'on' : ''}">All</span><span class="${o.type === 'add' ? 'on' : ''}">Added</span><span class="${o.type === 'chg' ? 'on' : ''}">Changed</span></span>`;
    return `<div class="ex-filters"><span class="ex-sel"><span class="k">Category</span>All ${SI.down}</span>
      <span class="ex-seg"><span class="on">All meals</span><span>Lunch</span><span>Dinner</span></span>
      <span class="ex-sel"><span class="k">Brand</span>All ${SI.down}</span>
      <span style="display:inline-flex;align-items:center;gap:6px">${typeSeg}</span></div>`;
  }
  const viewToggle = `<div class="ex-view" role="group" aria-label="View"><button aria-pressed="false"><svg class="ic" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/></svg>Cards</button><button aria-pressed="true"><svg class="ic" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16M9 6v12"/></svg>Table</button></div>`;
  function page(o) {
    const m = window.innerWidth < 900;
    let prods = P;
    if (o.q) prods = P.filter(p => p.n.toLowerCase().includes(o.q));
    if (o.sort === 'conf') prods = [...P].sort((a, b) => b.conf - a.conf);
    const nRows = prods.reduce((a, p) => a + p.rows.filter(r => !o.type || r[4] === o.type).length, 0);
    const nProd = prods.filter(p => p.rows.some(r => !o.type || r[4] === o.type)).length;
    const sortMobile = m ? `<span class="ex-sort"><span class="k">Sort</span>${o.sort === 'conf' ? 'Most confirmations' : 'Product'} ${K().SI.down}</span>` : '';
    const bar = `<div class="ex-bar"><span class="cnt"><b>${nRows}</b> change${nRows > 1 ? 's' : ''} in <b>${nProd}</b> product${nProd > 1 ? 's' : ''}</span><span style="display:flex;gap:8px;flex-wrap:wrap">${sortMobile}${viewToggle}</span></div>`;
    const status = o.sort === 'conf' ? `<p class="ex-note" role="status" style="margin:0 0 8px">Sorted by confirmations, most first.</p>` : '';
    const more = `<div class="ex-more"><span>All ${nProd} product${nProd > 1 ? 's' : ''} shown.</span></div>`;
    const html = K().site({ q: o.q, filters: filters(o), results: bar + status + table(prods, o) + more });
    return html.replace('<div class="content">', '<div class="content wide">')
      .replace('Every product the shared database corrects, with what it fixes on <a>Open Food Facts</a>. The app downloads the same data when the setting is on.',
        'Every product the shared database corrects, with what it fixes on <a>Open Food Facts</a>. The app downloads the same data when the setting is on. Last update: December 12, 2026.')
      .replace('<span class="new">New</span>', '');
  }
  add('42a', 'tableau', () => page({ sort: 'product' }), { widths: [1280] });
  add('42b', 'tableau-mobile', () => page({ sort: 'product' }), { widths: [390] });
  add('42c', 'filtre-ajouts', () => page({ sort: 'product', type: 'add' }));
  add('42d', 'correction-inutile', () => page({ sort: 'product', q: 'saumon' }));
  add('42e', 'tri-confirmations', () => page({ sort: 'conf', dir: 'desc' }));
  add('42f', 'recherche-lasagnes', () => page({ sort: 'product', q: 'lasagnes' }), { extra: true });
})();
