/* Welcome illustration (from Figma, dotted line simplified) + nesting progress illustration */
window.ILL = (() => {
  const dk = 'stroke="#2B2B2B" stroke-opacity="0.42" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
  const lt = 'stroke="#2B2B2B" stroke-opacity="0.25" stroke-width="1.2" stroke-linecap="round"';
  const fillL = 'fill="#2B2B2B" fill-opacity="0.06"';
  const col = (x, y, h) => `<path d="M${x} ${y}h14v${h}h-14Z" ${fillL} ${dk}/><path d="M${x + 3.5} ${y + 3}v${h - 6}M${x + 10.5} ${y + 3}v${h - 6}" ${lt}/><path d="M${x - 3} ${y}h20" ${dk}/>`;
  const ib = (x, y) => `<path d="M${x} ${y}h22v4h-9v14h9v4h-22v-4h9v-14h-9Z" ${fillL} ${dk}/>`;
  const flag = (x, y, green) => `<path d="M${x} ${y}v-38" ${dk}/><path d="M${x} ${y - 38}l18 6-18 6Z" ${green ? 'fill="#3F7A4E" fill-opacity="0.45" stroke="#3F7A4E" stroke-opacity="0.7"' : 'fill="#2B2B2B" fill-opacity="0.08" stroke="#2B2B2B" stroke-opacity="0.42"'} stroke-width="1.4" stroke-linejoin="round"/><circle cx="${x}" cy="${y + 0}" r="3" fill="#F8F8F8" stroke="#2B2B2B" stroke-opacity="0.42" stroke-width="1.4"/>`;
  const hill = 'M0 424C19.7 414.7 71.7 399 108 372C144.3 345 187.7 290.7 218 262C248.3 233.3 268 214.5 290 200C312 185.5 328.3 181.3 350 175C371.7 168.7 391.7 165.8 420 162C448.3 158.2 483.3 154 520 152C556.7 150 606.7 150.5 640 150C673.3 149.5 696.7 147.3 720 149C743.3 150.7 760 149.5 780 160C800 170.5 818.7 190.7 840 212C861.3 233.3 885 262.3 908 288C931 313.7 954.7 343.3 978 366C1001.3 388.7 1023 406 1048 424C1073 442 1104.7 461.7 1128 474C1151.3 486.3 1170.2 492.8 1188 498C1205.8 503.2 1225.5 503.7 1235 505';
  const welcome = `<svg viewBox="0 0 1235 560" width="1235" height="560" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="wfade" x1="0" x2="1235" gradientUnits="userSpaceOnUse"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".06" stop-color="#fff"/><stop offset=".94" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="wm"><rect width="1235" height="560" fill="url(#wfade)"/></mask></defs>
  <g mask="url(#wm)">
  <circle cx="560" cy="92" r="92" fill="#9E1C20" fill-opacity="0.045"/>
  <path d="${hill}" stroke="#3F7A4E" stroke-opacity="0.38" stroke-width="2.5" stroke-linecap="round"/>
  <path d="${hill}" transform="translate(0 14)" stroke="#3F7A4E" stroke-opacity="0.14" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2 9"/>
  ${col(133, 320.8, 26)}${col(181, 252, 44)}${col(229, 184, 64)}${col(277, 123.1, 84)}${col(325, 79.3, 104)}
  <path d="M140 310.8 332 69.3" stroke="#3F6EA8" stroke-opacity="0.55" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="4 6"/>
  ${[[140, 310.8], [188, 242], [236, 174], [284, 113.1], [332, 69.3]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#F8F8F8" stroke="#3F6EA8" stroke-opacity="0.6" stroke-width="1.5"/>`).join('')}
  <path d="M338 55.3 350 47.3M348 56.3 350 47.3H341" stroke="#3F6EA8" stroke-opacity="0.55" stroke-width="1.8" stroke-linecap="round"/>
  ${ib(356, 143)}${ib(381, 143)}${ib(406, 143)}${ib(368.5, 120)}${ib(393.5, 120)}${ib(381, 97)}
  <path d="M449 44.2h6v108h-6ZM507 44.2h6v108h-6ZM565 71.2h6v81h-6ZM623 71.2h6v81h-6Z" ${fillL} ${dk}/>
  <path d="M455 125.2h52M513 125.2h52M571 125.2h52M455 98.2h52M513 98.2h52M571 98.2h52M455 71.2h52M513 71.2h52M571 71.2h52M455 44.2h52M445 152.2h14M503 152.2h14M561 152.2h14M619 152.2h14" ${dk} stroke-width="2.4"/>
  <path d="M455 152.2 507 125.2M455 125.2 507 152.2M571 125.2 623 98.2M571 98.2 623 125.2M513 98.2 565 71.2M513 71.2 565 98.2M597 31v27M571 72l26-14 26 14" ${lt}/>
  <path d="M449 129.2h180" ${lt} stroke-dasharray="3 4"/>
  <path d="M692 149.4V26M708 149.4V26" ${dk}/>
  <path d="M692 149.4 708 135.4 692 121.4 708 107.4 692 93.4 708 79.4 692 65.4 708 51.4 692 37.4" ${lt}/>
  <path d="M686 143.4h28v6h-28ZM740 26h18v12h-18ZM708 26h13v12h-13ZM591 26h12v5h-12Z" ${fillL} ${dk}/>
  <path d="M708 26h54L700 4 430 26h262M700 4v22" ${dk}/>
  <path d="M430 26l16-5 16 5 16-5 16 5 16-5 16 5 16-5 16 5 16-5 16 5 16-5 16 5 16-5 16 5 16-5 16 5" ${lt}/>
  <path d="M557 72h80v8h-80Z" fill="#9E1C20" fill-opacity="0.16" stroke="#9E1C20" stroke-opacity="0.6" stroke-width="1.6"/>
  ${flag(830, 202.9)}${flag(930, 314.2)}${flag(1030, 411.7)}${flag(1130, 476)}
  <path d="M292 70q4-5 8 0 4-5 8 0M323.6 52q3.2-4 6.4 0 3.2-4 6.4 0M897.8 118q3.6-4.5 7.2 0 3.6-4.5 7.2 0" stroke="#2B2B2B" stroke-opacity="0.3" stroke-width="1.3" stroke-linecap="round"/>
  </g></svg>`;

  // nesting progress illustration: state 0..3 running, 4 done
  const segs = [[30, 70], [100, 50], [150, 80], [230, 60]];
  const cutX = [100, 150, 230, 284, 42];
  const L = '#2B2B2B';
  function nesting(state) {
    const done = state === 4;
    const pieces = segs.map(([x, w], i) => {
      const dropped = i < state; const dx = dropped ? (i - 1.5) * 3 : 0; const y = dropped ? 114 : 70;
      return `<g class="piece" style="transform:translate(${x + dx}px,${y}px)"><rect width="${w}" height="14" fill="${L}" fill-opacity="0.06" stroke="${L}" stroke-opacity="0.5" stroke-width="1.6"/><path d="M0 3.5H${w}M0 10.5H${w}" stroke="${L}" stroke-opacity="0.3"/></g>`;
    }).join('');
    const cx = cutX[state];
    return `<svg class="nillus" width="320" height="144" viewBox="0 0 320 144" fill="none">
      <path d="M20 134H300" stroke="#3F7A4E" stroke-width="1.5" stroke-dasharray="2 4"/>
      <path d="M10 128H310M30 24V128M290 24V128" stroke="${L}" stroke-opacity="0.5" stroke-width="1.4"/>
      <path d="M30 24H290" stroke="${L}" stroke-opacity="0.5" stroke-width="2.4" stroke-linecap="round"/>
      ${pieces}
      <path class="guide" style="transform:translateX(${cx}px);opacity:${done ? 0 : 1}" d="M0 70V128" stroke="#3F6EA8" stroke-width="1.5" stroke-dasharray="3 3"/>
      <g class="head" style="transform:translate(${cx - 12}px,26px)"><rect width="24" height="14" rx="2" fill="#F8F8F8" stroke="${L}" stroke-opacity="0.5" stroke-width="1.4"/><rect x="11" y="14" width="2" height="22" fill="${L}" fill-opacity="0.5"/><rect x="6" y="36" width="12" height="5" rx="1" fill="#9E1C20" fill-opacity="0.16" stroke="#9E1C20"/></g>
      <g style="opacity:${done ? 1 : 0};transition:opacity .6s"><path d="M302 128V104" stroke="${L}" stroke-opacity="0.5" stroke-width="1.2"/><path d="M302 104l14 4-14 4Z" fill="#3F7A4E" fill-opacity="0.45" stroke="#3F7A4E" stroke-width="1.4" stroke-linejoin="round"/></g>
    </svg>`;
  }

  // "not designed yet" illustration: crane lowering a half-built cog onto a site
  function gearPath(cx, cy, ro, ri, n) {
    let d = ''; const st = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a = i * st, pts = [[ri, a], [ro, a + st * 0.18], [ro, a + st * 0.5], [ri, a + st * 0.68]];
      pts.forEach(([r, t], j) => { d += `${i === 0 && j === 0 ? 'M' : 'L'}${(cx + r * Math.cos(t)).toFixed(1)} ${(cy + r * Math.sin(t)).toFixed(1)}`; });
    }
    return d + 'Z';
  }
  const g = gearPath(196, 120, 30, 23, 9);
  const settings = `<svg class="sillus" viewBox="0 0 380 210" width="380" height="210" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><clipPath id="gL"><rect x="150" y="80" width="46" height="90"/></clipPath><clipPath id="gR"><rect x="196" y="80" width="46" height="90"/></clipPath></defs>
    <circle cx="196" cy="96" r="84" fill="#9E1C20" fill-opacity="0.045"/>
    <path d="M18 184H362" stroke="#3F7A4E" stroke-opacity="0.38" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M30 194H350" stroke="#3F7A4E" stroke-opacity="0.16" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2 9"/>
    <path d="M70 184V34M86 184V34" ${dk}/>
    <path d="M70 176 86 160 70 144 86 128 70 112 86 96 70 80 86 64 70 48 86 34" ${lt}/>
    <path d="M62 178h32v6H62ZM40 34h22v12H40ZM86 34h12v8H86Z" ${fillL} ${dk}/>
    <path d="M40 34h204L78 14 70 34M78 14v20" ${dk}/>
    <path d="M98 34l14-5 14 5 14-5 14 5 14-5 14 5 14-5 14 5 14-5 14 5 14-5 14 5" ${lt}/>
    <g class="swing">
      <path d="M196 34v48" stroke="#3F6EA8" stroke-opacity="0.6" stroke-width="1.6" stroke-dasharray="4 4"/>
      <path d="M190 82h12v5h-12ZM196 87v4" ${dk}/>
      <path d="${g}" clip-path="url(#gL)" fill="#2B2B2B" fill-opacity="0.06" ${dk}/>
      <path d="${g}" clip-path="url(#gR)" stroke="#3F6EA8" stroke-opacity="0.65" stroke-width="1.6" stroke-dasharray="4 4" stroke-linejoin="round"/>
      <circle cx="196" cy="120" r="9" ${dk}/>
    </g>
    <path d="M264 184l10-36h8l10 36Z" fill="#9E1C20" fill-opacity="0.16" stroke="#9E1C20" stroke-opacity="0.6" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M269 166h18M272 156h12M258 184h40" stroke="#9E1C20" stroke-opacity="0.5" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M316 184v-50" ${dk}/>
    <path d="M300 112h34v24h-34Z" fill="#fff" ${dk}/>
    <path d="M311 119q0-4 5-4t5 4q0 3-5 5v2M316 130v.5" stroke="#9E1C20" stroke-opacity="0.75" stroke-width="1.8" stroke-linecap="round"/>
    ${ib(110, 162)}${ib(134, 162)}${ib(122, 140)}
    <path d="M286 52q4-5 8 0 4-5 8 0M318 70q3.2-4 6.4 0 3.2-4 6.4 0" stroke="#2B2B2B" stroke-opacity="0.3" stroke-width="1.3" stroke-linecap="round"/>
  </svg>`;
  const bellEmpty = `<svg viewBox="0 0 120 92" width="120" height="92" fill="none" aria-hidden="true">
    <circle cx="58" cy="44" r="38" fill="#9E1C20" fill-opacity="0.045"/>
    <path d="M58 18a17 17 0 0 0-17 17v10l-6 10h46l-6-10V35a17 17 0 0 0-17-17Z" fill="#2B2B2B" fill-opacity="0.06" ${dk}/>
    <path d="M52 60a6 6 0 0 0 12 0M58 13v5" ${dk}/>
    <path d="M82 18h8l-8 9h8M94 6h6l-6 7h6" stroke="#3F6EA8" stroke-opacity="0.6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M22 80H96" stroke="#3F7A4E" stroke-opacity="0.38" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
  return { welcome, nesting, settings, bellEmpty };
})();
