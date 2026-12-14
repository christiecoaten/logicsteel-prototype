/* ---------- account: user menu, notifications, settings placeholder, logged-out screen ---------- */
const COMPANY = 'Northfield Steelworks';
const AI = {
  logout: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#333" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.5H3.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H6M10.5 11 13.5 8l-3-3M13.5 8H6"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5 6.2 11.5 13 4.5"/></svg>',
  mark: '<svg width="16" height="28" viewBox="0 0 23 40"><path d="M1.7 20.9 16 30.9v-9.4l-9.1-6 9.1-6V0L1.7 10A4 4 0 0 0 0 13.3v4.3c0 1.3.6 2.5 1.7 3.3Z" fill="#5D5F62"/><path d="M21.1 19.1 6.8 9.1v9.4l9.2 6-9.2 6V40l14.3-10a4 4 0 0 0 1.7-3.3v-4.3c0-1.3-.6-2.5-1.7-3.3Z" fill="#B1051D"/></svg>',
  job: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#0070ce" stroke-width="1.6" stroke-linecap="round"><path d="M3 6h14M3 10h9M3 14h12"/><path d="M12 6v4M7 10v4" stroke-opacity=".6"/></svg>',
  sent: '<svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="#1f8a4c" stroke-width="1.5" stroke-linejoin="round"><path d="M14 2 7 9M14 2l-4.5 12L7 9 2 6.5Z"/></svg>',
};
S.notifs = []; S.ntab = 'all'; S.prev = null;
let _nid = 0;
function notify(n) { S.notifs.unshift({ id: 'n' + (++_nid), t: Date.now(), read: false, ...n }); updBell(true); if ($('#menu.npanel')) refreshNotifs(); }
const unread = () => S.notifs.filter(n => !n.read).length;
function ago(t) { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`; }
function bellBtn() { const u = unread(); return `<button class="iconbtn bellbtn" data-a="notifs" aria-label="Notifications${u ? ` (${u} unread)` : ''}" title="Notifications">${I.bell}${u ? `<span class="nbadge">${u > 9 ? '9+' : u}</span>` : ''}</button>`; }
function updBell(pop) { const b = $('.bellbtn'); if (!b) return; b.outerHTML = bellBtn(); if (pop) $('.bellbtn .nbadge')?.classList.add('popin'); }

/* welcome notification when the tester enters their name */
const _submitName = submitName;
submitName = function () { const first = !S.notifs.length; _submitName(); if (first && S.user) notify({ kind: 'welcome', title: `Welcome to LogicSteel, ${S.user}!`, body: "This is where we'll let you know when something needs you, like a nesting job waiting for approval or material that's running late." }); };

/* ---- notifications panel (Facebook / Instagram style) ---- */
function notifItem(n) {
  const ic = n.kind === 'welcome' ? AI.mark : n.kind === 'sent' ? AI.sent : AI.job;
  return `<div class="nitem ${n.read ? '' : 'unread'}" data-a="nopen" data-v="${n.id}" role="button" tabindex="0">
    <span class="nic ${n.kind}">${ic}</span>
    <span class="ntx"><b>${esc(n.title)}</b><span>${esc(n.body)}</span><small>${ago(n.t)}</small></span>
    ${n.read ? '' : '<span class="ndot" aria-label="Unread"></span>'}
    <button class="iconbtn nx" data-a="nremove" data-v="${n.id}" aria-label="Remove notification" title="Remove">${I.close}</button>
  </div>`;
}
function notifBody() {
  const list = S.ntab === 'unread' ? S.notifs.filter(n => !n.read) : S.notifs;
  const empty = S.notifs.length === 0
    ? `<div class="nempty">${ILL.bellEmpty}<b>No notifications</b><span>When something needs your attention, like a nesting job to approve, you'll see it here.</span></div>`
    : `<div class="nempty">${ILL.bellEmpty}<b>You're all caught up</b><span>There are no unread notifications.</span></div>`;
  return `<div class="nhead"><h3>Notifications</h3><button class="link" data-a="nreadall" ${unread() ? '' : 'disabled'}>${AI.check}Mark all as read</button></div>
    <div class="ntabs"><button class="chip ${S.ntab === 'all' ? 'on' : ''}" data-a="ntab" data-v="all">All</button><button class="chip ${S.ntab === 'unread' ? 'on' : ''}" data-a="ntab" data-v="unread">Unread${unread() ? ` · ${unread()}` : ''}</button></div>
    <div class="nlist">${list.length ? `${S.ntab === 'all' && list.some(n => Date.now() - n.t < 864e5) ? '<h6>New</h6>' : ''}${list.map(notifItem).join('')}` : empty}</div>`;
}
function refreshNotifs() { const m = $('#menu.npanel'); if (m) m.innerHTML = notifBody(); updBell(); }
function openPanel(btn, html, w, cls) {
  const r = btn.getBoundingClientRect(); openMenu(r.right - w, r.bottom + 6, html, w);
  const m = $('#menu'); m.classList.add('panel', cls); m.dataset.keep = '1'; m.style.width = Math.min(w, innerWidth - 16) + 'px';
  if (innerWidth < 768) { m.style.left = '8px'; m.style.right = '8px'; m.style.width = 'auto'; }
}
ACT.notifs = el => { if ($('#menu.npanel')) { closeMenu(); return; } S.ntab = 'all'; openPanel(el, notifBody(), 380, 'npanel'); };
ACT.ntab = el => { S.ntab = el.dataset.v; refreshNotifs(); };
ACT.nreadall = () => { S.notifs.forEach(n => n.read = true); refreshNotifs(); };
ACT.nremove = (el, e) => { e.stopPropagation(); S.notifs = S.notifs.filter(n => n.id !== el.dataset.v); refreshNotifs(); };
ACT.nopen = (el, e) => {
  if (e.target.closest('.nx')) return;
  const n = S.notifs.find(x => x.id === el.dataset.v); if (!n) return; n.read = true;
  if (n.proj && n.job) { closeMenu(); updBell(); const p = S.projects.find(x => x.id === n.proj); if (p && p.jobs.some(j => j.id === n.job)) { go(() => { S.cur = p.id; S.screen = 'project'; S.modal = null; p.setup = null; p.tab = 'job'; p.job = n.job; }); return; } }
  refreshNotifs();
};

