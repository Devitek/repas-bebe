/* Brief n° 3 · Menu par enfant : repas hors de la maison, pot non servi, âge des pots */
window.SCREENS = window.SCREENS || {};
(function () {
  const S = window.SCREENS;
  const add = (id, slug, render, o = {}) => { S[id] = { brief: 3, id, slug, render, mode: 'view', ...o }; };
  const clone = m => JSON.parse(JSON.stringify(m));
  /* Feuille (mobile) ou panneau latéral (ordinateur) sur le Menu */
  const onMenu = (menuOpts, over, title, body, foot, o = {}) => isDesk()
    ? menuScreen({ ...menuOpts, panel: panel(over, title, body, foot, o) })
    : menuScreen({ ...menuOpts, sheet: sheet(over, title, body, foot, o) });
  /* Feuille au-dessus d'une page quelconque */
  const overPage = (over, title, body, foot, o = {}) => isDesk()
    ? `<div class="veil"></div><div style="position:fixed;top:0;right:0;bottom:0;width:var(--panneau-l);z-index:31;background:var(--fond);box-shadow:var(--ombre-sheet);overflow:hidden">${panel(over, title, body, foot, o)}</div>`
    : sheet(over, title, body, foot, o);

  /* ---------- 30 · Menu de la semaine ---------- */
  add('30a', 'menu-lou', () => menuScreen({ kid: 'lou' }), { mode: 'page' });
  add('30b', 'menu-sacha-brouillon', () => menuScreen({ kid: 'sacha' }), { mode: 'page' });
  add('30c', 'bandeau-date-inconnue', () => menuScreen({
    kid: 'lou', photoOk: false,
    banners: [banner('info', '<b>Âge de Lou inconnu sur cet appareil.</b> Les pots ne sont pas filtrés selon son âge. <a>Ajouter sa date de naissance</a>')],
  }));
  add('30d', 'semaine-hors-maison', () => {
    const empty = `<div class="empty"><div class="ill raye">illustration</div><h3>Aucun repas à la maison cette semaine</h3>
      <p>Les 14 repas de Lou sont marqués « Pas à la maison ». Aucun pot n'est prévu, rien n'est retiré du stock.</p>
      <button class="btn primary xl" style="width:100%;max-width:320px;margin-top:6px">${I.home}Changer le planning</button>
      <button class="btn link">Réintégrer un repas</button></div>`;
    return menuScreen({ kid: 'lou', status: 'none', week: 'Semaine du 21 au 27 décembre', adjCount: '9 ajustements', body: empty, menu: LOU_MENU });
  });

  /* ---------- 31 · Planning de la semaine ---------- */
  add('31a', 'choix-planning', () => {
    const body = `<div class="opt-row"><span class="radio"></span><div class="flex"><div class="ot">Semaine nounou <span class="badge accent-doux" style="margin-left:2px">Par défaut</span></div><div class="os">9 repas à la maison sur 14 · en cours, avec 1 ajustement</div></div></div>
      <div class="opt-row on"><span class="radio on"></span><div class="flex"><div class="ot">Vacances</div><div class="os">14 repas à la maison sur 14</div></div></div>
      ${banner('info', '<b>Seuls aujourd\'hui et les jours à venir changent.</b> Jeudi et vendredi midi passent à la maison : 2 pots seront choisis et retirés du stock.')}
      <div class="list"><div class="lrow"><span class="ic-box">${I.gear}</span><div class="flex lt">Modifier les plannings</div><span class="chev">${I.right}</span></div></div>`;
    return onMenu({ kid: 'lou' }, 'Semaine du 14 au 20 déc. · Lou', 'Planning de la semaine', body, `<button class="btn primary block xl">Passer à « Vacances »</button>`);
  });
  add('31b', 'reintegrer-repas', () => {
    const body = `<p style="color:var(--texte-2)">D'après le planning « Semaine nounou », Lou ne mange pas à la maison ce midi-là.</p>
      ${banner('info', '<b>Menu validé :</b> en réintégrant ce repas, un pot adapté à Lou est choisi et retiré du stock. Tu pourras le remplacer.')}`;
    return onMenu({ kid: 'lou', sel: '3midi' }, 'Jeudi 17 · Midi', 'Pas à la maison', body, `<button class="btn primary block xl">${I.undo}Réintégrer ce repas</button>`, { lead: `<span class="ic-box" style="width:48px;height:48px;border-radius:var(--r-s);background:var(--sable);display:grid;place-items:center;color:var(--texte-3)">${I.away}</span>` });
  }, { scroll: '#day3', scrollDesk: '#none' });

  /* Feuille d'un repas : actions + Remplacer */
  function rrow(id, o = {}) {
    const p = POTS[id];
    const dispo = o.dispo;
    return `<div class="rrow ${o.sugg ? 'sugg' : ''} ${o.big ? 'too-big' : ''}">${thumb('s44')}<div class="flex"><div class="row" style="gap:8px;align-items:flex-start"><div class="rn">${p.n}</div><span class="rd">${dispo} dispo</span></div>
      <div class="rtags">${o.sugg ? '<span class="badge sugg">★ Suggestion</span>' : ''}${badge(p.c)}${o.rate ? rate(o.rate).replace('rate ', 'badge ').replace('class="badge adore"', 'class="badge succes"') : ''}${(o.tags || []).map(t => `<span class="tag">${t}</span>`).join('')}${o.big ? `<span class="tag age">dès ${p.age} mois</span>` : ''}</div></div></div>`;
  }
  function replaceList(rows, o = {}) {
    return `<div class="list" style="flex:none">${rows}${o.more ? `<div class="rfoot">${o.more}</div>` : ''}${o.big || ''}</div>`;
  }
  const mealLead = (faded) => thumb(`s52 ${faded ? 'faded' : ''}`);
  const valNote = banner('info', '<b>Menu validé :</b> l\'ancien pot sera remis en stock et le nouveau décompté.');
  add('32a', 'feuille-repas-du-jour', () => {
    const acts = `<div class="act-grid"><button class="act">${I.ban}<div><div class="at">Pas servi</div><div class="as">repas sauté, autre chose…</div></div></button>
      <button class="act">${I.away}<div><div class="at">Pas à la maison</div><div class="as">pas de pot ce jour-là</div></div></button></div>`;
    const list = replaceList(rrow('P10', { sugg: true, dispo: 2 }) + rrow('P4', { dispo: 2 }) + rrow('P1', { dispo: 3, tags: ['même type que le soir'] }) + rrow('P3', { dispo: 2, tags: ['déjà samedi'] }), { more: 'Voir les 6 pots pour Lou' });
    const body = `${acts}<div class="flabel" style="margin-top:4px">Remplacer par…</div>${valNote}${list}`;
    return onMenu({ kid: 'lou', sel: '2midi' }, 'Mercredi 16 · Midi · aujourd\'hui', 'Poulet, petits pois et riz', body, '', { lead: mealLead() });
  }, { scroll: '#day2', scrollDesk: '#none' });

  add('32b', 'motif-pas-servi', () => {
    const body = `<div class="flabel">Que s'est-il passé ?</div>
      <div class="opt-row"><span class="radio"></span><div class="flex"><div class="ot">Repas sauté</div><div class="os">Lou n'a rien mangé à ce repas.</div></div></div>
      <div class="opt-row on"><span class="radio on"></span><div class="flex"><div class="ot">Autre chose donné</div><div class="os">Fait maison, repas dehors, autre pot…</div></div></div>
      <div class="field"><div class="flabel">Note <span class="opt">· facultatif</span></div><div class="input area ph">Ex. purée maison, resto avec mamie…</div></div>
      ${banner('succes', '<b>Le pot revient dans le stock</b> (menu validé). Il ne demandera pas « Il a aimé ? ».')}`;
    return onMenu({ kid: 'lou', sel: '2midi' }, 'Mercredi 16 · Midi', 'Pas servi', body, `<button class="btn primary block xl">Valider · remettre le pot en stock</button>`, { lead: mealLead() });
  }, { scroll: '#day2', scrollDesk: '#none' });

  add('32c', 'toast-remis-en-stock', () => {
    const m = clone(LOU_MENU); m[2].midi = { p: 'P2', adj: 'in', ns: { why: 'Autre chose donné' } };
    const t = `<div class="toast neutre" style="${isDesk() ? 'left:auto;right:24px;top:76px;width:400px' : ''}"><div>Pot remis en stock<span class="tsub">Poulet, petits pois et riz · 7 en stock</span></div><span class="ta">Annuler</span></div>`;
    return menuScreen({ kid: 'lou', menu: m, toast: t, deskToast: t });
  }, { scroll: '#day1', scrollDesk: '#none' });

  add('32d', 'repas-non-servi', () => {
    const body = `<div class="card" style="box-shadow:none;border:1px solid var(--bord-doux)"><div class="row" style="gap:8px;flex-wrap:wrap"><span class="ns-b">${ico('ban', 's16')}Pas servi</span><b style="font-size:var(--fs-15)">Autre chose donné</b></div>
        <p style="margin-top:8px;font:var(--t-aide);color:var(--texte-2)">Note : « purée maison »</p>
        <p class="help" style="margin-top:2px">Pot remis en stock lundi soir.</p></div>
      <div class="list"><div class="lrow">${I.pencil}<div class="flex lt">Modifier le motif ou la note</div><span class="chev">${I.right}</span></div></div>`;
    return onMenu({ kid: 'lou', sel: '0soir' }, 'Lundi 14 · Soir', 'Douceur du soir carotte et patate douce', body,
      `<button class="btn primary block xl two">${'Finalement servi'}<span class="sub">le pot est de nouveau retiré du stock</span></button>`, { lead: mealLead(true) });
  });

  /* ---------- 33 · Remplacer avec l'âge ---------- */
  add('33a', 'remplacer-age', () => {
    const big = `<div class="rsep">Pas adaptés à Lou · 9 mois<span class="h">Jamais tirés au sort. Tu peux quand même les choisir ici, ou les autoriser sur leur fiche.</span></div>${rrow('P11', { dispo: 2, big: true })}${rrow('P5', { dispo: 3, big: true })}`;
    const list = replaceList(rrow('P10', { sugg: true, dispo: 2 }) + rrow('P4', { dispo: 2 }) + rrow('P1', { dispo: 3 }), { more: 'Voir les 5 pots adaptés', big });
    const body = `${valNote}${list}<p class="help">« dispo » : en stock, moins les pots prévus pour Sacha cette semaine.</p>`;
    return onMenu({ kid: 'lou', sel: '6midi' }, 'Dimanche 20 · Midi', 'Remplacer « Risotto saumon et poireaux »', body, '');
  }, { scroll: '#day5', scrollDesk: '#none' });

  /* ---------- 34 · Fiche produit avec l'âge ---------- */
  function fiche(id, o = {}) {
    const p = POTS[id];
    const desk = isDesk();
    const head = `<div class="fp-head">${thumb('s104')}<div class="stack s8"><div class="field"><label>Nom</label><div class="input" style="font-weight:700">${p.n}</div></div><div class="field"><label>Marque</label><div class="input" style="height:44px;font-weight:500">${p.b}</div></div></div></div>`;
    const classement = `<div class="card"><div class="card-t">Classement</div><div class="seg"><div class="${p.s === 'midi' ? 'on' : ''}">☀ Midi</div><div class="${p.s === 'soir' ? 'on' : ''}">☾ Soir</div></div><div class="select" style="margin-top:10px">${badge(p.c)}${I.down}</div></div>`;
    let age;
    if (p.age) {
      age = `<div class="card"><div class="card-t">Âge recommandé</div><div class="agebox">Dès ${p.age} mois${I.down}</div>
        <p class="help" style="margin:6px 0 8px">Lu sur Open Food Facts. Touche pour corriger.</p>
        <div class="kid-line">${avatar(KIDS.lou, 36)}<div class="flex"><div class="kn">Lou · 9 mois</div><div class="ks">Trop jeune pour ce pot : pas tiré au sort, sauf si tu l'autorises.</div></div></div>
        <div class="opt-row on" style="border-width:1.5px;border-color:var(--bord);margin:2px 0 6px"><span class="check on">${ico('check', 's16')}</span><div class="flex"><div class="ot">Autoriser dans les menus de Lou</div><div class="os">Il pourra être tiré au sort malgré son âge.</div></div></div>
        <div class="kid-line">${avatar(KIDS.sacha, 36)}<div class="flex"><div class="kn">Sacha · 2 ans</div><div class="ks">Adapté à son âge, rien à autoriser.</div></div><span style="color:var(--succes)">${I.check}</span></div></div>`;
    } else {
      age = `<div class="card" id="agecard"><div class="card-t">Âge recommandé</div><div class="agebox unknown">Âge inconnu${I.down}</div>
        <div class="banner alerte" style="margin-top:10px"><span class="bi">!</span><div><b>Âge inconnu :</b> ce pot est proposé à tous les enfants. Recopie l'âge de l'étiquette (« dès 8 mois »…).</div></div>
        <button class="btn secondary block" style="margin-top:10px;height:48px">${I.pencil}Renseigner l'âge</button></div>`;
    }
    const kidChip = `<span class="for-kid">${avatar(KIDS.lou, 22)}Lou</span>`;
    const r = o.rate;
    const rating = `<div class="card"><div class="card-t">Il a aimé ?<span style="margin-left:auto">${kidChip}</span></div>
      <div class="ratebtns"><div class="${r === 'adore' ? 'on' : ''}"><span>♥</span>Adoré</div><div><span>~</span>Bof</div><div><span>✕</span>Pas aimé</div></div>
      <p class="help" style="margin-top:8px">Note de Lou. Sacha : ${o.sachaRate || 'pas encore noté'}. Change d'enfant en haut pour noter pour lui.</p></div>
      <div class="card"><div class="row" style="align-items:flex-start"><div class="flex"><div style="font:var(--t-carte)">Proposer dans les menus de Lou</div><div class="help" style="margin-top:2px">Désactivé : jamais tiré au sort pour Lou, mais toujours disponible en remplacement.</div></div><span class="switch on"></span></div></div>`;
    const stock = `<div class="card"><div class="card-t">En stock</div><div class="counter-xl" style="grid-template-columns:56px 1fr 56px"><span class="cb">–</span><div class="cv" style="border:1.5px solid var(--bord);border-radius:var(--r-m);height:56px;display:flex;align-items:center;justify-content:center;gap:6px">${p.st}<small style="display:inline">pots</small></div><span class="cb">+</span></div></div>`;
    const inMenu = o.inMenu ? `<div class="card"><div class="card-t">Dans les menus de la semaine</div><div class="row" style="gap:8px;flex-wrap:wrap">${o.inMenu.map(x => `<span class="badge neutre" style="height:36px;padding:0 12px;font-size:var(--fs-13);background:var(--sable-2)">${x}</span>`).join('')}</div></div>` : '';
    const ov = o.overlay ? o.overlay() : '';
    if (desk) {
      return `${topnav('stock', 'lou')}<div class="dpage wide" style="max-width:1100px"><span class="dback">‹ Stock</span>
        <div style="display:grid;grid-template-columns:420px 1fr;gap:24px;margin-top:8px;align-items:start"><div class="stack">${head}${classement}${age}</div><div class="stack">${rating}${stock}${inMenu}</div></div></div>${ov}`;
    }
    return `<div class="phone">${statusbar()}<div class="content">${backbar('Stock', 'Fiche produit')}${head}<div class="stack">${classement}${age}${rating}${stock}${inMenu}</div></div>${ov}</div>`;
  }
  add('34a', 'fiche-p7-autorisation', () => fiche('P7', { inMenu: ['Lou · dimanche midi'] }), { mode: 'page' });
  add('34b', 'fiche-p8-age-inconnu', () => fiche('P8', { rate: 'adore', inMenu: ['Lou · mardi soir', 'Lou · jeudi soir', 'Sacha · mercredi soir', 'Sacha · vendredi soir'] }), { mode: 'page' });
  add('34c', 'saisie-age', () => fiche('P8', {
    rate: 'adore', overlay: () => {
      const chips = [4, 6, 8, 10, 12, 15, 18, 24].map(n => `<div class="${n === 8 ? 'on' : ''}">${n}<small>mois</small></div>`).join('');
      const body = `<p class="help">Recopie l'âge de l'étiquette : « dès 8 mois », « 8 m+ »…</p><div class="agechips">${chips}</div>
        <div class="flabel" style="margin-top:4px">Autre âge</div><div class="stepper"><span class="sb">–</span><div class="sv">8<small>mois</small></div><span class="sb">+</span></div>
        ${banner('succes', '<b>Dès 8 mois :</b> adapté à Lou (9 mois) et à Sacha (2 ans).')}
        <button class="btn link" style="align-self:center">Je ne sais pas (âge inconnu)</button>`;
      return overPage('Ratatouille et semoule', 'À partir de quel âge ?', body, `<button class="btn primary block xl">Valider · dès 8 mois</button>`);
    }
  }));

  /* ---------- 35 · Scan d'un nouveau pot ---------- */
  add('35a', 'scan-nouveau-pot-age', () => {
    const desk = isDesk();
    const card = `<div class="scard"><div style="font:800 var(--fs-13)/1.2 var(--font);color:var(--accent-texte)">Nouveau code-barres</div>
      <div class="mono" style="font-size:var(--fs-18);font-weight:600;letter-spacing:.04em;margin:4px 0 12px">3 000000 000137</div>
      <div class="off-found">${thumb('s64 raye')}<div><div style="font:600 var(--fs-12)/1.3 var(--font);color:var(--texte-3)">Trouvé sur Open Food Facts</div><div style="font:700 var(--fs-15)/1.25 var(--font)">Purée de pois cassés et jambon</div><div class="help">Initech Baby · à l'unité</div></div></div>
      <div class="flabel" style="margin:16px 0 8px">Ce code-barres correspond à…</div>
      <div class="stack s8"><div class="opt-row"><span class="radio"></span><div class="flex ot" style="font-weight:600"><b>Un produit déjà en stock</b> <span class="muted">(l'autre format : pot ou pack)</span></div></div>
      <div class="opt-row on"><span class="radio on"></span><div class="ot">Un nouveau produit</div></div></div>
      <div class="stack" style="margin-top:14px">
        ${banner('info', 'Devinés d\'après Open Food Facts : <b>midi · Porc / Jambon · dès 12 mois</b>. Vérifie avant d\'enregistrer.')}
        <div class="field"><label>Nom</label><div class="input">Purée de pois cassés et jambon</div></div>
        <div class="field"><label>Marque</label><div class="input" style="font-weight:500">Initech Baby</div></div>
        <div class="field"><label>Créneau</label><div class="seg"><div class="on">☀ Midi</div><div>☾ Soir</div></div></div>
        <div class="field"><label>Catégorie</label><div class="select">${badge('porc')}${I.down}</div></div>
        <div class="field"><label>Âge recommandé <span class="badge info" style="margin-left:auto">lu sur Open Food Facts</span></label><div class="agebox">Dès 12 mois${I.down}</div>
          <div class="kid-line" style="border:0;padding-bottom:0">${avatar(KIDS.lou, 28)}<div class="ks flex"><b style="color:var(--texte)">Lou, 9 mois :</b> trop jeune, il ne sera pas proposé dans ses menus (autorisable sur la fiche).</div></div>
          <div class="kid-line" style="border:0;padding-top:4px">${avatar(KIDS.sacha, 28)}<div class="ks flex"><b style="color:var(--texte)">Sacha, 2 ans :</b> adapté.</div></div></div>
        <div class="flabel">Combien de pots avec ce code ?</div>
        <div class="counter-xl"><span class="cb off">–</span><div class="cv">1<small>pot</small></div><span class="cb">+</span></div></div></div>`;
    const cta = `<button class="btn primary block xl two">Enregistrer et ajouter 1<span class="sub">nouveau produit</span></button>`;
    if (desk) return `${topnav('scan', 'lou', { scanSecondary: true })}<div style="max-width:560px;margin:0 auto;padding:24px 0 60px"><div class="frozen" style="margin:0;border-radius:var(--r-photo)"><span class="pause">en pause · image figée</span><div class="fr"></div></div>${card}<div style="margin-top:16px">${cta}</div></div>`;
    return `<div class="phone"><div style="position:absolute;top:0;left:0;right:0;z-index:2">${statusbar(true)}</div><div class="content has-tabbar" style="padding-top:var(--sb-h)"><div class="frozen" style="margin-top:calc(-1 * var(--sb-h));padding-top:var(--sb-h)"><span class="pause">en pause · image figée</span><div class="fr"></div></div>${card}<div style="margin-top:16px">${cta}</div></div>${tabbar('scan')}</div>`;
  }, { mode: 'page' });
})();
