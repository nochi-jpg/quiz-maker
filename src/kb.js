/* ===== ひらがなボタン（画面のキーボード）と文字入力 ===== */
const KB_HIRA = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や ゆ よ', 'らりるれろ', 'わ を ん', '゛゜小ー、', '。？！・ '];
const DAKU = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ', う: 'ゔ' };
const HANDAKU = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
const SMALL = { あ: 'ぁ', い: 'ぃ', う: 'ぅ', え: 'ぇ', お: 'ぉ', つ: 'っ', や: 'ゃ', ゆ: 'ゅ', よ: 'ょ', わ: 'ゎ' };
const hira2kata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
function invert(o) { return Object.fromEntries(Object.entries(o).map(([a, b]) => [b, a])); }
const DAKU_R = invert(DAKU), HANDAKU_R = invert(HANDAKU), SMALL_R = invert(SMALL);
/* 最後の1文字を変える（゛゜小） */
function kbMod(inp, kind) {
  const p = inp.selectionStart ?? inp.value.length; if (!p) return;
  let c = inp.value[p - 1];
  const kata = /[ァ-ヶ]/.test(c); if (kata) c = kata2hira(c);
  let n = null;
  if (kind === '゛') n = DAKU[c] || DAKU_R[c] || (HANDAKU_R[c] ? DAKU[HANDAKU_R[c]] : null);
  if (kind === '゜') n = HANDAKU[c] || HANDAKU_R[c] || (DAKU_R[c] && HANDAKU[DAKU_R[c]] ? HANDAKU[DAKU_R[c]] : null);
  if (kind === '小') n = SMALL[c] || SMALL_R[c];
  if (kind === '゛' && DAKU_R[c]) n = DAKU_R[c];
  if (kind === '゜' && HANDAKU_R[c]) n = HANDAKU_R[c];
  if (!n) return;
  if (kata) n = hira2kata(n);
  inp.setRangeText(n, p - 1, p, 'end');
  inp.dispatchEvent(new Event('input'));
}
function kbType(inp, ch) {
  if (inp.maxLength > 0 && inp.value.length >= inp.maxLength) return;
  const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s;
  inp.setRangeText(ch, s, e, 'end');
  inp.dispatchEvent(new Event('input'));
}
function kbBack(inp) {
  const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s;
  if (s !== e) inp.setRangeText('', s, e, 'end');
  else if (s > 0) { const cs = [...inp.value.slice(0, s)]; const last = cs.pop(); inp.setRangeText('', s - last.length, s, 'end'); }
  inp.dispatchEvent(new Event('input'));
}
/* キーボード本体。getInp() で入れる先をもらう */
function kanaKB(getInp, opts = {}) {
  let page = opts.page || 'hira';
  const box = h('div', { class: 'kb' + (opts.cls ? ' ' + opts.cls : '') });
  const keep = e => e.preventDefault(); // カーソルの場所を動かさない
  function key(label, fn, cls = '') {
    const b = h('button', { class: 'kk ' + cls, onmousedown: keep, onclick: () => { playSE('S:cursor'); const i = getInp(); if (i) fn(i); } }, label);
    return b;
  }
  function render() {
    box.innerHTML = '';
    const grid = h('div', { class: 'kb-grid' });
    if (page === 'num') {
      const rows = ['1234567890', '+-×÷=.／%()', 'abcdefghij', 'klmnopqrst', 'uvwxyz  ,!'];
      rows.forEach(r => [...r].forEach(c => grid.appendChild(c === ' ' ? h('div', { class: 'kk sp' }) : key(c, i => kbType(i, c.replace('／', '/'))))));
      grid.classList.add('kb-num');
    } else {
      for (let row = 0; row < 5; row++) for (let col = 0; col < KB_HIRA.length; col++) {
        let c = KB_HIRA[col][row];
        if (c === undefined || (c === ' ' && col !== 11)) { grid.appendChild(h('div', { class: 'kk sp' })); continue; }
        if ('゛゜小'.includes(c)) { grid.appendChild(key(c, i => kbMod(i, c), 'mod')); continue; }
        if (c === ' ') { grid.appendChild(key(T('空白', 'くうはく'), i => kbType(i, '　'), 'mod small')); continue; }
        const out = page === 'kata' ? hira2kata(c) : c;
        grid.appendChild(key(out, i => kbType(i, out), col >= 10 ? 'mod' : ''));
      }
    }
    const side = h('div', { class: 'kb-side' },
      h('button', { class: 'kk fn' + (page === 'hira' ? ' on' : ''), onmousedown: keep, onclick: () => { page = 'hira'; render(); } }, 'ひらがな'),
      h('button', { class: 'kk fn' + (page === 'kata' ? ' on' : ''), onmousedown: keep, onclick: () => { page = 'kata'; render(); } }, 'カタカナ'),
      opts.noNum ? null : h('button', { class: 'kk fn' + (page === 'num' ? ' on' : ''), onmousedown: keep, onclick: () => { page = 'num'; render(); } }, T('数字・ABC', 'すうじ・ABC')),
      h('button', { class: 'kk fn', onmousedown: keep, onclick: () => { playSE('S:cursor'); const i = getInp(); if (i) kbBack(i); } }, ic('bksp'), h('span', null, T('1字消す', '1じけす'))),
      h('button', { class: 'kk fn', onmousedown: keep, onclick: () => { const i = getInp(); if (i) { i.value = ''; i.dispatchEvent(new Event('input')); } } }, ic('trash'), h('span', null, T('全部消す', 'ぜんぶけす'))));
    box.append(grid, side);
  }
  render();
  return box;
}
/* 数字ボタン（数字入力の問題用）：テンキーのならび */
function numKB(getInp) {
  const keep = e => e.preventDefault();
  const box = h('div', { class: 'tenkey' });
  const key = (label, fn, cls = '') => h('button', { class: 'kk tk ' + cls, onmousedown: keep, onclick: () => { playSE('S:cursor'); const i = getInp(); if (i) fn(i); } }, label);
  const num = c => key(c, i => kbType(i, c));
  box.append(num('7'), num('8'), num('9'), key([ic('bksp'), h('span', null, T('1字消す', '1じけす'))], i => kbBack(i), 'fn'),
    num('4'), num('5'), num('6'), num('/'),
    num('1'), num('2'), num('3'), num('-'),
    key('0', i => kbType(i, '0'), 'zero'), num('.'), key([ic('trash'), h('span', null, T('全部消す', 'ぜんぶけす'))], i => { i.value = ''; i.dispatchEvent(new Event('input')); }, 'fn'));
  return box;
}
/* 文字を入れるダイアログ（ひらがなボタンつき） */
function kbDialog(label, val = '', o = {}) {
  return new Promise(res => {
    let m;
    const inp = o.multi ? h('textarea', { class: 'ta kbd-in', maxlength: o.max || 200 }) : h('input', { class: 'inp kbd-in', maxlength: o.max || 40 });
    inp.value = val;
    const done = v => { closeModal(m); res(v); };
    inp.onkeydown = e => { if (e.key === 'Enter' && !o.multi && !e.isComposing) done(inp.value); if (e.key === 'Escape') done(null); };
    const extra = o.extra ? o.extra(inp) : null;
    m = openModal(h('div', { class: 'dlg dlg-kb' },
      h('div', { class: 'dlg-title' }, label),
      inp, extra,
      kanaKB(() => inp, { noNum: o.noNum }),
      h('div', { class: 'dlg-btns' }, btn('check', T('決定', 'けってい'), () => done(o.multi ? inp.value : inp.value.trim()), 'pri'), btn('x', T('やめる', 'やめる'), () => done(null)))));
    setTimeout(() => { inp.focus(); const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (e) {} }, 30);
  });
}
/* 名前などを1つ入れてもらう */
function askText(msg, def = '', max = 16) {
  if (SET.kb === 'kana') return kbDialog(msg, def, { max }).then(v => v == null ? null : v.trim());
  return new Promise(res => {
    let m; const inp = h('input', { class: 'inp', maxlength: max, value: def });
    const done = v => { closeModal(m); res(v); };
    inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) done(inp.value.trim()); if (e.key === 'Escape') done(null); };
    m = openModal(h('div', { class: 'dlg dlg-ask' }, h('div', { class: 'dlg-msg' }, msg), inp,
      h('div', { class: 'dlg-btns' }, btn('check', 'OK', () => done(inp.value.trim()), 'pri'), btn('x', T('やめる', 'やめる'), () => done(null)))));
    setTimeout(() => inp.focus(), 30);
  });
}
/* 入力欄：ローマ字モードはそのまま書ける。ひらがなボタンモードは押すとダイアログ */
function field(val, onch, o = {}) {
  const el = o.multi ? h('textarea', { class: 'ta ' + (o.cls || ''), maxlength: o.max || 200, placeholder: o.ph || '' })
    : h('input', { class: 'inp ' + (o.cls || ''), maxlength: o.max || 40, placeholder: o.ph || '' });
  el.value = val || '';
  el.addEventListener('input', () => onch(el.value));
  if (SET.kb === 'kana') {
    el.readOnly = true; el.classList.add('kbf');
    el.addEventListener('click', async () => {
      const v = await kbDialog(o.label || T('入力', 'にゅうりょく'), el.value, o);
      if (v != null) { el.value = v; onch(v); if (o.after) o.after(v); }
    });
  } else if (o.after) el.addEventListener('change', () => o.after(el.value));
  return el;
}