/* ---- user menu ---- */
ACT.usermenu = el => {
  if ($('#menu.upanel')) { closeMenu(); return; }
  const ini = (S.user.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase();
  openPanel(el, `<div class="uhead"><span class="uav">${esc(ini)}</span><span class="utx"><b>${esc(S.user)}</b><small>${COMPANY}</small></span></div>
    <hr><button data-a="settings">${I.gearS}Settings</button><button data-a="logout">${AI.logout}Log out</button>`, 280, 'upanel');
  $('#menu').removeAttribute('data-keep');
};
ACT.settings = () => go(() => { closeNav(); S.prev = S.prev && S.screen === 'settings' ? S.prev : { screen: S.screen }; S.screen = 'settings'; });
ACT.settingsback = () => go(() => { S.screen = S.prev?.screen && S.prev.screen !== 'settings' ? S.prev.screen : (S.projects.length ? 'projects' : 'welcome'); S.prev = null; });
function settingsPage() {
  const back = S.prev?.screen === 'project' && P() ? `Back to ${esc(P().name)}` : S.projects.length ? 'Back to projects' : 'Back to start';
  return `<div class="phead"><div class="in"><div class="ptitle">Settings</div></div></div>
   <div class="content"><div class="ohno">${ILL.settings}
     <h1>Oh no!</h1>
     <p class="lead">You've found the settings page… but it hasn't been designed yet.</p>
     <p>Our designers are still sketching it. Pop back later and it might be here.</p>
     <button class="btn pri" data-a="settingsback">${back}</button></div></div>`;
}

/* ---- log out ---- */
ACT.logout = () => { closeMenu(); S.prev = { screen: S.screen }; S.screen = 'loggedout'; S.navOpen = false; render(); window.scrollTo(0, 0); };
ACT.login = () => { S.screen = S.prev?.screen && S.prev.screen !== 'loggedout' ? S.prev.screen : 'projects'; if (S.screen === 'projects' && !S.projects.length) S.screen = 'welcome'; S.prev = null; render(); toast(`Welcome back, <b>${esc(S.user)}</b>`); };
function loggedOutScreen() {
  return `<div class="namepage"><div class="namecard loggedout">
    <div>${I.logo}</div>
    <h1>You've logged out</h1>
    <p>See you next time, ${esc(S.user)}.</p>
    <button class="btn pri full" data-a="login">Log back in</button>
    <p class="cap" style="margin:0">Testing again? <button class="link" data-a="restart">Restart the prototype</button></p>
  </div></div>`;
}
