'use strict';
/* ===== util ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  addKids(el, kids);
  return el;
}
function addKids(el, kids) {
  for (const c of kids) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) addKids(el, c);
    else el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
}
/* append/prepend：null・false・配列をそのまま渡せるようにする */
for (const k of ['append', 'prepend']) { const f = Element.prototype[k]; Element.prototype[k] = function (...a) { return f.apply(this, a.flat(Infinity).filter(x => x != null && x !== false)); }; }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function fmtDate(t) {
  if (!t) return '';
  const d = new Date(t), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())}`;
}
function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m ? `${m}${T('分', 'ふん')}${s}${T('秒', 'びょう')}` : `${s}${T('秒', 'びょう')}`;
}
/* ボタン（アイコン＋文字） */
function btn(icon, label, onclick, cls = '', tip) {
  return h('button', { class: 'btn ' + cls, 'data-tip': tip || tipFor(label), onclick: e => { hideTip(); playSE('S:pon'); onclick && onclick(e); } }, icon ? ic(icon) : null, label ? h('span', null, label) : null);
}
/* 今は使えないボタン（押すと理由を出す） */
function btnOff(icon, label, reason, cls = '') {
  return h('button', { class: 'btn off ' + cls, 'data-tip': T('今は使えません：', 'いまは つかえません：') + reason, onclick: e => { e.stopPropagation(); hideTip(); toast(reason); } },
    icon ? ic(icon) : null, label ? h('span', null, label) : null);
}
/* トースト */
let toastTimer = 0;
function toast(msg, ms = 2400) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
/* モーダル */
function openModal(dlg, opts = {}) {
  const m = h('div', { class: 'modal' }, dlg);
  if (opts.close) m.addEventListener('pointerdown', e => { if (e.target === m) closeModal(m); });
  $('#stage').appendChild(m);
  requestAnimationFrame(() => fitAll(m));
  return m;
}
function closeModal(m) { if (m && m.parentNode) m.remove(); }
/* 確認ダイアログ：buttons=[{label,value,icon,cls}] */
function ask(msg, buttons, sub) {
  return new Promise(res => {
    let m;
    const row = h('div', { class: 'dlg-btns' }, buttons.map(b =>
      btn(b.icon, b.label, () => { closeModal(m); res(b.value); }, b.cls || '')));
    m = openModal(h('div', { class: 'dlg dlg-ask' },
      h('div', { class: 'dlg-msg' }, msg),
      sub ? h('div', { class: 'dlg-sub' }, sub) : null, row));
  });
}
const okAsk = (msg, sub) => ask(msg, [{ label: T('はい', 'はい'), value: true, icon: 'check', cls: 'pri' }, { label: T('いいえ', 'いいえ'), value: false, icon: 'x' }], sub);
/* ファイル選択 */
function pickFiles(accept, multiple = true) {
  return new Promise(res => {
    const i = h('input', { type: 'file', accept, style: 'display:none' });
    if (multiple) i.multiple = true;
    i.onchange = () => { res([...i.files]); i.remove(); };
    document.body.appendChild(i); i.click();
  });
}
function readAsDataURL(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
}
function readAsText(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(file); });
}
function download(name, text, type) {
  const blob = new Blob([text], { type: type || 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
const safeName = s => (s || 'quiz').replace(/[\\/:*?"<>|]/g, '_').slice(0, 40);
/* 画像の縮小：長い辺800px */
function shrinkImage(dataURL, max = 800) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * s), hh = Math.round(img.height * s);
      const c = document.createElement('canvas'); c.width = w; c.height = hh;
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh);
      g.drawImage(img, 0, 0, w, hh);
      res({ data: c.toDataURL('image/jpeg', 0.85), w, h: hh });
    };
    img.onerror = rej; img.src = dataURL;
  });
}
const dataSize = d => Math.round((d.length - d.indexOf(',') - 1) * 0.75);
const fmtSize = b => b >= 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB';
/* 文字を箱に入れる：はみ出したら小さくする（data-fit="最大,最小"） */
function fitText(el) {
  const [mx, mn] = (el.dataset.fit || '30,14').split(',').map(Number);
  let fs = mx; el.style.fontSize = fs + 'px';
  if (!el.clientHeight && !el.clientWidth) return;
  while (fs > mn && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) { fs -= 1; el.style.fontSize = fs + 'px'; }
}
function fitAll(root = document) { $$('[data-fit]', root).forEach(fitText); }
/* 文字の正規化（答え合わせ用） */
const kata2hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
function normAns(s, kanaEq) {
  s = (s || '').normalize('NFKC').toLowerCase().replace(/[\s　]/g, '').replace(/[。．.、，,！!？?]+$/, '');
  return kanaEq ? kata2hira(s) : s;
}
function normNum(s) {
  s = (s || '').normalize('NFKC').replace(/[\s,]/g, '').replace(/[−ー―]/g, '-');
  if (/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return String(Number(s));
  return s;
}
/* ステージの中の座標（拡大縮小をもどす） */
function stageRect(el) {
  const st = $('#stage').getBoundingClientRect(), sc = st.width / 1280, r = el.getBoundingClientRect();
  return { x: (r.left - st.left) / sc, y: (r.top - st.top) / sc, w: r.width / sc, h: r.height / sc };
}
/* ===== ヒント：カーソルを合わせると、押したら何が起こるかを出す ===== */
const TIP = { el: null, t: 0 };
function hideTip() { clearTimeout(TIP.t); TIP.el = null; const b = $('#tip'); if (b) b.classList.remove('show'); }
function showTip(el) {
  const b = $('#tip'); if (!b || !el.isConnected) return;
  b.textContent = el.dataset.tip; b.classList.add('show');
  const r = stageRect(el), w = b.offsetWidth, hh = b.offsetHeight;
  let y = r.y + r.h + 10; if (y + hh > 712) y = r.y - hh - 10; if (y < 8) y = 8;
  const x = clamp(r.x + r.w / 2 - w / 2, 8, 1272 - w);
  b.style.left = x + 'px'; b.style.top = y + 'px';
}
if (!matchMedia('(pointer:coarse)').matches) {
  document.addEventListener('pointerover', e => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (el === TIP.el) return;
    hideTip();
    if (!el || !el.dataset.tip || (typeof TUT !== 'undefined' && TUT.on)) return;
    TIP.el = el; TIP.t = setTimeout(() => { if (TIP.el === el) showTip(el); }, 420);
  });
  document.addEventListener('pointerdown', hideTip, true);
  document.addEventListener('keydown', hideTip, true);
}
