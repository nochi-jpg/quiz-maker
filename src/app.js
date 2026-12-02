/* ===== 画面の切りかえ・タイトル・設定 ===== */
const COARSE = matchMedia('(pointer:coarse)').matches;
let FIT_LAST = { w: 0, h: 0 };
const APP = { scr: 'title', redraw: null };
function fitStage() {
  const st = $('#stage'), W = 1280, H = 720, vw = innerWidth, vh = innerHeight;
  const typing = COARSE && document.activeElement && document.activeElement.matches && document.activeElement.matches('input,textarea');
  if (typing && vw === FIT_LAST.w && vh < FIT_LAST.h) return;
  FIT_LAST = { w: vw, h: vh };
  const s = Math.min(vw / W, vh / H);
  st.style.transform = `translate(${(vw - W * s) / 2}px,${(vh - H * s) / 2}px) scale(${s})`;
}
const FS_OK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
async function toggleFull() {
  try {
    if (!isFull()) { const el = document.documentElement; await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen()); try { await screen.orientation.lock('landscape'); } catch (e) {} }
    else await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());
  } catch (e) { toast(T('全画面にできませんでした', 'ぜんがめんに できませんでした')); }
}
/* 画面を出す。redraw はモードや色を変えたときに描きなおす関数 */
function showScreen(name, redraw) {
  $$('.screen').forEach(s => s.classList.toggle('show', s.id === 'scr-' + name));
  $$('.modal').forEach(m => m.remove()); hideTip();
  APP.scr = name; if (redraw) APP.redraw = redraw;
  requestAnimationFrame(() => fitAll($('#scr-' + name)));
}
/* どの画面でも同じ場所：左上＝もどる、右上＝設定 */
function topBar(s, title, onBack, opts = {}) {
  s.append(onBack ? btn('back', opts.backLabel || T('もどる', 'もどる'), onBack, 'tl') : null,
    h('div', { class: 'sc-title', 'data-fit': '28,18' }, title),
    opts.noSet ? null : btn('gear', T('設定', 'せってい'), () => openSettings(), 'tr'));
}
/* ---- ロゴ（SVG） ---- */
function logoEl() {
  return h('div', { class: 'tt-logo', html: `<svg viewBox="0 0 600 300" width="492" height="246">
    <g transform="translate(300 92)">
      <path d="M-58 -62h116a22 22 0 0 1 22 22v62a22 22 0 0 1 -22 22h-50l-26 26v-26h-40a22 22 0 0 1 -22 -22v-62a22 22 0 0 1 22 -22z" fill="var(--brand)"/>
      <text x="0" y="4" text-anchor="middle" dominant-baseline="middle" font-size="96" font-weight="bold" fill="#fff" font-family="Arial,sans-serif">?</text>
    </g>
    <text x="300" y="212" text-anchor="middle" font-size="64" font-weight="bold" fill="var(--brand)" font-family="Arial Rounded MT Bold,Arial,sans-serif" letter-spacing="2">Quiz Maker</text>
    <text x="300" y="268" text-anchor="middle" font-size="36" font-weight="bold" fill="#5a6a90" font-family="BIZ UDPGothic,sans-serif" letter-spacing="6">クイズメーカー</text>
  </svg>` });
}
/* タイトルの大きいメニュー（アイコン・名前・せつめい） */
function menuCard(icon, label, desc, fn, cls) {
  return h('button', { class: 'mcard ' + cls, onclick: () => { hideTip(); playSE('S:kettei'); fn(); } },
    h('div', { class: 'mc-ic' }, ic(icon, 44)), h('div', { class: 'mc-l' }, label), h('div', { class: 'mc-d', 'data-fit': '17,12' }, desc));
}
/* ---- タイトル ---- */
function gotoTitle() {
  stopBGM();
  const s = $('#scr-title'); s.innerHTML = '';
  s.append(logoEl(),
    h('div', { class: 'tt-btns' },
      menuCard('play', T('あそぶ', 'あそぶ'), T('セットをえらんでクイズを解く。ひとりでも、みんなでも', 'セットを えらんで クイズを とく。ひとりでも、みんなでも'), () => gotoSets('play'), 'm-play'),
      menuCard('pencil', T('つくる', 'つくる'), T('問題を作って、セット（プレイリスト）にまとめる', 'もんだいを つくって、セット（プレイリスト）に まとめる'), () => gotoLib(), 'm-make'),
      menuCard('load', T('よみこむ', 'よみこむ'), T('友だちからもらったクイズのファイルを入れる', 'ともだちから もらった クイズの ファイルを いれる'), () => importDialog(), 'm-load')),
    btn('cap', T('チュートリアル', 'チュートリアル'), () => gotoTutMenu(), 'tt-tut'),
    FS_OK ? btn('expand', T('全画面', 'ぜんがめん'), () => toggleFull(), 'tl') : null,
    btn('gear', T('設定', 'せってい'), () => openSettings(), 'tr'),
    h('div', { class: 'tt-author' }, T('作者　K.nom', 'さくしゃ　K.nom')),
    h('div', { class: 'tt-ver' }, APP_VER));
  showScreen('title', gotoTitle);
}
/* ---- はじめての起動：もじ・入力をえらぶ ---- */
async function firstRun() {
  const kana = await ask('もじを えらんでください／文字をえらんでください', [
    { label: 'ひらがなモード', value: true, icon: 'text', cls: 'pri' }, { label: '漢字モード', value: false, icon: 'book' }],
  'ひらがなモード：せつめいが ぜんぶ ひらがなに なります\n漢字モード：説明に漢字を使います\n（あとで「設定」から かえられます）');
  SET.kana = kana; saveSet();
  const kb = await ask(T('文字の入れ方をえらんでください', 'もじの いれかたを えらんでください'), [
    { label: T('ローマ字入力', 'ローマじにゅうりょく'), value: 'romaji', icon: 'text' },
    { label: T('ひらがなボタン', 'ひらがなボタン'), value: 'kana', icon: 'box' }],
  T('ひらがなボタン：画面のボタンを押して文字を入れます（キーボードでも入れられます）\n（あとで「設定」から変えられます）',
    'ひらがなボタン：がめんの ボタンを おして もじを いれます（キーボードでも いれられます）\n（あとで「せってい」から かえられます）'));
  SET.kb = kb; SET.first = false; saveSet();
}
/* ---- 設定 ---- */
function openSettings(tab = 'look') {
  let m;
  const body = h('div', { class: 'set-body' });
  const tabs = h('div', { class: 'set-tabs' });
  const row = (label, ...kids) => h('div', { class: 'set-row' }, h('div', { class: 'set-l' }, label), ...kids);
  const opt = (label, on, fn) => btn(null, label, fn, on ? 'on' : '', on ? T('今この設定です', 'いま この せっていです') : T('押すとこの設定にかわります', 'おすと この せっていに かわります'));
  const reopen = t => { closeModal(m); applyTheme(); if (APP.redraw) APP.redraw(); openSettings(t); };
  async function draw() {
    tabs.innerHTML = ''; body.innerHTML = '';
    for (const [k, l] of [['look', T('画面', 'がめん')], ['sound', T('音', 'おと')], ['data', T('データ', 'データ')]])
      tabs.appendChild(btn(null, l, () => { tab = k; draw(); }, tab === k ? 'on' : ''));
    if (tab === 'look') {
      body.append(
        row(T('文字', 'もじ'), opt('ひらがなモード', SET.kana, () => { SET.kana = true; saveSet(); reopen('look'); }), opt('漢字モード', !SET.kana, () => { SET.kana = false; saveSet(); reopen('look'); })),
        row(T('文字の入れ方', 'もじの いれかた'), opt(T('ローマ字入力', 'ローマじにゅうりょく'), SET.kb === 'romaji', () => { SET.kb = 'romaji'; saveSet(); reopen('look'); }),
          opt(T('ひらがなボタン', 'ひらがなボタン'), SET.kb === 'kana', () => { SET.kb = 'kana'; saveSet(); reopen('look'); })),
        row(T('差し色', 'さしいろ'), h('div', { class: 'swatches' }, COLORS.map((c, i) =>
          h('button', { class: 'sw' + (SET.color === i ? ' on' : ''), style: `--c:${c.c}`, onclick: () => { SET.color = i; saveSet(); reopen('look'); } },
            h('span', { class: 'sw-dot' }), h('span', null, T(c.k, c.h)))))),
        row(T('文字の大きさ', 'もじの おおきさ'), ...[T('小', 'しょう'), T('中', 'ちゅう'), T('大', 'だい')].map((l, i) => opt(l, SET.uifs === i, () => { SET.uifs = i; saveSet(); reopen('look'); }))));
    } else if (tab === 'sound') {
      const vol = k => [T('大', 'だい'), T('中', 'ちゅう'), T('小', 'しょう'), T('なし', 'なし')].map((l, i) => opt(l, SET[k] === i, () => { SET[k] = i; saveSet(); auVol(); if (k === 'se') playSE('S:seikai'); draw(); }));
      body.append(row(T('BGMの音量', 'BGMの おんりょう'), ...vol('bgm')), row(T('効果音の音量', 'こうかおんの おんりょう'), ...vol('se')));
      const snd = (await dbAll('sounds')).sort((a, b) => a.created - b.created);
      const list = h('div', { class: 'snd-list' });
      snd.slice(0, 6).forEach(x => list.appendChild(h('div', { class: 'snd-item' },
        h('div', { class: 'snd-n' }, x.name), h('div', { class: 'snd-s' }, fmtSize(x.size)),
        btn('play', T('きく', 'きく'), () => previewSound('U:' + x.id), 'xs'),
        btn('trash', T('消す', 'けす'), async () => { if (await okAsk(T('「' + x.name + '」を消しますか？', '「' + x.name + '」を けしますか？'))) { await dbDel('sounds', x.id); stopBGM(); draw(); } }, 'xs dng'))));
      if (!snd.length) list.appendChild(h('div', { class: 'hint' }, T('まだありません。自分の音（mp3など）を入れると、あそぶときのBGMにえらべます。この端末の中だけで使います。', 'まだ ありません。じぶんの おと（mp3など）を いれると、あそぶときの BGMに えらべます。この たんまつの なかだけで つかいます。')));
      body.append(h('div', { class: 'set-row' }, h('div', { class: 'set-l' }, T('自分で入れた音', 'じぶんで いれた おと')),
        snd.length < 6 ? btn('plus', T('音を入れる', 'おとを いれる'), async () => { await addSounds(); draw(); }, 'wide') : btnOff('plus', T('音を入れる', 'おとを いれる'), T('6こまでです', '6こ までです'), 'wide')), list);
    } else {
      body.append(
        h('div', { class: 'hint' }, T('ブラウザのデータが消えてしまったときのために、ときどきバックアップを書き出しておきましょう。（自分で入れた音は入りません）', 'ブラウザの データが きえて しまった ときの ために、ときどき バックアップを かきだして おきましょう。（じぶんで いれた おとは はいりません）')),
        h('div', { class: 'set-data' },
          btn('down', T('バックアップを書き出す', 'バックアップを かきだす'), () => exportBackup()),
          btn('up', T('バックアップを読みこむ', 'バックアップを よみこむ'), async () => { closeModal(m); await importDialog(); })),
        h('div', { class: 'set-data' }, btn('refresh', T('サンプルを元にもどす', 'サンプルを もとに もどす'), async () => {
          if (!await okAsk(T('サンプルのセットと問題を元にもどしますか？', 'サンプルの セットと もんだいを もとに もどしますか？'), T('サンプルをなおしていたら、その変更は消えます', 'サンプルを なおして いたら、その へんこうは きえます'))) return;
          await installSamples(true); toast(T('サンプルを元にもどしました', 'サンプルを もとに もどしました')); if (APP.redraw && APP.scr !== 'title') APP.redraw();
        })),
        FS_OK ? h('div', { class: 'set-data' }, btn('expand', T('全画面にする／もどす', 'ぜんがめんに する／もどす'), () => toggleFull())) : null,
        h('div', { class: 'set-note' }, 'クイズメーカー ' + APP_VER + '　' + T('作者', 'さくしゃ') + ' K.nom'));
    }
    fitAll(m);
  }
  m = openModal(h('div', { class: 'dlg dlg-set' },
    h('div', { class: 'dlg-title' }, T('設定', 'せってい')), tabs, body,
    h('div', { class: 'dlg-btns' }, btn('check', T('とじる', 'とじる'), () => { closeModal(m); stopBGM(); }, 'pri'))));
  draw();
}
async function addSounds() {
  const fs = await pickFiles('audio/*');
  for (const f of fs) {
    if (f.size > 8 * 1048576) { toast(T('大きすぎます（8MBまで）', 'おおきすぎます（8MBまで）')); continue; }
    const data = await readAsDataURL(f);
    await dbPut('sounds', { id: uid(), name: f.name.replace(/\.[^.]+$/, '').slice(0, 20), data, size: f.size, created: Date.now() });
  }
}
async function previewSound(id) {
  if (AU.bgmId === id) { stopBGM(); return; }
  await playBGM(id);
}
/* ---- 起動 ---- */
async function boot() {
  applyTheme(); fitStage();
  try { await installSamples(); } catch (e) { console.error('samples', e); }
  addEventListener('resize', fitStage);
  document.addEventListener('fullscreenchange', () => setTimeout(fitStage, 60));
  document.addEventListener('pointerdown', () => auInit(), { once: true });
  gotoTitle();
  if (SET.first) { await firstRun(); gotoTitle(); }
}
window.addEventListener('DOMContentLoaded', boot);
