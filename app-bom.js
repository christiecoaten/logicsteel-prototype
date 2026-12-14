/* ---------- BOM ---------- */
const TYPES = ['HEA', 'IPE', 'UNP', 'UPN', 'RHS', 'CHS', 'PL'];
const GRADES = ['S355J2', 'S355JR', 'S235JR'];
const MACH = ['Holes', 'Cuts', 'None'];
const PAGE = 10;

function matchF(x, f) {
  if (f.q) { const q = f.q.toLowerCase(); if (![x.mark, x.asm, x.profile, x.name].some(v => v.toLowerCase().includes(q))) return false; }
  if (f.types.length && !f.types.includes(x.type)) return false;
  if (f.grades.length && !f.grades.includes(x.grade)) return false;
  if (f.min !== '' && x.length < +f.min) return false;
  if (f.max !== '' && x.length > +f.max) return false;
  if (f.mach.length && !f.mach.includes(x.machining)) return false;
  if (f.issues) return false; // happy flow: no part has an issue
  return true;
}
const inView = (p, x) => p.bom.view === 'not' ? !x.job : !!x.job;
const rowsFor = (p, phase, f = p.bom.f) => p.parts.filter(x => x.phase === phase && inView(p, x) && matchF(x, f));
const activeFilters = f => (f.q ? 1 : 0) + (f.types.length ? 1 : 0) + (f.grades.length ? 1 : 0) + (f.min !== '' || f.max !== '' ? 1 : 0) + (f.mach.length ? 1 : 0) + (f.issues ? 1 : 0);

function miniRing(pct, size = 24) {
  const r = size / 2 - 3, c = 2 * Math.PI * r, col = pct >= 85 ? '#1f8a4c' : pct >= 70 ? '#e08a00' : pct > 0 ? '#0070ce' : '#e6e6e6';
  return `<svg class="miniring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#e6e6e6" stroke-width="${size < 24 ? 3 : 3.5}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${size < 24 ? 3 : 3.5}" stroke-linecap="round" stroke-dasharray="${c * pct / 100} ${c}"/></svg>`;
}
function ring(pct, label, size = 56) {
  const r = size / 2 - 4, c = 2 * Math.PI * r;
  const col = pct >= 85 ? '#1f8a4c' : pct >= 70 ? '#e08a00' : pct > 0 ? '#0070ce' : '#e6e6e6';
  return `<div class="ring ${size >= 72 ? 'lg' : ''}" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#eee" stroke-width="4"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c * pct / 100} ${c}"/></svg><div>${pct}%<small>${label}</small></div></div>`;
}

