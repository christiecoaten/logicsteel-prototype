/* ---------- nest setup ---------- */
const EPS = 1e-6;
function nestCalc(n) {
  const parts = n.parts, plate = n.plate;
  const longest = Math.max(...parts.map(x => x.length));
  const needed = plate ? parts.reduce((s, x) => s + x.length * D.plateW(x) * x.qty, 0) / 1e6 : parts.reduce((s, x) => s + x.length * x.qty, 0) / 1000;
  const fits = o => plate ? (Math.max(...parts.map(D.plateW)) <= o.w && longest <= o.l) : o.len >= longest;
  const calc = o => plate ? D.sheetsFor(parts, { w: o.w, l: o.l }) : D.barsFor(parts, o.len);
  const stock = (D.STOCK[n.key] || []).filter(fits).map(o => ({ ...o, ...calc(o) }));
  let order = plate ? D.ORDER_SHEETS.filter(fits).map(o => ({ ...o, ...calc(o) })) : D.ORDER_BARS.filter(l => l >= longest).map(len => ({ len, ...calc({ len }) }));
  if (!plate) order.push({ custom: true, len: n.customLen, ...calc({ len: n.customLen }) });
  const so = n.stockIdx != null ? stock[n.stockIdx] : null, oo = n.orderIdx != null ? order[n.orderIdx] : null;
  const fS = so ? Math.min(1, n.use / so.n) : 0, fO = oo ? Math.min(1, n.qty / oo.n) : 0;
  const frac = Math.min(1, fS + fO);
  return { needed, stock, order, so, oo, fS, fO, frac, fulfilled: needed * frac, unit: plate ? 'm²' : 'm', longest, done: frac >= 1 - EPS };
}
function bestCustom(parts) {
  const longest = Math.max(...parts.map(x => x.length)); let best = { len: 15000, eff: 0 };
  for (let L = Math.ceil((longest + 20) / 100) * 100; L <= 18000; L += 100) { const r = D.barsFor(parts, L); if (r && r.eff > best.eff + 0.001) best = { len: L, eff: r.eff }; }
  return best.len;
}
const lineOf = x => D.isPlate(x.profile) ? 'Line 2' : 'Line 1';
function makeNests(parts) {
  const groups = {};
  parts.forEach(x => { const k = D.nestKey(x); (groups[k] = groups[k] || []).push(x); });
  const nests = Object.entries(groups).map(([key, ps]) => {
    const n = { key, parts: ps, plate: D.isPlate(ps[0].profile), open: false, stockIdx: null, use: 0, auto: false, orderIdx: null, qty: 1, supplier: D.SUPPLIERS[0].name };
    n.customLen = n.plate ? 0 : bestCustom(ps);
    const c = nestCalc(n);
    if (c.stock.length) { // auto-assign the most efficient length we have in stock
      let bi = 0; c.stock.forEach((o, i) => { if (o.eff > c.stock[bi].eff) bi = i; });
      const have = (D.STOCK[key].find(o => (o.len || o.l) === (c.stock[bi].len || c.stock[bi].l)) || {}).n || 0;
      n.stockIdx = bi; n.use = Math.min(have, c.stock[bi].n); n.auto = true;
    }
    return n;
  });
  // sort once: nests still needing material first, then by name
  nests.sort((a, b) => (nestCalc(a).done - nestCalc(b).done) || a.key.localeCompare(b.key, 'en', { numeric: true }));
  const first = nests.find(n => !nestCalc(n).done); if (first) first.open = true;
  return nests;
}
function splitByLine(p) {
  const sel = p.parts.filter(x => p.bom.sel.has(x.mark) && !x.job), by = {};
  sel.forEach(x => (by[lineOf(x)] = by[lineOf(x)] || []).push(x));
  return { sel, lines: Object.keys(by).sort().map(line => ({ line, parts: by[line] })) };
}
function startSetup(p) {
  const { sel, lines } = splitByLine(p);
  const jobs = lines.map((l, i) => ({ line: l.line, name: 'NJ-' + (p.nextJob + i), desc: '', nests: makeNests(l.parts) }));
  const phNames = [...new Set(sel.map(x => x.phase))].map(id => phaseOf(p, id).name);
  p.setup = { jobs, cur: 0, count: sel.length, phases: phNames };
  p.tab = 'setup';
}
const SJ = () => P().setup.jobs[P().setup.cur];
ACT.nestsel = () => { const p = P(); const { lines } = splitByLine(p); if (lines.length > 1) { S.modal = 'splitjobs'; renderModal(); return; } go(() => startSetup(p)); };
const nestSummary = parts => { const keys = [...new Set(parts.map(D.nestKey))]; const types = [...new Set(parts.map(x => x.type))]; return { n: keys.length, types: types.includes('PL') && types.length === 1 ? 'plates' : types.filter(t => t !== 'PL').join(', ') }; };
function splitJobsModal() {
  const p = P(), { sel, lines } = splitByLine(p);
  return `<div class="modal"><div class="mhead"><div style="flex:1"><h2>Create ${lines.length} nesting jobs?</h2><p>Parts on different production lines can't be in the same nesting job</p></div><button class="iconbtn" data-a="close" aria-label="Close">${I.close}</button></div>
   <div class="mbody"><p style="margin:0">Your ${sel.length} selected part marks are allocated to ${lines.length} production lines – bars on Line 1 and plates on Line 2 – so they'll be split into ${lines.length} nesting jobs. You'll choose material for each job on the next screen.</p>
   ${lines.map((l, i) => { const ns = nestSummary(l.parts); return `<div class="jobrow"><span class="jn">${i + 1}</span><div><div class="sb">Nesting job · ${l.line}</div><div class="cap">${l.parts.length} part marks · ${nf(l.parts.reduce((t, x) => t + x.qty, 0))} parts · ${ns.n} nest${ns.n === 1 ? '' : 's'} (${esc(ns.types)})</div></div></div>`; }).join('')}</div>
   <div class="mfoot"><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="splitgo">Continue</button></div></div>`;
}
ACT.splitgo = () => { const p = P(); S.modal = null; renderModal(); go(() => startSetup(p)); };
const nestOrderQtyDefault = (n, c) => Math.max(1, Math.ceil((1 - c.fS) * c.order[n.orderIdx].n - EPS));

