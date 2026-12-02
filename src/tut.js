/* ===== チュートリアル：見せたいところ以外は暗くして、そこだけ押せる ===== */
/* チュートリアル中は別のデータベースを使う（作ったものは残らない） */
const TUT = { on: false, ch: null, i: 0, timer: 0, clicked: false, snap: null };
const TP = '.screen.show ';
const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
const byText = (sel, txt) => $$(sel).find(e => vis(e) && e.textContent.includes(txt));
const TUT_CH = [
  { id: 'play', k: 'ひとりで あそぶ', h: 'ひとりで あそぶ', dk: 'サンプルのクイズを遊んで、答えかたとやめかたを覚えよう', dh: 'サンプルの クイズを あそんで、こたえかたと やめかたを おぼえよう',
    start() { gotoTitle(); },
    steps: [
      { sel: TP + '.tt-btns .mcard:nth-child(1)', k: '「あそぶ」を押してみよう', h: '「あそぶ」を おして みよう' },
      { sel: TP + '.card:nth-child(1) .card-btns .btn.pri', k: 'サンプルのセットの「あそぶ」を押そう', h: 'サンプルの セットの「あそぶ」を おそう' },
      { sel: () => $$('#scr-setup .su-row')[0], next: 1, k: 'ここで遊びかたをえらぶよ。今回は「ひとりで」', h: 'ここで あそびかたを えらぶよ。こんかいは「ひとりで」' },
      { sel: TP + '.su-go', k: '「スタート」でクイズがはじまるよ', h: '「スタート」で クイズが はじまるよ' },
      { sel: TP + '.qbox', next: 1, k: '上に問題が出るよ', h: 'うえに もんだいが でるよ' },
      { sel: () => byText('#scr-play .chb', 'dog'), k: '答えをクリック！「dog」を押してみよう', h: 'こたえを クリック！「dog」を おして みよう' },
      { sel: TP + '.fb', next: 1, k: '正解かどうかと、かいせつが出るよ', h: 'せいかいか どうかと、かいせつが でるよ' },
      { sel: TP + '.fb-b', k: '「次へ」で次の問題に進むよ', h: '「つぎへ」で つぎの もんだいに すすむよ' },
      { sel: TP + '.btn.tl', next: 1, k: 'とちゅうでやめたいときは「やめる」。Escキーでもやめられるよ', h: 'とちゅうで やめたい ときは「やめる」。Escキーでも やめられるよ' }
    ] },
  { id: 'make', k: '問題を作る', h: 'もんだいを つくる', dk: '〇×の問題を作って、ためして、ライブラリにほぞんしよう', dh: 'まるばつの もんだいを つくって、ためして、ライブラリに ほぞん しよう',
    start() { gotoTitle(); },
    steps: [
      { sel: TP + '.tt-btns .mcard:nth-child(2)', k: '「つくる」を押そう', h: '「つくる」を おそう' },
      { sel: TP + '.l-new', k: '「新しい問題」を押そう', h: '「あたらしい もんだい」を おそう' },
      { sel: TP + '.ty-row', next: 1, k: 'ここで問題の形をえらぶよ。8しゅるいあるよ', h: 'ここで もんだいの かたちを えらぶよ。8しゅるい あるよ' },
      { sel: TP + '.ty-b:nth-child(2)', k: '今回は「〇×」にしてみよう', h: 'こんかいは「まるばつ」に して みよう' },
      { sel: TP + '.ed-q', next: 1, before() { E.q.q = T('パンダの体は白と黒である。', 'パンダの からだは しろと くろ である。'); drawEditor(); },
        k: '問題文は入れておいたよ。ここを押すと書けるよ', h: 'もんだいぶんは いれて おいたよ。ここを おすと かけるよ' },
      { sel: TP + '.ed-ox', next: 1, k: '正解をえらぶよ。今回は〇が正解', h: 'せいかいを えらぶよ。こんかいは まるが せいかい' },
      { sel: () => $$(TP + '.ed-tagrow')[0], next: 1, k: 'タグをつけると、あとでさがしやすいよ', h: 'タグを つけると、あとで さがしやすいよ' },
      { sel: TP + '.ed-foot .btn:nth-child(2)', k: '「ためす」で遊んでたしかめられるよ', h: '「ためす」で あそんで たしかめられるよ' },
      { sel: TP + '.oxp:first-child', k: '〇を押してみよう', h: 'まるを おして みよう' },
      { sel: TP + '.fb-b', k: '「もどる」で作る画面にもどるよ', h: '「もどる」で つくる がめんに もどるよ' },
      { sel: TP + '.ed-foot .btn:last-child', k: '「ほぞんして終わる」でライブラリに入るよ', h: '「ほぞんして おわる」で ライブラリに はいるよ' },
      { sel: TP + '.qgrid .qcard:first-child', next: 1, k: 'ライブラリに入ったよ。押すとなおせるよ', h: 'ライブラリに はいったよ。おすと なおせるよ' },
      { sel: TP + '.fpanel', next: 1, k: '左のフォルダで、問題をなかま分けできるよ', h: 'ひだりの フォルダで、もんだいを なかまわけ できるよ' }
    ] },
  { id: 'set', k: 'セットを作る', h: 'セットを つくる', dk: '問題をならべてセットにして、友だちとこうかんしよう', dh: 'もんだいを ならべて セットに して、ともだちと こうかん しよう',
    start() { gotoTitle(); },
    steps: [
      { sel: TP + '.tt-btns .mcard:nth-child(2)', k: '「つくる」を押そう', h: '「つくる」を おそう' },
      { sel: TP + '.seg .btn:nth-child(2)', k: '「セット」を押そう。セットは問題をならべたプレイリストだよ', h: '「セット」を おそう。セットは もんだいを ならべた プレイリスト だよ' },
      { sel: TP + '.card-new', k: '「新しいセット」を押そう', h: '「あたらしい セット」を おそう' },
      { sel: TP + '.se-left .inp', next: 1, before() { SE.set.title = T('わたしのクイズ', 'わたしの クイズ'); drawSet(); }, k: 'セットの名前は入れておいたよ', h: 'セットの なまえは いれて おいたよ' },
      { sel: TP + '.se-left .btn.pri', k: '「問題を入れる」を押そう', h: '「もんだいを いれる」を おそう' },
      { sel: TP + '.qgrid .qcard:nth-child(1)', k: '入れたい問題をクリックしてえらぶよ', h: 'いれたい もんだいを クリック して えらぶよ' },
      { sel: TP + '.qgrid .qcard:nth-child(2)', k: 'もう1つえらぼう', h: 'もう 1つ えらぼう' },
      { sel: TP + '.pk-ok', k: '「セットに入れる」を押そう', h: '「セットに いれる」を おそう' },
      { sel: TP + '.se-list .se-row:nth-child(1)', next: 1, k: '入れた問題はここにならぶよ。矢印でならべかえ、「はずす」ではずせるよ', h: 'いれた もんだいは ここに ならぶよ。やじるしで ならべかえ、「はずす」で はずせるよ' },
      { sel: () => byText(TP + '.se-left .btn', T('書き出す', 'かきだす')), next: 1, k: '「書き出す」でファイルになるよ。Teamsで友だちに送ろう', h: '「かきだす」で ファイルに なるよ。Teamsで ともだちに おくろう' },
      { sel: TP + '.btn.tl', k: '「もどる」を押そう', h: '「もどる」を おそう' },
      { sel: () => byText(TP + '.pager .btn', T('読みこむ', 'よみこむ')), next: 1, k: 'もらったファイルは「読みこむ」で入れるよ。セットのまま入れるか、1問ずつえらんでライブラリに入れるかえらべるよ', h: 'もらった ファイルは「よみこむ」で いれるよ。セットの まま いれるか、1もんずつ えらんで ライブラリに いれるか えらべるよ' }
    ] },
  { id: 'minna', k: 'みんなであそぶ', h: 'みんなで あそぶ', dk: '1台のパソコンで、はやおしクイズをしよう', dh: '1だいの パソコンで、はやおし クイズを しよう',
    start() { PS.n = 4; gotoTitle(); },
    steps: [
      { sel: TP + '.tt-btns .mcard:nth-child(1)', k: '「あそぶ」を押そう', h: '「あそぶ」を おそう' },
      { sel: TP + '.card:nth-child(1) .card-btns .btn.pri', k: 'サンプルの「あそぶ」を押そう', h: 'サンプルの「あそぶ」を おそう' },
      { sel: () => { const r = $$('#scr-setup .su-row')[0]; return r && r.children[3]; }, k: '「みんなで（はやおし）」をえらぼう', h: '「みんなで（はやおし）」を えらぼう' },
      { sel: () => $$('#scr-setup .su-row')[1], next: 1, k: '人数と名前をきめるよ。1人に1つ、キーがきまっているよ', h: 'にんずうと なまえを きめるよ。1にんに 1つ、キーが きまって いるよ' },
      { sel: TP + '.su-go', k: '「スタート」を押そう', h: '「スタート」を おそう' },
      { sel: TP + '.p-pl', next: 1, k: '上にみんなの名前と点数。問題が出たら、はやおし！', h: 'うえに みんなの なまえと てんすう。もんだいが でたら、はやおし！' },
      { sel: () => $$('#scr-play .pchip')[2], keys: ['p'], done: () => P && P.buzz === 2, k: 'きいろの人になって、Pキーを押すか、名前をクリックしよう', h: 'きいろの ひとに なって、Pキーを おすか、なまえを クリック しよう' },
      { sel: () => byText('#scr-play .chb', 'dog'), k: '答えよう！「dog」を押してね', h: 'こたえよう！「dog」を おしてね' },
      { sel: TP + '.fb', next: 1, k: 'いちばんに正解した人に1点！まちがえると、その問題ではもう押せないよ', h: 'いちばんに せいかい した ひとに 1てん！まちがえると、その もんだいでは もう おせないよ' }
    ] },
  { id: 'set2', k: '設定', h: 'せってい', dk: '文字・色・音をかえたり、バックアップをとったりしよう', dh: 'もじ・いろ・おとを かえたり、バックアップを とったり しよう',
    start() { gotoTitle(); },
    steps: [
      { sel: TP + '.btn.tr', k: '右上の「設定」を押そう', h: 'みぎうえの「せってい」を おそう' },
      { sel: '.dlg-set .set-tabs .btn:nth-child(1)', next: 1, k: '「画面」では、ひらがなモード・漢字モード、文字の入れかた、色、文字の大きさをかえられるよ', h: '「がめん」では、ひらがなモード・かんじモード、もじの いれかた、いろ、もじの おおきさを かえられるよ' },
      { sel: '.dlg-set .set-tabs .btn:nth-child(2)', k: '「音」を押そう', h: '「おと」を おそう' },
      { sel: () => $$('.dlg-set .set-row')[0], next: 1, k: 'BGMと効果音の大きさ。自分の音を入れると、あそぶときのBGMにできるよ', h: 'BGMと こうかおんの おおきさ。じぶんの おとを いれると、あそぶ ときの BGMに できるよ' },
      { sel: '.dlg-set .set-tabs .btn:nth-child(3)', k: '「データ」を押そう', h: '「データ」を おそう' },
      { sel: () => $$('.dlg-set .set-data')[0], next: 1, k: 'ブラウザのデータが消えたときのために、ときどきバックアップを書き出そう', h: 'ブラウザの データが きえた ときの ために、ときどき バックアップを かきだそう' }
    ] }
];
/* ---- チュートリアルのいちらん ---- */
function gotoTutMenu() {
  const s = $('#scr-tut'); s.innerHTML = '';
  topBar(s, T('チュートリアル', 'チュートリアル'), () => gotoTitle());
  let clear = {}; try { clear = JSON.parse(localStorage.getItem('qm_tut') || '{}'); } catch (e) {}
  const grid = h('div', { class: 'cards tut-cards' });
  TUT_CH.forEach((c, i) => grid.appendChild(h('div', { class: 'card', onclick: () => { playSE('S:pon'); startTut(c); } },
    h('div', { class: 'tut-top' }, h('span', { class: 'tut-no' }, i + 1), clear[c.id] ? h('span', { class: 'tag smp' }, ic('check'), T('クリア', 'クリア')) : null),
    h('div', { class: 'card-t', 'data-fit': '25,16' }, T(c.k, c.h)),
    h('div', { class: 'tut-d', 'data-fit': '18,12' }, T(c.dk, c.dh)),
    h('div', { class: 'card-btns' }, btn('play', T('はじめる', 'はじめる'), e => { e.stopPropagation(); startTut(c); }, 'sm pri')))));
  s.append(grid, h('div', { class: 'tut-note' }, T('チュートリアルで作ったものは、のこりません。', 'チュートリアルで つくった ものは、のこりません。')));
  showScreen('tut', gotoTutMenu);
}
/* ---- はじめる・おわる ---- */
async function useDB(name) { if (_db) _db.close(); _db = null; DB_NAME = name; }
function wipeDB(name) { return new Promise(r => { const q = indexedDB.deleteDatabase(name); q.onsuccess = q.onerror = q.onblocked = () => r(); }); }
async function startTut(ch) {
  TUT.snap = { PS: clone(PS), LIB: clone(Object.assign({}, LIB, { pick: null })), SETS: clone(SETS) };
  await useDB('quizmaker-tut'); await wipeDB('quizmaker-tut');
  await installSamples(true);
  Object.assign(PS, PDEF, { bgm: null }); // 説明がわかりやすいように、BGMはなし
  Object.assign(LIB, { tab: 'q', folder: 'all', fpage: 0, page: 0, kw: '', tags: [], sort: 'new', pick: null }); SETS.page = 0;
  TUT.on = true; TUT.ch = ch; TUT.i = 0; TUT.prevClick = false;
  buildTutLayer();
  await ch.start();
  runStep();
  cancelAnimationFrame(TUT.raf); TUT.raf = requestAnimationFrame(tutTick);
}
async function endTut(toMenu, cleared) {
  TUT.on = false; cancelAnimationFrame(TUT.raf);
  const L = $('#tut'); if (L) L.remove();
  if (P) { stopTimer(); P = null; }
  document.onkeydown = null; stopBGM();
  Object.assign(PS, TUT.snap.PS); Object.assign(LIB, TUT.snap.LIB); Object.assign(SETS, TUT.snap.SETS);
  if (cleared) { let c = {}; try { c = JSON.parse(localStorage.getItem('qm_tut') || '{}'); } catch (e) {} c[TUT.ch.id] = 1; try { localStorage.setItem('qm_tut', JSON.stringify(c)); } catch (e) {} }
  await useDB('quizmaker'); await wipeDB('quizmaker-tut');
  $$('.modal').forEach(m => m.remove());
  toMenu ? gotoTutMenu() : gotoTitle();
}
/* ---- 暗いまく・あな・ふきだし ---- */
function buildTutLayer() {
  const old = $('#tut'); if (old) old.remove();
  const L = h('div', { id: 'tut' },
    h('div', { class: 'tb tb-t' }), h('div', { class: 'tb tb-b' }), h('div', { class: 'tb tb-l' }), h('div', { class: 'tb tb-r' }),
    h('div', { class: 'thole' }),
    h('div', { class: 'tballoon' },
      h('div', { class: 'tb-head' }, h('span', { class: 'tb-ch' }), h('span', { class: 'tb-n' })),
      h('div', { class: 'tb-msg', 'data-fit': '23,15' }),
      h('div', { class: 'tb-btns' }, btn('x', T('やめる', 'やめる'), () => endTut(true), 'sm tb-quit', T('チュートリアルをやめます', 'チュートリアルを やめます')), h('span', { class: 'tb-next-slot' }))));
  $('#stage').appendChild(L);
}
const resolveEl = st => typeof st.sel === 'function' ? st.sel() : $(st.sel);
function tutSet(L, c, x, y, w, hh) { Object.assign($(c, L).style, { left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, hh) + 'px' }); }
/* 手順の切りかえ：まず全部暗くして、次の場所が出て止まったら、あなとふきだしを出す */
function runStep() {
  const L = $('#tut'), ch = TUT.ch, st = ch.steps[TUT.i];
  if (!st) return tutClear();
  TUT.phase = 'wait'; TUT.stable = 0; TUT.lastR = null; TUT.waitStart = performance.now(); TUT.el = null;
  TUT.beforeDone = !st.before;
  tutDark(L);
}
function tutDark(L) {
  tutSet(L, '.tb-t', 0, 0, 1280, 720); ['.tb-b', '.tb-l', '.tb-r'].forEach(c => tutSet(L, c, 0, 0, 0, 0));
  $('.thole', L).style.display = 'none'; $('.tballoon', L).classList.remove('show');
}
function tutShow(L, st) {
  const ch = TUT.ch;
  $('.tb-ch', L).textContent = T(ch.k, ch.h);
  $('.tb-n', L).textContent = (TUT.i + 1) + ' / ' + ch.steps.length;
  const msg = $('.tb-msg', L); msg.textContent = T(st.k, st.h);
  const slot = $('.tb-next-slot', L); slot.innerHTML = '';
  if (st.next) slot.appendChild(btn('next', T('次へ', 'つぎへ'), () => tutAdvance(false), 'sm pri tb-next', T('次の説明に進みます', 'つぎの せつめいに すすみます')));
  else slot.appendChild(h('div', { class: 'tb-hint' }, ic('pointer'), st.keys ? T('キーを押すか、光っているところをクリック', 'キーを おすか、ひかって いる ところを クリック') : T('光っているところをクリックしよう', 'ひかって いる ところを クリック しよう')));
  $('.thole', L).className = 'thole ' + (st.next ? 'look' : 'press');
  const bl = $('.tballoon', L); bl.classList.remove('show'); void bl.offsetWidth; bl.classList.add('show');
  fitText(msg);
}
function tutPlace(L, r) {
  const p = 6, x = Math.max(0, r.x - p), y = Math.max(0, r.y - p), x2 = Math.min(1280, r.x + r.w + p), y2 = Math.min(720, r.y + r.h + p);
  tutSet(L, '.tb-t', 0, 0, 1280, y); tutSet(L, '.tb-b', 0, y2, 1280, 720 - y2); tutSet(L, '.tb-l', 0, y, x, y2 - y); tutSet(L, '.tb-r', x2, y, 1280 - x2, y2 - y);
  const hole = $('.thole', L); hole.style.display = 'block'; tutSet(L, '.thole', x, y, x2 - x, y2 - y);
  const BW = 600, BH = 188, bl = $('.tballoon', L);
  let by = y2 + 14 + BH <= 712 ? y2 + 14 : y - 14 - BH >= 8 ? y - 14 - BH : (y > 720 - y2 ? 8 : 720 - BH - 8);
  let bx = clamp((x + x2) / 2 - BW / 2, 8, 1280 - BW - 8);
  if (by < y2 && by + BH > y) { if (x >= BW + 24) bx = x - BW - 14; else if (1280 - x2 >= BW + 24) bx = x2 + 14; }
  bl.style.left = bx + 'px'; bl.style.top = by + 'px';
}
function tutTick() {
  if (!TUT.on) return;
  TUT.raf = requestAnimationFrame(tutTick);
  const L = $('#tut'), st = TUT.ch.steps[TUT.i]; if (!L || !st) return;
  if (st.done && st.done()) { tutAdvance(false); return; }
  const el = resolveEl(st);
  if (!vis(el)) {
    if (TUT.phase === 'show') { TUT.phase = 'wait'; TUT.waitStart = performance.now(); tutDark(L); }
    tutWatch(); return;
  }
  const r = stageRect(el), lr = TUT.lastR;
  TUT.stable = lr && Math.abs(lr.x - r.x) < 0.5 && Math.abs(lr.y - r.y) < 0.5 && Math.abs(lr.w - r.w) < 0.5 && Math.abs(lr.h - r.h) < 0.5 ? TUT.stable + 1 : 0;
  TUT.lastR = r; TUT.el = el;
  if (TUT.phase === 'wait') {
    if (TUT.stable >= 4) {
      // 準備（文字を自動で入れるなど）は、画面が落ちついてから。そのあと、もう一度落ちつくのを待つ
      if (!TUT.beforeDone) { TUT.beforeDone = true; TUT.prevClick = false; try { st.before(); } catch (e) { console.error(e); } TUT.stable = 0; TUT.lastR = null; return; }
      TUT.phase = 'show'; tutPlace(L, r); tutShow(L, st);
    } else tutWatch();
    return;
  }
  tutPlace(L, r);
}
/* 押したのに次の画面が出ないときは、1つ前にもどして、もういちど押してもらう */
function tutWatch() {
  if (!TUT.prevClick || performance.now() - TUT.waitStart < 3500 || TUT.i === 0) return;
  TUT.prevClick = false; TUT.i--; toast(T('もういちど押してみてね', 'もういちど おして みてね')); runStep();
}
function tutAdvance(byClick) { if (!TUT.on) return; TUT.prevClick = byClick; TUT.i++; runStep(); }
function tutClear() {
  cancelAnimationFrame(TUT.raf);
  const L = $('#tut'); L.innerHTML = '';
  playSE('S:fanfare');
  L.appendChild(h('div', { class: 'tb tb-all' }));
  L.appendChild(h('div', { class: 'tclear' }, ic('trophy', 72), h('div', { class: 'tc-t' }, T('クリア！', 'クリア！')),
    h('div', { class: 'tc-s', 'data-fit': '22,14' }, T('「' + TUT.ch.k + '」ができるようになったよ', '「' + TUT.ch.h + '」が できるように なったよ')),
    h('div', { class: 'dlg-btns' }, btn('list', T('チュートリアルをえらぶ', 'チュートリアルを えらぶ'), () => endTut(true, true), 'pri'), btn('home', T('タイトルへ', 'タイトルへ'), () => endTut(false, true)))));
  fitAll(L);
}
/* 光っているところを押したら、すぐ次の手順へ（ふきだしのボタンはのぞく） */
document.addEventListener('click', e => {
  if (!TUT.on || TUT.phase !== 'show' || !TUT.el) return;
  const st = TUT.ch.steps[TUT.i]; if (!st || st.next || st.done) return;
  if (e.target.closest && e.target.closest('#tut')) return;
  if (TUT.el.contains(e.target) && tutAllowed(e)) tutAdvance(true);
}, true);
/* キーは、その手順で使うものだけ通す（日本語入力がオンでも効くように e.code も見る） */
window.addEventListener('keydown', e => {
  if (!TUT.on) return;
  const st = TUT.ch.steps[TUT.i];
  const k = (e.key || '').toLowerCase(), c = (e.code || '').toLowerCase().replace('key', '');
  if (st && st.keys && TUT.phase === 'show' && (st.keys.includes(k) || st.keys.includes(c))) return;
  e.stopPropagation(); e.preventDefault();
}, true);
/* 押させたいところ以外は、クリックも長押しもすべて止める（光っている場所の中にある別のボタンも止める） */
function tutAllowed(e) {
  if (e.target.closest && e.target.closest('#tut')) return true;          // ふきだしのボタン
  if (e.target.closest && e.target.closest('#toast,#tip')) return true;
  const st = TUT.ch && TUT.ch.steps[TUT.i];
  if (!st || TUT.phase !== 'show' || !TUT.el || st.next) return false;    // 見るだけの手順・待っている間はなにも押せない
  if (!TUT.el.contains(e.target)) return false;
  // 光っているのがボタンそのものならOK。カードなどの中にある小さいボタンは止める
  const b = e.target.closest('button,input,textarea,[onclick]');
  return !b || b === TUT.el || !TUT.el.contains(b) || b.contains(TUT.el);
}
for (const ev of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'contextmenu', 'touchstart']) {
  window.addEventListener(ev, e => {
    if (!TUT.on || tutAllowed(e)) return;
    e.stopPropagation(); e.preventDefault();
  }, { capture: true, passive: false });
}