function bomPage(p) {
  const b = p.bom, t = totals(p), pct = Math.round(t.nested / t.parts * 100);
  const complete = p.phases.filter(ph => ph.id && phaseStats(p, ph.id).pct >= 100).length;
  const next = p.phases.filter(ph => ph.id && ph.due && phaseStats(p, ph.id).pct < 100).sort((a, c) => a.due.localeCompare(c.due))[0];
  const notN = p.parts.filter(x => !x.job).length, nN = p.parts.filter(x => x.job).length;
  const sel = [...b.sel].map(m => p.parts.find(x => x.mark === m)).filter(Boolean);
  const selPh = new Set(sel.map(x => x.phase)).size;
  const af = activeFilters(b.f);
  const visible = p.phases.filter(ph => b.chips.has(ph.id));
  const tables = visible.map(ph => phaseTable(p, ph)).join('');
  return `${card(`${ring(pct, 'nested')}
      <div class="sumitem"><span class="cap">Phases</span><b>${p.phases.filter(x => x.id).length} · ${complete} complete</b></div>
      <div class="sumitem"><span class="cap">Parts</span><b>${nf(t.parts)} · ${nf(t.t, 1)} t</b></div>
      <div class="sumitem"><span class="cap">Nested</span><b>${nf(t.nested)} · ${nf(t.parts - t.nested)} still to nest</b></div>
      <div class="sumitem"><span class="cap">Next due</span><b>${next ? `${esc(next.name)} · ${fdate(next.due)}` : '–'}</b></div>`, 'summary')}
    <div class="toolbar">
      <button class="fbtn ${b.panel ? 'on' : ''}" data-a="fpanel" aria-label="Filters" title="Filters">${I.filter}${af ? `<span class="dot">${af}</span>` : ''}</button>
      <div class="seg"><button class="${b.view === 'not' ? 'on' : ''}" data-a="bview" data-v="not">Not nested (${notN})</button><button class="${b.view === 'nested' ? 'on' : ''}" data-a="bview" data-v="nested">Nested (${nN})</button></div>
      ${af ? `<button class="link" data-a="clearf" style="margin-left:6px">Clear filters</button>` : ''}
      <span class="sp"></span>
      ${b.view === 'not' ? `${sel.length ? `<span class="selinfo"><span class="cap">${sel.length} selected in ${selPh} phase${selPh > 1 ? 's' : ''}</span><button class="link" data-a="clearsel">Clear</button></span>` : ''}
      <button class="btn pri nestbtn" data-a="nestsel" ${sel.length ? '' : 'disabled'}>${sel.length ? `Nest ${sel.length} selected` : 'Nest selected'}</button>` : ''}
      ${b.panel ? `<div class="fpanel" id="fpanel">${filterPanel(p)}</div>` : ''}
    </div>
    <div class="chips"><span class="lab">Phases</span>${p.phases.map(ph => {
      const n = rowsFor(p, ph.id).length; const on = b.chips.has(ph.id);
      return `<button class="chip ${on ? 'on' : n ? '' : 'off'}" data-a="chip" data-v="${ph.id}" aria-pressed="${on}">${on ? '✓' : ''}${sq(ph)}${esc(ph.name)}<small>${n}</small></button>`;
    }).join('')}</div>
    ${visible.length ? tables : `<div class="box empty"><div class="eic">${I.layers}</div><h3>No phases selected</h3><p>Choose one or more phases above to see their parts.</p></div>`}`;
}

function colHead(p) {
  const c = p.bom.cols, nested = p.bom.view === 'nested';
  const h = COLS.filter(x => c.has(x.k) && (x.k !== 'job' || nested)).map(x => `<th class="${x.n ? 'num' : ''}">${b2a(p, x)}</th>`).join('');
  return h;
}
const b2a = (p, x) => p.bom.asm && x.k === 'asm' ? '' : x.l;
function cell(p, x, k, isAsm) {
  const v = { asm: x.asm, name: x.name, profile: x.profile, grade: x.grade, line: x.line, length: nf(x.length), qty: x.qty, w: nf(x.w, 1), total: nf(x.total, 1), job: x.job || '–' }[k];
  const n = COLS.find(c => c.k === k).n;
  return `<td class="${n ? 'num' : ''}">${k === 'job' && x.job ? `<a href="#" data-a="openjob" data-v="${x.job}">${jn(x.job)}</a>` : esc(v)}</td>`;
}
function visCols(p) { const nested = p.bom.view === 'nested'; return COLS.filter(x => p.bom.cols.has(x.k) && (x.k !== 'job' || nested) && !(p.bom.asm && x.k === 'asm')).map(x => x.k); }

