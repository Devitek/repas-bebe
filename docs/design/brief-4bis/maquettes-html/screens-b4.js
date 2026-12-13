/* Brief n° 4 · Partager ses corrections depuis l'app, et explorateur de la base partagée */
window.SCREENS = window.SCREENS || {};
(function () {
  const S = window.SCREENS;
  const APPW = [1280, 390, 360], SITEW = [1280, 390];
  const add = (id, slug, render, o = {}) => { S[id] = { brief: 4, id, slug, render, mode: 'view', widths: APPW, ...o }; };
  const desk = () => isDesk();
  const overPage = (over, title, body, foot, o = {}) => desk()
    ? `<div class="veil"></div><div style="position:fixed;top:0;right:0;bottom:0;width:var(--panneau-l);z-index:31;background:var(--fond);box-shadow:var(--ombre-sheet);overflow:hidden">${panel(over, title, body, foot, o)}</div>`
    : sheet(over, title, body, foot, o);

  /* ---------- Données de l'app ---------- */
  const C = {
    C1: { n: 'Poulet, petits pois et riz', b: 'Acme Bébé', chips: [['nom'], ['pot + pack de 2']] },
    C2: { n: 'Cabillaud, brocolis et quinoa', b: 'Acme Bébé', chips: [['poisson', 'poisson']] },
    C3: { n: 'Lasagnes bolognaise', b: 'Globex Kids', chips: [['dès 15 mois']], conflict: 'la base dit dès 12 mois' },
    C4: { n: 'Ratatouille et semoule', b: 'Initech Baby', chips: [['nom']] },
    C5: { n: 'Lentilles corail et potiron', b: 'Globex Kids', chips: [['pack de 2']] },
  };
  const chip = ([t, k]) => k === 'poisson' ? `<span class="badge" style="background:var(--cat-poisson-bg);color:var(--cat-poisson)">${t}</span>`
    : k === 'soir' ? `<span class="badge soir">${t}</span>` : `<span class="badge neutre" style="color:var(--texte)">${t}</span>`;
  function crow(id, o = {}) {
    const c = C[id];
    const chips = c.chips.map(chip).join('') + (c.conflict && !o.shared ? `<span class="badge alerte">≠ ${c.conflict}</span>` : '') + (o.shared ? `<span class="tag">partagée le ${o.shared}</span>` : '');
    return `<div class="lrow" style="min-height:76px;padding:8px 10px 8px 4px;gap:8px;${o.shared ? 'background:var(--sable-2)' : ''}">
      <span style="width:44px;height:44px;display:grid;place-items:center;flex:none"><span class="check ${o.on ? 'on' : ''}">${o.on ? ico('check', 's16') : ''}</span></span>
      ${thumb(`s44 ${o.shared ? 'faded' : ''}`)}
      <div class="flex" style="min-width:0;${o.shared ? 'opacity:.72' : ''}"><div class="lt" style="font-size:var(--fs-14-5)">${c.n}</div><div class="ls" style="margin-top:1px">${c.b}</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px">${chips}</div></div>
      <span class="chev muted">${I.right}</span></div>`;
  }
  const groupT = (t, n, help, kind) => `<h2 class="sect-t" style="display:flex;align-items:center;gap:8px">${kind === 'alerte' ? `<span class="bi" style="width:18px;height:18px;border-radius:50%;background:var(--alerte-texte);color:var(--blanc);display:grid;place-items:center;font:800 11px/1 var(--font)">!</span>` : ''}${t} · ${n}</h2>${help ? `<p class="help" style="margin:-2px 4px 8px">${help}</p>` : ''}`;
  const privacy = `<div class="banner sable"><span class="bi" style="background:none;color:var(--texte-3)">${ico('lock', 's18')}</span><div><b>Seules les données des pots partent :</b> jamais le stock, les notes, les menus ni les enfants.</div></div>`;

  /* Squelette d'une page de détail de l'app (mobile ou ordinateur) */
  function page(o) {
    const head = `<h1 class="ptitle" style="${desk() ? 'font-size:var(--fs-26)' : ''}">${o.title}</h1>${o.sub ? `<p class="psub">${o.sub}</p>` : ''}`;
    if (desk()) {
      const foot = o.foot ? `<div class="dfoot" style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;position:sticky;bottom:0;padding:16px 0;background:linear-gradient(to bottom,transparent,var(--fond) 30%)">${o.foot.replace(/ block| xl/g, '')}</div>` : '';
      return `${topnav('menu', 'lou', { scanSecondary: true })}<div class="dpage"><span class="dback">‹ ${o.back || 'Réglages'}</span>${head}${o.top || ''}${o.body}${foot}</div>${o.overlay ? o.overlay() : ''}${o.toast || ''}`;
    }
    return `<div class="phone">${statusbar()}<div class="content ${o.foot ? 'has-fixed' : ''}">${backbar(o.back || 'Réglages')}${head}${o.top || ''}${o.body}</div>
      ${o.foot ? `<div class="fixbar">${o.foot}</div>` : ''}${o.overlay ? o.overlay() : ''}${o.toast || ''}</div>`;
  }

  /* ---------- 40a · Réglages, section Base partagée ---------- */
  function sharedSection() {
    return `<section id="base"><h2 class="sect-t">Base partagée</h2><div class="list">
      <div class="set-row" style="align-items:flex-start"><div class="flex"><div class="st">Utiliser la base partagée</div>
        <div class="ss">Quand tu scannes un pot inconnu, l'app profite des corrections des autres familles.</div></div><span class="switch on" style="margin-top:2px"></span></div>
      <div class="set-row"><span class="ic-box" style="background:var(--accent-doux);color:var(--accent-texte)">${I.share}</span><div class="flex"><div class="st">Partager mes corrections</div><div class="ss" style="margin-top:1px">Envoie au projet ce que tu as corrigé sur tes pots. Tu choisis quoi.</div></div><span class="chev muted">${I.right}</span></div>
      <div class="set-row" style="min-height:60px"><span class="ic-box">${ico('ext', 's18')}</span><div class="flex"><div class="st">Exporter mes corrections</div><div class="ss" style="margin-top:1px">Un fichier, pour les garder</div></div><span class="chev muted">${I.right}</span></div>
      <div class="set-row" style="min-height:56px"><span class="ic-box">${I.book}</span><div class="st flex">Voir la base partagée</div><span class="muted">${ico('ext', 's18')}</span></div></div>
      <p class="help" style="margin:8px 4px 0">Seules les données des pots sont partagées : jamais le stock, les notes, les menus ni les enfants.</p></section>`;
  }
  add('40a', 'reglages-entree', () => {
    const langue = `<section><h2 class="sect-t">Langue</h2><div class="list">
      <div class="set-row" style="min-height:56px"><span class="radio on"></span><div class="flex"><div class="st">Langue du navigateur</div><div class="ss" style="margin-top:1px">Français</div></div></div>
      <div class="set-row" style="min-height:56px"><span class="radio"></span><div class="st flex">Français</div></div>
      <div class="set-row" style="min-height:56px"><span class="radio"></span><div class="st flex" lang="en">English</div></div></div></section>`;
    const apropos = `<section><h2 class="sect-t">À propos</h2><div class="list"><div class="set-row" style="min-height:56px"><div class="st flex">Version</div><span class="mono muted" style="font-size:var(--fs-14)">2.1.0</span></div></div></section>`;
    if (desk()) return `${topnav('menu', 'lou', { scanSecondary: true })}<div class="dpage wide" style="max-width:1040px"><span class="dback">‹ Menu</span><h1 class="ptitle" style="font-size:var(--fs-26);margin-bottom:8px">Réglages</h1>
      <div style="display:grid;grid-template-columns:220px 1fr;gap:40px;align-items:start"><nav class="dnav" style="margin-top:22px">
      <a>${I.users}Enfants</a><a>${I.calendar}Plannings</a><a>${I.globe}Langue</a><a class="on">${I.share}Base partagée</a><a>${I.info}À propos</a></nav>
      <div style="max-width:680px">${langue}${sharedSection()}${apropos}</div></div></div>`;
    return `<div class="phone">${statusbar()}<div class="content">${backbar('Menu')}<h1 class="ptitle">Réglages</h1>${langue}${sharedSection()}${apropos}<div style="height:24px"></div></div></div>`;
  });

  /* ---------- 40b · Comparaison en cours ---------- */
  add('40b', 'comparaison', () => {
    const step = (state, t, s) => `<div class="row" style="gap:12px;align-items:flex-start;padding:8px 0">
      <span style="width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;${state === 'ok' ? 'background:var(--succes);color:var(--blanc)' : state === 'run' ? 'border:3px solid var(--succes);border-right-color:var(--succes-bord)' : 'border:2px solid var(--bord)'}">${state === 'ok' ? ico('check', 's16') : ''}</span>
      <div><div style="font:700 var(--fs-15)/1.3 var(--font);${state === 'todo' ? 'color:var(--texte-3)' : ''}">${t}</div>${s ? `<div class="help" style="margin-top:2px">${s}</div>` : ''}</div></div>`;
    const body = `<div class="card" style="padding:18px">
        <div class="row" style="align-items:baseline;gap:8px"><span style="font:800 var(--fs-30)/1 var(--font)">7</span><span style="font:700 var(--fs-16)/1 var(--font);color:var(--texte-2)">sur 14 codes comparés</span></div>
        <div style="height:10px;border-radius:var(--r-pill);background:var(--sable);margin:14px 0 6px;overflow:hidden"><div style="width:50%;height:100%;background:var(--succes);border-radius:var(--r-pill)"></div></div>
        <p class="help">Environ une minute encore.</p>
        <div style="margin-top:12px;border-top:1px solid var(--bord-doux);padding-top:6px">
          ${step('ok', 'Base partagée récupérée', 'Version du 12 décembre')}
          ${step('run', 'Open Food Facts, code par code', 'Il demande d\'y aller doucement : ça prend une minute, c\'est normal.')}
          ${step('todo', 'Préparer ta liste', '')}</div></div>
      ${banner('info', '<b>Tu peux quitter cette page.</b> La comparaison continue sur ton serveur, et ta liste t\'attendra ici, sur ce téléphone comme sur les autres.')}
      ${privacy.replace('<b>Seules les données des pots partent :</b> jamais le stock, les notes, les menus ni les enfants.', '<b>Rien n\'est envoyé pendant la comparaison.</b> L\'app lit seulement Open Food Facts et la base partagée.')}`;
    return page({ title: 'Partager mes corrections', sub: 'On cherche ce que tu as corrigé à la main sur tes 12 produits.', body: `<div class="stack">${body}</div>`, foot: `<button class="btn secondary block xl">Revenir aux Réglages</button>` });
  });

  /* ---------- 40c · Base partagée désactivée ---------- */
  add('40c', 'base-desactivee', () => {
    const body = `<div class="card" style="padding:20px;display:flex;flex-direction:column;gap:12px">
      <div class="ill raye" style="height:120px;border-radius:var(--r-l);display:grid;place-items:end center;padding-bottom:8px;font:500 var(--fs-11)/1 var(--font-code);color:var(--texte-3)">illustration</div>
      <h2 style="font:800 var(--fs-19)/1.3 var(--font)">D'abord, récupérer la base partagée</h2>
      <p style="color:var(--texte-2)">Pour ne te proposer que les nouveautés, l'app doit télécharger la base partagée une fois. C'est un petit fichier de quelques kilo-octets.</p>
      <div class="stack s8" style="margin-top:2px">
        <div class="local-note" style="font-size:var(--fs-13-5);color:var(--texte-2)">${ico('check', 's16')}<span><b>Rien n'est envoyé</b> à ce stade : on télécharge, c'est tout.</span></div>
        <div class="local-note" style="font-size:var(--fs-13-5);color:var(--texte-2)">${ico('check', 's16')}<span>Le réglage « Utiliser la base partagée » reste désactivé : le fichier sert seulement à comparer.</span></div></div></div>
      <div class="list" style="margin-top:12px"><div class="set-row" style="align-items:flex-start"><div class="flex"><div class="st">Utiliser la base partagée</div><div class="ss">Désactivé : l'app ne contacte jamais le site qui la publie.</div></div><span class="switch" style="margin-top:2px"></span></div></div>`;
    return page({ title: 'Partager mes corrections', body, foot: `<button class="btn primary block xl">${ico('download', 's18')}Télécharger pour comparer</button>` });
  });

  /* ---------- 40d · Liste des corrections ---------- */
  function list(o = {}) {
    const after = o.after;
    const nouv = after ? crow('C4') : crow('C1', { on: true }) + crow('C2', { on: true }) + crow('C4');
    const diff = after ? '' : `${groupT('Différente de la base', 1, 'La base partagée dit autre chose. Un mainteneur comparera avec l\'étiquette et tranchera.', 'alerte')}<div class="list">${crow('C3', { on: true })}</div>`;
    const shared = after
      ? crow('C1', { shared: '13 déc.' }) + crow('C2', { shared: '13 déc.' }) + crow('C3', { shared: '13 déc.' }) + crow('C5', { shared: '2 nov.' })
      : crow('C5', { shared: '2 nov.' });
    return `<div style="margin-top:4px">${privacy}</div>
      ${groupT('Nouvelles', after ? 1 : 3, '')}<div class="list">${nouv}</div>
      ${diff}
      ${groupT('Déjà partagées', after ? 4 : 1, 'Par ton foyer, depuis n\'importe quel appareil. Recoche-les si tu les as changées depuis.')}<div class="list">${shared}</div>
      <p class="help" style="text-align:center;margin-top:16px">${ico('check', 's16').replace('class="ico', 'style="vertical-align:-3px;color:var(--succes)" class="ico')} 1 correction est déjà dans la base partagée, à l'identique.</p>`;
  }
  const listFoot = `<button class="btn primary block xl">${I.share}Partager 3 corrections</button>`;
  const listSub = '6 corrections trouvées sur tes 12 produits. Décoche ce que tu préfères garder pour toi.';
  add('40d', 'liste', () => page({ title: 'Partager mes corrections', sub: listSub, body: list(), foot: listFoot }), { mode: 'page' });

  /* ---------- 40e · Détail d'une correction (C3) ---------- */
  add('40e', 'detail-correction', () => page({
    title: 'Partager mes corrections', sub: listSub, body: list(), foot: listFoot, overlay: () => {
      const vrow = (k, v, mine) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--bord-doux);${mine ? 'font-weight:800;color:var(--texte)' : 'color:var(--texte-2)'}"><span style="${mine ? '' : 'color:var(--texte-3)'}">${k}</span><span style="text-align:right">${v}</span></div>`;
      const body = `${banner('alerte', '<b>La base partagée dit autre chose.</b> Si tu l\'envoies, un mainteneur comparera avec l\'étiquette et tranchera.')}
        <div class="card" style="box-shadow:none;border:1px solid var(--bord-doux);padding:12px 14px"><div class="card-t" style="margin-bottom:2px">Âge recommandé</div>
          ${vrow('Open Food Facts', '<span class="muted">non renseigné</span>')}${vrow('Base partagée', 'dès 12 mois')}${vrow('Toi', 'dès 15 mois', true)}</div>
        <div class="card" style="box-shadow:none;border:1px solid var(--bord-doux);padding:12px 14px"><div class="card-t" style="margin-bottom:2px">Catégorie <span class="badge succes" style="margin-left:auto">pareil que la base</span></div>
          ${vrow('Base partagée et toi', badge('boeuf'))}</div>
        <div><div class="flabel" style="margin-bottom:6px">Code-barres concerné</div><div class="row" style="gap:8px"><span class="mono" style="font-size:var(--fs-14);background:var(--carte);border:1px solid var(--bord);border-radius:var(--r-xs);padding:6px 8px">3000000000137</span><span class="help">1 pot</span></div></div>
        <div class="opt-row on" style="border-width:1.5px;border-color:var(--bord)"><span class="check on">${ico('check', 's16')}</span><div class="flex ot">Inclure dans l'envoi</div></div>`;
      return overPage('Globex Kids · différente de la base', 'Lasagnes bolognaise', body, '', { lead: thumb('s52') });
    }
  }));

  /* ---------- 40f · Avant d'ouvrir GitHub ---------- */
  function ghSheet(long) {
    const steps = [['GitHub s\'ouvre avec un formulaire déjà rempli', 'Tes 3 corrections y sont, rien d\'autre.'], ['Tu le relis, puis tu l\'envoies', 'Un clic sur « Submit new issue ».'], ['Un mainteneur relit', 'Les corrections rejoignent la base une fois validées.']];
    const list = steps.map(([t, s], i) => `<div class="row" style="gap:12px;align-items:flex-start"><span style="width:28px;height:28px;border-radius:50%;background:var(--sable);display:grid;place-items:center;font:800 var(--fs-13)/1 var(--font);flex:none">${i + 1}</span><div><div style="font:700 var(--fs-15)/1.3 var(--font)">${t}</div><div class="help">${s}</div></div></div>`).join('');
    const acct = `<div class="banner sable" style="align-items:flex-start"><span class="bi" style="background:none;color:var(--texte-3)">${ico('users', 's18')}</span><div><b>Il te faut un compte GitHub</b>, gratuit. C'est là que vit le projet : chaque correction y est relue en public. <a>Créer un compte</a></div></div>`;
    const copied = long ? banner('succes', '<b>Le lot est copié.</b> Il était trop long pour passer dans le lien : colle-le dans le formulaire qui s\'ouvre (c\'est un texte JSON qui commence par « { »).') : '';
    const body = `${copied}<div class="stack" style="gap:14px">${list.replace('GitHub s\'ouvre avec un formulaire déjà rempli', long ? 'GitHub s\'ouvre avec un formulaire vide' : 'GitHub s\'ouvre avec un formulaire déjà rempli').replace('Tes 3 corrections y sont, rien d\'autre.', long ? 'Colle le lot dans la grande case, puis vérifie qu\'il y est en entier.' : 'Tes 3 corrections y sont, rien d\'autre.')}</div>${acct}`;
    const foot = long
      ? `<button class="btn secondary" style="height:56px">${ico('copy', 's18')}Recopier</button><button class="btn primary flex xl">Ouvrir le formulaire ${ico('ext', 's18')}</button>`
      : `<button class="btn primary block xl">Ouvrir GitHub ${ico('ext', 's18')}</button>`;
    return overPage('Partager 3 corrections', 'Dernière étape, sur GitHub', body, foot);
  }
  add('40f', 'envoi-github', () => page({ title: 'Partager mes corrections', sub: listSub, body: list(), foot: listFoot, overlay: () => ghSheet(false) }));
  add('40f-l', 'envoi-lot-trop-long', () => page({ title: 'Partager mes corrections', sub: listSub, body: list(), foot: listFoot, overlay: () => ghSheet(true) }), { fileId: '40f' });

  /* ---------- 40g · Retour dans l'app ---------- */
  add('40g', 'retour-confirmation', () => {
    const top = `<div class="card" style="background:var(--succes-doux);box-shadow:none;margin:4px 0 16px;padding:16px;display:flex;flex-direction:column;gap:8px">
      <div class="row" style="gap:10px"><span style="width:32px;height:32px;border-radius:50%;background:var(--succes);color:var(--blanc);display:grid;place-items:center;flex:none">${I.check}</span><span style="font:800 var(--fs-17)/1.25 var(--font);color:var(--succes-texte)">Merci ! 3 corrections partagées</span></div>
      <p style="color:var(--succes-texte);font:var(--t-aide)">Un mainteneur va les relire. Elles arriveront dans la base partagée une fois validées.</p>
      <div class="row" style="gap:4px;flex-wrap:wrap"><button class="btn link" style="padding:0;color:var(--succes-texte)">Voir la base partagée ${ico('ext', 's16')}</button><span class="flex"></span><button class="btn link" style="padding:0;color:var(--succes-texte);font-weight:600;font-size:var(--fs-13)">Je ne l'ai pas envoyé</button></div></div>`;
    return page({ title: 'Partager mes corrections', top, body: list({ after: true }), foot: `<button class="btn disabled block xl two">Partager<span class="sub">rien de coché</span></button>` });
  }, { mode: 'page' });

  /* ---------- 40h · Rien à partager ---------- */
  add('40h', 'rien-a-partager', () => {
    const body = `<div class="empty" style="margin-top:8px"><div class="ill raye">illustration</div>
      <h3>Tout ce que tu as corrigé est déjà dans la base partagée. Merci !</h3>
      <p>8 corrections de tes pots y sont déjà, dont 3 que ton foyer a partagées.</p>
      <button class="btn secondary" style="margin-top:6px">${I.book}Voir la base partagée ${ico('ext', 's16')}</button></div>
      <p class="help" style="text-align:center;margin-top:14px">Corrige un pot (nom, marque, âge…) et il apparaîtra ici.</p>`;
    return page({ title: 'Partager mes corrections', body });
  });

  /* =================== Site · explorateur =================== */
  const SITE = [
    { n: 'Poulet, petits pois et riz', b: 'Acme Bébé', codes: [['3000000000014', 1], ['3000000000021', 2]], fix: [['chip', 'Name'], ['chip', 'Pack of 2']], conf: 3,
      detail: [['Name', 'Poulet, petits pois et riz'], ['Jar and pack', 'Linked as one product']] },
    { n: 'Lasagnes bolognaise', b: 'Globex Kids', codes: [['3000000000137', 1]], fix: [['chip', 'From 12 months'], ['cat-rouge', 'Beef']], conf: 1 },
    { n: 'Douceur du soir carotte et patate douce', b: 'Acme Bébé', codes: [['3000000000106', 1]], fix: [['soir', 'Dinner'], ['cat-vege', 'Vegetarian']], conf: 5 },
    { n: 'Lentilles corail et potiron', b: 'Globex Kids', codes: [['3000000000069', 2]], fix: [['chip', 'Pack of 2']], conf: 2 },
    { n: 'Jambon et haricots verts', b: 'Globex Kids', codes: [['3000000000090', 1]], fix: [['chip', 'Name'], ['cat-porc', 'Pork / ham']], conf: 1 },
    { n: 'Saumon, épinards et petites pâtes', b: 'Initech Baby', codes: [['3000000000052', 1]], fix: [['chip', 'From 12 months']], conf: 4 },
    { n: 'Carottes, patate douce', b: 'Acme Bébé', codes: [['3000000000038', 1]], fix: [['chip', 'From 4 months'], ['cat-vege', 'Vegetarian']], conf: 2 },
    { n: 'Bœuf, carottes et pommes de terre', b: 'Globex Kids', codes: [['3000000000083', 1]], fix: [['chip', '200 g jar']], conf: 1 },
  ];
  const sic = (d) => `<svg class="ic" viewBox="0 0 24 24">${d}</svg>`;
  const SI = {
    search: sic('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'), down: sic('<path d="M7 10l5 5 5-5"/>'), up: sic('<path d="M7 14l5-5 5 5"/>'),
    ext: sic('<path d="M14 5h5v5M19 5l-8 8"/><path d="M17 14v4a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 015 18V8.5A1.5 1.5 0 016.5 7H10"/>'),
    gh: '<svg class="ic" viewBox="0 0 24 24" style="fill:currentColor;stroke:none;width:20px;height:20px"><path d="M12 2a10 10 0 00-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 015 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0012 2z"/></svg>',
    menu: sic('<path d="M4 7h16M4 12h16M4 17h16"/>'), check: sic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), x: sic('<path d="M7 7l10 10M17 7L7 17"/>'),
  };
  const dots = n => `<span class="ex-dots">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? '' : 'o'}"></i>`).join('')}</span>`;
  function card(p, open) {
    const fix = p.fix.map(([k, t]) => `<span class="chip ${k === 'chip' ? '' : k}">${t}</span>`).join('');
    const codes = p.codes.map(([c, u]) => `<span class="code">${c}</span>${u > 1 ? `<span>× ${u} jars</span>` : ''}`).join('');
    const conf = `<div class="ex-conf">${dots(p.conf)}<span>${p.conf} confirmation${p.conf > 1 ? 's' : ''}</span></div>`;
    const detail = open ? `<div class="ex-detail">
        <div><h4>What the shared database corrects</h4><table class="ex-table"><thead><tr><th>Field</th><th>Corrected value</th></tr></thead><tbody>
          <tr><td>Name</td><td>Poulet, petits pois et riz <span class="ex-note">(missing on Open Food Facts)</span></td></tr><tr><td>Jar and pack</td><td>Linked as one product, pack of 2</td></tr></tbody></table></div>
        <div><h4>Barcodes</h4><table class="ex-table"><thead><tr><th>Barcode</th><th>Jars</th></tr></thead><tbody>
          <tr><td><span class="code">3000000000014</span></td><td>1 jar</td></tr><tr><td><span class="code">3000000000021</span></td><td>Pack of 2 jars</td></tr></tbody></table>
          <p class="ex-note" style="margin:8px 0 0">The jar and its pack are one product: scanning either adds to the same stock.</p></div>
        <div><h4>Confirmations</h4><p style="margin:0;font-size:15px;line-height:1.6">${dots(3)} <strong>3 households</strong> sent the same correction. The more confirmations, the more reliable the value.</p></div>
        <div class="ex-links"><a class="ex-btn">Open Food Facts ${SI.ext}</a><a class="ex-btn acc">Report a mistake ${SI.ext}</a></div></div>` : '';
    return `<article class="ex-card ${open ? 'open' : ''}"><div class="ex-name">${p.n}</div>${conf}<div class="ex-brand">${p.b}</div>
      <div class="ex-chips"><span style="font:600 13px/1 var(--sl-font);color:var(--sl-color-gray-3);margin-right:2px">Corrects</span>${fix}</div>
      <div class="ex-codes">${codes}</div>
      <div class="ex-toggle">${open ? `Hide details ${SI.up}` : `Details ${SI.down}`}</div>${detail}</article>`;
  }
  function site(o) {
    const m = window.innerWidth < 900;
    const header = m
      ? `<header class="hd"><a class="brand"><img src="logo.svg" alt="">Repas Bébé</a><span style="margin-left:auto;display:flex;gap:14px;align-items:center;color:var(--sl-color-gray-1)">${SI.search.replace('class="ic"', 'class="ic" style="width:22px;height:22px"')}<span class="burger">${SI.menu}</span></span></header>`
      : `<header class="hd"><a class="brand"><img src="logo.svg" alt="">Repas Bébé</a><div class="search">${SI.search}Search<kbd>Ctrl K</kbd></div>
        <div class="hd-r"><span style="color:var(--sl-color-accent)">${SI.gh}</span><span class="sep"></span><span style="display:flex;gap:6px;align-items:center">Auto ${SI.down}</span><span style="display:flex;gap:6px;align-items:center">English ${SI.down}</span></div></header>`;
    const side = `<nav class="side"><div class="grp">Start ${SI.down}</div><div class="items"><span>Introduction</span><span>Install</span><span>Configuration</span></div>
      <div class="grp">Guides ${SI.down}</div><div class="items"><span>Children and settings</span><span>Weekly menu</span><span>Scanning jars</span><span>Stock and product pages</span><span>Inventory</span><span>Ratings</span><span>Install on a phone</span></div>
      <div class="grp">Shared corrections ${SI.down}</div><div class="items"><span>Overview</span><span class="on">Explore the corrections<span class="new">New</span></span><span>File format</span></div>
      <div class="grp">Project ${SI.down}</div><div class="items"><span>Contributing</span><span>Privacy</span></div></nav>`;
    const q = o.q || '';
    const searchBox = `<div class="ex-search ${q ? 'focus' : 'ph'}">${SI.search.replace('class="ic"', 'class="ic" style="width:20px;height:20px;color:var(--sl-color-gray-3)"')}${q || 'Name, brand or barcode'}${q ? `<span class="clear">${SI.x}Clear</span>` : ''}</div>`;
    const filters = o.filters !== undefined ? o.filters : `<div class="ex-filters"><span class="ex-sel"><span class="k">Category</span>All ${SI.down}</span>
      <span class="ex-seg"><span class="on">All</span><span>Lunch</span><span>Dinner</span></span>
      <span class="ex-sel"><span class="k">Brand</span>All ${SI.down}</span></div>`;
    const body = `<p class="lead">Every product the shared database corrects, with what it fixes on <a>Open Food Facts</a>. The app downloads the same data when the setting is on.</p>
      ${searchBox}${filters}${o.results}`;
    const main = `<div class="main"><div class="title"><h1>Explore the corrections</h1></div><div class="content">${body}</div></div>`;
    return `<div class="sl ${m ? 'm' : ''}">${header}${m ? main : `<div class="layout">${side}${main}</div>`}</div>`;
  }
  window.SITEKIT = { site, SI, card, dots, SITE };
  const count = (n, extra = '') => `<div class="ex-count"><span><b>${n}</b> product${n > 1 ? 's' : ''}${extra}</span><span>Updated December 12, 2026</span></div>`;
  add('41a', 'explorateur', () => site({ results: count(8) + `<div class="ex-list">${SITE.map(p => card(p)).join('')}</div>` }), { widths: SITEW, mode: 'page' });
  add('41b', 'produit-deplie', () => site({ results: count(8) + `<div class="ex-list">${SITE.map((p, i) => card(p, i === 0)).join('')}</div>` }), { widths: SITEW, mode: 'page' });
  add('41c', 'aucun-resultat', () => site({
    q: 'brioche', results: count(0).replace('<b>0</b> product', '<b>0</b> products') + `<div class="ex-empty"><div class="jar"><img src="logo.svg" alt="" style="width:36px;height:36px;opacity:.35;border-radius:9px"></div>
      <h3>No product matches “brioche”</h3>
      <p>The shared database only lists products that someone has corrected. If Open Food Facts gets this jar wrong, suggest a correction: it helps every family.</p>
      <div class="ex-links" style="justify-content:center;margin-top:6px"><a class="ex-btn acc">Suggest a correction ${SI.ext}</a><a class="ex-btn">Clear the search</a></div></div>
      <p class="ex-note" style="text-align:center;margin-top:14px">Search looks in names, brands and barcodes.</p>`
  }), { widths: SITEW, mode: 'page' });
})();