function jobEff(job) { let used = 0, cap = 0; job.nests.forEach(n => { const c = nestCalc(n); [[c.so, c.fS], [c.oo, c.fO]].forEach(([o, f]) => { if (o && f) { cap += f * o.n / o.eff; used += f * o.n; } }); }); return cap ? used / cap * 100 : 0; }
function setupPage(p) {
  const s = p.setup; if (!s) { p.tab = 'bom'; return bomPage(p); }
  const job = s.jobs[s.cur], multi = s.jobs.length > 1;
  const stat = j => { const cs = j.nests.map(nestCalc); return { ready: cs.filter(c => c.done).length, n: j.nests.length, cs }; };
  const all = s.jobs.every(j => { const t = stat(j); return t.ready === t.n; });
  const st = stat(job), eff = jobEff(job);
  const switcher = multi ? `<div class="jobsw">${s.jobs.map((j, i) => { const t = stat(j), e = jobEff(j), ps = j.nests.flatMap(n => n.parts);
     return `<button class="jobtab ${i === s.cur ? 'on' : ''}" data-a="jobsw" data-v="${i}" aria-pressed="${i === s.cur}"><span class="jn">${i + 1}</span><span class="jtx"><span class="sb" style="display:block">${esc(j.name)} · ${j.line}</span><span class="cap">${ps.length} part marks · ${nf(ps.reduce((a, x) => a + x.qty, 0))} parts · ${t.n} nests${j.line === 'Line 2' ? ' (plates)' : ''}</span></span><span class="cap jst">${t.ready} of ${t.n} nests ready${e ? ` · ${nf(e, 1)}% efficiency` : ''}</span>${t.ready === t.n ? I.check : ''}</button>`; }).join('')}</div>` : '';
  return `<div class="dhead"><button class="backbtn" data-a="cancelsetup" aria-label="Back to BOM">${I.back}</button><span class="vdiv"></span><h1>Set up nesting</h1><span class="cap dsub">${s.count} part marks from the BOM${multi ? ` · ${s.jobs.length} nesting jobs` : ''} · ${s.phases.map(esc).join(', ')}</span><span class="sp"></span>
     <div class="acts stick"><button class="btn" data-a="cancelsetup">Cancel</button><button class="btn pri" data-a="createjob" ${all ? '' : 'disabled'} title="${all ? '' : 'Every nest needs enough material first'}">${I.plus}${multi ? `Create ${s.jobs.length} nesting jobs` : 'Create nesting job'}</button></div></div>
   ${switcher}
   ${card(`<div style="padding:20px 20px 20px"><h3 style="margin:0;font-size:18px">Job details</h3><p class="cap" style="margin:4px 0 16px">${multi ? `Nesting job ${s.cur + 1} of ${s.jobs.length} · ` : ''}${st.ready} of ${st.n} nests ready${eff ? ` · ${nf(eff, 1)}% efficiency` : ''}</p>
     <div class="g2"><div class="field"><label for="jname">Job name</label><input id="jname" class="input" value="${esc(job.name)}" data-in="jname"></div>
     <div class="field"><label for="jline">Production line</label><input id="jline" class="input" value="${job.line} · ${job.line === 'Line 2' ? 'plates' : 'bars'}" disabled></div></div>
     <div class="field" style="margin-top:16px"><label for="jdesc">Description (optional)</label><textarea id="jdesc" class="input" placeholder="Add notes for the workshop, e.g. priority or delivery date" data-in="jdesc">${esc(job.desc)}</textarea></div></div>`)}
   <div style="height:16px"></div>
   ${card(`<div style="padding:20px"><h3 style="margin:0;font-size:18px">Nests</h3><p class="cap" style="margin:4px 0 14px">Parts are grouped into one nest per profile and steel grade. Each nest uses one material.</p>
     <div class="note">${I.info}<span>We've assigned stock from your warehouse automatically, using the most efficient lengths. You can change it in any nest.</span></div>
     <div id="nests">${job.nests.map((n, i) => nestBox(p, n, i, st.cs[i])).join('')}</div></div>`)}`;
}
ACT.jobsw = el => { const s = P().setup; s.cur = +el.dataset.v; render(); };
function nestBox(p, n, i, c) {
  const u = c.unit, toOrder = c.needed - c.fulfilled;
  const name = n.plate ? n.key.replace(' · ', ' mm plate · ') : n.key;
  const head = `<button class="nesthead" data-a="nesttog" data-v="${i}" aria-expanded="${n.open}">${n.open ? I.chevD : I.chevR}<span class="nm">${esc(name)}</span>${!c.done ? `<span class="order">${nf(toOrder, 1)} ${u} to order</span>` : ''}${c.oo && deliveryInfo(n).late ? `<span class="order">Arrives after due date</span>` : ''}<span class="sp"></span>
     <span class="amt"><b>${nf(c.fulfilled, 1)} ${u}</b> fulfilled / ${nf(c.needed, 1)} ${u} needed</span><span class="cov ${c.done ? 'done' : ''}"><i style="width:${c.frac * 100}%"></i></span>${c.done ? I.check : I.warn}</button>`;
  if (!n.open) return `<div class="nest">${head}</div>`;
  const qty = n.parts.reduce((s, x) => s + x.qty, 0);
  const size = o => n.plate ? `${nf(o.l)} × ${nf(o.w)} mm` : `${nf(o.len)} mm`;
  const unitW = n.plate ? 'sheets' : 'bars';
  const effCls = e => e >= .95 ? 'g' : e >= .85 ? '' : 'a';
  const stepper = (a, v, max) => `<span class="cap">${a === 'use' ? 'Use' : 'Qty'}</span><span class="stepper"><button data-a="step" data-k="${a}" data-v="${i}" data-d="-1" ${v <= (a === 'use' ? 1 : 1) ? 'disabled' : ''} aria-label="Fewer">−</button><input value="${v}" inputmode="numeric" data-ch="stepin" data-k="${a}" data-v="${i}" aria-label="${a === 'use' ? 'Bars from stock' : 'Bars to order'}"><button data-a="step" data-k="${a}" data-v="${i}" data-d="1" ${max != null && v >= max ? 'disabled' : ''} aria-label="More">+</button></span>`;
  return `<div class="nest">${head}<div class="nestbody">
    <h4>Parts in this nest <span class="cap" style="font-weight:400">${qty} parts · longest ${nf(c.longest)} mm</span></h4>
    <div class="inner tscroll"><table class="t nock"><thead><tr><th class="mk">Part mark</th><th>Name</th><th>Phase</th><th class="num">Length (mm)</th>${n.plate ? '<th class="num">Width (mm)</th>' : ''}<th class="num">Qty</th></tr></thead>
    <tbody>${n.parts.map(x => `<tr><td class="mk">${x.mark}</td><td>${esc(x.name)}</td><td>${esc(phaseOf(P(), x.phase).name)}</td><td class="num">${nf(x.length)}</td>${n.plate ? `<td class="num">${D.plateW(x)}</td>` : ''}<td class="num">${x.qty}</td></tr>`).join('')}</tbody></table></div>
    <h4>From stock</h4>
    ${c.stock.length ? c.stock.map((o, k) => { const on = n.stockIdx === k, have = (D.STOCK[n.key].find(s => (s.len || s.l) === (o.len || o.l)) || {}).n;
      return `<div class="opt ${on ? 'on' : ''}" data-a="pickstock" data-v="${i}" data-k="${k}"><input type="radio" class="radio" ${on ? 'checked' : ''} tabindex="-1" aria-label="${size(o)}"><span class="len">${size(o)}</span><span class="cap">${have} in stock · ${esc(o.loc)}</span>${on && n.auto ? '<span class="badge">Auto-assigned</span>' : ''}<span class="sp"></span>${on ? stepper('use', n.use, have) : ''}<span class="eff ${effCls(o.eff)}">${nf(o.eff * 100, 1)}% efficiency</span></div>`; }).join('')
      : `<div class="opt static">Nothing in stock for ${esc(name)}.</div>`}
    ${c.fS >= 1 - EPS && !c.oo ? `<p class="cap" style="margin:0">Stock covers this nest, so there's nothing to order.</p>` : `
    <h4 class="ordh">${c.stock.length ? 'Order the rest' : 'Order material'}${!c.done ? ` · ${nf(toOrder, 1)} ${u}` : ''}<select class="select supsel" style="font-weight:400" data-ch="supplier" data-v="${i}" aria-label="Supplier">${D.SUPPLIERS.map(s => `<option value="${s.name}" ${s.name === n.supplier ? 'selected' : ''}>${s.name} · ${s.lead}</option>`).join('')}</select></h4>
    ${delivery(n)}
    ${c.order.map((o, k) => { const on = n.orderIdx === k;
      return `<div class="opt ${on ? 'on' : ''}" data-a="pickorder" data-v="${i}" data-k="${k}"><input type="radio" class="radio" ${on ? 'checked' : ''} tabindex="-1" aria-label="${o.custom ? 'Custom length' : size(o)}"><span class="len">${o.custom ? 'Custom length' : size(o)}</span>${o.custom ? `<span class="cap">best fit for these parts</span>` : ''}<span class="sp"></span>${on ? stepper('qty', n.qty) : ''}
      ${o.custom ? `<span class="inwrap"><input class="input" style="width:110px;padding:0 34px 0 10px;text-align:right" value="${nf(n.customLen)}" data-ch="custom" data-v="${i}" aria-label="Custom length in mm"><span class="cap" style="position:absolute;right:8px;top:12px">mm</span></span>` : ''}
      <span class="eff ${o.eff ? effCls(o.eff) : 'a'}">${o.eff ? nf(o.eff * 100, 1) + '% efficiency' : 'Too short'}</span></div>`; }).join('')}`}
  </div></div>`;
}
const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
const dmy = d => d.toLocaleDateString('en-GB');
function deliveryInfo(n) {
  const sup = D.SUPPLIERS.find(s => s.name === n.supplier) || D.SUPPLIERS[0];
  const arrive = new Date(TODAY); arrive.setDate(arrive.getDate() + sup.days);
  const due = n.parts.map(x => phaseOf(P(), x.phase)).filter(ph => ph.due).sort((a, b) => a.due.localeCompare(b.due))[0];
  const dueD = due ? new Date(due.due + 'T00:00:00') : null;
  return { sup, arrive, due, dueD, late: dueD && arrive > dueD };
}
function delivery(n) {
  const d = deliveryInfo(n);
  if (d.late) return `<div class="note warnnote">${I.warn}<span><b>Arrives after the due date.</b> ${esc(d.sup.name)} delivers by ${dmy(d.arrive)}, but ${esc(d.due.name)} is due ${dmy(d.dueD)}. Choose a faster supplier or change the phase's due date.</span></div>`;
  return `<p class="cap" style="margin:-4px 0 0;color:var(--tok)">Delivered by ${dmy(d.arrive)} (${d.sup.lead})${d.due ? ` – in time for ${esc(d.due.name)}, due ${dmy(d.dueD)}` : ''}.</p>`;
}
const rerenderSetup = () => { const y = scrollY; render(); scrollTo(0, y); };
ACT.nesttog = el => { const n = SJ().nests[+el.dataset.v]; n.open = !n.open; rerenderSetup(); };
ACT.pickstock = (el, e) => { if (e.target.closest('.stepper')) return; const n = SJ().nests[+el.dataset.v], k = +el.dataset.k; if (n.stockIdx === k) { n.stockIdx = null; n.auto = false; } else { n.stockIdx = k; n.auto = false; const c = nestCalc(n); n.use = Math.min(c.so.n, (D.STOCK[n.key].find(s => (s.len || s.l) === (c.so.len || c.so.l)) || {}).n); } rerenderSetup(); };
ACT.nostock = el => { const n = SJ().nests[+el.dataset.v]; n.stockIdx = null; n.auto = false; rerenderSetup(); };
ACT.pickorder = (el, e) => { if (e.target.closest('.stepper,.inwrap')) return; const n = SJ().nests[+el.dataset.v], k = +el.dataset.k; if (n.orderIdx === k) n.orderIdx = null; else { n.orderIdx = k; const c = nestCalc(n); n.qty = nestOrderQtyDefault(n, c); } rerenderSetup(); };
ACT.step = (el, e) => { e.stopPropagation(); const n = SJ().nests[+el.dataset.v], k = el.dataset.k, d = +el.dataset.d; let v = Math.max(1, n[k] + d); if (k === 'use') { const c = nestCalc(n); const have = (D.STOCK[n.key].find(s => (s.len || s.l) === (c.so.len || c.so.l)) || {}).n || 1; v = Math.min(v, have); n.auto = false; } n[k] = v; rerenderSetup(); };
INP.stepin = el => { const n = SJ().nests[+el.dataset.v]; const v = parseInt(el.value.replace(/\D/g, '')) || 1; n[el.dataset.k] = Math.max(1, v); if (el.dataset.k === 'use') { const c = nestCalc(n); const have = (D.STOCK[n.key].find(s => (s.len || s.l) === (c.so.len || c.so.l)) || {}).n; n.use = Math.min(n.use, have); n.auto = false; } rerenderSetup(); };
INP.custom = el => { const n = SJ().nests[+el.dataset.v]; const v = parseInt(el.value.replace(/\D/g, '')); const c0 = nestCalc(n); n.customLen = Math.min(18000, Math.max(c0.longest, v || n.customLen)); if (n.orderIdx != null && nestCalc(n).oo?.custom) n.qty = nestOrderQtyDefault(n, nestCalc(n)); rerenderSetup(); };
INP.supplier = el => { SJ().nests[+el.dataset.v].supplier = el.value; rerenderSetup(); };
INP.jname = el => { SJ().name = el.value; const t = $('.jobtab.on .sb'); if (t) t.textContent = `${el.value} · ${SJ().line}`; };
INP.jdesc = el => { SJ().desc = el.value; };
ACT.cancelsetup = () => { S.modal = 'cancelsetup'; renderModal(); };
function cancelSetupModal() {
  return `<div class="modal sm"><div class="mhead"><h2>Leave nesting set-up?</h2></div><div class="mbody"><p style="margin:0">Your material choices won't be saved. The parts stay selected in the BOM so you can start again.</p></div>
   <div class="mfoot"><button class="btn" data-a="close">Keep editing</button><button class="btn pri" data-a="leavesetup">Leave</button></div></div>`;
}
ACT.leavesetup = () => { const p = P(); S.modal = null; go(() => { p.setup = null; p.tab = 'bom'; }); };