function phaseTable(p, ph) {
  const b = p.bom, rows = rowsFor(p, ph.id), st = phaseStats(p, ph.id), not = b.view === 'not';
  const selN = rows.filter(x => b.sel.has(x.mark)).length;
  const allSel = rows.length && selN === rows.length;
  const cols = visCols(p);
  const headCols = cols.map(k => { const c = COLS.find(x => x.k === k); return `<th class="${c.n ? 'num' : ''}">${c.l}</th>`; }).join('');
  let body = '', total = 0, shown = 0;
  const lim = b.pages[ph.id] || PAGE;
  if (!b.asm) {
    total = rows.length;
    body = rows.slice(0, lim).map(x => partRow(p, x, cols, not)).join('');
    shown = Math.min(lim, total);
  } else {
    const asms = p.asms.filter(a => a.phase === ph.id).map(a => ({ a, ps: rows.filter(x => x.asm === a.mark) })).filter(o => o.ps.length);
    total = asms.length;
    body = asms.slice(0, lim).map(({ a, ps }) => {
      const open = b.exp.has(a.mark), n = ps.filter(x => b.sel.has(x.mark)).length;
      const main = a.parts[0];
      const unitW = ps.reduce((s, x) => s + x.w * x.perAsm, 0);
      const vals = { name: a.name, profile: main[2], grade: main[3], line: [...new Set(ps.map(x => x.line))].join(', '), length: nf(main[4]), qty: a.qty, w: nf(unitW, 1), total: nf(unitW * a.qty, 1), job: ps[0].job || '–' };
      return `<tr class="asm ${n && n === ps.length ? 'sel' : ''} ${not ? 'pick' : ''}" ${not ? `data-a="asmrowsel" data-v="${a.mark}"` : ''}>${not ? `<td class="ck"><input type="checkbox" class="chk" data-a="selasm" data-v="${a.mark}" ${n === ps.length ? 'checked' : ''} data-ind="${n && n < ps.length ? 1 : ''}" aria-label="Select ${a.mark}"></td>` : ''}
        <td class="mk"><button class="exp" data-a="expasm" data-v="${a.mark}" aria-label="${open ? 'Collapse' : 'Expand'} ${a.mark}">${open ? I.chevD : I.chevR}</button>${a.mark}</td>
        ${cols.map(k => { const c = COLS.find(x => x.k === k); return `<td class="${c.n ? 'num' : ''}">${esc(vals[k] ?? '')}</td>`; }).join('')}
        <td class="more"><button class="kebab" data-a="rowmenu" data-v="${ps[0].mark}" data-asm="${a.mark}" aria-label="Actions for ${a.mark}">${I.kebab}</button></td></tr>
        ${open ? ps.map(x => partRow(p, x, cols, not, true)).join('') : ''}`;
    }).join('');
    shown = Math.min(lim, total);
  }
  const unit = b.asm ? 'assemblies' : 'parts';
  return `<div class="box ptable" id="ph-${ph.id}">
    <div class="phbar ${not && rows.length ? 'pick' : ''}" ${not && rows.length ? `data-a="phbarsel" data-v="${ph.id}"` : ''}>${not ? `<input type="checkbox" class="chk" data-a="selphase" data-v="${ph.id}" ${allSel ? 'checked' : ''} data-ind="${selN && !allSel ? 1 : ''}" ${rows.length ? '' : 'disabled'} aria-label="Select all in ${esc(ph.name)}">` : ''}
      ${sq(ph)}<span class="nm">${esc(ph.name)}</span>${ph.due ? `<span class="cap">Due ${fdate(ph.due)}</span>` : ''}<span class="sp"></span>
      ${selN ? `<span class="selchip">${selN} selected</span>` : ''}<span class="sb">${nf(st.nn)} / ${nf(st.n)} nested</span></div>
    ${rows.length ? `<div class="tscroll"><table class="t ${not ? '' : 'nock'}"><thead><tr>${not ? '<th class="ck"></th>' : ''}<th class="mk">${b.asm ? 'Mark' : 'Part mark'}</th>${headCols}<th class="more"></th></tr></thead><tbody>${body}</tbody></table></div>
    <div class="gfoot"><span>Showing ${shown} of ${total} ${unit}</span>${total > PAGE ? (shown < total ? `<button class="link" data-a="more" data-v="${ph.id}">Show more</button>` : `<button class="link" data-a="less" data-v="${ph.id}">Show less</button>`) : ''}</div>`
      : `<div class="empty" style="padding:28px">${b.view === 'not' ? (st.n && st.nn === st.n ? `<p>Every part in this phase is nested. 🎉`.replace(' 🎉', '') + ` <button class="link" data-a="bview" data-v="nested">See nested parts</button></p>` : '<p>No parts match your filters in this phase.</p>') : '<p>Nothing from this phase has been nested yet.</p>'}</div>`}
  </div>`;
}
function partRow(p, x, cols, not, sub) {
  const b = p.bom, sel = b.sel.has(x.mark), fl = b.flash && b.flash.has(x.mark);
  return `<tr class="${sub ? 'sub' : ''} ${sel ? 'sel' : ''} ${fl ? 'flash' : ''} ${not ? 'pick' : ''}" data-row="${x.mark}" ${not ? `data-a="rowsel" data-v="${x.mark}"` : ''}>${not ? `<td class="ck"><input type="checkbox" class="chk" data-a="selpart" data-v="${x.mark}" ${sel ? 'checked' : ''} aria-label="Select ${x.mark}"></td>` : ''}
    <td class="mk">${x.mark}</td>${cols.map(k => cell(p, x, k)).join('')}
    <td class="more"><button class="kebab" data-a="rowmenu" data-v="${x.mark}" aria-label="Actions for ${x.mark}">${I.kebab}</button></td></tr>`;
}
AFTER.push(function indet() { $$('[data-ind="1"]').forEach(c => c.indeterminate = true); AFTER.push(indet); });

