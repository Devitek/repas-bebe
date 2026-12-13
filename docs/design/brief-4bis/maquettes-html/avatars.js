/* Série d'avatars Repas Bébé : viewBox 120, fond carré inclus. Couleurs = valeurs des tokens (commentées). */
(function (g) {
  const T = {
    texte: '#3a302c', blanc: '#ffffff', accent: '#c1523a', accentDoux: '#fbe6de', erreur: '#8f2f1a',
    sable: '#f3ece4', sable2: '#f7f2ec', canard: '#6b4c3f', canardBg: '#ece2dc', autre: '#5f5550', autreBg: '#eeeae6',
    porcBg: '#f7dfe9', volaille: '#7a4f06', volailleBg: '#f8ead0', alerteDoux: '#fdf0d8', soir: '#33407f', soirBg: '#e4e6f6',
    vege: '#35611a', vegeBg: '#e3efd5', poisson: '#1f5d99', poissonBg: '#dceaf7', infoDoux: '#eef0fa', rouge: '#9a3428', erreurDoux: '#fde4dc'
  };
  const eye = (x, y, r = 7, p = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${T.blanc}"/><circle cx="${x}" cy="${y + 0.5}" r="${p}" fill="${T.texte}"/>`;
  const dotEye = (x, y, r = 5.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${T.texte}"/>`;
  const A = {
    renard: { label: 'Renard', bg: T.accentDoux, body: `
      <path d="M27 58 L29 14 L56 36 Z" fill="${T.accent}" stroke="${T.accent}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M93 58 L91 14 L64 36 Z" fill="${T.accent}" stroke="${T.accent}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M34 44 L35 26 L47 36 Z" fill="${T.erreur}" stroke="${T.erreur}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M86 44 L85 26 L73 36 Z" fill="${T.erreur}" stroke="${T.erreur}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M60 30 C84 30 100 44 101 64 C101 76 92 84 82 90 L60 104 L38 90 C28 84 19 76 19 64 C20 44 36 30 60 30 Z" fill="${T.accent}"/>
      <path d="M20 66 C36 64 52 70 60 82 C68 70 84 64 100 66 C98 78 90 85 80 91 L60 104 L40 91 C30 85 22 78 20 66 Z" fill="${T.blanc}"/>
      ${dotEye(44, 59, 6)}${dotEye(76, 59, 6)}
      <ellipse cx="60" cy="97" rx="7.5" ry="5.5" fill="${T.texte}"/>` },
    ours: { label: 'Ours', bg: T.sable, body: `
      <circle cx="31" cy="36" r="16" fill="${T.canard}"/><circle cx="89" cy="36" r="16" fill="${T.canard}"/>
      <circle cx="31" cy="36" r="8" fill="${T.canardBg}"/><circle cx="89" cy="36" r="8" fill="${T.canardBg}"/>
      <circle cx="60" cy="66" r="41" fill="${T.canard}"/>
      <ellipse cx="60" cy="82" rx="20" ry="15" fill="${T.canardBg}"/>
      <ellipse cx="60" cy="76" rx="8" ry="5.5" fill="${T.texte}"/>
      <path d="M54 86 Q60 91 66 86" stroke="${T.texte}" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${eye(45, 58)}${eye(75, 58)}` },
    lapin: { label: 'Lapin', bg: T.porcBg, body: `
      <ellipse cx="44" cy="34" rx="11" ry="27" fill="${T.autre}" transform="rotate(-8 44 34)"/>
      <ellipse cx="76" cy="34" rx="11" ry="27" fill="${T.autre}" transform="rotate(8 76 34)"/>
      <ellipse cx="44" cy="36" rx="5" ry="18" fill="${T.porcBg}" transform="rotate(-8 44 36)"/>
      <ellipse cx="76" cy="36" rx="5" ry="18" fill="${T.porcBg}" transform="rotate(8 76 36)"/>
      <circle cx="60" cy="74" r="35" fill="${T.autre}"/>
      ${eye(47, 70)}${eye(73, 70)}
      <path d="M55 83 L65 83 L60 89 Z" fill="${T.porcBg}" stroke="${T.porcBg}" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="38" cy="86" r="6" fill="${T.porcBg}" opacity=".7"/><circle cx="82" cy="86" r="6" fill="${T.porcBg}" opacity=".7"/>` },
    chat: { label: 'Chat', bg: T.volailleBg, body: `
      <path d="M24 60 L28 20 L56 40 Z" fill="${T.volaille}" stroke="${T.volaille}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M96 60 L92 20 L64 40 Z" fill="${T.volaille}" stroke="${T.volaille}" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="60" cy="68" r="38" fill="${T.volaille}"/>
      ${eye(46, 63)}${eye(74, 63)}
      <ellipse cx="60" cy="82" rx="14" ry="10" fill="${T.alerteDoux}"/>
      <path d="M56 78 L64 78 L60 83 Z" fill="${T.texte}" stroke="${T.texte}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M14 76 L34 79 M14 87 L34 84 M106 76 L86 79 M106 87 L86 84" stroke="${T.alerteDoux}" stroke-width="3" stroke-linecap="round"/>` },
    hibou: { label: 'Hibou', bg: T.soirBg, body: `
      <path d="M30 40 L28 18 L48 30 Z M90 40 L92 18 L72 30 Z" fill="${T.soir}" stroke="${T.soir}" stroke-width="5" stroke-linejoin="round"/>
      <rect x="24" y="24" width="72" height="84" rx="36" fill="${T.soir}"/>
      <ellipse cx="60" cy="88" rx="22" ry="16" fill="${T.soirBg}"/>
      <path d="M50 84 l5 5 l5 -5 l5 5 l5 -5" stroke="${T.soir}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="45" cy="56" r="15" fill="${T.blanc}"/><circle cx="75" cy="56" r="15" fill="${T.blanc}"/>
      <circle cx="46" cy="57" r="7" fill="${T.texte}"/><circle cx="74" cy="57" r="7" fill="${T.texte}"/>
      <path d="M55 68 L65 68 L60 77 Z" fill="${T.accent}" stroke="${T.accent}" stroke-width="3" stroke-linejoin="round"/>` },
    grenouille: { label: 'Grenouille', bg: T.alerteDoux, body: `
      <circle cx="38" cy="44" r="16" fill="${T.vege}"/><circle cx="82" cy="44" r="16" fill="${T.vege}"/>
      <ellipse cx="60" cy="74" rx="44" ry="32" fill="${T.vege}"/>
      <circle cx="38" cy="43" r="10" fill="${T.blanc}"/><circle cx="82" cy="43" r="10" fill="${T.blanc}"/>
      <circle cx="39" cy="44" r="5" fill="${T.texte}"/><circle cx="81" cy="44" r="5" fill="${T.texte}"/>
      <path d="M38 80 Q60 96 82 80" stroke="${T.vegeBg}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="30" cy="72" r="6" fill="${T.vegeBg}" opacity=".55"/><circle cx="90" cy="72" r="6" fill="${T.vegeBg}" opacity=".55"/>` },
    baleine: { label: 'Baleine', bg: T.poissonBg, body: `
      <path d="M52 30 Q52 18 44 14 M52 30 Q52 18 60 14 M52 30 L52 18" stroke="${T.poisson}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M16 72 C16 50 34 36 56 36 C80 36 94 52 96 66 L108 56 C112 54 114 58 112 62 L104 76 L112 90 C114 94 110 97 106 94 L94 86 C86 98 72 104 56 104 C32 104 16 92 16 72 Z" fill="${T.poisson}"/>
      <path d="M20 80 C30 96 66 100 86 88 C70 92 40 92 20 80 Z" fill="${T.blanc}"/>
      ${eye(40, 64, 7, 4)}
      <path d="M52 78 Q60 84 68 78" stroke="${T.poissonBg}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
    pingouin: { label: 'Pingouin', bg: T.infoDoux, body: `
      <ellipse cx="60" cy="68" rx="38" ry="44" fill="${T.texte}"/>
      <circle cx="48" cy="58" r="16" fill="${T.blanc}"/><circle cx="72" cy="58" r="16" fill="${T.blanc}"/>
      <ellipse cx="60" cy="84" rx="25" ry="24" fill="${T.blanc}"/>
      ${dotEye(48, 58, 5.5)}${dotEye(72, 58, 5.5)}
      <path d="M53 70 L67 70 L60 79 Z" fill="${T.accent}" stroke="${T.accent}" stroke-width="3" stroke-linejoin="round"/>` },
    fraise: { label: 'Fraise', bg: T.erreurDoux, body: `
      <path d="M60 36 C82 34 100 44 98 62 C96 82 74 104 60 108 C46 104 24 82 22 62 C20 44 38 34 60 36 Z" fill="${T.rouge}"/>
      <path d="M60 40 L48 24 L58 30 L60 16 L62 30 L72 24 Z M60 40 L38 34 L50 30 M60 40 L82 34 L70 30" fill="${T.vege}" stroke="${T.vege}" stroke-width="5" stroke-linejoin="round"/>
      <g fill="${T.erreurDoux}"><ellipse cx="38" cy="58" rx="2" ry="3"/><ellipse cx="82" cy="58" rx="2" ry="3"/><ellipse cx="40" cy="80" rx="2" ry="3"/><ellipse cx="80" cy="80" rx="2" ry="3"/><ellipse cx="60" cy="96" rx="2" ry="3"/><ellipse cx="50" cy="94" rx="2" ry="3"/><ellipse cx="70" cy="94" rx="2" ry="3"/></g>
      ${eye(49, 64, 7, 4)}${eye(71, 64, 7, 4)}
      <path d="M53 78 Q60 84 67 78" stroke="${T.erreurDoux}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
    panda: { label: 'Panda', bg: T.vegeBg, body: `
      <circle cx="32" cy="36" r="15" fill="${T.texte}"/><circle cx="88" cy="36" r="15" fill="${T.texte}"/>
      <circle cx="60" cy="66" r="41" fill="${T.blanc}"/>
      <ellipse cx="44" cy="62" rx="11" ry="14" fill="${T.texte}" transform="rotate(25 44 62)"/>
      <ellipse cx="76" cy="62" rx="11" ry="14" fill="${T.texte}" transform="rotate(-25 76 62)"/>
      <circle cx="45" cy="61" r="4.5" fill="${T.blanc}"/><circle cx="75" cy="61" r="4.5" fill="${T.blanc}"/>
      <ellipse cx="60" cy="80" rx="7" ry="5" fill="${T.texte}"/>
      <path d="M54 89 Q60 94 66 89" stroke="${T.texte}" stroke-width="3" fill="none" stroke-linecap="round"/>` },
  };
  function svg(name, opts = {}) {
    const a = A[name];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="${a.label}"${opts.size ? ` width="${opts.size}" height="${opts.size}"` : ''}><rect width="120" height="120" fill="${a.bg}"/>${a.body}</svg>`;
  }
  g.AVATARS = A; g.avatarSvg = svg;
  if (typeof module !== 'undefined') module.exports = { AVATARS: A, avatarSvg: svg };
})(typeof window !== 'undefined' ? window : globalThis);
