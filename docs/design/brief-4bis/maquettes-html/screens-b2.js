/* Brief n° 2 · Profils enfants, mire de sélection et réglages */
window.SCREENS = window.SCREENS || {};
(function () {
  const S = window.SCREENS;
  const add = (id, slug, render, o = {}) => { S[id] = { brief: 2, id, slug, render, mode: 'view', ...o }; };

  /* ---------- 20 · Mire ---------- */
  function tile(kidKey, o = {}) {
    const k = KIDS[kidKey];
    const size = isDesk() ? 160 : 120;
    return `<div class="tile"><div class="tv">${avatar(k, size, { shape: 'sq', radius: 'var(--r-tile)', photoOk: o.photoOk })}${o.edit ? `<span class="edit-b">${I.pencil}</span>` : ''}</div><div class="tn">${k.name}</div></div>`;
  }
  const addTile = (label = 'Ajouter un enfant') => `<div class="tile add"><div class="tv">${ico('plus', 's24').replace('s24', 's24" style="width:36px;height:36px')}</div><div class="tn" style="font-size:var(--fs-15)">${label}</div></div>`;
  function mire(o = {}) {
    const kids = o.kids || ['lou', 'sacha'];
    const tiles = kids.map(k => tile(k, { photoOk: !(o.other && k === 'lou'), edit: o.manage })).join('') + addTile();
    const title = o.manage ? 'Gérer les profils' : 'Qui mange ?';
    const sub = o.manage ? 'Touche un profil pour le modifier.' : 'Choisis l\'enfant pour voir son menu.';
    const note = o.other ? `<div class="mire-note">${ico('phone', 's18')}<div>Ici, Lou apparaît avec son avatar. Sa photo et sa date de naissance restent sur le téléphone où tu les as ajoutées.</div></div>` : '';
    const foot = o.manage
      ? `<button class="btn primary xl" style="width:min(100%,320px)">Terminé</button>`
      : `<button class="btn link" style="font-size:var(--fs-15)">${ico('pencil', 's18')}Gérer les profils</button>`;
    const desk = isDesk();
    return `<div class="phone">${desk ? '' : statusbar()}<div class="mire" style="${desk ? 'padding-top:24px' : ''}">
      <div class="logo" style="${desk ? 'align-self:flex-start;margin-left:8px' : ''}">Repas Bébé</div>
      <h1 style="${desk ? 'font-size:var(--fs-30)' : ''}">${title}</h1><p class="sub">${sub}</p>
      <div class="tiles" style="display:flex;flex-wrap:wrap;justify-content:center;max-width:${desk ? 900 : 300}px;gap:${desk ? '28px 36px' : '20px 28px'}">${tiles}</div>
      ${note}<div class="foot" style="${desk ? 'margin-top:36px' : ''}">${foot}</div></div></div>`;
  }
  add('20a', 'mire', () => mire());
  add('20b', 'mire-autre-appareil', () => mire({ other: true }));
  add('20c', 'mire-gestion', () => mire({ manage: true }));
  add('20d', 'mire-trois-enfants', () => mire({ kids: ['lou', 'sacha', 'noe'] }), { extra: true });

  /* ---------- 21 · Créer / modifier un profil ---------- */
  function emptyAvatar(size) {
    return `<div style="width:${size}px;height:${size}px;border-radius:var(--r-tile);border:2px dashed var(--case-vide-bord);display:grid;place-items:center;color:var(--accent-texte)">${ico('plus', 's24')}</div>`;
  }
  function profileForm(o = {}) {
    const desk = isDesk();
    const k = o.kid ? KIDS[o.kid] : null;
    const edit = o.mode === 'edit';
    const filled = o.state !== 'empty';
    const name = o.state === 'empty' || o.state === 'err' ? '' : k.name;
    const dateVal = o.state === 'empty' ? '' : o.state === 'err' ? '08/09/2027' : k.birth;
    const av = !filled || o.state === 'err' ? emptyAvatar(120) : avatar(k, 120, { shape: 'sq', radius: 'var(--r-tile)' });
    const avLabel = !filled || o.state === 'err' ? 'Choisir un avatar ou une photo' : (k.photo ? 'Changer la photo' : 'Changer d\'avatar');
    const head = `<div class="pv-head"><div class="pv">${av}${filled && o.state !== 'err' ? `<span class="badge-cam">${k.photo ? I.camera : I.pencil}</span>` : ''}</div>
      <button class="btn link" style="font-size:var(--fs-14)">${avLabel}</button>${edit && k.photo ? `<span class="local-chip">${ico('phone')}photo sur ce téléphone</span>` : ''}</div>`;
    const nameField = `<div class="field"><label>Prénom</label><div class="input ${o.state === 'err' ? 'err' : ''} ${!name ? 'ph' : ''} ${o.focus === 'name' ? 'focus' : ''}">${o.focus === 'name' ? '<span class="caret" style="margin:0 -8px 0 -4px"></span>' : ''}${name || (o.state === 'err' ? '' : 'Ex. Noé')}</div>
      ${o.state === 'err' ? `<div class="ferr">Indique un prénom (ou un surnom).</div>` : ''}</div>`;
    const dateField = `<div class="field"><label>Date de naissance ${edit ? '' : '<span class="opt">· facultatif</span>'}</label>
      <div class="input ${o.state === 'err' ? 'err' : ''} ${!dateVal ? 'ph' : ''}">${dateVal || 'jj/mm/aaaa'}<span class="trail">${I.calendar}</span></div>
      ${o.state === 'err' ? `<div class="ferr">Cette date est dans le futur. Vérifie l'année ?</div>` : ''}
      ${filled && o.state !== 'err' ? `<span class="age-out">${ico('cake', 's16')}${k.age} aujourd'hui</span>` : ''}
      <div class="local-note">${I.lock}<span>Reste sur ce téléphone, jamais envoyée. Elle sert à proposer des pots adaptés à son âge.</span></div></div>`;
    const planInfo = edit ? '' : `<div class="banner sable"><span class="bi">i</span><div>Son planning « Tous les repas » est créé avec le profil. Tu pourras en ajouter dans les réglages.</div></div>`;
    let extra = '';
    if (edit) {
      extra = `<div class="banner sable" style="align-items:flex-start"><span class="bi" style="background:none;color:var(--texte-3)">${ico('phone', 's18')}</span><div><b>La photo et la date de naissance restent sur ce téléphone.</b> Elles ne sont jamais envoyées. Sur tes autres appareils, ${k.name} apparaît avec son avatar.</div></div>
      <div class="list"><div class="lrow"><span class="ic-box">${I.calendar}</span><div class="flex"><div class="lt">Plannings de ${k.name}</div><div class="ls">« ${k.planning} » par défaut · 2 plannings</div></div><span class="chev">${I.right}</span></div></div>
      <div class="card" style="box-shadow:none;border:1.5px solid var(--erreur-bord)"><button class="btn danger-o block" style="height:48px">${ico('trash', 's18')}Supprimer le profil de ${k.name}</button><p class="help" style="margin-top:8px">Supprime ses menus, ses notes et ses plannings. Le stock reste.</p></div>`;
    }
    const cta = edit ? '' : (o.state === 'empty' || o.state === 'err'
      ? `<button class="btn disabled block xl two">Créer le profil<span class="sub">il manque le prénom</span></button>`
      : `<button class="btn primary block xl">Créer le profil de ${k.name}</button>`);
    const title = edit ? `Profil de ${k.name}` : 'Nouvel enfant';
    if (desk) {
      return `${topnav('menu', 'lou', { scanSecondary: true })}<div class="dpage"><span class="dback">‹ ${edit ? 'Réglages' : 'Annuler'}</span><h1 class="ptitle" style="font-size:var(--fs-26)">${title}</h1>
        <div style="display:grid;grid-template-columns:200px 1fr;gap:32px;margin-top:18px;align-items:start"><div>${head}</div>
        <div class="stack" style="gap:18px">${nameField}${dateField}${planInfo}${extra}${cta ? `<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:6px"><button class="btn secondary">Annuler</button>${cta.replace('block xl', '').replace('block xl two', 'two')}</div>` : ''}</div></div></div>${o.overlay ? o.overlay() : ''}`;
    }
    return `<div class="phone">${statusbar()}<div class="content ${cta ? 'has-fixed' : ''}">${backbar(edit ? 'Réglages' : 'Annuler', '')}<h1 class="ptitle">${title}</h1>${head}
      <div class="stack" style="gap:18px">${nameField}${dateField}${planInfo}${extra}</div></div>
      ${cta ? `<div class="fixbar fade">${cta}</div>` : '<div class="home-ind" style="position:fixed"></div>'}${o.overlay ? o.overlay() : ''}</div>`;
  }
  add('21a', 'creation-vide', () => profileForm({ mode: 'new', kid: 'noe', state: 'empty', focus: 'name' }));
  add('21a-r', 'creation-remplie', () => profileForm({ mode: 'new', kid: 'noe', state: 'filled' }), { fileId: '21a' });
  add('21a-e', 'creation-erreurs', () => profileForm({ mode: 'new', kid: 'noe', state: 'err' }), { fileId: '21a' });
  add('21b', 'modification-lou', () => profileForm({ mode: 'edit', kid: 'lou', state: 'filled' }), { mode: 'page' });

  function avatarPicker() {
    const names = Object.keys(AVATARS);
    const grid = `<div class="avgrid">${names.map(n => `<div class="avc ${n === 'lapin' ? 'on' : ''}">${avatarSvg(n)}</div>`).join('')}</div>`;
    const body = `<button class="btn secondary block" style="height:52px">${I.camera}Prendre ou choisir une photo</button>
      <div class="local-note" style="margin-top:-4px">${I.lock}<span>La photo reste sur ce téléphone. Ailleurs, on verra l'avatar choisi ci-dessous.</span></div>
      <div class="flabel" style="margin-top:4px">Ou un avatar</div>${grid}`;
    const foot = `<button class="btn primary block xl">Choisir le lapin</button>`;
    return isDesk() ? `<div class="veil"></div><div style="position:fixed;top:0;right:0;bottom:0;width:var(--panneau-l);z-index:31;background:var(--fond);box-shadow:var(--ombre-sheet)">${panel('Profil de Noé', 'Avatar ou photo', body, foot)}</div>` : sheet('Profil de Noé', 'Avatar ou photo', body, foot);
  }
  add('21c', 'choix-avatar', () => profileForm({ mode: 'new', kid: 'noe', state: 'filled', overlay: avatarPicker }));

  function deleteConfirm() {
    const body = `<p style="font:var(--t-corps);color:var(--texte-2)">Sur tous les appareils, on efface :</p>
      <div class="list" style="box-shadow:none;border:1px solid var(--bord-doux)">
        <div class="lrow" style="min-height:48px">${ico('menu', 's18')}<span>ses menus, passés et à venir</span></div>
        <div class="lrow" style="min-height:48px">${ico('check', 's18')}<span>ses notes « Adoré », « Bof », « Pas aimé »</span></div>
        <div class="lrow" style="min-height:48px">${ico('calendar', 's18')}<span>ses plannings et ses autorisations d'âge</span></div></div>
      ${banner('succes', '<b>Le stock ne bouge pas.</b> Les pots de ses repas à venir déjà décomptés reviennent dans le placard.')}`;
    const foot = `<button class="btn secondary flex">Garder</button><button class="btn danger flex">Supprimer Lou</button>`;
    return isDesk() ? `<div class="veil"></div><div style="position:fixed;top:0;right:0;bottom:0;width:var(--panneau-l);z-index:31;background:var(--fond);box-shadow:var(--ombre-sheet)">${panel('', 'Supprimer le profil de Lou ?', body, foot)}</div>` : sheet('', 'Supprimer le profil de Lou ?', body, foot);
  }
  add('21d', 'suppression', () => profileForm({ mode: 'edit', kid: 'lou', state: 'filled', overlay: deleteConfirm }));

  /* ---------- 22 · En-tête et sélecteur d'enfant ---------- */
  add('22a', 'entete-enfant', () => menuScreen({ kid: 'lou' }));
  add('22a-s', 'entete-un-seul-enfant', () => menuScreen({ kid: 'lou', solo: true }), { fileId: '22a' });
  function switcherRows(desk) {
    const kidRow = (k, on) => `<div class="lrow">${avatar(KIDS[k], 44)}<div class="flex"><div class="lt">${KIDS[k].name}</div><div class="ls">${KIDS[k].age} · ${KIDS[k].planning}</div></div>${on ? `<span style="color:var(--accent-texte)">${I.check}</span>` : ''}</div>`;
    return `${kidRow('lou', true)}${kidRow('sacha')}${desk ? '<div class="sep"></div>' : ''}
      <div class="lrow"><span class="ic-box">${I.users}</span><div class="flex lt">Gérer les profils</div></div>
      <div class="lrow"><span class="ic-box">${I.gear}</span><div class="flex lt">Réglages</div></div>`;
  }
  add('22b', 'selecteur-ouvert', () => {
    if (isDesk()) return menuScreen({ kid: 'lou', popover: `<div class="popover" style="right:150px;top:58px;position:fixed">${switcherRows(true)}</div>` });
    return menuScreen({ kid: 'lou', sheet: sheet('', 'Pour qui ?', `<div class="list">${switcherRows()}</div>`, '') });
  });

  /* ---------- 23 · Réglages ---------- */
  function settingsSections(desk) {
    const kidRow = k => `<div class="set-row">${avatar(KIDS[k], 44)}<div class="flex"><div class="st">${KIDS[k].name}</div><div class="ss" style="margin-top:1px">${KIDS[k].age} · planning « ${KIDS[k].planning} »</div></div><span class="chev muted">${I.right}</span></div>`;
    const mini = (grid) => `<div class="mini">${[0, 1].map(s => grid.map(d => `<i class="${d[s] ? '' : 'o'}"></i>`).join('')).join('')}</div>`;
    const all = Array(7).fill([1, 1]);
    const sec = (id, t, inner, after = '') => `<section id="${id}"><h2 class="sect-t">${t}</h2>${inner}${after}</section>`;
    return [
      sec('enfants', 'Enfants', `<div class="list">${kidRow('lou')}${kidRow('sacha')}<div class="lrow add"><span class="ic-box add">${I.plus}</span><span class="lt">Ajouter un enfant</span></div></div>`),
      sec('plannings', 'Plannings de Lou', `<div class="list">
        <div class="set-row">${mini(NOUNOU)}<div class="flex"><div class="st">Semaine nounou <span class="badge accent-doux" style="margin-left:4px">Par défaut</span></div><div class="ss" style="margin-top:1px">9 repas à la maison sur 14</div></div><span class="chev muted">${I.right}</span></div>
        <div class="set-row">${mini(all)}<div class="flex"><div class="st">Vacances</div><div class="ss" style="margin-top:1px">14 repas à la maison sur 14</div></div><span class="chev muted">${I.right}</span></div>
        <div class="lrow add"><span class="ic-box add">${I.plus}</span><span class="lt">Nouveau planning</span></div></div>`,
        `<p class="help" style="margin:8px 4px 0">Chaque enfant a ses plannings. Pour Sacha, change d'enfant en haut du menu. Le planning de la semaine se choisit dans le menu.</p>`),
      sec('langue', 'Langue', `<div class="list">
        <div class="set-row" style="min-height:56px"><span class="radio on"></span><div class="flex"><div class="st">Langue du navigateur</div><div class="ss" style="margin-top:1px">Français</div></div></div>
        <div class="set-row" style="min-height:56px"><span class="radio"></span><div class="st flex">Français</div></div>
        <div class="set-row" style="min-height:56px"><span class="radio"></span><div class="st flex" lang="en">English</div></div></div>`,
        `<p class="help" style="margin:8px 4px 0">Choix mémorisé sur cet appareil.</p>`),
      sec('base', 'Base partagée', `<div class="list"><div class="set-row" style="align-items:flex-start"><div class="flex"><div class="st">Utiliser la base partagée</div>
        <div class="ss">Quand tu corriges un pot (nom, créneau, âge…), ta correction aide les autres familles, et tu profites des leurs. Rien sur tes enfants n'est partagé.</div>
        <button class="btn link" style="padding:0;height:40px;font-size:var(--fs-14)">En savoir plus ${ico('ext', 's16')}</button></div><span class="switch" style="margin-top:2px"></span></div></div>`),
      sec('apropos', 'À propos', `<div class="list">
        <div class="set-row" style="min-height:56px"><div class="st flex">Version</div><span class="mono muted" style="font-size:var(--fs-14)">2.0.0</span></div>
        <div class="set-row" style="min-height:56px"><span class="ic-box">${I.book}</span><div class="st flex">Documentation</div><span class="muted">${ico('ext', 's18')}</span></div>
        <div class="set-row" style="min-height:56px"><span class="ic-box">${I.code}</span><div class="flex"><div class="st">Code source</div><div class="ss" style="margin-top:1px">Open source, auto-hébergé</div></div><span class="muted">${ico('ext', 's18')}</span></div></div>`),
    ].join('');
  }
  add('23a', 'reglages', () => `<div class="phone">${statusbar()}<div class="content">${backbar('Menu')}<h1 class="ptitle">Réglages</h1>${settingsSections()}<div style="height:30px"></div></div></div>`, { mode: 'page', widths: [390, 360] });
  add('23b', 'reglages', () => `${topnav('menu', 'lou', { scanSecondary: true })}<div class="dpage wide" style="max-width:1040px"><span class="dback">‹ Menu</span><h1 class="ptitle" style="font-size:var(--fs-26);margin-bottom:8px">Réglages</h1>
    <div style="display:grid;grid-template-columns:220px 1fr;gap:40px;align-items:start"><nav class="dnav" style="margin-top:22px">
    <a class="on">${I.users}Enfants</a><a>${I.calendar}Plannings</a><a>${I.globe}Langue</a><a>${I.share}Base partagée</a><a>${I.info}À propos</a></nav>
    <div style="max-width:680px">${settingsSections(true)}</div></div></div>`, { mode: 'page', widths: [1280] });

  /* ---------- 24 · Plannings ---------- */
  function planList() {
    const mini = (grid) => `<div class="mini">${[0, 1].map(s => grid.map(d => `<i class="${d[s] ? '' : 'o'}"></i>`).join('')).join('')}</div>`;
    const all = Array(7).fill([1, 1]);
    const card = (name, grid, n, def) => `<div class="card" style="display:flex;gap:14px;align-items:center;min-height:76px">${mini(grid)}<div class="flex"><div style="font:var(--t-carte);display:flex;gap:6px;flex-wrap:wrap;align-items:center">${name}${def ? '<span class="badge accent-doux">Par défaut</span>' : ''}</div><div class="help" style="margin-top:2px">${n} repas à la maison sur 14</div></div><span class="muted">${I.right}</span></div>`;
    const inner = `<p class="psub">Un planning dit quels repas Lou prend à la maison. Le menu ne prévoit un pot que pour ceux-là. Choisis le planning de chaque semaine dans le menu.</p>
      <div class="stack s8">${card('Semaine nounou', NOUNOU, 9, true)}${card('Vacances', all, 14)}</div>
      <button class="btn secondary block" style="margin-top:12px;height:52px">${I.plus}Nouveau planning</button>`;
    if (isDesk()) return `${topnav('menu', 'lou', { scanSecondary: true })}<div class="dpage"><span class="dback">‹ Réglages</span><div class="row" style="gap:12px;margin:4px 0 6px">${avatar(KIDS.lou, 40)}<h1 class="ptitle" style="font-size:var(--fs-26);margin:0">Plannings de Lou</h1></div>${inner}</div>`;
    return `<div class="phone">${statusbar()}<div class="content">${backbar('Réglages')}<div class="row" style="gap:10px">${avatar(KIDS.lou, 36)}<h1 class="ptitle">Plannings de Lou</h1></div>${inner}</div></div>`;
  }
  add('24a', 'plannings-liste', planList);

  function planEdit(o = {}) {
    const grid = o.grid || NOUNOU;
    const n = grid.reduce((a, d) => a + d[0] + d[1], 0);
    const cell = v => v ? `<div class="pc home">${ico('home', 's16')}À la maison</div>` : `<div class="pc out">${ico('away', 's16')}Pas à la maison</div>`;
    const rows = grid.map((d, i) => `<div class="pd">${DAYS[i][2]}.</div>${cell(d[0])}${cell(d[1])}`).join('');
    const nameF = `<div class="field"><label>Nom du planning</label><div class="input ${o.isNew ? 'ph focus' : ''}">${o.isNew ? 'Ex. Semaine crèche<span class="caret" style="margin-left:-148px;opacity:0"></span>' : 'Semaine nounou'}</div></div>`;
    const gridCard = `<div class="card"><div class="card-t">Repas à la maison<span class="r"><span style="font:800 var(--fs-17)/1 var(--font);color:var(--texte)">${n}</span> sur 14</span></div>
      <div class="shortcuts" style="margin-bottom:12px"><span class="sc">${ico('check', 's16')}Tout à la maison</span><span class="sc">${ico('sun', 's16')}Midis lun. – ven. dehors</span><span class="sc">${ico('moon', 's16')}Tous les soirs</span></div>
      <div class="pgrid"><span></span><div class="ph">☀ Midi</div><div class="ph">☾ Soir</div>${rows}</div>
      <p class="help" style="margin-top:10px">Touche « Midi » ou « Soir » pour basculer toute la colonne, ou un jour pour basculer sa ligne.</p></div>`;
    const defRow = `<div class="list"><div class="set-row"><div class="flex"><div class="st">Utiliser par défaut</div><div class="ss">Chaque nouvelle semaine de Lou suit ce planning.</div></div><span class="switch ${o.isNew ? '' : 'on'}"></span></div></div>`;
    const del = o.isNew ? '' : `<p class="help" style="text-align:center">Le planning par défaut ne peut pas être supprimé.</p>`;
    const foot = o.isNew
      ? `<button class="btn disabled block xl two">Créer le planning<span class="sub">il manque le nom</span></button>`
      : `<button class="btn secondary" style="height:56px">Annuler</button><button class="btn primary flex xl">Enregistrer</button>`;
    const title = o.isNew ? 'Nouveau planning' : 'Modifier le planning';
    if (isDesk()) return `${topnav('menu', 'lou', { scanSecondary: true })}<div class="dpage"><span class="dback">‹ Plannings de Lou</span><h1 class="ptitle" style="font-size:var(--fs-26)">${title}</h1>
      <div class="stack" style="gap:16px;margin-top:14px">${nameF}${gridCard}${defRow}${del}<div style="display:flex;gap:10px;justify-content:flex-end">${foot.replace(/ xl| block/g, '').replace('flex ', '')}</div></div></div>`;
    return `<div class="phone">${statusbar()}<div class="content has-fixed">${backbar('Plannings de Lou')}<h1 class="ptitle">${title}</h1>
      <div class="stack" style="gap:14px;margin-top:10px">${nameF}${gridCard}${defRow}${del}</div></div><div class="fixbar">${foot}</div></div>`;
  }
  add('24b', 'planning-edition', () => planEdit(), { mode: 'page' });
  add('24c', 'planning-creation', () => planEdit({ isNew: true, grid: Array(7).fill([1, 1]) }), { mode: 'page' });

  /* ---------- 25 · Série d'avatars ---------- */
  add('25', 'avatars', () => {
    const names = Object.keys(AVATARS);
    const desk = isDesk();
    const big = desk ? 120 : 88;
    const items = names.map(n => `<div style="display:flex;flex-direction:column;align-items:center;gap:8px"><div style="width:${big}px;height:${big}px;border-radius:var(--r-avatar);overflow:hidden;box-shadow:var(--ombre-1)">${avatarSvg(n)}</div>
      <div class="row" style="gap:6px"><div class="av round" style="width:32px;height:32px">${avatarSvg(n)}</div><div class="av round" style="width:48px;height:48px">${avatarSvg(n)}</div></div>
      <div style="font:700 var(--fs-14)/1 var(--font)">${AVATARS[n].label}</div></div>`).join('');
    const ctx = `<div class="card" style="margin-top:20px"><div class="card-t">En situation</div><div class="stack">
      <div class="row" style="flex-wrap:wrap;gap:10px"><span class="child-pill">${avatar('ours', 32)}Sacha${ico('down', 's18')}</span><span class="child-pill">${avatar('hibou', 32)}Noé${ico('down', 's18')}</span><span class="child-pill">${avatar('fraise', 32)}Inès${ico('down', 's18')}</span></div>
      <div class="help">En-tête 32 px (rond) · listes 44–48 px (rond) · mire 120–160 px (carré arrondi). Fond inclus dans chaque SVG, carré 120 × 120.</div></div></div>`;
    const inner = `<h1 class="ptitle" style="${desk ? 'font-size:var(--fs-26)' : ''}">Série d'avatars</h1><p class="psub">10 avatars, formes simples, couleurs des tokens (accent, catégories, soir). Renard et ours imposés.</p>
      <div style="display:grid;grid-template-columns:repeat(${desk ? 5 : 2},1fr);gap:${desk ? '28px 16px' : '22px 12px'}">${items}</div>${ctx}`;
    return desk ? `<div class="dpage wide" style="max-width:900px;padding-top:40px">${inner}</div>` : `<div class="phone">${statusbar()}<div class="content">${inner}</div></div>`;
  }, { mode: 'page' });
})();
