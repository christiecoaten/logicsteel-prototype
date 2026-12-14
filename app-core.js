/* ---------- core: state, helpers, shell, onboarding, projects, overview ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n, d = 0) => Number(n).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const fdate = iso => iso ? iso.split('-').reverse().join('/') : '';
const I = D.ICON;
const S = { user: '', screen: 'name', projects: [], cur: null, collapsed: null, navOpen: false, menu: null, modal: null, upload: null, proc: null, toastT: 0 };
const ACT = {}, INP = {}, AFTER = [];
const P = () => S.projects.find(p => p.id === S.cur);
const phaseOf = (p, id) => p.phases.find(x => x.id === id);
const sq = ph => `<span class="phsq" style="background:${ph.color}">${ph.id || '–'}</span>`;
const jn = id => { const j = P()?.jobs.find(x => x.id === id); return esc(j ? (j.name || j.id) : id); };
const card = (inner, cls = '') => `<div class="card ${cls}"><div class="in">${inner}</div></div>`;

function toast(msg) {
  let t = $('#toast'); if (t) t.remove();
  t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.innerHTML = msg; document.body.appendChild(t);
  clearTimeout(S.toastT); S.toastT = setTimeout(() => t.remove(), 3200);
}
const notDesigned = what => toast(`${esc(what)} hasn't been designed yet – it's not part of this test.`);

/* ---------- project model ---------- */
const COLS = [
  { k: 'asm', l: 'Assembly' }, { k: 'name', l: 'Name' }, { k: 'profile', l: 'Profile' }, { k: 'grade', l: 'Material' },
  { k: 'line', l: 'Production line' }, { k: 'length', l: 'Length (mm)', n: 1 }, { k: 'qty', l: 'Qty', n: 1 },
  { k: 'w', l: 'Weight (kg)', n: 1 }, { k: 'total', l: 'Total (kg)', n: 1 }, { k: 'job', l: 'Nesting job' }];
const defFilters = () => ({ q: '', types: [], grades: [], min: '', max: '', mach: [], issues: false });
function newProject(name, files) {
  const phases = D.PHASES.map(p => ({ ...p }));
  return {
    id: 'p' + Date.now(), name, files, pinned: false, opened: Date.now(), parts: D.buildParts(), asms: D.ASMS.slice(), importN: 0, partN: 9100, phases, jobs: [],
    tab: 'overview', showDone: false, nextJob: 1, setup: null, job: null,
    bom: { view: 'not', asm: false, chips: new Set(phases.map(p => p.id)), sel: new Set(), pages: {}, exp: new Set(), f: defFilters(), cols: new Set(COLS.map(c => c.k)), panel: false, draft: null, flash: null },
    model: { sel: null, iso: false, phase: 'all', color: 'phase', from: null, q: '' },
  };
}
const totals = p => {
  const parts = p.parts.reduce((s, x) => s + x.qty, 0), nested = p.parts.filter(x => x.job).reduce((s, x) => s + x.qty, 0);
  return { parts, nested, t: p.parts.reduce((s, x) => s + x.total, 0) / 1000, asms: p.asms.reduce((s, a) => s + a.qty, 0), marks: p.parts.length };
};
const phaseStats = (p, id) => {
  const ps = p.parts.filter(x => x.phase === id); const n = ps.reduce((s, x) => s + x.qty, 0); const nn = ps.filter(x => x.job).reduce((s, x) => s + x.qty, 0);
  return { n, nn, pct: n ? Math.round(nn / n * 100) : 0 };
};
const status = pct => pct >= 100 ? ['ok', 'Complete'] : pct > 0 ? ['info', 'In progress'] : ['grey', 'Not started'];

/* ---------- render ---------- */
function render() {
  const app = $('#app');
  const scrollY = window.scrollY;
  if (S.screen === 'name') app.innerHTML = nameScreen();
  else if (S.screen === 'loggedout') app.innerHTML = loggedOutScreen();
  else app.innerHTML = shell();
  renderModal();
  AFTER.splice(0).forEach(f => f());
  window.scrollTo(0, scrollY);
}
function go(fn) { fn(); render(); window.scrollTo(0, 0); }

