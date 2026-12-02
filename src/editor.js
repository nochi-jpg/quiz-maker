/* ===== 問題をつくる・なおす ===== */
const E = { q: null, o: null, orig: '' };
async function openEditor(q, o = {}) {
  E.q = q ? fillQ(q) : newQ('choice');
  if (!q) { E.q.folder = o.folder || ''; E.q.author = (await dbGet('meta', 'author')) || ''; }
  E.o = o; E.isNew = !q; E.orig = JSON.stringify(cleanQ(E.q));
  drawEditor();
}
const edDirty = () => JSON.stringify(cleanQ(E.q)) !== E.orig;
async function edBack() {
  if (edDirty()) {
    const v = await ask(T('ほぞんしていない変更があります', 'ほぞん していない へんこうが あります'), [
      { label: T('ほぞんする', 'ほぞん する'), value: 'save', icon: 'save', cls: 'pri' }, { label: T('ほぞんしない', 'ほぞん しない'), value: 'drop', icon: 'trash' }, { label: T('もどらない', 'もどらない'), value: 'stay', icon: 'x' }]);
    if (v === 'stay') return;
    if (v === 'save' && !await edSave()) return;
  }
  E.o.onDone ? E.o.onDone() : gotoLib();
}
async function edSave() {
  const q = E.q, err = checkQ(q);
  if (err) { toast(err, 3000); playSE('S:beep'); return false; }
  q.updated = Date.now();
  if (E.o.onSave) await E.o.onSave(q);
  else await dbPut('q', cleanQ(q));
  await addTags(q.tags);
  E.orig = JSON.stringify(cleanQ(q)); E.isNew = false;
  playSE('S:kettei'); toast(T('ほぞんしました', 'ほぞん しました'));
  return true;
}
function drawEditor() {
  const q = E.q, s = $('#scr-edit'); s.innerHTML = '';
  topBar(s, E.isNew ? T('問題を作る', 'もんだいを つくる') : T('問題をなおす', 'もんだいを なおす'), () => edBack());
  // 形式
  s.appendChild(h('div', { class: 'ty-row' }, TYPES.map(t => h('button', { class: 'ty-b' + (q.type === t.id ? ' on' : ''), 'data-tip': T(t.k, t.h) + '：' + typeDesc(t.id), onclick: () => { playSE('S:pon'); q.type = t.id; drawEditor(); } },
    ic(t.icon), h('span', { 'data-fit': '17,11' }, T(t.k, t.h))))));
  // 左：問題文・画像・かいせつ・タグ・フォルダ
  const L = h('div', { class: 'panel ed-l' });
  L.append(h('div', { class: 'p-cap' }, q.type === 'spot' || q.type === 'blank' ? T('問題文（なくてもよい）', 'もんだいぶん（なくても よい）') : T('問題文', 'もんだいぶん')),
    field(q.q, v => q.q = v, { multi: 1, max: 120, cls: 'ed-q', label: T('問題文', 'もんだいぶん'), ph: T('れい：日本でいちばん高い山は？', 'れい：にほんで いちばん たかい やまは？') }));
  const imgBox = h('div', { class: 'ed-img' }, q.img ? h('img', { src: q.img }) : h('div', { class: 'ed-noimg' }, ic('image', 36)));
  L.append(h('div', { class: 'p-cap' }, q.type === 'spot' ? T('画像（ひつよう）', 'がぞう（ひつよう）') : T('画像（なくてもよい）', 'がぞう（なくても よい）')),
    h('div', { class: 'ed-imgrow' }, imgBox, h('div', { class: 'ed-imgbtns' },
      btn('image', T('画像をえらぶ', 'がぞうを えらぶ'), async () => {
        const [f] = await pickFiles('image/*', false); if (!f) return;
        try { const r = await shrinkImage(await readAsDataURL(f)); q.img = r.data; drawEditor(); } catch (e) { toast(T('この画像は使えません', 'この がぞうは つかえません')); }
      }, 'sm'),
      q.img ? btn('trash', T('画像を消す', 'がぞうを けす'), () => { q.img = null; drawEditor(); }, 'sm dng') : btnOff('trash', T('画像を消す', 'がぞうを けす'), T('画像がありません', 'がぞうが ありません'), 'sm'))));
  L.append(h('div', { class: 'p-cap' }, T('かいせつ（なくてもよい）', 'かいせつ（なくても よい）')),
    field(q.expl, v => q.expl = v, { multi: 1, max: 120, cls: 'ed-ex', label: T('かいせつ', 'かいせつ') }));
  L.append(h('div', { class: 'ed-tagrow' }, h('div', { class: 'p-cap' }, T('タグ', 'タグ')),
    h('div', { class: 'tags ed-tags' }, q.tags.length ? q.tags.map(t => h('span', { class: 'tag' }, tagName(t))) : h('span', { class: 'hint' }, T('なし', 'なし'))),
    btn('tag', T('タグをつける', 'タグを つける'), async () => { const r = await tagPicker(q.tags, { canAdd: true }); if (r) { q.tags = r; drawEditor(); } }, 'sm')));
  if (!E.o.onSave) L.append(h('div', { class: 'ed-tagrow' }, h('div', { class: 'p-cap' }, T('フォルダ', 'フォルダ')), h('div', { class: 'ed-fold' }, ic('folder'), h('span', { class: 'ed-fn' }, '…')),
    btn('move', T('フォルダをかえる', 'フォルダを かえる'), async () => { const f = await pickFolder(T('どのフォルダに入れますか？', 'どの フォルダに いれますか？')); if (f !== null) { q.folder = f; drawEditor(); } }, 'sm')));
  folders().then(fs => { const el = $('.ed-fn', L); if (el) el.textContent = folderName(fs, q.folder || 'none'); });
  // 右：答えのつくりかた
  const R = h('div', { class: 'panel ed-r' }, h('div', { class: 'p-h' }, ic(TYPE_MAP[q.type].icon), h('span', { class: 'ph-t' }, typeName(q.type)), h('span', { class: 'ph-d', 'data-fit': '16,12' }, T('あそぶ人は：', 'あそぶ ひとは：') + typeDesc(q.type))));
  (ED_TYPE[q.type])(R, q);
  s.append(L, R);
  s.appendChild(h('div', { class: 'ed-foot' },
    h('div', { class: 'ed-note', 'data-fit': '17,12' }, E.o.note || ''),
    btn('play', T('ためす', 'ためす'), () => { const err = checkQ(q); if (err) { toast(err, 3000); return; } playQuiz({ set: { id: 'preview', title: '', qs: [cleanQ(q)] }, preview: true, onExit: () => drawEditor() }); }),
    btn('save', T('ほぞんする', 'ほぞん する'), async () => { if (await edSave()) drawEditor(); }, 'pri'),
    btn('check', T('ほぞんして終わる', 'ほぞんして おわる'), async () => { if (await edSave()) (E.o.onDone ? E.o.onDone() : gotoLib()); })));
  showScreen('edit', drawEditor);
}
/* 1行ぶんの入力＋消すボタン */
function rowField(val, onch, o, onDel) {
  return h('div', { class: 'ed-line' }, o.no != null ? h('div', { class: 'ed-no' }, o.no) : null, field(val, onch, Object.assign({ cls: 'sm' }, o)),
    onDel ? btn('x', null, onDel, 'xs ic-only dng') : h('div', { class: 'ic-gap' }));
}
const ED_TYPE = {
  choice(R, q) {
    R.append(h('div', { class: 'ed-cnt' }, h('span', { class: 'p-cap' }, T('選択肢の数', 'せんたくしの かず')),
      [2, 3, 4].map(n => btn(null, String(n), () => { q.nChoice = n; if (q.ans >= n) q.ans = 0; drawEditor(); }, 'sm ed-n' + (q.nChoice === n ? ' on' : '')))),
    h('div', { class: 'hint' }, T('正解の選択肢の左の丸を押してください', 'せいかいの せんたくしの ひだりの まるを おしてください')));
    for (let i = 0; i < q.nChoice; i++) R.appendChild(h('div', { class: 'ed-line' },
      h('button', { class: 'ed-ok' + (q.ans === i ? ' on' : ''), 'data-tip': T('この選択肢を正解にします', 'この せんたくしを せいかいに します'), onclick: () => { playSE('S:pon'); q.ans = i; drawEditor(); } }, ic(q.ans === i ? 'maru' : 'maru'), h('span', null, q.ans === i ? T('正解', 'せいかい') : '')),
      field(q.choices[i], v => q.choices[i] = v, { cls: 'sm', max: 30, label: T('選択肢', 'せんたくし') + (i + 1) })));
  },
  ox(R, q) {
    R.append(h('div', { class: 'p-cap' }, T('正解はどっち？', 'せいかいは どっち？')),
      h('div', { class: 'ed-ox' },
        h('button', { class: 'oxb' + (q.ox ? ' on' : ''), 'data-tip': T('〇を正解にします', 'まるを せいかいに します'), onclick: () => { playSE('S:pon'); q.ox = true; drawEditor(); } }, ic('maru', 90)),
        h('button', { class: 'oxb' + (!q.ox ? ' on' : ''), 'data-tip': T('×を正解にします', 'ばつを せいかいに します'), onclick: () => { playSE('S:pon'); q.ox = false; drawEditor(); } }, ic('batsu', 90))));
  },
  word(R, q) {
    R.append(h('div', { class: 'hint' }, T('正解を書きます。べつの書き方（ひらがな・漢字など）も5つまで入れられます。', 'せいかいを かきます。べつの かきかた（ひらがな・かんじ など）も 5つまで いれられます。')));
    q.answers.forEach((a, i) => R.appendChild(rowField(a, v => q.answers[i] = v, { max: 30, label: T('正解', 'せいかい') + (i + 1), no: i + 1 }, q.answers.length > 1 ? () => { q.answers.splice(i, 1); drawEditor(); } : null)));
    R.append(q.answers.length < 5 ? btn('plus', T('書き方をふやす', 'かきかたを ふやす'), () => { q.answers.push(''); drawEditor(); }, 'sm ed-add') : btnOff('plus', T('書き方をふやす', 'かきかたを ふやす'), T('5つまでです', '5つ までです'), 'sm ed-add'),
      h('div', { class: 'ed-tog' }, btn(q.kanaEq ? 'check' : 'x', T('カタカナとひらがなを同じにする', 'カタカナと ひらがなを おなじに する'), () => { q.kanaEq = !q.kanaEq; drawEditor(); }, 'sm' + (q.kanaEq ? ' on' : ''))));
  },
  num(R, q) {
    R.append(h('div', { class: 'p-cap' }, T('正解の数字', 'せいかいの すうじ')), field(q.num, v => q.num = v, { cls: 'ed-num', max: 16, label: T('正解の数字', 'せいかいの すうじ') }),
      h('div', { class: 'p-cap' }, T('たんい（なくてもよい。れい：cm、こ）', 'たんい（なくても よい。れい：cm、こ）')), field(q.unit, v => q.unit = v, { cls: 'ed-num', max: 8, label: T('たんい', 'たんい') }),
      h('div', { class: 'hint' }, T('小数（0.5）や分数（1/2）も書けます。', 'しょうすう（0.5）や ぶんすう（1/2）も かけます。')));
  },
  line(R, q) {
    R.append(h('div', { class: 'hint' }, T('左と右で正しい組を書きます。あそぶときは右がシャッフルされます。', 'ひだりと みぎで ただしい くみを かきます。あそぶ ときは みぎが シャッフル されます。')));
    q.pairs.forEach((p, i) => R.appendChild(h('div', { class: 'ed-line' },
      field(p[0], v => p[0] = v, { cls: 'sm ed-pl', max: 20, label: T('左', 'ひだり') + (i + 1) }), h('div', { class: 'ed-link' }, ic('link')),
      field(p[1], v => p[1] = v, { cls: 'sm ed-pl', max: 20, label: T('右', 'みぎ') + (i + 1) }),
      q.pairs.length > 2 ? btn('x', null, () => { q.pairs.splice(i, 1); drawEditor(); }, 'xs ic-only dng') : h('div', { class: 'ic-gap' }))));
    R.append(q.pairs.length < 5 ? btn('plus', T('組をふやす', 'くみを ふやす'), () => { q.pairs.push(['', '']); drawEditor(); }, 'sm ed-add') : btnOff('plus', T('組をふやす', 'くみを ふやす'), T('5組までです', '5くみ までです'), 'sm ed-add'));
  },
  order(R, q) {
    R.append(h('div', { class: 'hint' }, T('正しい順に上から書きます。あそぶときはシャッフルされます。', 'ただしい じゅんに うえから かきます。あそぶ ときは シャッフル されます。')));
    q.items.forEach((a, i) => R.appendChild(rowField(a, v => q.items[i] = v, { max: 20, label: (i + 1) + T('番目', 'ばんめ'), no: i + 1 }, q.items.length > 3 ? () => { q.items.splice(i, 1); drawEditor(); } : null)));
    R.append(q.items.length < 6 ? btn('plus', T('ふやす', 'ふやす'), () => { q.items.push(''); drawEditor(); }, 'sm ed-add') : btnOff('plus', T('ふやす', 'ふやす'), T('6こまでです', '6こ までです'), 'sm ed-add'));
  },
  blank(R, q) {
    const insBtn = inp => btn('blank', T('【 】を入れる', '【 】を いれる'), () => {
      const s0 = inp.selectionStart ?? inp.value.length, e0 = inp.selectionEnd ?? s0, mid = inp.value.slice(s0, e0);
      inp.setRangeText('【' + mid + '】', s0, e0, 'end'); if (!mid) { const p = inp.selectionStart - 1; inp.setSelectionRange(p, p); }
      inp.dispatchEvent(new Event('input')); inp.focus();
    }, 'sm ed-ins');
    const ta = field(q.text, v => { q.text = v; prev(); }, { multi: 1, max: 120, cls: 'ed-bt', label: T('文（答えを【 】でかこむ）', 'ぶん（こたえを 【 】で かこむ）'), extra: insBtn });
    const pv = h('div', { class: 'ed-bprev' });
    const prev = () => { const a = blankAnswers(q.text); pv.textContent = a.length ? T('答え：', 'こたえ：') + a.join('、') : T('【 】がまだありません', '【 】が まだ ありません'); };
    prev();
    R.append(h('div', { class: 'p-cap' }, T('文（答えにしたいところを【 】でかこむ）', 'ぶん（こたえに したい ところを 【 】で かこむ）')), ta,
      h('div', { class: 'ed-brow' }, SET.kb === 'kana' ? h('div', { class: 'hint' }, T('【 】は入力の画面で入れられます', '【 】は にゅうりょくの がめんで いれられます')) : insBtn(ta), pv),
      h('div', { class: 'p-cap' }, T('ひっかけのことば（なくてもよい・4つまで）', 'ひっかけの ことば（なくても よい・4つまで）')));
    const dg = h('div', { class: 'ed-dum' });
    for (let i = 0; i < 4; i++) dg.appendChild(field(q.dummies[i] || '', v => { q.dummies[i] = v; q.dummies = q.dummies.map(x => x || ''); }, { cls: 'sm', max: 12, label: T('ひっかけ', 'ひっかけ') + (i + 1) }));
    R.appendChild(dg);
  },
  spot(R, q) {
    if (!q.img) { R.append(h('div', { class: 'ed-spot-no' }, ic('image', 60), h('div', null, T('左の「画像をえらぶ」で画像を入れてください', 'ひだりの「がぞうを えらぶ」で がぞうを いれてください')))); return; }
    const wrap = h('div', { class: 'ed-spot' }), img = h('img', { src: q.img }), ring = h('div', { class: 'spot-ring' });
    wrap.append(img, ring);
    const place = () => {
      const W = img.clientWidth, H = img.clientHeight; if (!W) return;
      const r = q.spot.r * Math.min(W, H);
      Object.assign(ring.style, { left: (img.offsetLeft + q.spot.x * W - r) + 'px', top: (img.offsetTop + q.spot.y * H - r) + 'px', width: r * 2 + 'px', height: r * 2 + 'px' });
    };
    img.onload = place;
    img.addEventListener('click', e => { const b = img.getBoundingClientRect(); q.spot.x = clamp((e.clientX - b.left) / b.width, 0, 1); q.spot.y = clamp((e.clientY - b.top) / b.height, 0, 1); playSE('S:pon'); place(); });
    R.append(h('div', { class: 'hint' }, T('正解の場所をクリックしてください', 'せいかいの ばしょを クリック してください')), wrap,
      h('div', { class: 'ed-cnt' }, h('span', { class: 'p-cap' }, T('丸の大きさ', 'まるの おおきさ')),
        [[0.06, T('小さい', 'ちいさい')], [0.1, T('ふつう', 'ふつう')], [0.15, T('大きい', 'おおきい')]].map(([v, l]) => btn(null, l, () => { q.spot.r = v; drawEditor(); }, 'sm ed-sz' + (q.spot.r === v ? ' on' : '')))));
    requestAnimationFrame(place);
  }
};