ACT.bview = el => { const p = P(); p.bom.view = el.dataset.v; p.bom.pages = {}; render(); };
ACT.chip = el => { const b = P().bom, id = +el.dataset.v; b.chips.has(id) ? b.chips.delete(id) : b.chips.add(id); render(); };
ACT.selpart = el => { const b = P().bom; el.checked ? b.sel.add(el.dataset.v) : b.sel.delete(el.dataset.v); render(); };
ACT.selphase = el => { const p = P(); const rows = rowsFor(p, +el.dataset.v); rows.forEach(x => el.checked ? p.bom.sel.add(x.mark) : p.bom.sel.delete(x.mark)); render(); };
ACT.selasm = el => { const p = P(); p.parts.filter(x => x.asm === el.dataset.v && !x.job && matchF(x, p.bom.f)).forEach(x => el.checked ? p.bom.sel.add(x.mark) : p.bom.sel.delete(x.mark)); render(); };
ACT.rowsel = (el, e) => { if (e.target.closest('a,button,input')) return; const b = P().bom, m = el.dataset.v; b.sel.has(m) ? b.sel.delete(m) : b.sel.add(m); render(); };
ACT.asmrowsel = (el, e) => { if (e.target.closest('a,button,input')) return; const p = P(), ps = p.parts.filter(x => x.asm === el.dataset.v && !x.job && matchF(x, p.bom.f)); const all = ps.every(x => p.bom.sel.has(x.mark)); ps.forEach(x => all ? p.bom.sel.delete(x.mark) : p.bom.sel.add(x.mark)); render(); };
ACT.phbarsel = (el, e) => { if (e.target.closest('a,button,input')) return; const p = P(), rows = rowsFor(p, +el.dataset.v), all = rows.every(x => p.bom.sel.has(x.mark)); rows.forEach(x => all ? p.bom.sel.delete(x.mark) : p.bom.sel.add(x.mark)); render(); };
ACT.expasm = el => { const e = P().bom.exp; e.has(el.dataset.v) ? e.delete(el.dataset.v) : e.add(el.dataset.v); render(); };
ACT.clearsel = () => { P().bom.sel.clear(); render(); };
ACT.more = el => { const b = P().bom; b.pages[el.dataset.v] = 9999; render(); };
ACT.less = el => { const b = P().bom; delete b.pages[el.dataset.v]; render(); $('#ph-' + el.dataset.v)?.scrollIntoView({ block: 'start' }); };
ACT.clearf = () => { P().bom.f = defFilters(); render(); };
ACT.rowmenu = el => {
  const p = P(), x = p.parts.find(q => q.mark === el.dataset.v), r = el.getBoundingClientRect(), asm = el.dataset.asm;
  openMenu(r.right - 200, r.bottom + 4, x.job
    ? `<button data-a="viewmodel" data-v="${asm || x.mark}">View in model</button><button data-a="openjob" data-v="${x.job}">View nesting job</button>`
    : `<button data-a="viewmodel" data-v="${asm || x.mark}">${asm ? 'View in model' : 'View in model'}</button><button data-a="nd" data-v="Editing parts" >Edit in model</button><hr><button data-a="delpart" data-v="${asm || x.mark}" style="color:var(--terr)">${asm ? 'Delete assembly' : 'Delete part'}</button>`);
};
function showInBom(marks, asmMark) {
  const p = P(); const parts = p.parts.filter(x => marks.includes(x.mark));
  if (!parts.length) return;
  const b = p.bom; b.view = parts.every(x => x.job) ? 'nested' : 'not';
  b.chips = new Set(parts.map(x => x.phase)); b.f = defFilters(); b.panel = false;
  if (b.asm && asmMark) b.exp.add(asmMark);
  // make sure the rows are on the visible page
  parts.forEach(x => { const rows = b.asm ? p.asms.filter(a => a.phase === x.phase) : rowsFor(p, x.phase); const i = rows.findIndex(r => (r.mark) === (b.asm ? x.asm : x.mark)); if (i >= PAGE) b.pages[x.phase] = 9999; });
  b.flash = new Set(marks); p.tab = 'bom'; render();
  const row = $(`[data-row="${marks[0]}"]`); if (row) row.scrollIntoView({ block: 'center' });
  setTimeout(() => { b.flash = null; }, 2500);
}