/* ---------- create job + animation ---------- */
function buildJob(p, s) {
  const id = 'NJ-' + p.nextJob++;
  let bars = 0, sheets = 0, used = 0, cap = 0, tons = 0;
  const groups = [];
  s.nests.forEach(n => {
    const c = nestCalc(n), items = D.expand(n.parts).map(x => ({ ...x }));
    if (!n.plate) {
      const sLen = c.so ? c.so.len : null, sN = c.so ? n.use : 0, oLen = c.oo ? c.oo.len : sLen;
      const packed = D.packBars(items, i => (i < sN ? sLen : oLen)) || D.packBars(items, () => oLen || sLen);
      const byLen = {}; packed.forEach(b => (byLen[b.cap] = byLen[b.cap] || []).push(b));
      Object.entries(byLen).forEach(([L, bs]) => {
        const u = bs.reduce((t, b) => t + b.parts.reduce((q, x) => q + x.len, 0), 0);
        groups.push({ kind: 'bar', label: `${n.key.split(' · ')[0]} × ${nf(+L)}`, grade: n.key.split(' · ')[1], src: +L === sLen && sN ? 'From stock' : 'Ordered · ' + n.supplier, bars: bs, eff: u / (bs.length * L) });
        bars += bs.length; used += u; cap += bs.length * +L;
      });
      tons += n.parts.reduce((t, x) => t + x.total, 0) / 1000;
    } else {
      const so = c.so, oo = c.oo, sN = so ? n.use : 0;
      const shs = D.packSheets(items, i => i < sN ? { w: so.w, l: so.l } : (oo ? { w: oo.w, l: oo.l } : { w: so.w, l: so.l }));
      const area = items.reduce((t, x) => t + x.len * x.w, 0), last = shs[shs.length - 1], lastH = last.shelves.reduce((m, sh) => m + sh.h + 10, 0);
      const sa = shs.slice(0, -1).reduce((t, x) => t + x.w * x.l, 0) + Math.min(last.w, lastH) * last.l;
      groups.push({ kind: 'sheet', label: `${n.key.replace(' · ', ' mm · ')}`, src: sN ? 'From stock' : 'Ordered · ' + n.supplier, sheets: shs, eff: area / sa });
      sheets += shs.length; used += area / 1000; cap += sa / 1000; tons += n.parts.reduce((t, x) => t + x.total, 0) / 1000;
    }
  });
  const parts = s.nests.reduce((t, n) => t + n.parts.reduce((q, x) => q + x.qty, 0), 0);
  groups.sort((a, b) => (a.kind === 'sheet') - (b.kind === 'sheet') || a.label.localeCompare(b.label));
  return { id, line: s.line, name: s.name.trim() || id, desc: s.desc, status: 'awaiting', groups, parts, marks: s.nests.flatMap(n => n.parts.map(x => x.mark)), eff: Math.round(used / cap * 100), bars, sheets, tons,
    matSummary: [bars ? `${bars} bars` : '', sheets ? `${sheets} sheets` : '', nf(tons, 1) + ' t'].filter(Boolean).join(' · '), created: new Date(), by: S.user, open: new Set([0]), sort: 'name-asc', pages: {} };
}
ACT.createjob = () => {
  const p = P(), jobs = p.setup.jobs; const N = jobs.reduce((t, j) => t + j.nests.length, 0);
  S.nest = { N, k: 0, frac: 0, done: false, jobs: null, sizes: jobs.map(j => j.nests.length), names: jobs.map(j => `${j.name} · ${j.line}`) };
  S.modal = 'nestprog'; renderModal();
  const perNest = Math.max(450, Math.min(900, 5600 / N)), illStep = 650; const t0 = performance.now(); let lastIll = -1;
  const tick = () => {
    if (S.modal !== 'nestprog') return;
    const el = performance.now() - t0, k = Math.min(N, Math.floor(el / perNest));
    const ist = Math.floor(el / illStep) % 5; // 0..3 cutting, 4 = reset beat
    if (ist !== lastIll) { lastIll = ist; applyIll($('#nill'), ist === 4 ? 0 : ist, ist === 4); }
    S.nest.k = k; S.nest.frac = Math.min(1, el / (perNest * N));
    updNestModal();
    if (k < N) requestAnimationFrame(tick);
    else setTimeout(() => finishJob(p), 400);
  };
  requestAnimationFrame(tick);
};
function finishJob(p) {
  const built = p.setup.jobs.map(sj => buildJob(p, sj));
  built.forEach(job => { p.jobs.push(job); p.parts.forEach(x => { if (job.marks.includes(x.mark)) { x.job = job.id; p.bom.sel.delete(x.mark); } }); });
  S.nest.done = true; S.nest.jobs = built; renderModal(); applyIll($('#nill'), 4);
  built.forEach(j => notify({ kind: 'job', proj: p.id, job: j.id, title: `${j.name} is ready to approve`, body: `${nf(j.parts)} parts nested at ${j.eff}% efficiency for ${j.line}. Review the layouts and approve to send it to the machine.` }));
}
function applyIll(svgWrap, state, lift) {
  if (!svgWrap) return; const tmp = document.createElement('div'); tmp.innerHTML = ILL.nesting(state);
  const src = $$('[style]', tmp), dst = $$('[style]', svgWrap);
  src.forEach((s, i) => { if (dst[i]) dst[i].setAttribute('style', lift && s.classList.contains('piece') ? s.getAttribute('style') + ';opacity:0' : s.getAttribute('style')); });
  if (lift) setTimeout(() => dst.forEach(d => d.style.opacity = ''), 350);
}
function nestModal() {
  const n = S.nest, multi = n.sizes.length > 1;
  if (n.done) {
    const js = n.jobs;
    return `<div class="modal"><div class="mhead"><h2>${multi ? `${js.length} nesting jobs created` : 'Nesting job created'}</h2><button class="iconbtn" data-a="closenest" aria-label="Close">${I.close}</button></div>
     <div class="mbody"><div id="nill">${ILL.nesting(3)}</div>
       <div><div class="ovr"><b>100%</b><span class="cap" style="margin:0">All nests complete</span><span class="cap">${n.N} of ${n.N} nests</span></div><div class="bar done" style="margin-top:8px"><i style="width:100%"></i></div></div>
       ${js.map(j => `<div class="steprow"><span class="nm ell" title="${esc(j.name)}">${esc(j.name)}${multi ? ` · ${j.line}` : ''}</span><span class="cap rsub">${j.matSummary.split(' · ').slice(0, -1).join(' · ')} · ${j.eff}% efficiency</span>${multi ? `<button class="link" data-a="nestviewj" data-v="${j.id}">View nesting job</button>` : '<div class="bar done"><i style="width:100%"></i></div>'}${I.check}</div>`).join('')}</div>
     <div class="mfoot"><button class="btn" data-a="nestoverview">Back to project overview</button>${multi ? '' : '<button class="btn pri" data-a="nestview">View nesting job</button>'}</div></div>`;
  }
  return `<div class="modal"><div class="mhead"><h2>${multi ? 'Creating nesting jobs' : 'Creating nesting job'}</h2></div>
   <div class="mbody"><div id="nill">${ILL.nesting(0)}</div>
     <div><div class="ovr"><b id="npct">0%</b><span class="cap" style="margin:0" id="njob">${multi ? esc(n.names[0]) : 'Nesting'}</span><span class="cap" id="nlab">Nest 1 of ${n.N}</span></div><div class="bar" style="margin-top:8px"><i id="nbar" style="width:0%;transition:none"></i></div></div>
     ${n.sizes.map((sz, i) => `<div class="steprow ${i ? 'pending' : ''}" id="nrow${i}"><span class="nm">${esc(n.names[i])}</span><span class="cap" id="ncap${i}">${i ? 'Waiting' : `0 / ${sz} nests`}</span><div class="bar"><i id="nbar${i}" style="width:0%;transition:none"></i></div><span id="nic${i}">${i ? I.pending : I.active}</span></div>`).join('')}</div></div>`;
}
function updNestModal() {
  const n = S.nest; const pct = Math.round(n.frac * 100);
  const set = (id, f) => { const e = $('#' + id); if (e) f(e); };
  set('npct', e => e.textContent = pct + '%'); set('nlab', e => e.textContent = `Nest ${Math.min(n.N, n.k + 1)} of ${n.N}`);
  set('nbar', e => e.style.width = pct + '%');
  let off = 0;
  n.sizes.forEach((sz, i) => {
    const doneN = Math.max(0, Math.min(sz, n.k - off)), within = Math.max(0, Math.min(1, (n.frac * n.N - off) / sz));
    const state = doneN >= sz ? 'done' : n.k >= off ? 'active' : 'pending';
    set('ncap' + i, e => e.textContent = state === 'pending' ? 'Waiting' : `${doneN} / ${sz} nests`);
    set('nbar' + i, e => { e.style.width = within * 100 + '%'; e.parentElement.classList.toggle('done', state === 'done'); });
    set('nrow' + i, e => e.classList.toggle('pending', state === 'pending'));
    set('nic' + i, e => { if (e.dataset.s !== state) { e.dataset.s = state; e.innerHTML = state === 'done' ? I.check : state === 'active' ? I.active : I.pending; } });
    if (state === 'active') set('njob', e => { if (n.sizes.length > 1) e.textContent = n.names[i]; });
    off += sz;
  });
}
ACT.closenest = () => ACT.nestoverview();
ACT.nestoverview = () => { const p = P(), js = S.nest.jobs; S.modal = null; go(() => { p.setup = null; p.tab = 'overview'; }); toast(`${js.map(j => `<b>${esc(j.name)}</b>`).join(' and ')} ${js.length > 1 ? 'are' : 'is'} waiting for approval in Nesting jobs.`); };
ACT.nestview = () => { const p = P(); S.modal = null; go(() => { p.setup = null; p.tab = 'job'; p.job = S.nest.jobs[0].id; }); };
ACT.nestviewj = el => { const p = P(); S.modal = null; renderModal(); go(() => { p.setup = null; p.tab = 'job'; p.job = el.dataset.v; }); };
ACT.openjob = el => { const p = P(); go(() => { p.tab = 'job'; p.job = el.dataset.v; }); };

