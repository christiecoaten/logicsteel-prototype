/* Sample project data for the prototype (made up, based on the Christie Flow designs) */
window.D = (() => {
  const PHASES = [
    { id: 1, name: 'Stability core', color: '#00549B', due: '2027-01-22' },
    { id: 2, name: 'Bays 3–4', color: '#0070CE', due: '2027-02-12' },
    { id: 3, name: 'Bays 5–6 & gable', color: '#35A3FF', due: '2027-03-05' },
    { id: 4, name: 'Mezzanine & stair', color: '#FF9900', due: '2027-03-26' },
    { id: 0, name: 'No phase', color: '#9aa0a6', due: '' },
  ];
  // kg per metre for sections
  const KGM = { 'IPE 450': 77.6, 'IPE 360': 57.1, 'IPE 300': 42.2, 'HEA 400': 125, 'HEA 300': 88.3, 'HEA 200': 42.3,
    'UNP 160': 18.8, 'UPN 200': 25.3, 'RHS 120×80×5': 14.8, 'RHS 80×80×4': 9.22, 'CHS 48.3×3.2': 3.56 };
  // [mark, name, profile, grade, length, qtyPerAssembly, machining]
  const A = (mark, name, phase, qty, grid, parts) => ({ mark, name, phase, qty, grid, parts });
  const ASMS = [
    A('C-101', 'Column, grid A1', 1, 4, 'Frame grid 1', [['P-1011', 'Column', 'HEA 400', 'S355J2', 7480, 1, 'Holes'], ['P-1012', 'Base plate', 'PL 30×450', 'S355J2', 600, 1, 'Holes'], ['P-1013', 'Cap plate', 'PL 20×400', 'S355J2', 500, 1, 'Holes']]),
    A('C-102', 'Column, grid B1', 1, 4, 'Frame grid 2', [['P-1021', 'Column', 'HEA 400', 'S355J2', 7480, 1, 'Holes'], ['P-1022', 'Base plate', 'PL 30×450', 'S355J2', 600, 1, 'Holes'], ['P-1023', 'Stiffener', 'PL 12×95', 'S355J2', 420, 2, 'None']]),
    A('B-110', 'Rafter, frame grid 1', 1, 4, 'Frame grid 1–2', [['P-1101', 'Rafter', 'IPE 450', 'S355J2', 12240, 1, 'Holes'], ['P-1102', 'End plate', 'PL 25×300', 'S355J2', 720, 2, 'Holes'], ['P-1103', 'Haunch', 'IPE 450', 'S355J2', 2400, 1, 'Cuts']]),
    A('BR-120', 'Wall bracing, bay 1', 1, 8, 'Bay 1', [['P-1201', 'Brace', 'RHS 80×80×4', 'S235JR', 5400, 1, 'Cuts'], ['P-1202', 'Gusset', 'PL 10×200', 'S355J2', 300, 2, 'Holes']]),
    A('BR-121', 'Roof bracing, bay 1', 1, 4, 'Bay 1', [['P-1211', 'Brace', 'RHS 80×80×4', 'S235JR', 5900, 1, 'Cuts']]),
    A('TB-130', 'Eaves tie, bay 1', 1, 2, 'Bay 1', [['P-1301', 'Tie beam', 'HEA 200', 'S355J2', 5980, 1, 'Holes'], ['P-1302', 'Fin plate', 'PL 10×150', 'S355J2', 250, 2, 'Holes']]),

    A('B-402', 'Rafter, frame grid 3', 2, 2, 'Frame grid 3', [['P-4021', 'Rafter', 'IPE 450', 'S355J2', 12240, 1, 'Holes'], ['P-4022', 'End plate', 'PL 25×300', 'S355J2', 720, 2, 'Holes'], ['P-4023', 'Haunch', 'IPE 450', 'S355J2', 2400, 1, 'Cuts']]),
    A('B-401', 'Rafter, frame grid 4', 2, 2, 'Frame grid 4', [['P-4015', 'Rafter', 'IPE 450', 'S355J2', 12240, 1, 'Holes'], ['P-4016', 'End plate', 'PL 25×300', 'S355J2', 720, 2, 'Holes'], ['P-4013', 'Stiffener', 'PL 12×95', 'S355J2', 420, 4, 'None'], ['P-4017', 'Haunch', 'IPE 450', 'S355J2', 2400, 1, 'Cuts']]),
    A('C-402', 'Column, grid C3', 2, 2, 'Frame grid 3', [['P-3114', 'Column', 'HEA 400', 'S355J2', 7480, 1, 'Holes'], ['P-3112', 'Base plate', 'PL 30×450', 'S355J2', 600, 1, 'Holes'], ['P-3115', 'Cap plate', 'PL 20×400', 'S355J2', 500, 1, 'Holes']]),
    A('C-401', 'Column, grid C4', 2, 2, 'Frame grid 4', [['P-3104', 'Column', 'HEA 400', 'S355J2', 7480, 1, 'Holes'], ['P-3102', 'Base plate', 'PL 30×450', 'S355J2', 600, 1, 'Holes'], ['P-3105', 'Cap plate', 'PL 20×400', 'S355J2', 500, 1, 'Holes']]),
    A('PU-410', 'Purlin, bays 1–4', 2, 24, 'Bays 1–4', [['P-5201', 'Purlin', 'UNP 160', 'S235JR', 5980, 1, 'Holes'], ['P-5202', 'Cleat', 'PL 8×100', 'S235JR', 160, 2, 'Holes']]),
    A('ER-420', 'Eaves beam, bays 1–3', 2, 6, 'Bays 1–3', [['P-5203', 'Eaves beam', 'HEA 200', 'S355J2', 5980, 1, 'Holes']]),
    A('WR-430', 'Wall rail, bays 1–3', 2, 12, 'Bays 1–3', [['P-6101', 'Wall rail', 'RHS 120×80×5', 'S235JR', 5980, 1, 'Holes']]),
    A('BR-440', 'Roof bracing, bay 3', 2, 4, 'Bay 3', [['P-4401', 'Brace', 'RHS 80×80×4', 'S235JR', 5900, 1, 'Cuts']]),

    A('B-562', 'Rafter, frame grid 5', 3, 2, 'Frame grid 5', [['P-5615', 'Rafter', 'IPE 450', 'S355J2', 12240, 1, 'Holes'], ['P-5616', 'End plate', 'PL 25×300', 'S355J2', 720, 2, 'Holes'], ['P-5617', 'Haunch', 'IPE 450', 'S355JR', 2400, 1, 'Cuts']]),
    A('B-561', 'Rafter, frame grid 6', 3, 2, 'Frame grid 6', [['P-5611', 'Rafter', 'IPE 450', 'S355J2', 12240, 1, 'Holes'], ['P-5612', 'End plate', 'PL 25×300', 'S355J2', 720, 2, 'Holes'], ['P-5613', 'Stiffener', 'PL 12×95', 'S355J2', 420, 4, 'None'], ['P-5614', 'Haunch', 'IPE 450', 'S355JR', 2400, 1, 'Cuts']]),
    A('C-562', 'Column, grid C5–C6', 3, 4, 'Frame grid 5–6', [['P-5620', 'Column', 'HEA 400', 'S355J2', 7480, 1, 'Holes'], ['P-5621', 'Base plate', 'PL 30×450', 'S355J2', 600, 1, 'Holes'], ['P-5622', 'Cap plate', 'PL 20×400', 'S355J2', 500, 1, 'Holes']]),
    A('C-563', 'Gable column, grid A', 3, 3, 'Gable', [['P-5623', 'Gable column', 'HEA 300', 'S355J2', 8200, 1, 'Holes'], ['P-5624', 'Base plate', 'PL 25×350', 'S355J2', 500, 1, 'Holes']]),
    A('G-570', 'Gable rafter', 3, 2, 'Gable', [['P-5701', 'Gable rafter', 'IPE 360', 'S355J2', 12240, 1, 'Holes'], ['P-5702', 'End plate', 'PL 20×250', 'S355J2', 600, 2, 'Holes']]),
    A('PU-571', 'Purlin, bays 4–5', 3, 12, 'Bays 4–5', [['P-5630', 'Purlin', 'UNP 160', 'S235JR', 5980, 1, 'Holes']]),
    A('ER-575', 'Eaves beam, bays 4–5', 3, 4, 'Bays 4–5', [['P-5631', 'Eaves beam', 'HEA 200', 'S355J2', 5980, 1, 'Holes']]),
    A('WR-580', 'Wall rail, bays 4–5', 3, 8, 'Bays 4–5', [['P-5640', 'Wall rail', 'RHS 120×80×5', 'S235JR', 5980, 1, 'Holes']]),
    A('BR-590', 'Wind bracing, bay 5', 3, 4, 'Bay 5', [['P-5901', 'Brace', 'RHS 80×80×4', 'S235JR', 5900, 1, 'Cuts']]),

    A('MB-701', 'Mezzanine beam', 4, 4, 'Mezzanine', [['P-7011', 'Beam', 'IPE 300', 'S355J2', 5980, 1, 'Holes'], ['P-7012', 'Fin plate', 'PL 10×150', 'S355J2', 250, 2, 'Holes']]),
    A('MJ-703', 'Mezzanine joist', 4, 3, 'Mezzanine', [['P-7031', 'Joist', 'IPE 300', 'S355J2', 4800, 1, 'Holes']]),
    A('MC-702', 'Mezzanine column', 4, 6, 'Mezzanine', [['P-7021', 'Column', 'HEA 200', 'S355J2', 3200, 1, 'Holes'], ['P-7022', 'Base plate', 'PL 20×300', 'S355J2', 400, 1, 'Holes']]),
    A('ST-710', 'Stair stringer', 4, 2, 'Stair', [['P-7101', 'Stringer', 'UPN 200', 'S235JR', 4800, 1, 'Cuts']]),
    A('TR-720', 'Stair tread', 4, 12, 'Stair', [['P-7201', 'Tread', 'PL 6×250', 'S235JR', 1000, 1, 'None']]),
    A('HR-730', 'Handrail', 4, 2, 'Stair', [['P-7301', 'Handrail', 'CHS 48.3×3.2', 'S235JR', 4800, 1, 'Cuts']]),

    A('LL-901', 'Lifting lug', 0, 4, '–', [['P-9011', 'Lifting lug', 'PL 15×120', 'S355J2', 200, 1, 'Holes']]),
    A('SP-902', 'Spare cleat', 0, 2, '–', [['P-9021', 'Cleat', 'PL 8×100', 'S235JR', 160, 1, 'Holes']]),
  ];
  const isPlate = p => p.startsWith('PL');
  const ptype = p => p.split(' ')[0];
  const weight = (profile, len) => {
    if (isPlate(profile)) { const [t, w] = profile.slice(3).split('×').map(Number); return t * w * len * 7.85e-6; }
    return (KGM[profile] || 20) * len / 1000;
  };
  function buildParts() {
    const parts = [];
    ASMS.forEach(a => a.parts.forEach(([mark, name, profile, grade, length, q, mach]) => {
      const w = weight(profile, length);
      parts.push({ mark, name, profile, grade, length, qty: q * a.qty, perAsm: q, asm: a.mark, phase: a.phase,
        line: isPlate(profile) ? 'Line 2' : 'Line 1', w, total: w * q * a.qty, machining: mach, type: ptype(profile), nested: 0, job: null });
    }));
    return parts;
  }
  // nest key: profile (or plate thickness) + grade
  const nestKey = p => (isPlate(p.profile) ? 'PL ' + p.profile.slice(3).split('×')[0] : p.profile) + ' · ' + p.grade;
  // warehouse stock (bars: len mm; plates: sheet w×l mm)
  const STOCK = {
    'IPE 450 · S355J2': [{ len: 15000, n: 6, loc: 'Rack B3' }, { len: 18000, n: 3, loc: 'Rack B5' }],
    'IPE 450 · S355JR': [],
    'HEA 400 · S355J2': [{ len: 15000, n: 8, loc: 'Rack A2' }, { len: 12000, n: 4, loc: 'Rack A1' }],
    'HEA 200 · S355J2': [{ len: 12000, n: 12, loc: 'Rack C2' }],
    'HEA 300 · S355J2': [],
    'IPE 360 · S355J2': [{ len: 12000, n: 1, loc: 'Rack B1' }],
    'IPE 300 · S355J2': [{ len: 12000, n: 6, loc: 'Rack B2' }],
    'UNP 160 · S235JR': [{ len: 12000, n: 4, loc: 'Rack D1' }],
    'UPN 200 · S235JR': [{ len: 12000, n: 2, loc: 'Rack D3' }],
    'RHS 120×80×5 · S235JR': [{ len: 12000, n: 6, loc: 'Rack E4' }],
    'RHS 80×80×4 · S235JR': [{ len: 12000, n: 10, loc: 'Rack E2' }],
    'CHS 48.3×3.2 · S235JR': [{ len: 6000, n: 4, loc: 'Rack F1' }],
    'PL 30 · S355J2': [{ w: 1500, l: 3000, n: 1, loc: 'Plate store P1' }],
    'PL 25 · S355J2': [{ w: 1500, l: 3000, n: 2, loc: 'Plate store P2' }],
    'PL 20 · S355J2': [],
    'PL 15 · S355J2': [{ w: 1000, l: 2000, n: 1, loc: 'Plate store P4' }],
    'PL 12 · S355J2': [{ w: 1500, l: 3000, n: 2, loc: 'Plate store P3' }],
    'PL 10 · S355J2': [{ w: 1500, l: 3000, n: 2, loc: 'Plate store P3' }],
    'PL 8 · S235JR': [{ w: 1000, l: 2000, n: 3, loc: 'Plate store P5' }],
    'PL 6 · S235JR': [],
  };
  const ORDER_BARS = [12000, 15000, 18000];
  const ORDER_SHEETS = [{ w: 1500, l: 3000 }, { w: 2000, l: 6000 }];
  const SUPPLIERS = [{ name: 'Northline Steel', days: 7, lead: '1 week' }, { name: 'Voortman Steel Supply', days: 21, lead: '3 weeks' }, { name: 'Metalunion Benelux', days: 91, lead: '13 weeks' }]; // lead times would come from supplier settings
  const KERF = 4;

  // first-fit decreasing bar packing → [{cap, parts:[{mark,len}], used}]
  function packBars(items, caps) {
    // items: [{mark,len}] expanded; caps: function(i)->capacity for bar i
    const sorted = [...items].sort((a, b) => b.len - a.len);
    const bars = [];
    for (const it of sorted) {
      let placed = false;
      for (const b of bars) {
        const need = it.len + (b.parts.length ? KERF : 0);
        if (b.cap - b.used >= need) { b.parts.push(it); b.used += need; placed = true; break; }
      }
      if (!placed) { const cap = caps(bars.length); if (cap < it.len) return null; bars.push({ cap, parts: [it], used: it.len }); }
    }
    return bars;
  }
  const expand = parts => parts.flatMap(p => Array.from({ length: p.qty }, () => ({ mark: p.mark, len: p.length, w: plateW(p) })));
  const plateW = p => isPlate(p.profile) ? +p.profile.slice(3).split('×')[1] : 0;
  function barsFor(parts, len) { const b = packBars(expand(parts), () => len); if (!b) return null; const used = b.reduce((s, x) => s + x.parts.reduce((t, q) => t + q.len, 0), 0); return { n: b.length, eff: used / (b.length * len), bars: b }; }
  // shelf packing for plates on sheets
  function packSheets(items, sheetFor) {
    const sorted = [...items].sort((a, b) => b.w - a.w || b.len - a.len);
    const sheets = [];
    for (const it of sorted) {
      let ok = false;
      for (const s of sheets) { if (place(s, it)) { ok = true; break; } }
      if (!ok) { const sh = { ...sheetFor(sheets.length), shelves: [], parts: [] }; if (!place(sh, it)) return null; sheets.push(sh); }
    }
    return sheets;
    function place(s, it) {
      for (const sh of s.shelves) { if (it.w <= sh.h && sh.x + it.len <= s.l) { s.parts.push({ ...it, x: sh.x, y: sh.y }); sh.x += it.len + 10; return true; } }
      const y = s.shelves.reduce((m, sh) => m + sh.h + 10, 0);
      if (y + it.w <= s.w && it.len <= s.l) { s.shelves.push({ y, h: it.w, x: it.len + 10 }); s.parts.push({ ...it, x: 0, y }); return true; }
      return false;
    }
  }
  function sheetsFor(parts, sheet) { const s = packSheets(expand(parts), () => sheet); if (!s) return null; const area = parts.reduce((a, p) => a + p.length * plateW(p) * p.qty, 0); const last = s[s.length - 1]; const lastH = last.shelves.reduce((m, sh) => m + sh.h + 10, 0); return { n: s.length, eff: Math.min(.97, area / ((s.length - 1) * sheet.w * sheet.l + Math.max(lastH, 1) * sheet.l)), sheets: s }; }

  const ICON = {
    uploadS: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 10.5V2.5m-3.5 3.5L8 2.5 11.5 6M2.5 11v1.5c0 .8.7 1.5 1.5 1.5h8c.8 0 1.5-.7 1.5-1.5V11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    send: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M14 2 7 9M14 2l-4.5 12-2.5-5-5-2.5L14 2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 2v8m-3.5-3.5L8 10l3.5-3.5M2.5 11v1.5c0 .8.7 1.5 1.5 1.5h8c.8 0 1.5-.7 1.5-1.5V11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    logo: `<svg width="152" height="40" viewBox="0 0 152 40" fill="none"><path d="M28.6 28V8h4.7v20h-4.7ZM39.1 28c-2.5 0-3.8-1.2-3.8-3.6v-8.6c0-2.5 1.3-3.8 3.7-3.8h7c2.5 0 3.7 1.3 3.7 3.8v8.5c0 2.5-1.2 3.7-3.6 3.7h-7Zm6-10.4c0-.6-.3-.8-.8-.8h-3.5c-.5 0-.8.3-.8.8v4.9c0 .6.3.9.8.9h3.5c.5 0 .8-.3.8-.8v-5ZM52.4 34.7v-4.1h8.3c.5 0 .8-.3.8-.8V28h-6c-2.5 0-3.8-1.3-3.8-3.8v-8.6c0-2.4 1.3-3.6 3.8-3.6h10.7v18.9c0 2.5-1.3 3.8-3.7 3.8H52.4Zm9.1-18.1h-4.3c-.5 0-.8.3-.8.9v4.9c0 .5.3.8.8.8h4.3v-6.6ZM68.3 28V12h4.7v16h-4.7ZM78.9 28c-2.5 0-3.8-1.2-3.8-3.6v-8.6c0-2.5 1.2-3.8 3.7-3.8h8v4.7h-6.2c-.5 0-.8.3-.8.8v4.9c0 .6.3.9.8.9h6.3V28h-8ZM88.6 28v-4.5h9c.3 0 .5-.2.5-.5v-1c0-.3-.2-.4-.5-.4h-6c-2.5 0-3.2-1.1-3.2-3.5v-2.4c0-2.5 1.2-3.7 3.7-3.7h10.3v4.4h-8.9c-.3 0-.5.2-.5.5v1c0 .3.2.4.5.4h6c2.2 0 3.4 1.2 3.4 3.4v2.5c0 2.5-1.1 3.8-3.4 3.8H88.6ZM108.7 28c-2.6 0-3.9-1.2-3.9-3.5V8h4.7v4.2h3.7v4.3h-3.7v5.9c0 .6.2.9.7.9h3V28h-4.5ZM118.4 28c-2.5 0-3.8-1.3-3.8-3.8v-8.4c0-2.5 1.2-3.8 3.7-3.8h7.3c2.3 0 3.5 1.2 3.5 3.7V18c0 2.5-1.2 3.7-3.5 3.7h-5.4c-.3 0-.6-.1-.8-.2v1.2c0 .5.3.8.8.8h8.3V28h-10Zm6-11.1c0-.4-.2-.5-.5-.5h-4c-.4 0-.5.2-.5.5V18c0 .4.2.6.5.6h4c.4 0 .5-.2.5-.6v-1.1ZM134.7 28c-2.5 0-3.8-1.3-3.8-3.8v-8.4c0-2.5 1.2-3.8 3.7-3.8h7.3c2.3 0 3.5 1.2 3.5 3.7V18c0 2.5-1.2 3.7-3.5 3.7h-5.4c-.3 0-.6-.1-.8-.2v1.2c0 .5.3.8.8.8h8.3V28h-10Zm6-11.1c0-.4-.2-.5-.5-.5h-4c-.4 0-.5.2-.5.5V18c0 .4.2.6.5.6h4c.4 0 .5-.2.5-.6v-1.1ZM147.3 28V8h4.7v20h-4.7Z" fill="#5D5F62"/><path d="M1.7 20.9 16 30.9v-9.4l-9.1-6 9.1-6V0L1.7 10A4 4 0 0 0 0 13.3v4.3c0 1.3.6 2.5 1.7 3.3Z" fill="#5D5F62"/><path d="M21.1 19.1 6.8 9.1v9.4l9.2 6-9.2 6V40l14.3-10a4 4 0 0 0 1.7-3.3v-4.3c0-1.3-.6-2.5-1.7-3.3Z" fill="#B1051D"/></svg>`,
    file: '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M7.2 4.2h4.2v3.3c0 1.5 1.2 2.7 2.7 2.7h3.3v9c0 .3-.3.6-.6.6H7.2a.6.6 0 0 1-.6-.6V4.8c0-.3.3-.6.6-.6Zm6 .7 3.5 3.5h-2.6a.9.9 0 0 1-.9-.9V4.9ZM7.2 2.4a2.4 2.4 0 0 0-2.4 2.4v14.4c0 1.3 1.1 2.4 2.4 2.4h9.6c1.3 0 2.4-1.1 2.4-2.4V9.4c0-.6-.3-1.2-.7-1.7l-4.6-4.6c-.4-.4-1-.7-1.7-.7H7.2Zm2.1 9.6a.9.9 0 1 0 0 1.8h5.4a.9.9 0 1 0 0-1.8H9.3Zm0 3.6a.9.9 0 1 0 0 1.8h5.4a.9.9 0 1 0 0-1.8H9.3Z" fill="currentColor"/></svg>',
    collapse: '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M1.5 4.9a.9.9 0 0 1 1.9 0v13.2a.9.9 0 1 1-1.9 0V4.9Zm5.3 7.3a.9.9 0 0 1 0-1.3l5.3-5.3a.9.9 0 0 1 1.3 1.3l-3.7 3.7h10.9a.9.9 0 1 1 0 1.9H9.7l3.7 3.7a.9.9 0 0 1-1.3 1.3l-5.3-5.3Z" fill="#333"/></svg>',
    cal: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M6.75 2.5c.4 0 .75.3.75.75V4.5h5V3.25a.75.75 0 0 1 1.5 0V4.5h1c1.1 0 2 .9 2 2v9c0 1.1-.9 2-2 2H5a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h1V3.25c0-.4.3-.75.75-.75ZM4.5 9.5v6c0 .3.2.5.5.5h10c.3 0 .5-.2.5-.5v-6h-11Zm0-1.5h11V6.5c0-.3-.2-.5-.5-.5H5c-.3 0-.5.2-.5.5V8Z" fill="#333"/></svg>',
    weight: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M9 5a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm3.8 1c.1-.3.2-.7.2-1a3 3 0 1 0-5.8 1h-.7c-.9 0-1.7.6-1.9 1.4l-2.5 8.4A1.74 1.74 0 0 0 3.7 18h12.6a1.74 1.74 0 0 0 1.7-2.2l-2.5-8.4A2 2 0 0 0 13.5 6h-.7Z" fill="#333"/></svg>',
    nested: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#333" stroke-width="1.2"><rect x="3.8" y="4.7" width="12.4" height="10.6"/><rect x="6.8" y="7.3" width="3.6" height="2.6" fill="#333"/><rect x="10" y="10.2" width="3.4" height="2.4"/></svg>',
    parts: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M9 2.1c.6-.3 1.4-.3 2 0l5.3 3.1c.6.4 1 1 1 1.7v6.2c0 .7-.4 1.3-1 1.7L11 17.9c-.6.3-1.4.3-2 0l-5.3-3.1c-.6-.4-1-1-1-1.7V6.9c0-.7.4-1.3 1-1.7L9 2.1Zm6.4 11V8l-4.4 2.6v5.1l4.4-2.6Z" fill="#333"/></svg>',
    chevD: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chevR: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chevU: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M16 10H4m5-5-5 5 5 5" fill="none" stroke="#333" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="#333" stroke-width="1.6" stroke-linecap="round"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    filter: '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M2.5 3h13l-5 6.2V14l-3 1.5V9.2L2.5 3Z" fill="none" stroke="#333" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.6 10.6 14 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    bell: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2.5a5 5 0 0 0-5 5v2.8L3.6 13a.8.8 0 0 0 .7 1.2h11.4a.8.8 0 0 0 .7-1.2L15 10.3V7.5a5 5 0 0 0-5-5ZM8 15.6a2 2 0 0 0 4 0" fill="none" stroke="#333" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    gear: '<svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="2.6" fill="none" stroke="#333" stroke-width="1.5"/><path d="M10 2.2v2M10 15.8v2M2.2 10h2M15.8 10h2M4.5 4.5l1.4 1.4M14.1 14.1l1.4 1.4M4.5 15.5l1.4-1.4M14.1 5.9l1.4-1.4" stroke="#333" stroke-width="1.5" stroke-linecap="round"/><circle cx="10" cy="10" r="5.4" fill="none" stroke="#333" stroke-width="1.5"/></svg>',
    gearS: '<svg width="16" height="16" viewBox="0 0 20 20"><path d="M8.6 1.5h2.8l.5 2.4 1.6.9 2.3-.8 1.4 2.4-1.8 1.6v1.9l1.8 1.6-1.4 2.4-2.3-.8-1.6.9-.5 2.4H8.6l-.5-2.4-1.6-.9-2.3.8-1.4-2.4 1.8-1.6V8.1L2.8 6.4l1.4-2.4 2.3.8 1.6-.9.5-2.4ZM10 7.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4Z" fill="#333"/></svg>',
    pin: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M9.8 1.8 14.2 6.2 12.8 7l-2.1 2.6.2 3-1.1 1.1-2.6-2.6-3.6 3.6-.8-.8L6.4 10.3 3.8 7.7l1.1-1.1 3 .2L10.5 4.7l-.7-2.9Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    pinF: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M9.8 1.8 14.2 6.2 12.8 7l-2.1 2.6.2 3-1.1 1.1-2.6-2.6-3.6 3.6-.8-.8L6.4 10.3 3.8 7.7l1.1-1.1 3 .2L10.5 4.7l-.7-2.9Z" fill="#B1051D" stroke="#B1051D" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    upload: '<svg width="26" height="26" viewBox="0 0 26 26"><path d="M13 16V4m-5 5 5-5 5 5M4 15v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5" fill="none" stroke="#333" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg class="sicon" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#1f8a4c"/><path d="m6 10.2 2.6 2.6L14 7.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warn: '<svg class="sicon" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#e08a00"/><path d="M10 5.5v5.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="10" cy="14.2" r="1.3" fill="#fff"/></svg>',
    pending: '<svg class="sicon" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.2" fill="none" stroke="#9aa0a6" stroke-width="1.6"/></svg>',
    active: '<svg class="sicon spin" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.2" fill="none" stroke="#e6e6e6" stroke-width="2"/><path d="M10 1.8a8.2 8.2 0 0 1 8.2 8.2" fill="none" stroke="#6b7280" stroke-width="2" stroke-linecap="round"/></svg>',
    info: '<svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="8" fill="#0a5ba8"/><path d="M9 8v4.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="9" cy="5.3" r="1.1" fill="#fff"/></svg>',
    kebab: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="3.5" r="1.4" fill="#333"/><circle cx="8" cy="8" r="1.4" fill="#333"/><circle cx="8" cy="12.5" r="1.4" fill="#333"/></svg>',
    ibeam: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 2.5h10M3 13.5h10M8 2.5v11" stroke="#333" stroke-width="2" stroke-linecap="square"/></svg>',
    fit: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="#333" stroke-width="1.5"/></svg>',
    cube: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 1.8 14 5v6l-6 3.2L2 11V5l6-3.2ZM2 5l6 3.2L14 5M8 8.2v6" fill="none" stroke="#333" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" fill="none" stroke="#333" stroke-width="1.4"/><circle cx="8" cy="8" r="2" fill="#333"/></svg>',
    minus: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8h10" stroke="#333" stroke-width="1.8" stroke-linecap="round"/></svg>',
    jobs: '<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#6b7280" stroke-width="1.6"><rect x="3" y="6" width="20" height="4" rx="1"/><rect x="3" y="12" width="20" height="4" rx="1"/><rect x="3" y="18" width="12" height="4" rx="1"/><path d="M11 6v4M17 12v4" /></svg>',
    layers: '<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#6b7280" stroke-width="1.6" stroke-linejoin="round"><path d="m13 4 9 5-9 5-9-5 9-5Z"/><path d="m4 13 9 5 9-5M4 17l9 5 9-5"/></svg>',
  };
  return { weight, ptype, PHASES, ASMS, buildParts, nestKey, STOCK, ORDER_BARS, ORDER_SHEETS, SUPPLIERS, isPlate, plateW, barsFor, sheetsFor, packBars, packSheets, expand, ICON, KERF };
})();