/* ---------- filter panel ---------- */
function filterPanel(p) {
  const d = p.bom.draft, all = p.parts.filter(x => inView(p, x)).length, n = p.parts.filter(x => inView(p, x) && matchF(x, d.f)).length;
  const ms = (key, opts, ph) => `<div class="ms"><div class="msbox" data-a="msopen" data-v="${key}" tabindex="0" role="button" aria-label="${ph}">${d.f[key].length ? d.f[key].map(v => `<span class="tag">${esc(v)}<button data-a="msrm" data-k="${key}" data-v="${esc(v)}" aria-label="Remove ${esc(v)}">×</button></span>`).join('') : `<span class="ph">${ph}</span>`}</div></div>`;
  const ncol = COLS.filter(c => c.k !== 'job' || p.bom.view === 'nested').length, shownC = COLS.filter(c => d.cols.has(c.k) && (c.k !== 'job' || p.bom.view === 'nested')).length;
  return `<div class="fh"><h3>Filters</h3><button class="iconbtn" data-a="fcancel" aria-label="Close filters">${I.close}</button></div>
   <div class="fb">
     <div class="full inwrap">${I.search}<input class="input" placeholder="Part mark, assembly mark or profile" value="${esc(d.f.q)}" data-in="fq" id="fq"></div>
     <div class="field"><label>View as</label><div class="seg" style="width:max-content;max-width:100%"><button class="${d.asm ? 'on' : ''}" data-a="fasm" data-v="1">Assemblies</button><button class="${d.asm ? '' : 'on'}" data-a="fasm" data-v="0">Parts</button></div></div>
     <div class="field"><label>Length (mm)</label><div style="display:flex;gap:8px"><div class="field" style="flex:1"><span class="cap">Min</span><input class="input" inputmode="numeric" placeholder="0" value="${esc(d.f.min)}" data-in="fmin"></div><div class="field" style="flex:1"><span class="cap">Max</span><input class="input" inputmode="numeric" placeholder="18,000" value="${esc(d.f.max)}" data-in="fmax"></div></div></div>
     <div class="field"><label>Profile type</label>${ms('types', TYPES, 'All profile types')}</div>
     <div class="field"><label>Machining</label>${ms('mach', MACH, 'Any machining')}</div>
     <div class="field"><label>Material grade</label>${ms('grades', GRADES, 'All grades')}</div>
     <div class="field"><label>Issues</label><label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" class="chk" data-a="fiss" ${d.f.issues ? 'checked' : ''}>Only parts that can't be nested</label></div>
     <div class="full" style="border-top:1px solid var(--bcard);padding-top:14px"><div class="overline">Display</div></div>
     <div class="field"><label>Columns</label><div class="ms"><div class="msbox" data-a="msopen" data-v="cols" tabindex="0" role="button"><span class="ph" style="color:var(--t1)">${shownC === ncol ? `All ${ncol} columns shown` : `${shownC} of ${ncol} columns shown`}</span></div></div></div>
   </div>
   <div class="ff"><button class="link" data-a="fclear">Clear all</button><span class="sp"></span><span class="cap" id="fcount">${n} of ${all} parts</span><button class="btn" data-a="fcancel">Cancel</button><button class="btn pri" data-a="fapply" id="fapply">Show ${n} parts</button></div>`;
}
const rerenderPanel = () => { const el = $('#fpanel'); if (el) el.innerHTML = filterPanel(P()); };
const updCount = () => { const p = P(), d = p.bom.draft, all = p.parts.filter(x => inView(p, x)).length, n = p.parts.filter(x => inView(p, x) && matchF(x, d.f)).length; $('#fcount').textContent = `${n} of ${all} parts`; $('#fapply').textContent = `Show ${n} parts`; };
ACT.fpanel = () => { const b = P().bom; b.panel = !b.panel; if (b.panel) b.draft = { f: JSON.parse(JSON.stringify(b.f)), asm: b.asm, cols: new Set(b.cols) }; render(); setTimeout(() => $('#fq')?.focus(), 20); };
ACT.fcancel = () => { P().bom.panel = false; render(); };
ACT.fapply = () => { const b = P().bom; b.f = b.draft.f; b.asm = b.draft.asm; b.cols = b.draft.cols; b.panel = false; b.pages = {}; render(); };
ACT.fclear = () => { const d = P().bom.draft; d.f = defFilters(); d.asm = false; d.cols = new Set(COLS.map(c => c.k)); rerenderPanel(); };
ACT.fasm = el => { P().bom.draft.asm = el.dataset.v === '1'; rerenderPanel(); };
ACT.fiss = el => { P().bom.draft.f.issues = el.checked; updCount(); if (el.checked) toast('No parts have issues in this project – everything can be nested.'); };
INP.fq = el => { P().bom.draft.f.q = el.value; updCount(); };
INP.fmin = el => { P().bom.draft.f.min = el.value.replace(/[^\d]/g, ''); updCount(); };
INP.fmax = el => { P().bom.draft.f.max = el.value.replace(/[^\d]/g, ''); updCount(); };
ACT.msrm = (el, e) => { e.stopPropagation(); const f = P().bom.draft.f; f[el.dataset.k] = f[el.dataset.k].filter(v => v !== el.dataset.v); rerenderPanel(); };
ACT.msopen = (el, e) => {
  if (e.target.closest('[data-a="msrm"]')) return;
  const ms = el.closest('.ms'); const ex = $('.mslist', ms); $$('.mslist').forEach(x => x.remove()); if (ex) return;
  const d = P().bom.draft, key = el.dataset.v;
  const opts = key === 'cols' ? COLS.filter(c => c.k !== 'job' || P().bom.view === 'nested').map(c => [c.k, c.l, d.cols.has(c.k)]) : (key === 'types' ? TYPES : key === 'grades' ? GRADES : MACH).map(v => [v, v === 'PL' ? 'Plate (PL)' : v, d.f[key].includes(v)]);
  const l = document.createElement('div'); l.className = 'mslist';
  l.innerHTML = (key === 'cols' ? '<label style="color:var(--t2);cursor:default"><input type="checkbox" class="chk" checked disabled>Part mark (always shown)</label>' : '') + opts.map(([v, lab, on]) => `<label><input type="checkbox" class="chk" data-a="mstog" data-k="${key}" data-v="${esc(v)}" ${on ? 'checked' : ''}>${esc(lab)}</label>`).join('');
  ms.appendChild(l);
};
ACT.mstog = el => {
  const d = P().bom.draft, k = el.dataset.k, v = el.dataset.v;
  if (k === 'cols') { el.checked ? d.cols.add(v) : d.cols.delete(v); }
  else d.f[k] = el.checked ? [...d.f[k], v] : d.f[k].filter(x => x !== v);
  const box = el.closest('.ms').querySelector('.msbox');
  const n = P().bom.view === 'nested' ? COLS.length : COLS.length - 1, s = COLS.filter(c => d.cols.has(c.k) && (c.k !== 'job' || P().bom.view === 'nested')).length;
  box.innerHTML = k === 'cols' ? `<span class="ph" style="color:var(--t1)">${s === n ? `All ${n} columns shown` : `${s} of ${n} columns shown`}</span>` : (d.f[k].length ? d.f[k].map(x => `<span class="tag">${esc(x)}<button data-a="msrm" data-k="${k}" data-v="${esc(x)}">×</button></span>`).join('') : `<span class="ph">${{ types: 'All profile types', grades: 'All grades', mach: 'Any machining' }[k]}</span>`);
  updCount();
};