/* ---------- nesting job detail ---------- */
function jobDetail(p) {
  const j = p.jobs.find(x => x.id === p.job); if (!j) { p.tab = 'jobs'; return jobsPage(p); }
  const [cls, lab] = j.status === 'approved' ? ['ok', 'Approved'] : j.status === 'rejected' ? ['err', 'Rejected'] : ['warn', 'Awaiting approval'];
  const acts = j.status === 'awaiting' ? `<button class="btn" data-a="jobrej">Reject</button><button class="btn pri" data-a="jobok">Approve</button>` : j.status === 'approved' ? `<button class="btn" data-a="dlplans">${I.download}Download cutting plans</button><button class="btn pri" data-a="dlcnc">${I.send}Send files to machine</button>` : '';
  const sortFn = j.sort === 'eff-asc' ? (a, b) => a.e - b.e || a.i - b.i : j.sort === 'eff-desc' ? (a, b) => b.e - a.e || a.i - b.i : (a, b) => a.i - b.i;
  const gOrder = j.groups.map((g, gi) => ({ g, gi })); const byName = (a, b) => a.g.label.localeCompare(b.g.label, 'en', { numeric: true });
  gOrder.sort(j.sort === 'name-desc' ? (a, b) => byName(b, a) : j.sort === 'eff-asc' ? (a, b) => a.g.eff - b.g.eff || byName(a, b) : j.sort === 'eff-desc' ? (a, b) => b.g.eff - a.g.eff || byName(a, b) : byName);
  const groupsHtml = gOrder.map(({ g, gi }) => {
    const open = j.open.has(gi), count = g.kind === 'bar' ? g.bars.length : g.sheets.length;
    const head = `<button class="bargroup" data-a="jgrp" data-v="${gi}" aria-expanded="${open}">${open ? I.chevD : I.chevR}${g.kind === 'bar' ? I.ibeam : ''}<span class="bglab">${esc(g.label)}${g.grade ? ' · ' + g.grade : ''}</span><span class="cap bgsub" style="font-weight:400">${count} ${g.kind === 'bar' ? 'bar' : 'sheet'}${count === 1 ? '' : 's'} · ${esc(g.src)}</span><span class="bgeff"><b>${Math.round(g.eff * 100)}% <span class="hide-s">avg </span>efficiency</b>${miniRing(Math.round(g.eff * 100), 20)}</span></button>`;
    if (!open) return head;
    if (g.kind === 'bar') {
      const lim = j.pages[gi] || 10;
      const rows = g.bars.map((b, i) => { const u = b.parts.reduce((t, x) => t + x.len, 0); return { b, i, e: u / b.cap, u }; }).sort(sortFn);
      return head + rows.slice(0, lim).map(({ b, i, e, u }) => {
        const rest = b.cap - b.used;
        return `<div class="barrow"><div class="blab"><div class="sb" style="font-size:13px">Bar ${i + 1}</div><div class="cap">${esc(g.label)}</div></div>
          <div class="track">${b.parts.map(x => `<div class="seg-part" style="width:${x.len / b.cap * 100}%" data-a="jpart" data-v="${x.mark}" title="${x.mark} · ${nf(x.len)} mm">${x.mark}<small>${nf(x.len)}</small></div>`).join('')}${rest >= 1000 ? `<div class="seg-rem" style="width:${rest / b.cap * 100}%">Remnant<br>${nf(rest)}</div>` : `<div class="seg-scrap" style="flex:1"></div>`}</div>
          <div class="bstat"><b>${Math.round(e * 100)}%</b> <span class="cap">${rest >= 1000 ? `Remnant ${nf(rest)} · reusable` : `Scrap ${nf(rest)}`}</span></div></div>`;
      }).join('') + (rows.length > 10 ? `<div class="gfoot"><span>Showing ${Math.min(lim, rows.length)} of ${rows.length}</span>${lim < rows.length ? `<button class="link" data-a="jmore" data-v="${gi}">Show more</button>` : `<button class="link" data-a="jless" data-v="${gi}">Show less</button>`}</div>` : '');
    }
    return head + `<div class="sheets">${g.sheets.map((s, i) => {
      const sc = 300 / s.l; return `<div><div class="cap" style="margin-bottom:4px"><b style="color:var(--t1)">Sheet ${i + 1}</b> · ${nf(s.l)} × ${nf(s.w)} mm</div><div class="sheet" style="width:${s.l * sc}px;height:${s.w * sc}px">${s.parts.map(x => `<i style="left:${x.x * sc}px;top:${x.y * sc}px;width:${x.len * sc}px;height:${x.w * sc}px" data-a="jpart" data-v="${x.mark}" title="${x.mark} · ${x.len} × ${x.w} mm">${x.len * sc > 34 && x.w * sc > 10 ? x.mark.slice(2) : ''}</i>`).join('')}</div></div>`;
    }).join('')}</div>`;
  }).join('');
  return `<div class="dhead"><button class="backbtn" data-a="tab" data-v="jobs" aria-label="Back to nesting jobs">${I.back}</button><span class="vdiv"></span><h1>${esc(j.name)}</h1><span class="pill ${cls} ${j.justApproved ? 'popin' : ''}">${lab}</span><span class="sp"></span>${acts ? `<div class="acts">${acts}</div>` : ''}</div>
   ${j.status === 'rejected' ? `<div class="note" style="margin-bottom:16px;background:var(--serr)"><span>This nesting job was rejected. Its parts were released back to the BOM. <button class="link" data-a="rejbom">Go to the BOM to nest them again</button></span></div>` : ''}
   ${card(`<div class="jsum">${ring(j.eff, 'efficiency', 60)}
     <div class="sumitem"><span class="cap">Job name</span><b>${esc(j.name)}</b></div>
     <div class="sumitem"><span class="cap">Production line</span><b>${j.line}</b></div>
     <div class="sumitem"><span class="cap">Material</span><b>${j.matSummary}</b></div>
     <div class="sumitem"><span class="cap">Parts</span><b>${nf(j.parts)} · ${j.status === 'rejected' ? 'released' : 'all nested'}</b></div>
     <div class="sumitem"><span class="cap">Created</span><b>${j.created.toLocaleDateString('en-GB')} by ${esc(j.by)}</b></div></div>`)}
   <div style="height:16px"></div>
   ${card(`<div style="padding:16px 16px 12px">
     <div class="lhead"><h2 style="margin:0;font-size:18px">Bar &amp; sheet layouts</h2><span class="count">${j.bars} bars · ${j.sheets} sheets</span><span style="flex:1"></span>
       ${(() => { const opts = [['name-asc', 'Name: A to Z'], ['name-desc', 'Name: Z to A'], ['eff-asc', 'Efficiency: low to high'], ['eff-desc', 'Efficiency: high to low']]; return `<label class="select ovl"><span class="pre">Sort</span><span class="val">${opts.find(o => o[0] === j.sort)[1]}</span>${I.chevD}<select data-ch="jsort" aria-label="Sort">${opts.map(([v, l]) => `<option value="${v}" ${j.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`; })()}</div>
     <div class="lkey"><span style="display:flex;gap:6px;align-items:center"><i class="seg-part" style="width:16px;height:10px;padding:0;border:0"></i>Part</span><span style="display:flex;gap:6px;align-items:center"><i style="width:3px;height:10px;background:#333"></i>Kerf ${D.KERF} mm</span><span style="display:flex;gap:6px;align-items:center"><i class="seg-rem" style="width:16px;height:10px;padding:0"></i>Remnant ≥ 1,000 mm (reusable)</span><span style="display:flex;gap:6px;align-items:center"><i class="seg-scrap" style="width:16px;height:10px"></i>Scrap</span><span>${matchMedia('(pointer:coarse)').matches ? 'Tap' : 'Click'} a part to see where it goes.</span></div>
     ${groupsHtml}</div>`)}
   ${S.jpart ? partDrawer(p, S.jpart) : ''}`;
}
ACT.jgrp = el => { const j = P().jobs.find(x => x.id === P().job), i = +el.dataset.v; j.open.has(i) ? j.open.delete(i) : j.open.add(i); rerenderSetup(); };
ACT.jmore = el => { const j = P().jobs.find(x => x.id === P().job); j.pages[el.dataset.v] = 9999; rerenderSetup(); };
ACT.jless = el => { const j = P().jobs.find(x => x.id === P().job); delete j.pages[el.dataset.v]; rerenderSetup(); };
INP.jsort = el => { const j = P().jobs.find(x => x.id === P().job); j.sort = el.value; rerenderSetup(); };
ACT.jobok = () => {
  const j = P().jobs.find(x => x.id === P().job); j.status = 'approved'; j.justApproved = true; rerenderSetup();
  const b = document.createElement('div'); b.className = 'approved'; b.setAttribute('role', 'status');
  b.innerHTML = `<div><svg width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#1f8a4c"/><path d="M19 33l9 9 17-19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><b>${esc(j.name)} approved</b></div>`;
  document.body.appendChild(b); setTimeout(() => b.remove(), 1500); setTimeout(() => { j.justApproved = false; }, 1600);
  toast(`<b>${esc(j.name)}</b> approved. It's ready to send to ${j.line}.`);
};
ACT.jobrej = () => { S.modal = 'rejectjob'; renderModal(); };
function rejectModal() {
  const p = P(), j = p.jobs.find(x => x.id === p.job), marks = j.marks.length;
  return `<div class="modal sm"><div class="mhead"><h2>Reject ${esc(j.name)}?</h2></div>
   <div class="mbody"><p style="margin:0">The ${nf(j.parts)} parts (${marks} part marks) in this nesting job will be released back to the BOM as <b>not nested</b>, so you can nest them again. Phase progress will update to match.</p><p class="cap" style="margin:0">This can't be undone.</p></div>
   <div class="mfoot"><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="dorej">Reject and release parts</button></div></div>`;
}
ACT.dorej = () => {
  const p = P(), j = p.jobs.find(x => x.id === p.job);
  j.status = 'rejected'; p.parts.forEach(x => { if (x.job === j.id) x.job = null; });
  S.modal = null; renderModal(); rerenderSetup();
  toast(`<b>${esc(j.name)}</b> rejected. ${nf(j.parts)} parts are back in the BOM, ready to nest.`);
};
ACT.jpart = el => { S.jpart = el.dataset.v; rerenderSetup(); };
ACT.closejpart = () => { S.jpart = null; rerenderSetup(); };
function partDrawer(p, mark) {
  const x = p.parts.find(q => q.mark === mark), a = p.asms.find(q => q.mark === x.asm), ph = phaseOf(p, x.phase);
  return `<aside class="drawer" aria-label="Part details"><div class="dt"><button class="iconbtn" data-a="closejpart" aria-label="Close">${I.close}</button></div><div class="db">
    <div class="overline">Part · ${esc(ph.name)} · assembly ${a.mark}</div><h2>${x.mark}</h2><div>${esc(x.name)} for ${esc(a.name.toLowerCase())}</div>
    <div style="display:flex;gap:8px"><button class="btn" data-a="viewmodel" data-v="${x.mark}" data-back="${p.job}">View in model</button></div>
    <div class="props"><div><span>Profile</span><b>${x.profile}</b></div><div><span>Material</span><b>${x.grade}</b></div><div><span>Length</span><b>${nf(x.length)} mm</b></div><div><span>Weight</span><b>${nf(x.w, 1)} kg</b></div><div><span>Quantity</span><b>${x.qty}</b></div><div><span>Machining</span><b>${x.machining}</b></div><div><span>Nesting job</span><b>${x.job ? jn(x.job) : '–'}</b></div></div></div></aside>`;
}
ACT.dlplans = () => { const j = P().jobs.find(x => x.id === P().job); toast(`Cutting plans for <b>${esc(j.name)}</b> downloaded (PDF).`); };
ACT.dlcnc = () => { S.modal = 'celebrate'; renderModal(); steelRain(); const p = P(), j = p?.jobs.find(x => x.id === p.job); if (j) notify({ kind: 'sent', proj: p.id, job: j.id, title: `CNC files sent to ${j.line}`, body: `${j.name}_CNC.zip is on the machine and ready to start cutting.` }); };
function celebrateModal() {
  const p = P(), j = p.jobs.find(x => x.id === p.job), files = j.bars + j.sheets;
  return `<div class="modal sm celebrate"><div class="mbody" style="align-items:center;text-align:center;padding:36px 32px 28px;gap:12px">
    <svg width="72" height="72" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#1f8a4c"/><path d="M19 33l9 9 17-19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <h2 style="margin:0;font:800 34px/1.05 var(--head)">You did it, ${esc(S.user)}!</h2>
    <p style="margin:0;font-size:16px">You nested your parts and sent the CNC files to ${j.line}. Time to start cutting steel.</p>
    <div class="file" style="width:100%;text-align:left;margin-top:6px"><div class="fi">CNC</div><div class="meta"><span class="sb">${esc(j.name.replace(/[^\w–-]+/g, '-'))}_CNC.zip</span><span class="cap">${files} DSTV files · sent to ${j.line}</span></div>${I.check}</div>
  </div><div class="mfoot" style="justify-content:center"><button class="btn" data-a="close">Back to nesting job</button><button class="btn pri" data-a="celebdone">Back to project overview</button></div></div>`;
}
ACT.celebdone = () => { const p = P(); S.modal = null; renderModal(); go(() => { p.tab = 'overview'; }); };
function steelRain() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
  const W = innerWidth, H = innerHeight, ctx = c.getContext('2d'), dpr = devicePixelRatio || 1; c.width = W * dpr; c.height = H * dpr; ctx.scale(dpr, dpr);
  const kinds = ['ibeam', 'plate', 'angle', 'channel', 'nut', 'ibeam', 'plate'];
  const ps = Array.from({ length: 64 }, (_, i) => { const k = kinds[i % kinds.length], s = k === 'nut' ? 14 + Math.random() * 8 : 22 + Math.random() * 22;
    return { k, s, x: 20 + Math.random() * (W - 40), y: -40 - Math.random() * H * 1.1, vy: Math.random() * 2, vx: -1 + Math.random() * 2, r: Math.random() * 6.28, vr: -.08 + Math.random() * .16, rest: H - 12 - Math.random() * 46, bounced: 0, red: Math.random() < .12 }; });
  const shape = (p) => {
    const s = p.s, g = ctx.createLinearGradient(-s, -s, s, s);
    g.addColorStop(0, p.red ? '#d9475a' : '#eef0f2'); g.addColorStop(.5, p.red ? '#b1051d' : '#b9bec4'); g.addColorStop(1, p.red ? '#8e0417' : '#8d939a');
    ctx.fillStyle = g; ctx.strokeStyle = '#4a4d52'; ctx.lineWidth = 1.2; ctx.beginPath();
    if (p.k === 'ibeam') { const w = s, h = s * 1.1, t = s * .16, wb = s * .14; ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2 + t); ctx.lineTo(wb / 2, -h / 2 + t); ctx.lineTo(wb / 2, h / 2 - t); ctx.lineTo(w / 2, h / 2 - t); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.lineTo(-w / 2, h / 2 - t); ctx.lineTo(-wb / 2, h / 2 - t); ctx.lineTo(-wb / 2, -h / 2 + t); ctx.lineTo(-w / 2, -h / 2 + t); ctx.closePath(); }
    else if (p.k === 'plate') { ctx.rect(-s * .9, -s * .28, s * 1.8, s * .56); }
    else if (p.k === 'angle') { const t = s * .2; ctx.moveTo(-s / 2, -s / 2); ctx.lineTo(-s / 2 + t, -s / 2); ctx.lineTo(-s / 2 + t, s / 2 - t); ctx.lineTo(s / 2, s / 2 - t); ctx.lineTo(s / 2, s / 2); ctx.lineTo(-s / 2, s / 2); ctx.closePath(); }
    else if (p.k === 'channel') { const t = s * .18, w = s * .6, h = s; ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2 + t); ctx.lineTo(-w / 2 + t, -h / 2 + t); ctx.lineTo(-w / 2 + t, h / 2 - t); ctx.lineTo(w / 2, h / 2 - t); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); }
    else { for (let a = 0; a < 6; a++) { const ang = a * Math.PI / 3; ctx[a ? 'lineTo' : 'moveTo'](Math.cos(ang) * s / 2, Math.sin(ang) * s / 2); } ctx.closePath(); }
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(40,40,40,.55)';
    if (p.k === 'plate') { [-.5, .5].forEach(o => { ctx.beginPath(); ctx.arc(o * s, 0, s * .09, 0, 6.28); ctx.fill(); }); }
    if (p.k === 'nut') { ctx.beginPath(); ctx.arc(0, 0, s * .2, 0, 6.28); ctx.fill(); }
  };
  const t0 = performance.now();
  (function f(t) {
    const el = t - t0; ctx.clearRect(0, 0, W, H); ctx.globalAlpha = el > 5200 ? Math.max(0, 1 - (el - 5200) / 900) : 1;
    ps.forEach(p => {
      if (p.y < p.rest || p.vy < 0) { p.vy += .32; p.y += p.vy; p.x += p.vx; p.r += p.vr; }
      if (p.y >= p.rest && p.vy > 0) { if (p.bounced < 2 && p.vy > 2) { p.vy *= -.32; p.vr *= .5; p.vx *= .6; p.bounced++; } else { p.vy = 0; p.y = p.rest; p.vr = 0; p.vx = 0; } }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); shape(p); ctx.restore();
    });
    if (el < 6100) requestAnimationFrame(f); else c.remove();
  })(t0);
}

ACT.rejbom = () => { const p = P(); go(() => { p.tab = 'bom'; p.bom.view = 'not'; p.bom.chips = new Set(p.phases.map(x => x.id)); }); };
ACT.partbom = el => { S.jpart = null; showInBom([el.dataset.v]); };
