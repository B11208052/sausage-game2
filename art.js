/* 原創 Q 版角色（SVG）：阿呈、阿華皆為平頭；名牌只寫「阿呈」 */
(function () {
  'use strict';
  const A = ST.art;
  const INK = '#2a2020';

  const LOOKS = {
    acheng: { skin: '#F6D0AA', hair: 'flat', hc: '#201a18', shirt: '#1F2E4D', collar: '#141f36', apron: '#273a63', apronText: '葉記', apronColor: '#ffffff', badge: '阿呈', tablet: true },
    ahua: { skin: '#F1C69C', hair: 'flat', hc: '#201a18', shirt: '#C8453A', apron: '#273a63', apronText: '葉記香腸', apronColor: '#F2C14E', towel: true },
    agong: { skin: '#EEC6A0', hair: 'bald', hc: '#dcdcdc', shirt: '#F7F3EA', glasses: true, wrinkle: true, brows: '#c9c9c9' },
    vendor: { skin: '#F0C6A0', hair: 'bun', hc: '#4a3b35', shirt: '#4F8A68', apron: '#EADFC8' },
    auntie: { skin: '#F3CBA5', hair: 'curly', hc: '#3a2626', shirt: '#8E5BA8' },
    worker: { skin: '#F4CFAB', hair: 'side', hc: '#1f1f1f', shirt: '#EEF2F7', tie: '#2F5D9B' },
    kid: { skin: '#F7D3AF', hair: 'cap', hc: '#2a2a2a', cap: '#E8A33D', shirt: '#5FA8D3' },
    regular: { skin: '#EBC29B', hair: 'bald', hc: '#a9a9a9', shirt: '#7A6A55', brows: '#8a8a8a' },
    group: { skin: '#F5CDA8', hair: 'long', hc: '#2b1d18', shirt: '#E8508A', glasses: true, phone: true },
    scout: { skin: '#F2C9A2', hair: 'beret', hc: '#2b2b2b', beret: '#C94B3A', shirt: '#F2C14E', note: true },
  };
  A.looks = LOOKS;
  A.names = { acheng: '阿呈', ahua: '阿華', agong: '阿公', vendor: '在地攤商' };

  function hairFront(L) {
    const c = L.hc;
    switch (L.hair) {
      case 'flat': // 剛退伍的平頭：頂部平直、兩側短
        return `<path d="M19 50 C18 34 22 23 29 19.5 L71 19.5 C78 23 82 34 81 50 C79 43 76 38.5 70 36.5 L30 36.5 C24 38.5 21 43 19 50Z" fill="${c}"/>` +
          `<path d="M30 23.5 H70 M27 28 H73" stroke="#4a403c" stroke-width="1" opacity=".55"/>`;
      case 'bald':
        return `<path d="M19 57 C17 45 20 37 26 32 C24 41 23 48 24.5 57Z" fill="${c}"/><path d="M81 57 C83 45 80 37 74 32 C76 41 77 48 75.5 57Z" fill="${c}"/>` +
          `<ellipse cx="40" cy="28" rx="8" ry="3.2" fill="#fff" opacity=".35"/>`;
      case 'curly':
        return [[26, 33], [34, 25], [44, 21], [56, 21], [66, 25], [74, 33], [21, 45], [79, 45]]
          .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.5" fill="${c}"/>`).join('');
      case 'side':
        return `<path d="M18 55 C15 30 30 17 52 18 C72 18 86 30 82 55 C80 42 72 34 58 31 C46 36 30 38 18 55Z" fill="${c}"/>`;
      case 'cap':
        return `<path d="M19 52 C19 43 22 39 26 37 L74 37 C78 39 81 43 81 52 C78 46 75 43 70 42 L30 42 C25 43 22 46 19 52Z" fill="${c}"/>` +
          `<path d="M19 41 C20 17 80 17 81 41Z" fill="${L.cap}"/><path d="M50 37 C66 35 84 37 93 42 C82 44.5 64 43 50 42Z" fill="#c9821f"/><circle cx="50" cy="20" r="3" fill="#c9821f"/>`;
      case 'long':
        return `<path d="M20 47 C22 26 40 19 50 19 C62 19 78 26 80 47 C70 35 58 31 50 32 C42 31 30 35 20 47Z" fill="${c}"/>`;
      case 'bun':
        return `<circle cx="50" cy="15" r="9" fill="${c}"/><path d="M19 49 C18 28 32 20 50 20 C68 20 82 28 81 49 C76 36 64 30 50 30 C36 30 24 36 19 49Z" fill="${c}"/>`;
      case 'beret':
        return `<path d="M19 55 C18 41 22 35 28 33 L72 33 C78 35 82 41 81 55 C78 47 74 43 68 42 L32 42 C26 43 22 47 19 55Z" fill="${c}"/>` +
          `<ellipse cx="46" cy="28" rx="31" ry="11" fill="${L.beret}" transform="rotate(-8 46 28)"/><circle cx="43" cy="16.5" r="3" fill="${L.beret}"/>`;
    }
    return '';
  }

  function eyes(expr) {
    const stroke = `stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"`;
    switch (expr) {
      case 'happy':
      case 'laugh':
        return `<path d="M33 53 Q38 47 43 53 M57 53 Q62 47 67 53" ${stroke}/>`;
      case 'cry':
        return `<path d="M33 51 Q38 55 43 51 M57 51 Q62 55 67 51" ${stroke}/>` +
          `<path d="M36 55 Q33.5 64 37 71 Q40.5 64 38.5 55Z M64 55 Q61.5 64 65 71 Q68.5 64 66.5 55Z" fill="#7cc4e8"/>`;
      case 'proud':
        return `<path d="M33 53 Q38 47 43 53" ${stroke}/><path d="M57 52 H67" ${stroke}/>`;
      default:
        return `<ellipse cx="38" cy="52" rx="3.4" ry="4" fill="${INK}"/><ellipse cx="62" cy="52" rx="3.4" ry="4" fill="${INK}"/>` +
          `<circle cx="39.2" cy="50.4" r="1.2" fill="#fff"/><circle cx="63.2" cy="50.4" r="1.2" fill="#fff"/>`;
    }
  }
  function brows(expr, color) {
    const st = `stroke="${color}" stroke-width="2.2" fill="none" stroke-linecap="round"`;
    if (expr === 'angry') return `<path d="M31 41 L44 45 M69 41 L56 45" ${st}/>`;
    if (expr === 'nervous' || expr === 'cry') return `<path d="M32 44 L44 40.5 M68 44 L56 40.5" ${st}/>`;
    if (expr === 'proud') return `<path d="M32 40 Q38 36.5 44 40 M56 40 Q62 36.5 68 40" ${st}/>`;
    return `<path d="M32 42.5 Q38 39.5 44 42.5 M56 42.5 Q62 39.5 68 42.5" ${st}/>`;
  }
  function mouth(expr) {
    const st = `stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"`;
    switch (expr) {
      case 'happy': return `<path d="M42 62 Q50 70 58 62" ${st}/>`;
      case 'laugh': return `<path d="M41 61 Q50 77 59 61Z" fill="#7a2b2b"/><path d="M45.5 69.5 Q50 73.5 54.5 69.5 Q50 67.5 45.5 69.5Z" fill="#e57373"/>`;
      case 'nervous': return `<path d="M42 66 Q45 63 48 66 Q51 69 54 66 Q56.5 63.5 58 65" ${st}/><path d="M80 29 Q75.5 37.5 80 41 Q84.5 37.5 80 29Z" fill="#7cc4e8"/>`;
      case 'cry': return `<path d="M43 68 Q50 61.5 57 68" ${st}/>`;
      case 'proud': return `<path d="M43 63 Q52 68.5 58 60.5" ${st}/>`;
      case 'angry': return `<path d="M43 67 Q50 62 57 67" ${st}/><path d="M73 27 l5 5 m0 -5 l-5 5" stroke="#C94B3A" stroke-width="2.2" stroke-linecap="round"/>`;
      default: return `<path d="M45 64 Q50 67.5 55 64" ${st}/>`;
    }
  }

  A.faceInner = function (who, expr) {
    const L = LOOKS[who] || LOOKS.vendor;
    expr = expr || 'normal';
    let s = '';
    if (L.hair === 'long') s += `<path d="M15 52 C13 24 30 13 50 13 C70 13 87 24 85 52 L87 86 L13 86Z" fill="${L.hc}"/>`;
    // 身體
    s += `<rect x="43" y="70" width="14" height="13" rx="4" fill="${L.skin}"/>`;
    s += `<path d="M10 101 C12 85 28 79 50 79 C72 79 88 85 90 101Z" fill="${L.shirt}"/>`;
    if (L.collar) s += `<path d="M40 79.5 L50 88 L43.5 91 Z M60 79.5 L50 88 L56.5 91Z" fill="${L.collar}"/>`;
    if (L.tie) s += `<path d="M42 79.5 L50 86 L46 89Z M58 79.5 L50 86 L54 89Z" fill="#fff"/><path d="M47.5 82 L52.5 82 L51.6 86.5 L54.5 98 L50 101 L45.5 98 L48.4 86.5Z" fill="${L.tie}"/>`;
    if (L.apron) {
      s += `<path d="M35.5 87 L41 79.5 M64.5 87 L59 79.5" stroke="${L.apron}" stroke-width="2.6"/>`;
      s += `<path d="M32 87 L68 87 L71 101 L29 101Z" fill="${L.apron}"/>`;
      if (L.apronText) {
        const fs = L.apronText.length > 2 ? 5.4 : 7.2;
        s += `<text x="50" y="96.6" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${L.apronColor}" font-family="Microsoft JhengHei, PingFang TC, sans-serif">${L.apronText}</text>`;
      }
    }
    if (L.towel) {
      s += `<path d="M30 80.5 C40 88.5 60 88.5 70 80.5 L73 85 C62 94 38 94 27 85Z" fill="#fff" stroke="#d8d2c8" stroke-width="1"/>`;
      s += `<path d="M32 85 L29.5 100 L36.5 100 L37.5 88Z" fill="#fff" stroke="#d8d2c8" stroke-width="1"/>`;
    }
    if (L.badge) s += `<rect x="55.5" y="88.3" width="11" height="6.6" rx="1" fill="#fff" stroke="#C94B3A" stroke-width=".8"/><text x="61" y="93.2" text-anchor="middle" font-size="3.8" font-weight="700" fill="#333" font-family="Microsoft JhengHei, PingFang TC, sans-serif">${L.badge}</text>`;
    if (L.tablet) s += `<rect x="11" y="86" width="17" height="13" rx="2" fill="#2d2d2d"/><rect x="13" y="88" width="13" height="9" rx="1" fill="#7cc4e8"/>`;
    if (L.phone) s += `<rect x="70" y="84" width="8.5" height="14" rx="1.6" fill="#333"/><rect x="71.3" y="86" width="5.9" height="9" fill="#9fd3f0"/>`;
    if (L.note) s += `<rect x="68" y="85" width="13" height="14" fill="#fff" stroke="#999"/><path d="M70 89 H79 M70 92 H79 M70 95 H76" stroke="#999" stroke-width=".8"/>`;
    // 頭
    s += `<circle cx="19" cy="54" r="6" fill="${L.skin}"/><circle cx="81" cy="54" r="6" fill="${L.skin}"/>`;
    s += `<ellipse cx="50" cy="50" rx="31" ry="30" fill="${L.skin}"/>`;
    s += hairFront(L);
    s += brows(expr, L.brows || INK);
    s += eyes(expr);
    s += `<ellipse cx="28.5" cy="61" rx="5" ry="3" fill="#F28B82" opacity=".45"/><ellipse cx="71.5" cy="61" rx="5" ry="3" fill="#F28B82" opacity=".45"/>`;
    s += mouth(expr);
    if (L.glasses) s += `<g fill="none" stroke="#4a4a4a" stroke-width="1.6"><circle cx="38" cy="52" r="7.4"/><circle cx="62" cy="52" r="7.4"/><path d="M45.4 52 H54.6"/></g>`;
    if (L.wrinkle) s += `<path d="M24 47 l3.5 2 M76 47 l-3.5 2 M45 72 Q50 74 55 72" stroke="#c49a80" stroke-width="1" fill="none"/>`;
    return s;
  };

  A.face = (who, expr, cls) =>
    `<svg class="face-svg ${cls || ''}" viewBox="0 0 100 100" aria-hidden="true">${A.faceInner(who, expr)}</svg>`;

  A.cartInner = () =>
    `<svg x="14" y="0" width="46" height="46" viewBox="0 0 100 100">${A.faceInner('acheng', 'happy')}</svg>` +
    `<svg x="58" y="0" width="46" height="46" viewBox="0 0 100 100">${A.faceInner('ahua', 'laugh')}</svg>` +
    `<path d="M8 41 L18 29 L102 29 L112 41Z" fill="#fff" stroke="#C94B3A" stroke-width="2"/>` +
    `<path d="M18 29 L22 41 M34 29 L36 41 M50 29 L50 41 M66 29 L64 41 M82 29 L78 41 M98 29 L94 41" stroke="#C94B3A" stroke-width="5"/>` +
    `<rect x="8" y="40" width="104" height="8" rx="2" fill="#C94B3A"/>` +
    `<rect x="14" y="48" width="92" height="36" rx="5" fill="#8B5A3C"/>` +
    `<rect x="28" y="54" width="64" height="20" rx="3" fill="#FFF4DE"/>` +
    `<text x="60" y="68.5" text-anchor="middle" font-size="13" font-weight="800" fill="#C94B3A" font-family="Microsoft JhengHei, PingFang TC, sans-serif">葉記</text>` +
    `<circle cx="32" cy="90" r="10" fill="#333"/><circle cx="32" cy="90" r="4" fill="#bbb"/>` +
    `<circle cx="88" cy="90" r="10" fill="#333"/><circle cx="88" cy="90" r="4" fill="#bbb"/>`;
  A.cart = (cls) => `<svg viewBox="0 0 120 102" class="cart-svg ${cls || ''}" aria-hidden="true">${A.cartInner()}</svg>`;

  A.partnerBadge = (p, size) =>
    `<span class="pt-badge" style="--pc:${p.color};${size ? `--ps:${size}px` : ''}"><span>${p.icon}</span></span>`;
})();
