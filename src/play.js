/* ===== あそぶ：あそびかた・クイズ・結果・ランキング ===== */
const PCOL = ['#e03131', '#1c7ed6', '#e8a400', '#2f9e44'];
const PKEY = ['Q', 'Z', 'P', 'M'];
const PNAME = [['あか', 'あか'], ['あお', 'あお'], ['きいろ', 'きいろ'], ['みどり', 'みどり']];
const PDEF = { mode: 'solo', n: 2, names: ['', '', '', ''], time: 'none', tq: 20, tall: 180, order: 'keep', bgm: 'M:tanoshii' };
let PS = Object.assign({}, PDEF);
try { Object.assign(PS, JSON.parse(localStorage.getItem('qm_play') || '{}')); } catch (e) {}
const savePS = () => { try { localStorage.setItem('qm_play', JSON.stringify(PS)); } catch (e) {} };
const pName = i => PS.names[i] || T(PNAME[i][0], PNAME[i][1]);
/* ---- あそびかたをきめる ---- */
async function playSetup(set) {
  set = await resolveSet(set);
  if (!set.qs.length) { toast(T('問題が入っていません', 'もんだいが はいって いません')); return; }
  const s = $('#scr-setup'); s.innerHTML = '';
  topBar(s, T('あそびかたをきめる', 'あそびかたを きめる'), () => gotoSets(SETS.mode || 'play'));
  const row = (label, ...k) => h('div', { class: 'su-row' }, h('div', { class: 'su-l' }, label), ...k);
  const opt = (label, on, fn, cls = '') => btn(null, label, () => { fn(); savePS(); playSetup(set); }, (on ? 'on ' : '') + cls);
  s.appendChild(h('div', { class: 'su-set', 'data-fit': '22,14' }, (set.title || T('むだい', 'むだい')) + T('（', '（') + set.qs.length + T('問）', 'もん）')));
  const multi = PS.mode !== 'solo';
  s.append(
    row(T('あそぶ人', 'あそぶ ひと'), opt(T('ひとりで', 'ひとりで'), PS.mode === 'solo', () => PS.mode = 'solo', 'su-m'),
      opt(T('みんなで（じゅんばん）', 'みんなで（じゅんばん）'), PS.mode === 'turn', () => PS.mode = 'turn', 'su-m'),
      opt(T('みんなで（はやおし）', 'みんなで（はやおし）'), PS.mode === 'buzz', () => PS.mode = 'buzz', 'su-m')),
    multi ? row(T('人数と名前', 'にんずうと なまえ'), [2, 3, 4].map(n => opt(n + T('人', 'にん'), PS.n === n, () => PS.n = n, 'su-n')),
      ...Array.from({ length: PS.n }, (_, i) => h('div', { class: 'su-p', style: `--pc:${PCOL[i]}` }, PS.mode === 'buzz' ? h('span', { class: 'su-k' }, PKEY[i]) : null,
        field(PS.names[i], v => { PS.names[i] = v; savePS(); }, { cls: 'sm', max: 8, label: T('名前', 'なまえ'), ph: pName(i) })))) : null,
    row(T('制限時間', 'せいげん じかん'), opt(T('なし', 'なし'), PS.time === 'none', () => PS.time = 'none', 'su-t'),
      opt(T('1問ごと', '1もんごと'), PS.time === 'q', () => PS.time = 'q', 'su-t'), opt(T('ぜんぶで', 'ぜんぶで'), PS.time === 'all', () => PS.time = 'all', 'su-t'),
      PS.time === 'q' ? [10, 20, 30].map(v => opt(v + T('秒', 'びょう'), PS.tq === v, () => PS.tq = v, 'su-s')) : null,
      PS.time === 'all' ? [60, 180, 300].map(v => opt((v / 60) + T('分', 'ふん'), PS.tall === v, () => PS.tall = v, 'su-s')) : null),
    row(T('問題の順番', 'もんだいの じゅんばん'), opt(T('そのまま', 'そのまま'), PS.order === 'keep', () => PS.order = 'keep', 'su-t'), opt(T('シャッフル', 'シャッフル'), PS.order === 'shuffle', () => PS.order = 'shuffle', 'su-t')),
    row('BGM', h('div', { class: 'su-bgm' }, ic('music'), h('span', { class: 'su-bn' }, '…')),
      btn('music', T('えらぶ', 'えらぶ'), async () => { const v = await pickBGM(PS.bgm); if (v !== undefined) { PS.bgm = v; savePS(); playSetup(set); } }, 'su-t')),
    PS.mode === 'buzz' ? h('div', { class: 'su-hint' }, T('はやおし：問題が出たら、自分のキー（Q・Z・P・M）を押すか、画面の上の自分の名前をクリックします。まちがえた人は、その問題ではもう押せません。',
      'はやおし：もんだいが でたら、じぶんの キー（Q・Z・P・M）を おすか、がめんの うえの じぶんの なまえを クリック します。まちがえた ひとは、その もんだいでは もう おせません。')) : null,
    btn('play', T('スタート', 'スタート'), () => playQuiz({ set }), 'big pri su-go'));
  bgmLabel(PS.bgm).then(n => { const e = $('.su-bn', s); if (e) e.textContent = n; });
  showScreen('setup', () => playSetup(set));
}
/* ---- クイズ ---- */
let P = null;
function playQuiz(o) {
  const preview = !!o.preview;
  const mode = preview ? 'solo' : PS.mode;
  let qs = o.qs || o.set.qs.slice();
  if (!preview && !o.qs && PS.order === 'shuffle') qs = shuffle(qs);
  P = { set: o.set, qs, i: 0, mode, preview, onExit: o.onExit, res: [], start: Date.now(), tAll: !preview && PS.time === 'all' ? PS.tall : 0, tQ: !preview && PS.time === 'q' ? PS.tq : 0,
    players: mode === 'solo' ? [{ name: '', score: 0 }] : Array.from({ length: PS.n }, (_, i) => ({ name: pName(i), score: 0, col: PCOL[i], key: PKEY[i] })), cur: 0, timer: 0 };
  if (!preview && PS.bgm) playBGM(PS.bgm); else stopBGM();
  if (P.tAll) P.allEnd = Date.now() + P.tAll * 1000;
  nextQ();
}
function stopTimer() { clearInterval(P && P.timer); }
async function quitPlay() {
  if (P.preview) { stopTimer(); stopBGM(); P.onExit(); return; }
  if ($('.modal')) return;
  const t0 = Date.now(), keys = document.onkeydown; document.onkeydown = null;
  const yes = await okAsk(T('ゲームをやめますか？', 'ゲームを やめますか？'), T('ここまでの点数はのこりません', 'ここまでの てんすうは のこりません'));
  if (yes) { stopTimer(); stopBGM(); P = null; gotoSets(SETS.mode || 'play'); return; }
  // やめなかったら、考えていた時間はなかったことにする
  const d = Date.now() - t0; if (P) { P.qStart += d; if (P.allEnd) P.allEnd += d; } document.onkeydown = keys;
}
function nextQ() {
  if (!P) return;
  if (P.i >= P.qs.length || (P.allEnd && Date.now() >= P.allEnd)) return finish();
  if (P.mode === 'turn') return turnCard();
  showQ();
}
/* じゅんばん：つぎの人 */
function turnCard() {
  const s = $('#scr-play'); s.innerHTML = '';
  const pl = P.players[P.cur];
  s.append(btn('x', T('やめる', 'やめる'), () => quitPlay(), 'tl'),
    h('div', { class: 'turn-card', style: `--pc:${pl.col}` },
      h('div', { class: 'turn-n' }, (P.i + 1) + ' / ' + P.qs.length),
      h('div', { class: 'turn-t', 'data-fit': '64,30' }, T(pl.name + 'さんのばん', pl.name + 'さんの ばん')),
      btn('play', T('はじめる', 'はじめる'), () => showQ(), 'big pri')));
  document.onkeydown = e => { if (e.key === 'Enter') showQ(); if (e.key === 'Escape') quitPlay(); };
  showScreen('play');
}
function showQ() {
  document.onkeydown = null;
  const q = P.qs[P.i], s = $('#scr-play'); s.innerHTML = '';
  P.q = q; P.done = false; P.locked = new Set(); P.buzz = P.mode === 'buzz' ? -1 : P.cur; P.qStart = Date.now();
  // 上の行
  const head = h('div', { class: 'ph' },
    h('div', { class: 'pill' }, (P.i + 1) + ' / ' + P.qs.length),
    P.tQ || P.allEnd ? h('div', { class: 'pill p-time' }, ic('clock'), h('span', { class: 'p-tn' }, '')) : null,
    h('div', { class: 'p-pl' }, P.mode === 'solo' ? h('div', { class: 'pill' }, T('正解 ', 'せいかい ') + P.players[0].score)
      : P.players.map((pl, i) => h('button', { class: 'pchip' + (P.mode === 'turn' && i === P.cur ? ' now' : ''), style: `--pc:${pl.col}`, 'data-i': i, onclick: () => buzz(i) },
        P.mode === 'buzz' ? h('span', { class: 'pk' }, pl.key) : null, h('span', { class: 'pn' }, pl.name), h('span', { class: 'ps' }, pl.score)))));
  s.append(btn('x', P.preview ? T('もどる', 'もどる') : T('やめる', 'やめる'), () => quitPlay(), 'tl', P.preview ? T('問題を作る画面にもどります', 'もんだいを つくる がめんに もどります') : T('ゲームをやめます（たしかめる画面が出ます。Escキーでも）', 'ゲームを やめます（たしかめる がめんが でます。Escキーでも）')), head, h('div', { class: 'tbar' }, h('div', { class: 'tbar-in' })));
  // 問題と答え
  const L = qLayout(q);
  const qbox = h('div', { class: 'qbox', style: L.q, 'data-fit': L.fit }, q.type === 'blank' && !q.q.trim() ? T('【 】に入ることばをえらぼう', '【 】に はいる ことばを えらぼう') : q.q);
  if (q.type === 'spot' && !q.q.trim()) qbox.textContent = T('正しい場所をクリックしよう', 'ただしい ばしょを クリック しよう');
  s.appendChild(qbox);
  if (L.img) s.appendChild(h('div', { class: 'qimg', style: L.img }, h('img', { src: q.img })));
  const area = h('div', { class: 'qarea', style: L.area }), foot = h('div', { class: 'qfoot' });
  s.append(area, foot);
  P.area = area; P.foot = foot;
  P.w = ANS[q.type](q, area, foot, ok => answer(ok));
  if (P.mode === 'buzz') lockArea(true);
  showScreen('play'); playSE('S:q_deru');
  document.onkeydown = e => {
    if (e.key === 'Escape') { quitPlay(); return; }
    if (P && P.mode === 'buzz' && !P.done) { const k = PKEY.indexOf((e.code || '').replace('Key', '') || e.key.toUpperCase()), k2 = k >= 0 ? k : PKEY.indexOf(e.key.toUpperCase()); if (k2 >= 0 && k2 < P.players.length && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); buzz(k2); } }
  };
  // 時間
  stopTimer();
  const tick = () => {
    if (!P || P.done) return;
    let left, total;
    if (P.tQ) { left = P.tQ - (Date.now() - P.qStart) / 1000; total = P.tQ; }
    if (P.allEnd) { const la = (P.allEnd - Date.now()) / 1000; if (left == null || la < left) { left = la; total = P.tAll; } }
    if (left == null) return;
    const tn = $('.p-tn', s); if (tn) tn.textContent = fmtTime(Math.ceil(left));
    const bi = $('.tbar-in', s); if (bi) { bi.style.width = clamp(left / total * 100, 0, 100) + '%'; bi.classList.toggle('warn', left / total < 0.25); }
    if (left <= 0) { stopTimer(); timeUp(); }
  };
  tick(); P.timer = setInterval(tick, 200);
}
/* はやおし */
function lockArea(on) {
  P.area.classList.toggle('lock', on); P.foot.classList.toggle('lock', on);
  $$('.pchip', $('#scr-play')).forEach(c => { const i = +c.dataset.i; c.classList.toggle('now', i === P.buzz); c.classList.toggle('out', P.locked.has(i)); });
}
function buzz(i) {
  if (!P || P.mode !== 'buzz' || P.done || P.buzz >= 0 || P.locked.has(i)) return;
  P.buzz = i; playSE('S:pikon'); lockArea(false);
  if (!TUT.on) toast(T(P.players[i].name + 'さん、答えてください', P.players[i].name + 'さん、こたえて ください'), 1600);
}
function timeUp() {
  playSE('S:beep');
  if (P.allEnd && Date.now() >= P.allEnd) { P.res.push({ q: P.q, ok: false, who: -1 }); P.done = true; P.lastAll = true; reveal(false, T('時間ぎれ！', 'じかんぎれ！')); return; }
  answer(false, true);
}
function answer(ok, timeout) {
  if (!P || P.done) return;
  if (P.mode === 'buzz') {
    if (timeout) { P.done = true; P.res.push({ q: P.q, ok: false, who: -1 }); return reveal(false, T('時間ぎれ！', 'じかんぎれ！')); }
    if (P.buzz < 0) return;
    if (!ok) {
      P.locked.add(P.buzz); playSE('S:q_bubu');
      toast(T(P.players[P.buzz].name + 'さん、ざんねん！', P.players[P.buzz].name + 'さん、ざんねん！'), 1600);
      P.buzz = -1;
      if (P.locked.size >= P.players.length) { P.done = true; P.res.push({ q: P.q, ok: false, who: -1 }); return reveal(false, T('だれも正解できませんでした', 'だれも せいかい できませんでした')); }
      // 答えの欄をもとにもどして、ほかの人を待つ
      P.area.innerHTML = ''; P.foot.innerHTML = '';
      P.w = ANS[P.q.type](P.q, P.area, P.foot, o2 => answer(o2));
      fitAll(P.area); lockArea(true); return;
    }
  }
  P.done = true;
  const who = P.mode === 'solo' ? 0 : P.buzz;
  if (ok) P.players[who].score++;
  P.res.push({ q: P.q, ok, who, t: (Date.now() - P.qStart) / 1000 });
  const name = P.mode === 'solo' ? '' : P.players[who].name + T('さん ', 'さん ');
  reveal(ok, timeout ? T('時間ぎれ！', 'じかんぎれ！') : ok ? name + T('正解！', 'せいかい！') : name + T('ざんねん！', 'ざんねん！'));
}
function reveal(ok, label) {
  stopTimer();
  // 画面全体を一瞬 緑（正解）／赤（まちがい）に光らせる
  const fl = h('div', { class: 'flash ' + (ok ? 'ok' : 'ng') }); $('#scr-play').appendChild(fl); setTimeout(() => fl.remove(), 700);
  playSE(ok ? 'S:q_pinpon' : 'S:q_bubu');
  if (P.q.type === 'spot') { const qb = $('.qbox', $('#scr-play')); if (qb) qb.style.visibility = 'hidden'; Object.assign(P.area.style, { top: '84px', height: '392px' }); }
  if (P.w && P.w.reveal) P.w.reveal();
  P.area.classList.remove('lock'); P.foot.classList.remove('lock'); P.area.classList.add('shown'); P.foot.innerHTML = '';
  $$('.pchip', $('#scr-play')).forEach(c => { c.querySelector('.ps').textContent = P.players[+c.dataset.i].score; });
  const sp = $('.ph .pill:last-child', $('#scr-play')); if (P.mode === 'solo' && sp) { sp.textContent = T('正解 ', 'せいかい ') + P.players[0].score; if (ok) { sp.classList.remove('bump'); void sp.offsetWidth; sp.classList.add('bump'); } }
  const q = P.q, last = P.i >= P.qs.length - 1 || P.lastAll || (P.allEnd && Date.now() >= P.allEnd);
  const go = () => {
    document.onkeydown = null;
    if (P.preview) { stopBGM(); P.onExit(); return; }
    P.i++; if (P.mode === 'turn') P.cur = (P.cur + 1) % P.players.length;
    nextQ();
  };
  const panel = h('div', { class: 'fb ' + (ok ? 'ok' : 'ng') + (q.type === 'spot' ? ' bottom' : '') },
    h('div', { class: 'fb-mark' }, ic(ok ? 'maru' : 'batsu', 96)),
    h('div', { class: 'fb-mid' },
      h('div', { class: 'fb-l', 'data-fit': '34,20' }, label),
      h('div', { class: 'fb-a', 'data-fit': '22,13' }, T('答え：', 'こたえ：') + answerText(q)),
      h('div', { class: 'fb-e', 'data-fit': '20,12' }, q.expl || '')),
    btn(P.preview ? 'back' : last ? 'trophy' : 'next', P.preview ? T('もどる', 'もどる') : last ? T('結果を見る', 'けっかを みる') : T('次へ', 'つぎへ'), go, 'pri fb-b',
      P.preview ? T('問題を作る画面にもどります', 'もんだいを つくる がめんに もどります') : last ? T('点数とランキングを見ます（Enterキーでも）', 'てんすうと ランキングを みます（Enterキーでも）') : T('次の問題に進みます（Enterキーでも）', 'つぎの もんだいに すすみます（Enterキーでも）')));
  $('#scr-play').appendChild(panel);
  fitAll(panel);
  setTimeout(() => { document.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); } if (e.key === 'Escape') quitPlay(); }; }, 300);
}
/* ---- 画面の配置 ---- */
function qLayout(q) {
  const px = (x, y, w, hh) => `left:${x}px;top:${y}px;width:${w}px;height:${hh}px`;
  const kbd = q.type === 'word' || q.type === 'num', AB = 630;
  if (q.type === 'spot') return { q: px(40, 88, 1200, 84), fit: '30,16', area: px(40, 184, 1200, AB - 184 + 70) };
  if (q.img) {
    const ih = kbd ? 200 : 310, iw = kbd ? 300 : 460;
    return { img: px(40, 88, iw, ih), q: px(40 + iw + 20, 88, 1200 - iw - 20, ih), fit: '34,16', area: px(40, 88 + ih + 16, 1200, AB - 88 - ih - 16) };
  }
  const qh = kbd ? 140 : 200;
  return { q: px(40, 88, 1200, qh), fit: '40,18', area: px(40, 88 + qh + 16, 1200, AB - 88 - qh - 16) };
}
/* ---- 答えかた（形式ごと） ---- */
function goBtn(foot, ready, fn, why) {
  foot.appendChild(ready ? btn('check', T('答える', 'こたえる'), fn, 'pri qf-go') : btnOff('check', T('答える', 'こたえる'), why || T('まだ答えがそろっていません', 'まだ こたえが そろって いません'), 'qf-go'));
}
const ANS = {
  choice(q, area, foot, done) {
    const n = q.choices.length, ord = shuffle([...Array(n).keys()]);
    const g = h('div', { class: 'ch-grid c' + n }), bs = [];
    ord.forEach((ci, k) => { const b = h('button', { class: 'chb', onclick: () => { if (area.classList.contains('lock') || area.classList.contains('shown')) return; b.classList.add('picked'); done(ci === q.ans); } },
      h('span', { class: 'chn' }, 'ABCD'[k]), h('span', { class: 'cht', 'data-fit': '30,14' }, q.choices[ci])); b.dataset.ci = ci; bs.push(b); g.appendChild(b); });
    area.appendChild(g);
    return { reveal() { bs.forEach(b => b.classList.add(+b.dataset.ci === q.ans ? 'right' : 'dim')); } };
  },
  ox(q, area, foot, done) {
    const g = h('div', { class: 'ox-grid' });
    const mk = v => { const b = h('button', { class: 'oxp', onclick: () => { if (area.classList.contains('lock') || area.classList.contains('shown')) return; b.classList.add('picked'); done(v === q.ox); } }, ic(v ? 'maru' : 'batsu', 150)); b.dataset.v = v ? 1 : 0; return b; };
    const a = mk(true), b = mk(false); g.append(a, b); area.appendChild(g);
    return { reveal() { [a, b].forEach(x => x.classList.add((x.dataset.v === '1') === q.ox ? 'right' : 'dim')); } };
  },
  word(q, area, foot, done) {
    const inp = h('input', { class: 'inp qf-in', maxlength: 30, placeholder: T('ここに答えを書く', 'ここに こたえを かく') });
    const submit = () => { if (area.classList.contains('lock')) return; if (!inp.value.trim()) { toast(T('答えを書いてください', 'こたえを かいて ください')); return; } done(q.answers.some(a => a.trim() && normAns(a, q.kanaEq) === normAns(inp.value, q.kanaEq))); };
    inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(); } };
    foot.append(inp); goBtn(foot, true, submit);
    if (SET.kb === 'kana') area.appendChild(kanaKB(() => inp, { cls: 'kb-play' }));
    else area.appendChild(h('div', { class: 'qa-hint' }, ic('text', 40), h('span', null, T('下のらんに答えを書いて「答える」を押そう', 'したの らんに こたえを かいて「こたえる」を おそう'))));
    setTimeout(() => { if (!area.classList.contains('lock') && !COARSE) inp.focus(); }, 50);
    return { reveal() { inp.disabled = true; } };
  },
  num(q, area, foot, done) {
    const inp = h('input', { class: 'inp qf-in num', maxlength: 16, inputmode: 'decimal', placeholder: T('数字', 'すうじ') });
    const strip = v => { let s = (v || '').normalize('NFKC').trim(); const u = (q.unit || '').normalize('NFKC'); if (u && s.endsWith(u)) s = s.slice(0, -u.length); return normNum(s); };
    const submit = () => { if (area.classList.contains('lock')) return; if (!inp.value.trim()) { toast(T('数字を書いてください', 'すうじを かいて ください')); return; } done(strip(inp.value) === normNum(q.num)); };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } };
    foot.append(inp, h('div', { class: 'qf-unit' }, q.unit || '')); goBtn(foot, true, submit);
    const tk = numKB(() => inp); tk.style.setProperty('--tkh', Math.min(74, Math.floor((parseInt(area.style.height) - 24 - 16) / 4)) + 'px'); area.appendChild(tk);
    setTimeout(() => { if (!area.classList.contains('lock') && !COARSE) inp.focus(); }, 50);
    return { reveal() { inp.disabled = true; } };
  },
  line(q, area, foot, done) {
    const n = q.pairs.length, R = shuffle([...Array(n).keys()]), link = Array(n).fill(-1); let selL = -1, selR = -1;
    const AH = parseInt(area.style.height), gap = 8, ih = Math.min(76, (AH - gap * (n - 1)) / n), top0 = (AH - (ih * n + gap * (n - 1))) / 2;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'ln-svg'); svg.setAttribute('width', 1200); svg.setAttribute('height', AH);
    area.appendChild(svg);
    const LX = 150, RX = 690, W = 360, ys = i => top0 + i * (ih + gap);
    const lb = [], rb = [];
    const draw = (rev) => {
      svg.innerHTML = '';
      const line = (i, r, cls) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'line'); p.setAttribute('x1', LX + W); p.setAttribute('y1', ys(i) + ih / 2); p.setAttribute('x2', RX); p.setAttribute('y2', ys(r) + ih / 2); p.setAttribute('class', cls); svg.appendChild(p); };
      link.forEach((r, i) => { if (r >= 0) line(i, r, rev ? (R[r] === i ? 'ok' : 'ng') : 'on'); });
      if (rev) link.forEach((r, i) => { const want = R.indexOf(i); if (r !== want) line(i, want, 'want'); });
      lb.forEach((b, i) => { b.classList.toggle('sel', selL === i); b.classList.toggle('done', link[i] >= 0); });
      rb.forEach((b, r) => { b.classList.toggle('sel', selR === r); b.classList.toggle('done', link.includes(r)); });
      foot.innerHTML = ''; if (!rev) { foot.appendChild(btn('refresh', T('やりなおす', 'やりなおす'), () => { link.fill(-1); selL = selR = -1; draw(); }, 'qf-re')); goBtn(foot, link.every(x => x >= 0), () => { if (!area.classList.contains('lock')) done(link.every((r, i) => R[r] === i)); }, T('ぜんぶ線でつないでください', 'ぜんぶ せんで つないで ください')); }
    };
    const tryLink = () => { if (selL >= 0 && selR >= 0) { const o = link.indexOf(selR); if (o >= 0) link[o] = -1; link[selL] = selR; selL = selR = -1; playSE('S:pon'); } draw(); };
    for (let i = 0; i < n; i++) {
      const b = h('button', { class: 'lnb', style: `left:${LX}px;top:${ys(i)}px;width:${W}px;height:${ih}px`, 'data-fit': '24,12', onclick: () => { if (area.classList.contains('lock') || area.classList.contains('shown')) return; if (link[i] >= 0 && selL !== i && selR < 0) { link[i] = -1; } selL = selL === i ? -1 : i; tryLink(); } }, q.pairs[i][0]);
      lb.push(b); area.appendChild(b);
      const r = i, b2 = h('button', { class: 'lnb r', style: `left:${RX}px;top:${ys(r)}px;width:${W}px;height:${ih}px`, 'data-fit': '24,12', onclick: () => { if (area.classList.contains('lock') || area.classList.contains('shown')) return; selR = selR === r ? -1 : r; tryLink(); } }, q.pairs[R[r]][1]);
      rb.push(b2); area.appendChild(b2);
    }
    draw();
    return { reveal() { draw(true); } };
  },
  order(q, area, foot, done) {
    const n = q.items.length, pool = shuffle([...Array(n).keys()]), slots = [];
    const AH = parseInt(area.style.height), bw = Math.min(180, (1200 - (n - 1) * 12) / n), bh = Math.min(84, (AH - 60) / 2);
    const draw = rev => {
      area.innerHTML = '';
      const x0 = (1200 - (bw * n + 12 * (n - 1))) / 2;
      area.appendChild(h('div', { class: 'od-cap', style: `top:${AH / 2 - bh - 34}px` }, T('こたえ（左からじゅんに）', 'こたえ（ひだりから じゅんに）')));
      for (let k = 0; k < n; k++) {
        const it = slots[k], ok = rev && it === k;
        area.appendChild(h('button', { class: 'odb slot' + (it == null ? ' empty' : '') + (rev ? (ok ? ' right' : ' wrong') : ''), style: `left:${x0 + k * (bw + 12)}px;top:${AH / 2 - bh - 8}px;width:${bw}px;height:${bh}px`, 'data-fit': '22,11',
          onclick: () => { if (area.classList.contains('lock') || rev || it == null) return; slots.splice(k, 1); pool.push(it); playSE('S:pon'); draw(); } }, it == null ? String(k + 1) : q.items[it]));
      }
      if (rev) { area.appendChild(h('div', { class: 'od-ans', style: `top:${AH / 2 + 12}px` }, T('正しいじゅん：', 'ただしい じゅん：') + q.items.join(' → '))); return; }
      pool.forEach((it, k) => area.appendChild(h('button', { class: 'odb', style: `left:${(1200 - (bw * pool.length + 12 * (pool.length - 1))) / 2 + k * (bw + 12)}px;top:${AH / 2 + 12}px;width:${bw}px;height:${bh}px`, 'data-fit': '22,11',
        onclick: () => { if (area.classList.contains('lock')) return; pool.splice(k, 1); slots.push(it); playSE('S:pon'); draw(); } }, q.items[it])));
      fitAll(area);
      foot.innerHTML = '';
      foot.appendChild(btn('refresh', T('やりなおす', 'やりなおす'), () => { pool.push(...slots.splice(0)); draw(); }, 'qf-re'));
      goBtn(foot, slots.length === n, () => { if (!area.classList.contains('lock')) done(slots.every((it, k) => it === k)); }, T('ぜんぶならべてください', 'ぜんぶ ならべて ください'));
    };
    draw();
    return { reveal() { draw(true); fitAll(area); } };
  },
  blank(q, area, foot, done) {
    const ans = blankAnswers(q.text), parts = blankParts(q.text), fill = Array(ans.length).fill(null);
    const chips = shuffle([...ans.map((a, i) => ({ t: a, id: 'a' + i })), ...(q.dummies || []).filter(d => d && d.trim()).map((d, i) => ({ t: d, id: 'd' + i }))]);
    const AH = parseInt(area.style.height);
    const draw = rev => {
      area.innerHTML = '';
      const sent = h('div', { class: 'bl-sent', style: `height:${Math.round(AH * 0.48)}px`, 'data-fit': '32,14' });
      parts.forEach((p, i) => {
        sent.appendChild(document.createTextNode(p));
        if (i < ans.length) {
          const c = fill[i], ok = rev && c && normAns(c.t, true) === normAns(ans[i], true);
          sent.appendChild(h('button', { class: 'bl-box' + (c ? '' : ' empty') + (rev ? (ok ? ' right' : ' wrong') : ''), onclick: () => { if (rev || area.classList.contains('lock') || !c) return; fill[i] = null; playSE('S:pon'); draw(); } },
            rev && !ok ? ans[i] : c ? c.t : String(i + 1)));
        }
      });
      area.appendChild(sent);
      if (!rev) {
        const cg = h('div', { class: 'bl-chips', style: `top:${Math.round(AH * 0.48) + 14}px` });
        chips.forEach(c => { if (fill.includes(c)) return; cg.appendChild(h('button', { class: 'bl-chip', onclick: () => { if (area.classList.contains('lock')) return; const k = fill.indexOf(null); if (k < 0) return; fill[k] = c; playSE('S:pon'); draw(); } }, c.t)); });
        area.appendChild(cg);
        foot.innerHTML = '';
        foot.appendChild(btn('refresh', T('やりなおす', 'やりなおす'), () => { fill.fill(null); draw(); }, 'qf-re'));
        goBtn(foot, fill.every(Boolean), () => { if (!area.classList.contains('lock')) done(fill.every((c, i) => normAns(c.t, true) === normAns(ans[i], true))); }, T('ぜんぶうめてください', 'ぜんぶ うめて ください'));
      }
      fitAll(area);
    };
    draw();
    return { reveal() { draw(true); } };
  },
  spot(q, area, foot, done) {
    const wrap = h('div', { class: 'sp-wrap' }), img = h('img', { src: q.img }), mark = h('div', { class: 'sp-mark' }), ring = h('div', { class: 'spot-ring ans' });
    wrap.append(img, mark, ring); area.appendChild(wrap);
    let px = null;
    const putMark = () => { if (!px) return; Object.assign(mark.style, { display: 'block', left: (img.offsetLeft + px[0] * img.clientWidth) + 'px', top: (img.offsetTop + px[1] * img.clientHeight) + 'px' }); };
    img.addEventListener('click', e => {
      if (area.classList.contains('lock') || area.classList.contains('shown')) return;
      const b = img.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      const W = img.clientWidth, H = img.clientHeight, d = Math.hypot((x - q.spot.x) * W, (y - q.spot.y) * H);
      px = [x, y]; putMark();
      done(d <= q.spot.r * Math.min(W, H) * 1.1);
    });
    return { reveal() {
      putMark();
      const W = img.clientWidth, H = img.clientHeight, r = q.spot.r * Math.min(W, H);
      Object.assign(ring.style, { display: 'block', left: (img.offsetLeft + q.spot.x * W - r) + 'px', top: (img.offsetTop + q.spot.y * H - r) + 'px', width: r * 2 + 'px', height: r * 2 + 'px' });
    } };
  }
};
/* ---- 結果 ---- */
async function finish() {
  stopTimer(); document.onkeydown = null;
  const s = $('#scr-play'); s.innerHTML = '';
  const total = P.qs.length, time = (Date.now() - P.start) / 1000, wrong = P.res.filter(r => !r.ok).map(r => r.q).concat(P.qs.slice(P.res.length));
  playSE('S:fanfare'); playBGM('M:shouri');
  topBar(s, T('結果', 'けっか'), () => { stopBGM(); P = null; gotoSets(SETS.mode || 'play'); });
  const again = () => playQuiz({ set: P.set });
  if (P.mode === 'solo') {
    const sc = P.players[0].score;
    const left = h('div', { class: 'rs-left' },
      h('div', { class: 'rs-big' }, h('span', { class: 'rs-n' }, sc), h('span', null, ' / ' + total + T('問 正解', 'もん せいかい'))),
      h('div', { class: 'rs-time' }, ic('clock'), T('かかった時間　', 'かかった じかん　') + fmtTime(time)),
      h('div', { class: 'rs-msg' }, sc === total ? T('ぜんぶ正解！すごい！', 'ぜんぶ せいかい！すごい！') : sc >= total * 0.7 ? T('よくできました！', 'よく できました！') : T('もういちどチャレンジしよう！', 'もういちど チャレンジ しよう！')));
    const me = P;
    const ranks = (await dbGet('meta', 'rank:' + P.set.id)) || [];
    const lastName = (await dbGet('meta', 'rankname')) || '';
    if (P !== me) return;
    let saved = false;
    const regRow = h('div', { class: 'rs-reg' });
    const nameF = field(lastName, v => {}, { cls: 'sm', max: 8, label: T('名前', 'なまえ'), ph: T('名前', 'なまえ') });
    regRow.append(nameF, btn('trophy', T('ランキングにのせる', 'ランキングに のせる'), async () => {
      if (saved) return; const nm = nameF.value.trim() || T('ななし', 'ななし');
      ranks.push({ name: nm, score: sc, total, time: Math.round(time), date: Date.now() });
      ranks.sort((a, b) => b.score / b.total - a.score / a.total || a.time - b.time); ranks.splice(10);
      await dbPut('meta', ranks, 'rank:' + P.set.id); if (nameF.value.trim()) await dbPut('meta', nm, 'rankname'); saved = true;
      regRow.innerHTML = ''; regRow.appendChild(h('div', { class: 'hint' }, T('ランキングにのせました', 'ランキングに のせました'))); drawRank();
    }, 'sm pri'));
    left.appendChild(regRow);
    const rk = h('div', { class: 'rs-rank' });
    const drawRank = () => { rk.innerHTML = ''; rk.appendChild(rankList(ranks)); };
    drawRank();
    s.append(left, rk);
  } else {
    const order = P.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.score - a.p.score);
    const box = h('div', { class: 'rs-multi' });
    let rank = 0, prev = null;
    order.forEach((o, k) => { if (o.p.score !== prev) rank = k + 1; prev = o.p.score;
      box.appendChild(h('div', { class: 'rm-row' + (rank === 1 ? ' top' : ''), style: `--pc:${o.p.col}` }, h('div', { class: 'rm-r' }, rank + T('位', 'い')), h('div', { class: 'rm-n' }, o.p.name), h('div', { class: 'rm-s' }, o.p.score + T('点', 'てん')))); });
    s.append(h('div', { class: 'rs-mt' }, T('問題 ', 'もんだい ') + total + T('問', 'もん') + '　' + fmtTime(time)), box);
  }
  s.appendChild(h('div', { class: 'rs-btns' },
    btn('refresh', T('もういちど', 'もういちど'), again, 'pri'),
    P.mode === 'solo' && wrong.length && wrong.length < total ? btn('x', T('まちがえた問題だけ', 'まちがえた もんだいだけ'), () => playQuiz({ set: P.set, qs: wrong })) : null,
    btn('book', T('セットをえらぶ', 'セットを えらぶ'), () => { stopBGM(); P = null; gotoSets(SETS.mode || 'play'); })));
  showScreen('play');
}
function rankList(ranks) {
  const box = h('div', { class: 'rk' }, h('div', { class: 'rk-h' }, ic('trophy'), T('この端末のランキング', 'この たんまつの ランキング')));
  if (!ranks.length) box.appendChild(h('div', { class: 'hint rk-none' }, T('まだありません', 'まだ ありません')));
  ranks.forEach((r, i) => box.appendChild(h('div', { class: 'rk-row' }, h('div', { class: 'rk-i' }, i + 1), h('div', { class: 'rk-n' }, r.name), h('div', { class: 'rk-s' }, r.score + '/' + r.total), h('div', { class: 'rk-t' }, fmtTime(r.time)))));
  return box;
}
async function showRanking(set) {
  const ranks = (await dbGet('meta', 'rank:' + set.id)) || [];
  let m;
  m = openModal(h('div', { class: 'dlg dlg-rank' }, h('div', { class: 'dlg-title' }, set.title || T('むだい', 'むだい')), rankList(ranks),
    h('div', { class: 'dlg-btns' },
      ranks.length ? btn('trash', T('ランキングを消す', 'ランキングを けす'), async () => { if (await okAsk(T('ランキングを消しますか？', 'ランキングを けしますか？'))) { await dbDel('meta', 'rank:' + set.id); closeModal(m); } }, 'dng') : null,
      btn('check', T('とじる', 'とじる'), () => closeModal(m), 'pri'))));
}
