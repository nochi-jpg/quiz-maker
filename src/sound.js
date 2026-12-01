/* ===== 音のつなぎ：自分で入れた音（U:id）・クイズ用のBGM ===== */
const MEDIA = {};
const _playBGM0 = playBGM;
playBGM = async function (id) {
  if (id && id.startsWith('U:') && !MEDIA[id]) { const r = await dbGet('sounds', id.slice(2)); if (!r) return; MEDIA[id] = r.data; }
  return _playBGM0(id);
};
/* あそぶときにえらべる内蔵BGM */
const QUIZ_BGM = [
  ['nichijou', '日常', 'にちじょう'], ['tanoshii', '楽しい', 'たのしい'], ['gakkou', '学校', 'がっこう'], ['honobono', 'ほのぼの', 'ほのぼの'],
  ['komikaru', 'コミカル', 'コミカル'], ['party', 'パーティー', 'パーティー'], ['march', 'マーチ', 'マーチ'], ['tanken', '探検', 'たんけん'],
  ['nazo', 'なぞ', 'なぞ'], ['kinchou', 'きんちょう', 'きんちょう'], ['oikakekko', 'おいかけっこ', 'おいかけっこ'], ['race', 'レース', 'レース'],
  ['taikai', '大会', 'たいかい'], ['battle', 'バトル', 'バトル'], ['pinch', 'ピンチ', 'ピンチ'], ['boss', 'ボス戦', 'ボスせん']
].filter(b => BGM_MAP['M:' + b[0]]);
async function bgmLabel(id) {
  if (!id) return T('なし', 'なし');
  if (id.startsWith('M:')) { const b = QUIZ_BGM.find(x => 'M:' + x[0] === id); return b ? T(b[1], b[2]) : T('なし', 'なし'); }
  const r = await dbGet('sounds', id.slice(2)); return r ? r.name : T('なし', 'なし');
}
/* BGMをえらぶ */
function pickBGM(cur) {
  return new Promise(async res => {
    let m, sel = cur || null;
    const user = (await dbAll('sounds')).sort((a, b) => a.created - b.created);
    const items = [[null, T('なし', 'なし')], ...QUIZ_BGM.map(b => ['M:' + b[0], T(b[1], b[2])]), ...user.map(u => ['U:' + u.id, u.name])];
    const grid = h('div', { class: 'bgm-grid' });
    const draw = () => {
      grid.innerHTML = '';
      items.forEach(([id, name]) => grid.appendChild(h('button', { class: 'bgm-c' + (sel === id ? ' on' : ''), 'data-fit': '18,12', onclick: () => { sel = id; if (id) playBGM(id); else stopBGM(); draw(); } },
        ic(id && id.startsWith('U:') ? 'user' : id ? 'music' : 'stop'), h('span', null, name))));
      fitAll(grid);
    };
    draw();
    const done = v => { stopBGM(); closeModal(m); res(v); };
    m = openModal(h('div', { class: 'dlg dlg-bgm' }, h('div', { class: 'dlg-title' }, T('BGMをえらぶ（押すと音が鳴ります）', 'BGMを えらぶ（おすと おとが なります）')), grid,
      h('div', { class: 'dlg-btns' }, btn('check', T('これにする', 'これに する'), () => done(sel), 'pri'), btn('x', T('やめる', 'やめる'), () => done(undefined)))));
  });
}
