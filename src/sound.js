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
/* クイズ用の効果音：問題が出た・正解（ピンポーン）・まちがい（ブブー） */
for (const [id, name, fn] of [
  ['q_deru', '問題', (d, t) => {
    noise(d, t, 0.12, { ft: 'highpass', f: 3000, vol: 0.12 });
    for (const f of [523, 659, 784]) tone(d, t, f, 0.12, { type: 'square', vol: 0.06, lp: 3500 });
    for (const f of [698, 880, 1047]) tone(d, t + 0.16, f, 0.42, { type: 'square', vol: 0.06, lp: 3500, rev: 0.3 });
    tone(d, t + 0.16, 130, 0.3, { to: 50, vol: 0.4 });
  }],
  ['q_pinpon', 'ピンポーン', (d, t) => { tone(d, t, 1319, 0.36, { vol: 0.32, rev: 0.25 }); tone(d, t + 0.34, 1047, 0.9, { vol: 0.32, rev: 0.4 }); tone(d, t, 2637, 0.3, { vol: 0.04 }); tone(d, t + 0.34, 2093, 0.6, { vol: 0.04 }); }],
  ['q_bubu', 'ブブー', (d, t) => { tone(d, t, 150, 0.26, { type: 'square', vol: 0.16, lp: 1400, r: 0.02 }); tone(d, t + 0.32, 150, 0.5, { type: 'square', vol: 0.16, lp: 1400, r: 0.05 }); tone(d, t, 152, 0.26, { type: 'sawtooth', vol: 0.06, lp: 900 }); tone(d, t + 0.32, 152, 0.5, { type: 'sawtooth', vol: 0.06, lp: 900 }); }]
]) SE_MAP['S:' + id] = [id, name, fn];
