/* ---------- importing files into a project / phase, deleting parts, date pickers ---------- */
const IMPORT_SETS = [
  { name: 'Canopy beam', qty: 4, parts: [['Canopy beam', 'IPE 240', 'S355J2', 5980, 1, 'Holes'], ['End plate', 'PL 12×150', 'S355J2', 300, 2, 'Holes']] },
  { name: 'Canopy column', qty: 4, parts: [['Column', 'HEA 160', 'S355J2', 3480, 1, 'Holes'], ['Base plate', 'PL 15×250', 'S355J2', 300, 1, 'Holes']] },
  { name: 'Door trimmer', qty: 6, parts: [['Trimmer', 'UNP 140', 'S235JR', 4480, 1, 'Cuts'], ['Cleat', 'PL 8×100', 'S235JR', 160, 2, 'Holes']] },
  { name: 'Bracing strut', qty: 6, parts: [['Strut', 'RHS 80×80×4', 'S235JR', 2980, 1, 'Cuts']] },
];
ACT.openpicker = (el, e) => { const i = el.querySelector('input'); if (!i || i.disabled) return; try { i.showPicker(); } catch (err) { /* the stretched native indicator opens it instead */ } };

ACT.importfiles = el => {
  const p = P(); const v = el.dataset.v;
  S.imp = { phase: v === 'auto' ? 'auto' : +v };
  S.upload = { files: [], name: p.name }; S.modal = 'import'; renderModal();
};
function importModal() {
  const p = P(), ph = S.imp.phase === 'auto' ? null : phaseOf(p, S.imp.phase);
  const opts = p.phases.filter(x => x.id);
  return `<form class="modal" data-f="import"><div class="mhead"><div style="flex:1"><h2>${ph ? `Import files to ${esc(ph.name)}` : 'Import files'}</h2><p>${ph ? `Parts in these files will be added to ${esc(ph.name)}.` : 'Add new or updated model files to this project.'}</p></div><button type="button" class="iconbtn" data-a="close" aria-label="Close">${I.close}</button></div>
   <div class="mbody">
     ${ph ? '' : `<div class="field"><label for="impph">Add parts to</label><select id="impph" class="select" style="width:100%;font-weight:400" data-ch="impph">
       <option value="auto" selected>Use the phases in the model</option>${opts.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}<option value="0">No phase</option></select></div>`}
     <div id="upl">${uploadBlock('m')}</div>
     <p class="cap" style="margin:0">New parts are added to the BOM as not nested. Parts that are already nested stay in their nesting jobs.</p>
   </div>
   <div class="mfoot"><button type="button" class="btn" data-a="close">Cancel</button><button class="btn pri" id="createbtn" disabled>${I.uploadS}Import</button></div></form>`;
}
INP.impph = el => { S.imp.phase = el.value === 'auto' ? 'auto' : +el.value; };
document.addEventListener('submit', e => { if (e.target.dataset.f === 'import') { e.preventDefault(); if (canCreate()) startImport(S.imp.phase); } });

