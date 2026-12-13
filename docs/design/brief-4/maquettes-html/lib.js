/* Repas Bébé · composants et jeu de données communs (briefs n° 2 et n° 3) */
const P = (d, ...a) => `<svg class="ico" viewBox="0 0 24 24">${d}</svg>`;
const I = {
  menu: P('<path d="M5 7h14M5 12h14M5 17h9"/>'),
  scan: P('<rect x="4" y="7" width="16" height="10" rx="4"/><path d="M8 12h8"/>'),
  stock: P('<rect x="5" y="5" width="14" height="15" rx="3"/><path d="M5 9h14"/>'),
  down: P('<path d="M7 10l5 5 5-5"/>'),
  right: P('<path d="M10 7l5 5-5 5"/>'),
  left: P('<path d="M14 7l-5 5 5 5"/>'),
  close: P('<path d="M7 7l10 10M17 7L7 17"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  pencil: P('<path d="M5 19l1-4L16 5l3 3L9 18z"/><path d="M14 7l3 3"/>'),
  gear: P('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>'),
  users: P('<circle cx="9" cy="9" r="3.5"/><path d="M3 19c.8-3.3 3.2-5 6-5s5.2 1.7 6 5"/><path d="M16 5.5a3.5 3.5 0 010 7M18 14c1.6.7 2.6 2.4 3 5"/>'),
  home: P('<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>'),
  away: P('<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/><path d="M3 3l18 18"/>'),
  phone: P('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>'),
  lock: P('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>'),
  camera: P('<path d="M4 8.5A1.5 1.5 0 015.5 7H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0120 8.5v9a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 17.5z"/><circle cx="12" cy="13" r="3.5"/>'),
  check: P('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  globe: P('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"/>'),
  share: P('<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>'),
  book: P('<path d="M5 5.5A1.5 1.5 0 016.5 4H19v14H6.5A1.5 1.5 0 005 19.5z"/><path d="M5 19.5A1.5 1.5 0 006.5 21H19"/>'),
  code: P('<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>'),
  info: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'),
  calendar: P('<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
  undo: P('<path d="M8 8H14.5a4.5 4.5 0 010 9H9"/><path d="M11 5L8 8l3 3"/>'),
  ban: P('<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>'),
  swap: P('<path d="M7 7h11l-3-3M17 17H6l3 3"/>'),
  trash: P('<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>'),
  ext: P('<path d="M14 5h5v5M19 5l-8 8"/><path d="M17 14v4a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 015 18V8.5A1.5 1.5 0 016.5 7H10"/>'),
  sun: P('<circle cx="12" cy="12" r="3.5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>'),
  moon: P('<path d="M19 14.5A7.5 7.5 0 019.5 5a7.5 7.5 0 109.5 9.5z"/>'),
  cake: P('<path d="M5 20v-7a2 2 0 012-2h10a2 2 0 012 2v7"/><path d="M4 20h16M5 15.5c2 1.3 3.3 1.3 4.7 0s2.7-1.3 4.6 0 3.3 1.3 4.7 0M12 11V8"/><path d="M12 4.5l.8 1.6a1 1 0 01-1.6 0z"/>'),
  download: P('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  copy: P('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0014.5 4h-9A1.5 1.5 0 004 5.5v9A1.5 1.5 0 005.5 16H8"/>'),
  sparkle: P('<path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z"/>'),
};
const ico = (n, cls = '') => I[n].replace('class="ico"', `class="ico ${cls}"`);

/* ---------- Données ---------- */
const CAT = {
  vege: ['Végétarien', 'vege'], poulet: ['Poulet', 'volaille'], dinde: ['Dinde', 'volaille'], poisson: ['Poisson', 'poisson'],
  boeuf: ['Bœuf', 'rouge'], porc: ['Porc / Jambon', 'porc'],
};
const POTS = {
  P1: { n: 'Carottes, patate douce', b: 'Acme Bébé', s: 'midi', c: 'vege', age: 4, st: 4 },
  P2: { n: 'Poulet, petits pois et riz', b: 'Acme Bébé', s: 'midi', c: 'poulet', age: 6, st: 6 },
  P3: { n: 'Cabillaud, brocolis et quinoa', b: 'Acme Bébé', s: 'midi', c: 'poisson', age: 8, st: 3 },
  P4: { n: 'Bœuf, carottes et pommes de terre', b: 'Globex Kids', s: 'midi', c: 'boeuf', age: 8, st: 3 },
  P5: { n: 'Lasagnes bolognaise', b: 'Globex Kids', s: 'midi', c: 'boeuf', age: 15, st: 4 },
  P6: { n: 'Douceur du soir carotte et patate douce', b: 'Acme Bébé', s: 'soir', c: 'vege', age: 6, st: 5 },
  P7: { n: 'Risotto saumon et poireaux', b: 'Initech Baby', s: 'midi', c: 'poisson', age: 12, st: 2 },
  P8: { n: 'Ratatouille et semoule', b: 'Initech Baby', s: 'soir', c: 'vege', age: null, st: 2 },
  P9: { n: 'Jambon et haricots verts', b: 'Globex Kids', s: 'midi', c: 'porc', age: 8, st: 1 },
  P10: { n: 'Lentilles corail et potiron', b: 'Acme Bébé', s: 'midi', c: 'vege', age: 6, st: 3 },
  P11: { n: 'Dinde et panais', b: 'Initech Baby', s: 'midi', c: 'dinde', age: 10, st: 2 },
};
const KIDS = {
  lou: { name: 'Lou', av: 'renard', photo: true, age: '9 mois', birth: '02/03/2026', birthLong: '2 mars 2026', planning: 'Semaine nounou' },
  sacha: { name: 'Sacha', av: 'ours', photo: false, age: '2 ans', birth: '20/11/2024', birthLong: '20 novembre 2024', planning: 'Tous les repas' },
  noe: { name: 'Noé', av: 'lapin', photo: false, age: '3 mois', birth: '08/09/2026', birthLong: '8 septembre 2026', planning: 'Tous les repas' },
};
const DAYS = [['Lundi', 14, 'Lun', 'L'], ['Mardi', 15, 'Mar', 'M'], ['Mercredi', 16, 'Mer', 'M'], ['Jeudi', 17, 'Jeu', 'J'], ['Vendredi', 18, 'Ven', 'V'], ['Samedi', 19, 'Sam', 'S'], ['Dimanche', 20, 'Dim', 'D']];
const TODAY = 2;
/* Semaine nounou : midis lun–ven pas à la maison */
const NOUNOU = [[0, 1], [0, 1], [0, 1], [0, 1], [0, 1], [1, 1], [1, 1]];
/* Menu de Lou (validé) : null = pas à la maison */
const LOU_MENU = [
  { midi: { away: true }, soir: { p: 'P6', ns: { why: 'Autre chose donné', note: 'purée maison' } } },
  { midi: { away: true }, soir: { p: 'P8', r: 'adore' } },
  { midi: { p: 'P2', adj: 'in' }, soir: { p: 'P6' } },
  { midi: { away: true }, soir: { p: 'P8', r: 'adore' } },
  { midi: { away: true }, soir: { p: 'P6' } },
  { midi: { p: 'P3' }, soir: { p: 'P6' } },
  { midi: { p: 'P7', allowed: true }, soir: { p: 'P6' } },
];
const SACHA_MIDI = ['P5', 'P3', 'P2', 'P10', 'P4', 'P9', 'P1'];
const SACHA_SOIR = ['P6', 'P6', 'P8', 'P6', 'P8', 'P6', 'P6'];
const SACHA_MENU = SACHA_MIDI.map((m, i) => ({ midi: { p: m }, soir: { p: SACHA_SOIR[i] } }));

/* ---------- Composants ---------- */
const esc = s => s;
const badge = c => { const [l, k] = CAT[c]; return `<span class="badge" style="background:var(--cat-${k}-bg);color:var(--cat-${k})"><span class="dot"></span>${l}</span>`; };
const thumb = (cls = '', plus = false) => `<div class="thumb ${cls}"><div class="jar"></div>${plus ? '<span class="plus">+</span>' : ''}</div>`;
const RATE = { adore: ['adore', '♥ Adoré'], bof: ['bof', '~ Bof'], pas: ['pas', '✕ Pas aimé'], noter: ['noter', 'Noter'] };
const rate = r => `<span class="rate ${RATE[r][0]}">${RATE[r][1]}</span>`;

function avatar(kidOrName, size, opts = {}) {
  const k = typeof kidOrName === 'string' ? (KIDS[kidOrName] || { av: kidOrName }) : kidOrName;
  const shape = opts.shape || (size <= 56 ? 'round' : 'sq');
  const r = shape === 'sq' ? `border-radius:${opts.radius || 'var(--r-avatar)'};` : '';
  if (opts.photo !== false && k.photo && opts.photoOk !== false) {
    return `<div class="av ${shape} photo raye" style="width:${size}px;height:${size}px;${r}">${size >= 64 ? 'photo' : ''}</div>`;
  }
  return `<div class="av ${shape}" style="width:${size}px;height:${size}px;${r}">${avatarSvg(k.av)}</div>`;
}

function statusbar(dark) {
  return `<div class="statusbar ${dark ? 'on-dark' : ''}">12:40<div class="sb-right"><span class="sb-sig"><i style="height:4px"></i><i style="height:7px"></i><i style="height:10px"></i><i style="height:12px"></i></span><span class="sb-bat"></span></div></div>`;
}
function tabbar(on = 'menu') {
  return `<nav class="tabbar">
    <div class="tab ${on === 'menu' ? 'on' : ''}"><span class="pill">${I.menu}</span>Menu</div>
    <div class="tab scan ${on === 'scan' ? 'on' : ''}"><span class="fab">${I.scan}</span>Scanner</div>
    <div class="tab ${on === 'stock' ? 'on' : ''}"><span class="pill">${I.stock}</span>Stock</div>
  </nav>`;
}
function topnav(on = 'menu', kid = 'lou', o = {}) {
  const k = KIDS[kid];
  const kidBtn = kid ? `<button class="child-pill" style="box-shadow:none;border:1.5px solid var(--bord)">${avatar(k, 32, { photoOk: o.photoOk })}${k.name}${o.solo ? '' : ico('down', 's18')}</button>` : '';
  return `<header class="topnav"><span class="brand">Repas Bébé</span>
    <span class="navpill ${on === 'menu' ? 'on' : ''}">Menu</span><span class="navpill ${on === 'stock' ? 'on' : ''}">Stock</span>
    <span class="flex"></span>${kidBtn}
    <button class="btn sm ${o.scanSecondary ? 'secondary' : 'primary'}" style="height:44px">${I.scan}Scanner</button></header>`;
}
function banner(kind, html, act = '') {
  const sym = kind === 'succes' ? '✓' : kind === 'info' || kind === 'sable' ? 'i' : '!';
  return `<div class="banner ${kind}"><span class="bi">${sym}</span><div>${html}</div>${act}</div>`;
}
function sheet(over, title, body, foot = '', o = {}) {
  return `<div class="veil"></div><section class="sheet ${foot ? '' : 'no-foot'}" style="${o.style || ''}"><div class="grab"></div>
    <div class="sh-head">${o.lead || ''}<div class="flex">${over ? `<div class="sh-over">${over}</div>` : ''}<div class="sh-title">${title}</div></div>${o.noClose ? '' : `<button class="closeb">${I.close}</button>`}</div>
    <div class="sh-body">${body}</div>${foot ? `<div class="sh-foot">${foot}</div>` : ''}</section>`;
}
function panel(over, title, body, foot = '', o = {}) {
  return `<aside class="dpanel"><div class="sh-head">${o.lead || ''}<div class="flex">${over ? `<div class="sh-over">${over}</div>` : ''}<div class="sh-title">${title}</div></div><button class="closeb">${I.close}</button></div>
    <div class="sh-body">${body}</div>${foot ? `<div class="sh-foot">${foot}</div>` : ''}</aside>`;
}
function toast(kind, html, action) {
  return `<div class="toast ${kind}"><div>${html}</div>${action ? `<span class="ta">${action}</span>` : ''}</div>`;
}

/* Case de repas */
function meal(slot, m, o = {}) {
  const S = slot === 'midi' ? 'Midi' : 'Soir';
  if (!m || m.away || m.p == null) {
    const adj = m && m.adj === 'out';
    return `<div class="meal away-row ${o.sel ? 'sel' : ''}"><span class="slot">${S}</span><div class="away ${adj ? 'adj' : ''}">${ico('away', 's18')}<div><div>Pas à la maison</div>${o.awaySub !== false ? `<div class="sub">${adj ? 'exclu cette semaine' : `planning « ${o.planning || 'Semaine nounou'} »`}</div>` : ''}</div></div></div>`;
  }
  const p = POTS[m.p];
  const tags = [];
  if (m.adj === 'in') tags.push(`<span class="tag adj">${ico('undo', 's16')}réintégré</span>`);
  if (m.allowed) tags.push(`<span class="tag">dès ${p.age} mois · autorisé</span>`);
  if (m.ns) {
    return `<div class="meal ns ${o.sel ? 'sel' : ''}"><span class="slot">${S}</span>${thumb('faded', true)}<div class="txt"><div class="nm">${p.n}</div>
      <div class="mt"><span class="ns-b">${ico('ban', 's16')}Pas servi</span></div>
      <div class="ns-why">${m.ns.why}${m.ns.note ? ` · <q>${m.ns.note}</q>` : ''}</div></div></div>`;
  }
  return `<div class="meal ${o.sel ? 'sel' : ''}"><span class="slot">${S}</span>${thumb('', true)}<div class="txt"><div class="nm">${p.n}</div>
    <div class="mt">${p.b} ${badge(p.c)}${tags.join('')}</div></div>${o.noRate ? '' : rate(m.r || 'noter')}</div>`;
}
function dayCard(i, d, o = {}) {
  const [nm, n] = DAYS[i];
  const today = i === TODAY && !o.noToday;
  return `<article class="day ${today ? 'today' : ''}" id="day${i}"><div class="day-t">${nm} ${n}${today ? '<span class="today-b">Aujourd\'hui</span>' : ''}</div>
    ${meal('midi', d.midi, { ...o, sel: o.sel === i + 'midi' })}${meal('soir', d.soir, { ...o, sel: o.sel === i + 'soir' })}</article>`;
}
function deskGrid(menu, o = {}) {
  const rows = menu.map((d, i) => {
    const [nm, n] = DAYS[i]; const today = i === TODAY;
    return `<div class="gr ${today ? 'today' : ''}"><div class="gd">${nm} ${n}${today ? '<span class="today-b">Aujourd\'hui</span>' : ''}</div>
      ${meal('midi', d.midi, { ...o, sel: o.sel === i + 'midi' })}${meal('soir', d.soir, { ...o, sel: o.sel === i + 'soir' })}</div>`;
  }).join('');
  return `<div class="dgrid"><div class="gh"><span></span><span>☀ Midi</span><span>☾ Soir</span></div>${rows}</div>`;
}

/* En-tête du menu (mobile) : enfant courant + semaine + pastilles */
function menuHeadMobile(o = {}) {
  const k = KIDS[o.kid || 'lou'];
  const kidPill = o.solo
    ? `<button class="child-pill solo">${avatar(k, 32, { photoOk: o.photoOk })}${k.name}</button>`
    : `<button class="child-pill">${avatar(k, 32, { photoOk: o.photoOk })}${k.name}${o.showAge === false ? '' : `<span class="age">${o.photoOk === false ? '' : k.age}</span>`}${ico('down', 's18')}</button>`;
  const right = o.solo ? `<button class="closeb" style="border:0;background:transparent;margin-left:auto" aria-label="Réglages">${I.gear}</button>` : '';
  return `<header class="mhead"><div class="mhead-top">${kidPill}${right}</div>
    <div class="weeknav"><span class="arr">${I.left}</span><div><div class="wk">${o.week || 'Semaine du 14 au 20 décembre'}</div><div class="tt">Menu de la semaine</div></div><span class="arr">${I.right}</span></div>
    ${o.pills === false ? '' : `<div class="mpills">${o.status === 'draft' ? '<span class="status draft">Brouillon</span>' : o.status === 'none' ? '' : '<span class="status ok">✓ Validé — stock décompté</span>'}
    ${o.planning ? `<button class="chip-btn" style="height:30px;padding:0 10px">${ico('home', 's16')}${o.planning}${o.adjCount ? `<span class="k">· ${o.adjCount}</span>` : ''}${ico('down', 's16')}</button>` : ''}</div>`}
    ${o.hint ? `<p class="help" style="text-align:center;margin:-6px 0 12px">${o.hint}</p>` : ''}</header>`;
}
function deskMenuHead(o = {}) {
  return `<div class="dhead"><span class="arrbox">${I.left}</span><div><div class="wk">${o.week || 'Semaine du 14 au 20 décembre'}</div><div class="tt">Menu de la semaine</div></div><span class="arrbox">${I.right}</span>
    ${o.status === 'draft' ? '<span class="status draft">Brouillon</span>' : o.status === 'none' ? '' : '<span class="status ok">✓ Validé — stock décompté</span>'}
    ${o.planning ? `<button class="chip-btn">${ico('home', 's16')}${o.planning}${o.adjCount ? `<span class="k">· ${o.adjCount}</span>` : ''}${ico('down', 's16')}</button>` : ''}
    <span class="flex"></span>${o.actions || ''}</div>`;
}
function backbar(label, page) {
  return `<div class="backbar"><span class="back">‹ ${label}</span>${page ? `<span class="pg">${page}</span>` : ''}</div>`;
}
const isDesk = () => window.innerWidth >= 900;

/* ---------- Écran Menu complet (partagé par les deux briefs) ---------- */
function menuScreen(o = {}) {
  const kid = o.kid || 'lou';
  const menu = o.menu || (kid === 'sacha' ? SACHA_MENU : LOU_MENU);
  const status = o.status || (kid === 'sacha' ? 'draft' : 'ok');
  const planning = o.planning === undefined ? KIDS[kid].planning : o.planning;
  const adjCount = o.adjCount === undefined ? (kid === 'lou' ? '1 ajustement' : '') : o.adjCount;
  const banners = (o.banners || []).join('');
  const nPots = menu.reduce((a, d) => a + (d.midi.p ? 1 : 0) + (d.soir.p ? 1 : 0), 0);
  const actsDraft = `<button class="btn secondary" style="height:52px">↻ Régénérer</button><button class="btn primary flex" style="height:52px">Valider · retirer ${nPots} pots</button>`;
  if (isDesk()) {
    const head = deskMenuHead({ status, planning, adjCount, week: o.week, actions: status === 'draft' ? actsDraft.replace(/height:52px/g, 'height:44px').replace('flex"', '"') : '' });
    const body = `${head}${banners ? `<div class="stack s8" style="margin-bottom:16px">${banners}</div>` : ''}${o.body || deskGrid(menu, { sel: o.sel, planning })}`;
    const main = o.panel ? `<div class="dsplit"><main>${body}</main>${o.panel}</div>` : `<div class="dwrap">${body}</div>`;
    return `${topnav('menu', kid, { photoOk: o.photoOk, solo: o.solo, scanSecondary: status === 'draft' || !!o.panel })}${o.popover || ''}${main}${o.deskToast || ''}`;
  }
  const head = menuHeadMobile({ kid, status, planning, adjCount, photoOk: o.photoOk, solo: o.solo, week: o.week });
  const body = o.body || `<div class="days">${menu.map((d, i) => dayCard(i, d, { sel: o.sel, planning })).join('')}</div>`;
  return `<div class="phone">${statusbar()}<div class="content ${status === 'draft' ? 'has-actions' : 'has-tabbar'}">${head}${banners ? `<div class="stack s8" style="margin-bottom:12px">${banners}</div>` : ''}${body}</div>
    ${status === 'draft' && !o.sheet ? `<div class="actions-b">${actsDraft}</div>` : ''}${tabbar('menu')}${o.toast || ''}${o.sheet || ''}</div>`;
}
