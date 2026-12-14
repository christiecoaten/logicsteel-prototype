/* ---------- Model tab ---------- */
const hex = c => parseInt(c.slice(1), 16);
function modelPage(p) {
  const m = p.model, a = m.sel ? p.asms.find(x => x.mark === m.sel) : null;
  const fromPart = m.from ? p.parts.find(x => x.mark === m.from) : null, fromAsm = m.from && !fromPart ? p.asms.find(x => x.mark === m.from) : null;
  const from = fromPart || fromAsm;
  AFTER.push(mountModel);
  const phases = p.phases.filter(ph => ph.id && p.parts.some(x => x.phase === ph.id));
  return `${from ? `<div class="dhead"><button class="backbtn" data-a="modelback" aria-label="${m.backJob ? 'Back to nesting job' : 'Back to BOM'}">${I.back}</button><span class="vdiv"></span><h1>${from.mark}</h1><span class="cap dsub">${esc(from.name)}${fromPart ? ` · assembly ${from.asm}` : ' · assembly'} · ${esc(phaseOf(p, from.phase).name)}</span></div>` : ''}
   <div class="mtools">
     <div class="inwrap msearch">${I.search}<input class="input" id="msearch" placeholder="Search part or assembly mark" value="${esc(m.q)}" data-in="mq" aria-label="Search the model"></div>
     <select class="select" data-ch="mphase" aria-label="Phase">${[['all', 'All phases'], ...phases.map(ph => [ph.id, ph.name])].map(([v, l]) => `<option value="${v}" ${String(m.phase) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
     <span class="vdiv hide-s"></span><span class="cap">Colour by</span>
     <select class="select" data-ch="mcolor" aria-label="Colour by"><option value="phase" ${m.color === 'phase' ? 'selected' : ''}>Phase</option><option value="status" ${m.color === 'status' ? 'selected' : ''}>Nesting status</option></select>
     <span class="sp"></span><span class="pill ok">All parts can be nested</span>
   </div>
   <div class="viewer" id="viewer">
     <div class="mlabel" style="display:none">${m.sel || ''}</div>
     <div class="vtools"><button data-a="mfit" title="Fit to view" aria-label="Fit to view">${I.fit}</button><button data-a="mreset" title="Reset 3D view" aria-label="Reset 3D view">${I.cube}</button><button data-a="mzin" title="Zoom in" aria-label="Zoom in">${I.plus}</button><button data-a="mzout" title="Zoom out" aria-label="Zoom out">${I.minus}</button><button data-a="mshowall" title="Show everything" aria-label="Show everything">${I.eye}</button></div>
     ${m.iso && a ? `<div class="isobar">Showing ${a.mark} only<button data-a="miso">Show all</button></div>` : ''}
     <div class="legend">${m.color === 'phase' ? phases.map(ph => `<span><i style="background:${ph.color}"></i>${ph.id} ${esc(ph.name)}</span>`).join('') : `<span><i style="background:#1f8a4c"></i>Nested</span><span><i style="background:#9aa0a6"></i>Not nested yet</span>`}</div>
     <div class="hint">${matchMedia('(pointer:coarse)').matches ? 'Drag to rotate · two fingers to pan and zoom · tap a member' : 'Drag to rotate · right-drag to pan · scroll to zoom · click a member'}</div>
   </div>
   ${a ? asmDrawer(p, a) : ''}`;
}
function asmDrawer(p, a) {
  const m = p.model, ph = phaseOf(p, a.phase), ps = p.parts.filter(x => x.asm === a.mark);
  const inst = window.M3 ? M3.instances(a.mark) : [], idx = Math.max(0, inst.indexOf(m.idx));
  const unitW = ps.reduce((s, x) => s + x.w * x.perAsm, 0), main = ps[0];
  const nested = ps.filter(x => x.job), jobs = [...new Set(nested.map(x => x.job))];
  return `<aside class="drawer" aria-label="Assembly details"><div class="dt">${inst.length > 1 ? `<span>${idx + 1} of ${inst.length}</span><button class="iconbtn" data-a="minst" data-v="-1" aria-label="Previous">${I.chevU}</button><button class="iconbtn" data-a="minst" data-v="1" aria-label="Next">${I.chevD}</button>` : ''}<button class="iconbtn" data-a="mclose" aria-label="Close">${I.close}</button></div>
   <div class="db"><div class="overline">Assembly · Phase ${ph.id} · ${esc(a.grid)}</div><h2>${a.mark}</h2><div>${esc(a.name)}</div>
   <div style="display:flex;gap:8px"><button class="btn" data-a="asmbom" data-v="${a.mark}">Show in BOM</button><button class="btn" data-a="miso">${m.iso ? 'Show all' : 'Isolate in 3D'}</button></div>
   <div class="props"><div><span>Main profile</span><b>${main.profile}</b></div><div><span>Material</span><b>${main.grade}</b></div><div><span>Length</span><b>${nf(main.length)} mm</b></div><div><span>Weight</span><b>${nf(unitW, 0)} kg</b></div><div><span>In this project</span><b>× ${a.qty}</b></div>
   <div><span>Nesting</span><b>${nested.length === ps.length ? `<span class="pill ok">Nested · ${jobs.map(jn).join(', ')}</span>` : nested.length ? `<span class="pill info">${nested.length} of ${ps.length} part marks nested</span>` : '<span class="pill grey">Not nested yet</span>'}</b></div></div>
   <div class="sb" style="margin-top:6px">Parts in this assembly</div>
   <div class="plist">${ps.map(x => `<button data-a="partbom" data-v="${x.mark}" title="Show ${x.mark} in the BOM"><b>${x.mark}</b><span>${x.profile} · ${esc(x.name.toLowerCase())}</span>×${x.perAsm}</button>`).join('')}</div>
   <p class="cap" style="margin:0">Click a part to find it in the BOM.</p></div></aside>`;
}
function mountModel() {
  const p = P(), el = $('#viewer'); if (!el) return;
  const go3 = () => {
    const m = p.model;
    M3.mount(el, {
      sel: m.sel, iso: m.iso, focusOnMount: m.focusNext, focusIdx: m.idx,
      colorOf: asm => { const a = p.asms.find(x => x.mark === asm); if (m.color === 'status') { const ps = p.parts.filter(x => x.asm === asm); return ps.every(x => x.job) ? 0x1f8a4c : ps.some(x => x.job) ? 0x7fbf98 : 0x9aa0a6; } return hex(phaseOf(p, a.phase).color); },
      visible: asm => m.phase === 'all' || p.asms.find(x => x.mark === asm).phase === +m.phase,
      onSelect: (asm, i) => { m.sel = asm; m.idx = i; if (!asm) m.iso = false; m.focusNext = false; renderKeepModel(); },
    });
    m.focusNext = false;
  };
  window.M3 ? go3() : window.addEventListener('m3ready', go3, { once: true });
}
const renderKeepModel = () => { const y = scrollY; render(); scrollTo(0, y); };
INP.mq = el => { P().model.q = el.value; };
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.id !== 'msearch') return;
  const p = P(), q = e.target.value.trim().toUpperCase(); if (!q) return;
  const part = p.parts.find(x => x.mark.toUpperCase() === q) || p.parts.find(x => x.mark.toUpperCase().includes(q));
  const asm = p.asms.find(a => a.mark.toUpperCase() === q) || (part && p.asms.find(a => a.mark === part.asm)) || p.asms.find(a => a.mark.toUpperCase().includes(q) || a.parts.some(x => x[2].toUpperCase().includes(q)));
  if (!asm) { toast(`Nothing matches “${esc(e.target.value)}”.`); return; }
  Object.assign(p.model, { sel: asm.mark, idx: null, phase: 'all', focusNext: true }); render();
});
INP.mphase = el => { const m = P().model; m.phase = el.value; render(); };
INP.mcolor = el => { P().model.color = el.value; render(); };
ACT.mfit = () => M3.fit();
ACT.mreset = () => M3.reset();
ACT.mzin = () => M3.zoom(.7);
ACT.mzout = () => M3.zoom(1.4);
ACT.mshowall = () => { const m = P().model; m.iso = false; m.phase = 'all'; render(); M3.fit(); };
ACT.miso = () => { const m = P().model; m.iso = !m.iso; render(); if (m.iso) M3.focus(m.sel, null, true); else M3.fit(); };
ACT.mclose = () => { const m = P().model; m.sel = null; m.iso = false; render(); };
ACT.minst = el => { const m = P().model, inst = M3.instances(m.sel); let i = inst.indexOf(m.idx); i = (i + +el.dataset.v + inst.length) % inst.length; m.idx = inst[i]; render(); M3.focus(m.sel, m.idx, true); };
ACT.asmbom = el => { const p = P(); showInBom(p.parts.filter(x => x.asm === el.dataset.v).map(x => x.mark), el.dataset.v); };
ACT.viewmodel = el => {
  const p = P(), v = el.dataset.v, part = p.parts.find(x => x.mark === v), asm = part ? part.asm : v;
  const backJob = el.dataset.back || null; S.jpart = null;
  go(() => { p.model.backJob = backJob; p.tab = 'model'; Object.assign(p.model, { sel: asm, idx: null, iso: false, phase: 'all', focusNext: true, from: v, back: p.tab }); });
};
ACT.modelback = () => { const p = P(); const mark = p.model.from; p.model.from = null; if (p.model.backJob) { const id = p.model.backJob; p.model.backJob = null; go(() => { p.tab = 'job'; p.job = id; }); return; } const isPart = p.parts.some(x => x.mark === mark); showInBom(isPart ? [mark] : p.parts.filter(x => x.asm === mark).map(x => x.mark), isPart ? null : mark); };