function shell() {
  const p = P();
  let main = '', crumbs = '';
  if (S.screen === 'welcome') main = welcome();
  else if (S.screen === 'projects') { main = projectsPage(); crumbs = '<b>Projects</b>'; }
  else if (S.screen === 'settings') { main = settingsPage(); crumbs = '<b>Settings</b>'; }
  else if (S.screen === 'project' && p) {
    const sub = p.tab === 'job' && p.job ? jn(p.job) : p.tab === 'setup' ? 'Set up nesting' : p.tab === 'model' && p.model.from ? p.model.from : '';
    crumbs = `<a href="#" data-a="projects">Projects</a>${I.chevR}${sub ? `<a href="#" data-a="tab" data-v="${p.tab === 'job' ? 'jobs' : p.tab === 'setup' ? 'bom' : 'model'}">${esc(p.name)}</a>${I.chevR}<b>${esc(sub)}</b>` : `<b>${esc(p.name)}</b>`}`;
    main = projectPage(p);
  }
  return `<div class="shell ${navCollapsed() ? 'collapsed' : ''} ${S.navOpen ? 'navopen' : ''}">
    ${side()}
    <div class="navscrim" data-a="navclose"></div>
    <div class="mainwrap">
      <div class="topbar"><button class="iconbtn menubtn" data-a="navopen" aria-label="Open menu" aria-expanded="${!!S.navOpen}"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 5h14M3 10h14M3 15h14"/></svg></button><div class="crumbs">${crumbs}</div>
        ${bellBtn()}
        <button class="avatar" data-a="usermenu" aria-label="Account"><i>${esc((S.user.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase())}</i>${I.chevD}</button>
      </div>
      ${main}
    </div>
  </div>`;
}
/* responsive nav: wide = user's choice, tablet = rail by default, phone = slide-out menu */
const BP = { phone: 768, rail: 1200 };
const isPhone = () => innerWidth < BP.phone;
const navCollapsed = () => isPhone() ? false : (S.collapsed ?? innerWidth < BP.rail);
function closeNav() { if (S.navOpen) S.navOpen = false; if (!isPhone() && innerWidth < BP.rail && S.collapsed === false) S.collapsed = null; }
ACT.navopen = () => { S.navOpen = true; render(); };
ACT.navclose = () => { S.navOpen = false; if (!isPhone() && innerWidth < BP.rail) S.collapsed = null; render(); };
let _bp = null;
addEventListener('resize', () => { const b = isPhone() ? 'p' : innerWidth < BP.rail ? 't' : 'd'; if (_bp && b !== _bp && S.screen !== 'name') { S.navOpen = false; if (b !== 'd' && S.collapsed === false) S.collapsed = null; render(); } _bp = b; });
function side() {
  const pinned = S.projects.filter(x => x.pinned), recent = S.projects.filter(x => !x.pinned).sort((a, b) => b.opened - a.opened).slice(0, 5);
  const link = x => `<div class="plink ${S.screen === 'project' && S.cur === x.id ? 'on' : ''}" data-a="open" data-v="${x.id}" title="${esc(x.name)}"><span>${esc(x.name)}</span>
     <button class="pinbtn ${x.pinned ? 'pinned' : ''}" data-a="pin" data-v="${x.id}" title="${x.pinned ? 'Unpin project' : 'Pin project'}" aria-label="${x.pinned ? 'Unpin' : 'Pin'} ${esc(x.name)}">${x.pinned ? I.pinF : I.pin}</button></div>`;
  return `<nav class="side">
    <a href="#" class="logo" data-a="projects" aria-label="LogicSteel – go to projects" title="Go to projects">${navCollapsed() ? '<svg width="23" height="40" viewBox="0 0 23 40"><path d="M1.7 20.9 16 30.9v-9.4l-9.1-6 9.1-6V0L1.7 10A4 4 0 0 0 0 13.3v4.3c0 1.3.6 2.5 1.7 3.3Z" fill="#5D5F62"/><path d="M21.1 19.1 6.8 9.1v9.4l9.2 6-9.2 6V40l14.3-10a4 4 0 0 0 1.7-3.3v-4.3c0-1.3-.6-2.5-1.7-3.3Z" fill="#B1051D"/></svg>' : I.logo}</a>
    <button class="navitem ${S.screen === 'settings' ? '' : 'on'}" data-a="projects">${I.file}<span>Projects</span></button>
    <div class="shortcuts">
      ${pinned.length ? `<h6>Pinned</h6>${pinned.map(link).join('')}` : ''}
      ${recent.length ? `<h6>Recent</h6>${recent.map(link).join('')}` : ''}
    </div>
    <button class="collapse-btn" data-a="collapse" aria-label="${navCollapsed() ? 'Expand' : 'Collapse'} navigation">${I.collapse}</button>
    <button class="iconbtn navx" data-a="navclose" aria-label="Close menu">${I.close}</button>
  </nav>`;
}

/* ---------- name screen ---------- */
function nameScreen() {
  return `<div class="namepage"><form class="namecard" data-f="name">
    <div class="testnote"><b>For this test only</b></div>
    <div>${I.logo}</div>
    <h1>Let's get started</h1>
    <p>What should we call you?</p>
    <div class="field"><label for="uname">Your first name</label><input id="uname" class="input" autocomplete="given-name" placeholder="e.g. Sam" value="${esc(S.user)}" data-in="uname"></div>
    <button class="btn pri full" id="namego" ${S.user.trim() ? '' : 'disabled'}>Continue</button>
  </form></div>`;
}
INP.uname = el => { S.user = el.value; $('#namego').disabled = !el.value.trim(); };
function submitName() { if (!S.user.trim()) return; S.user = S.user.trim(); go(() => S.screen = 'welcome'); setTimeout(() => $('#pname')?.focus(), 50); }