function buildImport(p, phase) {
  const set = IMPORT_SETS[p.importN % IMPORT_SETS.length];
  const ph = phase === 'auto' ? (p.phases.find(x => x.id && phaseStats(p, x.id).pct < 100) || p.phases[0]).id : phase;
  const mark = 'IM-' + (901 + p.importN);
  const parts = set.parts.map(([name, profile, grade, length, q, mach]) => {
    const w = D.weight(profile, length);
    return { mark: 'P-' + (p.partN++), name, profile, grade, length, qty: q * set.qty, perAsm: q, asm: mark, phase: ph, line: D.isPlate(profile) ? 'Line 2' : 'Line 1', w, total: w * q * set.qty, machining: mach, type: D.ptype(profile), nested: 0, job: null, imported: true };
  });
  return { asm: { mark, name: set.name, phase: ph, qty: set.qty, grid: 'Imported', parts: set.parts }, parts, phase: ph };
}
function startImport(phase) {
  const p = P();
  const pending = buildImport(p, phase);
  const qty = pending.parts.reduce((s, x) => s + x.qty, 0);
  const size = S.upload.files.reduce((s, f) => s + +f.size, 0);
  S.proc = { kind: 'import', pending, step: 0, frac: 0, qty, marks: pending.parts.length, size, nfiles: S.upload.files.length, totals: { parts: qty } };
  S.modal = 'proc'; renderModal(); resumeProc();
}
function importProcModal(pr) {
  const ph = phaseOf(P(), pr.pending.phase);
  const defs = [
    ['Upload complete', '', `${nf(pr.size, 1)} MB · ${pr.nfiles} files`],
    ['Reading the model', `${Math.round(pr.qty * Math.min(1, pr.frac))} parts`, `${pr.marks} part marks · ${pr.qty} parts`],
    ['Matching parts to the BOM', 'Comparing…', `${pr.marks} new · 0 changed`],
    ['Allocating parts to production lines', `${Math.round(pr.qty * pr.frac)} / ${pr.qty}`, 'Bars on Line 1 · plates on Line 2'],
    ['Checking producibility', `${Math.round(pr.qty * pr.frac)} / ${pr.qty}`, 'All parts can be nested']];
  const done = pr.step >= 5, pct = Math.round(((pr.step + (done ? 0 : pr.frac)) / 5) * 100);
  return `<div class="modal"><div class="mhead"><div style="flex:1"><h2>Importing files</h2><p>Into ${esc(ph.name)}</p></div></div>
   <div class="mbody">
     <div><div class="ovr"><b>${pct}%</b><span class="cap" style="margin:0">${done ? 'All steps complete' : defs[pr.step][0]}</span><span class="cap">${done ? '5 of 5' : `Step ${pr.step + 1} of 5`}</span></div>
     <div class="bar ${done ? 'done' : ''}" style="margin-top:8px"><i style="width:${pct}%;transition:none"></i></div></div>
     <div style="display:flex;flex-direction:column;gap:8px">${defs.map((d, i) => {
       const st = i < pr.step ? 'done' : i === pr.step ? 'active' : 'pending', w = st === 'done' ? 100 : st === 'active' ? pr.frac * 100 : 0;
       return `<div class="steprow ${st}"><span class="nm">${d[0]}</span><span class="cap">${st === 'done' ? d[2] : st === 'active' ? d[1] : 'Not started'}</span><div class="bar ${st === 'done' ? 'done' : ''}"><i style="width:${w}%;transition:none"></i></div>${st === 'done' ? I.check : st === 'active' ? I.active : I.pending}</div>`;
     }).join('')}</div></div>
   <div class="mfoot"><button class="btn" data-a="cancelproc" ${done ? 'disabled' : ''}>Cancel</button><button class="btn pri" data-a="impdone" ${done ? '' : 'disabled'}>Done</button></div></div>`;
}
ACT.impdone = () => {
  const p = P(), pr = S.proc, imp = pr.pending;
  p.asms.push(imp.asm); p.parts.push(...imp.parts); p.importN++;
  p.bom.chips.add(imp.phase);
  const ph = phaseOf(p, imp.phase);
  S.proc = null; S.modal = null; S.upload = null; renderModal(); render();
  toast(`${pr.marks} new part marks (${pr.qty} parts) added to <b>${esc(ph.name)}</b>.`);
};

/* ---------- delete part / assembly ---------- */
ACT.delpart = el => {
  const p = P(), v = el.dataset.v, isAsm = p.asms.some(a => a.mark === v) && !p.parts.some(x => x.mark === v);
  S.del = { v, isAsm, marks: isAsm ? p.parts.filter(x => x.asm === v && !x.job).map(x => x.mark) : [v] };
  S.modal = 'delpart'; renderModal();
};
function delModal() {
  const d = S.del, n = d.marks.length;
  return `<div class="modal sm"><div class="mhead"><h2>Delete ${d.isAsm ? 'assembly ' : ''}${esc(d.v)}?</h2></div>
   <div class="mbody"><p style="margin:0">${d.isAsm ? `This removes the ${n} part mark${n === 1 ? '' : 's'} in this assembly from the BOM and from the project totals.` : 'This removes the part from the BOM and from the project totals.'}</p>
   <p style="margin:0">It isn't deleted from your model files, so you can re-import it later if you need it.</p></div>
   <div class="mfoot"><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="dodel">${d.isAsm ? 'Delete assembly' : 'Delete part'}</button></div></div>`;
}
ACT.dodel = () => {
  const p = P(), d = S.del;
  p.parts = p.parts.filter(x => !d.marks.includes(x.mark)); d.marks.forEach(m => p.bom.sel.delete(m));
  S.modal = null; renderModal(); render();
  toast(`<b>${esc(d.v)}</b> deleted. Re-import your model files if you need it back.`);
};