/* ---------- nesting jobs list ---------- */
function jobsPage(p) {
  if (!p.jobs.length) return `<div class="sechead" style="margin-top:4px"><h2>Nesting jobs</h2><span class="count">0</span></div>
    <div class="box empty" style="padding:72px 24px"><div class="eic">${I.jobs}</div><h3>No nesting jobs yet</h3><p>Nesting jobs are created from the BOM. Select the parts you want to cut, then choose <b>Nest selected</b>.</p><button class="btn pri" style="margin-top:12px" data-a="gobom">${I.plus}New nesting job</button></div>`;
  return `<div class="sechead" style="margin-top:4px"><h2>Nesting jobs</h2><span class="count">${p.jobs.length}</span><span class="sp"></span><button class="btn pri" data-a="gobom">${I.plus}New nesting job</button></div>
   <div class="grid3">${p.jobs.slice().reverse().map(j => {
     const [cls, lab] = j.status === 'approved' ? ['ok', 'Approved'] : j.status === 'rejected' ? ['err', 'Rejected'] : ['warn', 'Awaiting approval'];
     return card(`<div style="display:flex;align-items:center"><h3 style="margin:0;font:800 20px/1 var(--head);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(j.name)}">${esc(j.name)}</h3><span class="pill ${cls}">${lab}</span></div>
      <div><div class="kv"><span>Production line</span><b>${j.line || 'Line 1'}</b></div><div class="kv" style="margin-top:4px"><span>Material used</span><b>${j.matSummary}</b></div></div>
      <div class="jstats">${ring(j.eff, 'efficiency', 76)}<div class="stat"><div><span class="cap">Parts</span><b>${nf(j.parts)}</b></div></div>${j.status === 'rejected' ? `<div class="stat"><div><span class="cap">Released</span><b>${nf(j.parts)}</b></div></div>` : `<div class="stat"><div><span class="cap">Nested</span><b>${nf(j.parts)}</b></div></div>`}</div>
      <button class="btn full" data-a="openjob" data-v="${j.id}">View nesting job</button>`, 'jobcard');
   }).join('')}</div>`;
}
ACT.gobom = () => { const p = P(); go(() => { p.tab = 'bom'; p.bom.view = 'not'; }); toast('Select the parts you want to nest, then choose <b>Nest selected</b>.'); };