/* ---------- welcome + upload ---------- */
function uploadBlock(prefix, label = 'Upload files') {
  const u = S.upload;
  const files = u && u.files.length ? `<div class="files">${u.files.map((f, i) => `<div class="file"><div class="fi">${f.ext}</div><div class="meta"><div style="display:flex;gap:8px"><span class="sb" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name)}</span><span class="cap" id="${prefix}fs${i}">${f.prog >= 100 ? f.size + ' MB' : Math.round(f.prog) + '%'}</span></div><div class="bar ${f.prog >= 100 ? 'done' : ''}"><i id="${prefix}fb${i}" style="width:${f.prog}%"></i></div></div><button class="iconbtn" data-a="rmfile" data-v="${i}" aria-label="Remove file">${I.close}</button></div>`).join('')}</div>` : '';
  return `<div class="field"><label>${label}</label>
    ${files || `<button type="button" class="drop" data-a="pick">${I.upload}<span>Click to choose files, or drop them here</span><span class="cap">File types accepted: IFC, Step, DSTV+ or NC</span></button>`}
  </div>`;
}
function welcome() {
  return `<div class="welcome">
    <div class="ill">${ILL.welcome}</div>
    <form class="wform" data-f="create">
      <h1>Welcome <em>${esc(S.user)}</em></h1>
      <div class="lead">Create your first project to get started</div>
      <div class="field"><label for="pname">Project name</label><input id="pname" class="input" placeholder="e.g. Hall B – DC Zwolle" value="${esc(S.upload?.name || '')}" data-in="pname"></div>
      <div id="upl">${uploadBlock('w')}</div>
      <button class="btn pri full" id="createbtn" ${canCreate() ? '' : 'disabled'}>Create project</button>
    </form>
  </div>`;
}
const canCreate = () => S.upload && S.upload.name?.trim() && S.upload.files.length && S.upload.files.every(f => f.prog >= 100);
INP.pname = el => { S.upload = S.upload || { files: [] }; S.upload.name = el.value; const b = $('#createbtn'); if (b) b.disabled = !canCreate(); };
function fakeFiles() {
  S.upload = S.upload || { files: [] };
  const base = (S.upload.name || 'Project').trim().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'Project';
  S.upload.files = [
    { name: `${base}_structural-model.ifc`, ext: 'IFC', size: '84.2', prog: 0 },
    { name: `${base}_NC-files_DSTV.zip`, ext: 'NC', size: '12.4', prog: 0 }];
  rerenderUpload();
  const t0 = performance.now();
  const tick = () => {
    const el = performance.now() - t0; let all = true;
    S.upload.files.forEach((f, i) => {
      f.prog = Math.min(100, el / (i ? 1100 : 1700) * 100); if (f.prog < 100) all = false;
      const b = $(`[id$="fb${i}"]`), s = $(`[id$="fs${i}"]`);
      if (b) { b.style.width = f.prog + '%'; b.parentElement.classList.toggle('done', f.prog >= 100); }
      if (s) s.textContent = f.prog >= 100 ? f.size + ' MB' : Math.round(f.prog) + '%';
    });
    const btn = $('#createbtn'); if (btn) btn.disabled = !canCreate(); updAddPh();
    if (!all) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function rerenderUpload() { const w = $('#upl'); if (w) w.innerHTML = uploadBlock(S.modal ? 'm' : 'w', w.dataset.label || undefined); updAddPh(); const b = $('#createbtn'); if (b) b.disabled = !canCreate(); }
ACT.pick = () => fakeFiles();
ACT.rmfile = (el) => { S.upload.files.splice(+el.dataset.v, 1); rerenderUpload(); };

function startCreate() {
  if (!canCreate()) return;
  const name = S.upload.name.trim();
  const proj = newProject(name, S.upload.files.map(f => ({ ...f })));
  const t = totals(proj);
  S.proc = { proj, step: 0, frac: 0, totals: t };
  S.modal = 'proc';
  render();
  resumeProc();
}
function procModal() {
  const pr = S.proc, t = pr.totals;
  if (pr.kind === 'import') return importProcModal(pr);
  const defs = [
    ['Upload complete', '96.6 MB · 2 files', '96.6 MB · 2 files'],
    ['Reading the model', `${nf(Math.round(t.parts * Math.min(1, pr.frac)))} parts`, `${nf(t.parts)} parts · ${t.asms} assemblies`],
    ['Reading phases', 'Looking for phases…', '4 phases found'],
    ['Allocating parts to production lines', `${nf(Math.round(t.parts * pr.frac))} / ${nf(t.parts)}`, 'Bars on Line 1 · plates on Line 2'],
    ['Checking producibility', `${nf(Math.round(t.parts * pr.frac))} / ${nf(t.parts)}`, 'All parts can be nested']];
  const done = pr.step >= 5, pct = Math.round(((pr.step + (done ? 0 : pr.frac)) / 5) * 100);
  return `<div class="modal"><div class="mhead"><h2>Creating your project</h2></div>
   <div class="mbody">
     <div><div class="ovr"><b>${pct}%</b><span class="cap" style="margin:0">${done ? 'All steps complete' : defs[pr.step][0]}</span><span class="cap">${done ? '5 of 5' : `Step ${pr.step + 1} of 5`}</span></div>
     <div class="bar ${done ? 'done' : ''}" style="margin-top:8px"><i style="width:${pct}%;transition:none"></i></div></div>
     <div style="display:flex;flex-direction:column;gap:8px">${defs.map((d, i) => {
       const st = i < pr.step ? 'done' : i === pr.step ? 'active' : 'pending';
       const w = st === 'done' ? 100 : st === 'active' ? pr.frac * 100 : 0;
       return `<div class="steprow ${st}"><span class="nm">${d[0]}</span><span class="cap">${st === 'done' ? d[2] : st === 'active' ? d[1] : 'Not started'}</span><div class="bar ${st === 'done' ? 'done' : ''}"><i style="width:${w}%;transition:none"></i></div>${st === 'done' ? I.check : st === 'active' ? I.active : I.pending}</div>`;
     }).join('')}</div>
   </div>
   <div class="mfoot"><button class="btn" data-a="cancelproc">Cancel</button><button class="btn pri" data-a="gotoproj" ${done ? '' : 'disabled'}>Go to project</button></div></div>`;
}
ACT.cancelproc = () => { S.modal = 'cancelproc'; renderModal(); };
ACT.keepgoing = () => { S.modal = 'proc'; renderModal(); resumeProc(); };
function resumeProc() {
  const pr = S.proc; const steps = [1300, 1600, 1100, 1900, 1500];
  const startEl = steps.slice(0, pr.step).reduce((a, b) => a + b, 0) + pr.frac * (steps[pr.step] || 0);
  const t0 = performance.now() - startEl;
  const tick = () => {
    if (S.modal !== 'proc' || S.proc !== pr) return;
    let el = performance.now() - t0, i = 0; while (i < 5 && el > steps[i]) { el -= steps[i]; i++; }
    pr.step = i; pr.frac = i < 5 ? el / steps[i] : 1; renderModal(); if (i < 5) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
ACT.cancelproject = () => { if (S.proc?.kind === 'import') { S.proc = null; S.modal = null; S.upload = null; renderModal(); render(); toast('Import cancelled. Nothing was added.'); return; } S.proc = null; S.modal = null; S.upload = null; render(); toast('Project not created. Your upload was discarded.'); };
ACT.gotoproj = () => {
  const p = S.proc.proj; S.projects.push(p); S.cur = p.id; p.opened = Date.now(); S.proc = null; S.modal = null; S.upload = null;
  go(() => { S.screen = 'project'; p.tab = 'overview'; });
  toast(`<b>${esc(p.name)}</b> is ready. You'll find it under Recent in the menu.`);
};

/* ---------- projects page ---------- */
function frameThumb() {
  return `<svg width="220" height="110" viewBox="0 0 220 110" fill="none" stroke-linecap="round">
   <path d="M20 95 110 60 200 95 110 110Z" fill="#e3e7eb"/>
   ${[0, 1, 2, 3, 4].map(i => { const x = 40 + i * 30, y = 82 - i * 9; return `<path d="M${x} ${y}V${y - 38}L${x + 30} ${y - 52}M${x + 60} ${y + 2}V${y - 36}L${x + 30} ${y - 52}" stroke="${['#00549B', '#00549B', '#0070CE', '#0070CE', '#35A3FF'][i]}" stroke-width="2"/>`; }).join('')}
   <path d="M70 30 190 -6" stroke="#0070CE" stroke-width="1" opacity=".5"/></svg>`;
}
function projectsPage() {
  const q = (S.pq || '').toLowerCase();
  const list = S.projects.filter(x => x.name.toLowerCase().includes(q));
  return `<div class="phead"><div class="in"><div class="ptitle">Projects</div><span class="count">${S.projects.length}</span><span style="flex:1"></span><button class="btn pri" data-a="newproj" aria-label="New project">${I.plus}<span class="hide-xs">New project</span></button></div></div>
   <div class="content">
    <div class="searchrow">
      <div class="inwrap">${I.search}<input class="input" placeholder="Search projects, clients or files" value="${esc(S.pq || '')}" data-in="pq"></div>
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="chk" data-a="archived">Show archived projects</label>
    </div>
    ${list.length ? `<div class="grid3">${list.map(x => {
      const t = totals(x), pct = Math.round(t.nested / t.parts * 100);
      return card(`<div class="thumb">${frameThumb()}</div>
        <div style="display:flex;align-items:center;gap:8px"><h3 style="margin:0;font-size:18px;flex:1">${esc(x.name)}</h3>
        <button class="iconbtn" data-a="pin" data-v="${x.id}" title="${x.pinned ? 'Unpin' : 'Pin'}">${x.pinned ? I.pinF : I.pin}</button></div>
        <div class="stats"><div class="stat"><div><span class="cap">Parts</span><b>${nf(t.parts)}</b></div></div><div class="stat"><div><span class="cap">Nested</span><b>${pct}%</b></div></div>
        <div class="stat"><div><span class="cap">Phases</span><b>4</b></div></div><div class="stat"><div><span class="cap">Deadline</span><b>${fdate(deadline(x))}</b></div></div></div>
        <button class="btn full" data-a="open" data-v="${x.id}">View project</button>`, 'projcard');
    }).join('')}</div>` : `<div class="box empty"><div class="eic">${I.search}</div><h3>No projects match "${esc(S.pq)}"</h3><p>Try a different name.</p></div>`}
  </div>`;
}
INP.pq = el => { S.pq = el.value; const pos = el.selectionStart; render(); const n = $('[data-in="pq"]'); n.focus(); n.setSelectionRange(pos, pos); };
ACT.archived = () => toast('There are no archived projects yet.');
ACT.newproj = () => { S.upload = { files: [], name: '' }; S.modal = 'newproj'; renderModal(); setTimeout(() => $('#npname')?.focus(), 30); };
function newProjModal() {
  return `<form class="modal" data-f="create"><div class="mhead"><h2>New project</h2><button type="button" class="iconbtn" data-a="close">${I.close}</button></div>
   <div class="mbody"><div class="field"><label for="npname">Project name</label><input id="npname" class="input" placeholder="e.g. Warehouse extension" value="${esc(S.upload?.name || '')}" data-in="pname"></div>
   <div id="upl">${uploadBlock('m')}</div></div>
   <div class="mfoot"><button type="button" class="btn" data-a="close">Cancel</button><button class="btn pri" id="createbtn" ${canCreate() ? '' : 'disabled'}>Create project</button></div></form>`;
}

/* ---------- project page frame ---------- */
function projectPage(p) {
  const tabs = [['overview', 'Overview'], ['bom', 'BOM'], ['jobs', 'Nesting jobs'], ['model', 'Model']];
  const activeTab = p.tab === 'setup' ? 'bom' : p.tab === 'job' ? 'jobs' : p.tab;
  let body = '';
  if (p.tab === 'overview') body = overview(p);
  else if (p.tab === 'bom') body = bomPage(p);
  else if (p.tab === 'jobs') body = jobsPage(p);
  else if (p.tab === 'job') body = jobDetail(p);
  else if (p.tab === 'model') body = modelPage(p);
  else if (p.tab === 'setup') body = setupPage(p);
  return `<div class="phead"><div class="in"><div class="ptitle">${esc(p.name)}</div><span style="flex:1"></span><button class="btn ter" style="color:var(--t1)" data-a="projsettings" aria-label="Project settings">${I.gearS}<span class="hide-s">Project settings</span></button></div></div>
   <div class="content"><div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${activeTab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${l}</button>`).join('')}</div>${body}</div>`;
}

/* ---------- project settings ---------- */
const deadline = p => p.deadline || p.phases.filter(x => x.due).map(x => x.due).sort().pop();
ACT.projsettings = () => { const p = P(); S.ps = { name: p.name, deadline: deadline(p) || '' }; S.modal = 'projset'; renderModal(); setTimeout(() => $('#psname')?.focus(), 30); };
function psLate() { const p = P(); return S.ps.deadline ? p.phases.filter(ph => ph.id && ph.due && ph.due > S.ps.deadline) : []; }
function psWarn() {
  const late = psLate(); if (!late.length) return '';
  const names = late.map(ph => esc(ph.name)); const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0];
  return `<div class="note warnnote">${I.warn}<span><b>${late.length > 1 ? `${late.length} phases are` : '1 phase is'} due after this deadline.</b> ${list} ${late.length > 1 ? 'are' : 'is'} due later. You can still save, and change phase due dates on the Overview.</span></div>`;
}
function psChanged() { const p = P(); return S.ps.name.trim() !== p.name || S.ps.deadline !== (deadline(p) || ''); }
function updPs() { const b = $('#pssave'); if (b) b.disabled = !S.ps.name.trim() || !S.ps.deadline || !psChanged(); const w = $('#pswarn'); if (w) w.innerHTML = psWarn(); const e = $('#psnameerr'); if (e) e.hidden = !!S.ps.name.trim(); }
function projSetModal() {
  return `<form class="modal" data-f="projset"><div class="mhead"><h2>Project settings</h2><button type="button" class="iconbtn" data-a="close" aria-label="Close">${I.close}</button></div>
   <div class="mbody"><div class="field"><label for="psname">Project name</label><input id="psname" class="input" value="${esc(S.ps.name)}" data-in="psname" autocomplete="off"><span class="cap err" id="psnameerr" hidden>Enter a project name.</span></div>
   <div class="field"><label for="psdate">Deadline</label><div class="datef" data-a="openpicker"><input id="psdate" type="date" class="input" value="${S.ps.deadline}" data-in="psdate">${I.cal}</div><span class="cap">When the whole project needs to be finished. Phases keep their own due dates.</span></div>
   <div id="pswarn">${psWarn()}</div></div>
   <div class="mfoot"><button type="button" class="btn" data-a="close">Cancel</button><button class="btn pri" id="pssave" disabled>Save changes</button></div></form>`;
}
INP.psname = el => { S.ps.name = el.value; updPs(); };
INP.psdate = el => { S.ps.deadline = el.value; updPs(); };
function saveProjSet() {
  const p = P(); if (!S.ps.name.trim() || !S.ps.deadline || !psChanged()) return;
  const renamed = S.ps.name.trim() !== p.name, redated = S.ps.deadline !== (deadline(p) || '');
  p.name = S.ps.name.trim(); p.deadline = S.ps.deadline; S.modal = null; S.ps = null; $('#modal').innerHTML = '';
  render(); toast(renamed && redated ? `Project settings saved` : renamed ? `Project renamed to <b>${esc(p.name)}</b>` : `Deadline changed to <b>${fdate(p.deadline)}</b>`);
}

/* ---------- overview ---------- */
function overview(p) {
  const t = totals(p);
  const last = deadline(p);
  const kp = (ic, l, v) => card(`<div class="ic">${ic}</div><div><span class="cap">${l}</span><b>${v}</b></div>`, 'kpi');
  const shown = p.phases.filter(ph => { const st = phaseStats(p, ph.id); return st.n > 0 || ph.added; }).filter(ph => p.showDone || phaseStats(p, ph.id).pct < 100 || !phaseStats(p, ph.id).n);
  return `<div class="kpis">${kp(I.cal, 'Deadline', fdate(last))}${kp(I.weight, 'Tonnage', nf(t.t, 1) + ' t')}${kp(I.nested, 'Parts nested', nf(t.nested))}${kp(I.parts, 'Parts', nf(t.parts))}</div>
   <div class="sechead"><h2>Phases</h2><span class="count">${p.phases.filter(x => x.id).length}</span><span class="sp"></span>
     ${p.phases.some(ph => { const st = phaseStats(p, ph.id); return st.n && st.pct >= 100; }) ? `<label style="display:flex;align-items:center;gap:8px"><input type="checkbox" class="toggle" data-a="showdone" ${p.showDone ? 'checked' : ''}>Show completed phases</label>` : ''}
     <button class="btn" data-a="importfiles" data-v="auto">${I.uploadS}Import files</button><button class="btn" data-a="addphase">${I.plus}Add phase</button></div>
   <div class="grid3">${(() => { const next = p.phases.find(x => { const st = phaseStats(p, x.id); return st.n && st.pct < 100; }); return shown.map(ph => {
     const st = phaseStats(p, ph.id), [cls, lab] = status(st.pct), isNext = next && next.id === ph.id;
     return card(`<div style="display:flex;align-items:center;gap:8px"><h3>${sq(ph)}${esc(ph.name)}</h3>${ph.id ? `<span class="pill ${cls}">${lab}</span>` : ''}</div>
       <div class="field"><label class="cap" style="font-weight:400">Due date</label>${ph.id ? `<div class="datef" data-a="openpicker"><input type="date" class="input" value="${ph.due}" data-ch="due" data-v="${ph.id}" aria-label="Due date for ${esc(ph.name)}">${I.cal}</div>` : `<input class="input" value="No due date" disabled aria-label="No due date">`}</div>
       <div class="stats"><div class="stat">${I.parts}<div><span class="cap">Parts</span><b>${nf(st.n)}</b></div></div><div class="stat">${I.nested}<div><span class="cap">Parts nested</span><b>${nf(st.nn)}</b></div></div></div>
       <div class="nestline"><div class="row"><span>Nesting</span><b>${st.pct}%</b></div><div class="bar ${st.pct >= 100 ? 'done' : ''}"><i style="width:${st.pct}%"></i></div></div>
       <div style="display:flex;gap:8px"><button class="btn" data-a="importfiles" data-v="${ph.id}" title="Import files into ${esc(ph.name)}">${I.uploadS}Import</button><button class="btn ${isNext ? 'pri' : ''}" style="flex:1" data-a="viewphase" data-v="${ph.id}" ${st.n ? '' : 'disabled'}>${ph.id ? 'View phase' : 'View parts'}</button></div>`, 'phasecard');
   }).join(''); })()}</div>`;
}
INP.due = el => { const ph = phaseOf(P(), +el.dataset.v); if (el.value === ph.due) return; S.dueCh = { id: ph.id, from: ph.due, to: el.value }; S.modal = 'duechange'; renderModal(); };
function dueModal() {
  const d = S.dueCh, ph = phaseOf(P(), d.id);
  return `<div class="modal sm"><div class="mhead"><h2>Change due date?</h2></div>
   <div class="mbody"><p style="margin:0">${d.to ? `<b>${esc(ph.name)}</b> will be due on <b>${fdate(d.to)}</b> instead of ${d.from ? fdate(d.from) : 'having no due date'}.` : `<b>${esc(ph.name)}</b> will no longer have a due date.`}</p>
   <p class="cap" style="margin:0">Delivery warnings for material orders in this phase will use the new date.</p></div>
   <div class="mfoot"><button class="btn" data-a="duecancel">Cancel</button><button class="btn pri" data-a="dueok">Change due date</button></div></div>`;
}
ACT.duecancel = () => { S.modal = null; S.dueCh = null; renderModal(); render(); };
ACT.dueok = () => { const d = S.dueCh, ph = phaseOf(P(), d.id); ph.due = d.to; S.modal = null; S.dueCh = null; renderModal(); render(); toast(`Due date for <b>${esc(ph.name)}</b> changed to ${d.to ? fdate(d.to) : 'none'}.`); };
ACT.showdone = el => { P().showDone = el.checked; render(); };
ACT.viewphase = el => { const p = P(); go(() => { p.tab = 'bom'; p.bom.chips = new Set([+el.dataset.v]); p.bom.view = 'not'; }); };
ACT.addphase = () => { S.modal = 'addphase'; S.np = { name: '', due: '' }; S.upload = { files: [], name: P().name }; renderModal(); setTimeout(() => $('#phname')?.focus(), 30); };
function addPhaseModal() {
  return `<form class="modal" data-f="addphase"><div class="mhead"><h2>Add phase</h2><button type="button" class="iconbtn" data-a="close">${I.close}</button></div>
   <div class="mbody"><div class="field"><label for="phname">Phase name</label><input id="phname" class="input" placeholder="e.g. Canopy" data-in="npn"></div>
   <div class="field"><label>Due date</label><div class="datef" data-a="openpicker"><input type="date" class="input" data-in="npd" aria-label="Due date">${I.cal}</div></div>
   <div id="upl" data-label="Import files (optional)">${uploadBlock('m', 'Import files (optional)')}</div>
   <p class="cap" style="margin:0">Parts in the files you import will be added to this phase.</p></div>
   <div class="mfoot"><button type="button" class="btn" data-a="close">Cancel</button><button class="btn pri" id="addph" disabled>Add phase</button></div></form>`;
}
INP.npn = el => { S.np.name = el.value; updAddPh(); };
function updAddPh() { const b = $('#addph'); if (b && S.np) b.disabled = !S.np.name.trim() || !!(S.upload && S.upload.files.some(f => f.prog < 100)); }
INP.npd = el => { S.np.due = el.value; };
const COLORS = ['#7b61ff', '#00a3a3', '#c2185b', '#6d4c41'];
function addPhase() {
  const p = P(); if (!S.np.name.trim()) return;
  const id = Math.max(...p.phases.map(x => x.id)) + 1;
  p.phases.splice(p.phases.length - 1, 0, { id, name: S.np.name.trim(), color: COLORS[(id - 5) % 4], due: S.np.due, added: true });
  p.bom.chips.add(id);
  if (S.upload && S.upload.files.length) { startImport(id); return; }
  S.modal = null; S.upload = null; render(); toast(`Phase <b>${esc(S.np.name.trim())}</b> added.`);
}

/* ---------- modal & menus ---------- */
function renderModal() {
  let m = $('#modal'); if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
  const map = { proc: procModal, newproj: newProjModal, projset: projSetModal, addphase: addPhaseModal, nestprog: () => nestModal(), cancelsetup: cancelSetupModal, rejectjob: rejectModal, celebrate: celebrateModal, import: importModal, delpart: delModal, duechange: dueModal, splitjobs: splitJobsModal };
  if (S.modal === 'cancelproc') {
    const imp = S.proc?.kind === 'import';
    m.innerHTML = `<div class="scrim">${procModal()}</div><div class="scrim second"><div class="modal sm"><div class="mhead"><h2>${imp ? 'Cancel this import?' : 'Cancel creating this project?'}</h2></div>
      <div class="mbody"><p style="margin:0">${imp ? 'Nothing will be added to the project. You can import the files again at any time.' : "The upload and anything processed so far will be lost. You'll need to upload the files again."}</p></div>
      <div class="mfoot"><button class="btn" data-a="keepgoing">Keep going</button><button class="btn pri" data-a="cancelproject">${imp ? 'Cancel import' : 'Cancel project'}</button></div></div></div>`;
    return;
  }
  const keep = S.modal === 'newproj' && $('#npname') && m.firstElementChild;
  if (keep && S.modal === 'newproj') return; // avoid wiping typed input; upload area updates itself
  const cur = m.firstElementChild;
  if (S.modal && map[S.modal] && cur && cur.dataset.m === S.modal) { cur.classList.add('static'); cur.innerHTML = map[S.modal](); return; }
  m.innerHTML = S.modal && map[S.modal] ? `<div class="scrim" data-m="${S.modal}" data-a="${['proc', 'nestprog'].includes(S.modal) ? '' : 'scrimclose'}">${map[S.modal]()}</div>` : '';
}
ACT.close = () => { S.modal = null; S.upload = S.screen === 'welcome' ? S.upload : null; $('#modal').innerHTML = ''; };
ACT.scrimclose = (el, e) => { if (e.target === el) ACT.close(); };
ACT.nd = el => notDesigned(el.dataset.v);
ACT.collapse = () => { S.collapsed = !navCollapsed(); render(); window.dispatchEvent(new Event('resize')); };
ACT.projects = () => go(() => { closeNav(); S.screen = S.projects.length ? 'projects' : 'welcome'; });
ACT.open = (el, e) => { if (e.target.closest('.pinbtn,[data-a="pin"]') && e.target.closest('[data-a="pin"]') !== el) return; const p = S.projects.find(x => x.id === el.dataset.v); p.opened = Date.now(); go(() => { closeNav(); S.cur = p.id; S.screen = 'project'; if (p.tab === 'setup' && !p.setup) p.tab = 'overview'; }); };
ACT.pin = (el, e) => { e.stopPropagation?.(); const p = S.projects.find(x => x.id === el.dataset.v); p.pinned = !p.pinned; render(); toast(p.pinned ? `Pinned <b>${esc(p.name)}</b>` : `Unpinned <b>${esc(p.name)}</b>`); };
ACT.tab = el => { const p = P(); go(() => { p.tab = el.dataset.v; if (el.dataset.v === 'model') p.model.from = null; }); };
ACT.restart = () => { location.reload(); };
function openMenu(x, y, html, w = 200) {
  closeMenu(); const m = document.createElement('div'); m.className = 'menu'; m.id = 'menu'; x = Math.max(8, Math.min(x, innerWidth - w - 8)); m.style.cssText = `left:${x}px;top:${y + window.scrollY}px;min-width:${w}px`; m.innerHTML = html; document.body.appendChild(m);
  const r = m.getBoundingClientRect(); if (r.bottom > innerHeight - 8) m.style.top = (y + window.scrollY - r.height - 44) + 'px';
}
function closeMenu() { $('#menu')?.remove(); }

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!e.target.closest('#menu') && !e.target.closest('[data-a="usermenu"],[data-a="rowmenu"],[data-a="notifs"]')) closeMenu();
  if (!e.target.closest('.ms')) $$('.mslist').forEach(x => x.remove());
  if (!el || !el.dataset.a) return;
  if (el.tagName === 'A') e.preventDefault();
  const f = ACT[el.dataset.a]; if (f) { if (el.closest('#menu') && !el.closest('[data-keep]')) closeMenu(); f(el, e); }
});
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && INP[el.dataset.in]) INP[el.dataset.in](el, e); });
document.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el && INP[el.dataset.ch]) INP[el.dataset.ch](el, e); });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'name') submitName(); else if (f === 'create') startCreate(); else if (f === 'addphase') addPhase(); else if (f === 'projset') saveProjSet();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); if (S.navOpen || (!isPhone() && innerWidth < BP.rail && S.collapsed === false)) { ACT.navclose(); return; } if (['newproj', 'addphase', 'projset'].includes(S.modal)) ACT.close(); else if (P()?.bom.panel) { P().bom.panel = false; render(); } } });
['dragover', 'drop'].forEach(t => document.addEventListener(t, e => {
  const d = e.target.closest?.('.drop'); e.preventDefault();
  if (d && t === 'dragover') d.classList.add('over'); if (d && t === 'drop') fakeFiles();
}));
