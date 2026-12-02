/* ===== つくる：ライブラリ（もんだい・フォルダ・タグ・検索）とセット ===== */
const LIB = { tab: 'q', folder: 'all', fpage: 0, page: 0, kw: '', tags: [], sort: 'new', pick: null };
const SORTS = [['new', '新しい順', 'あたらしい じゅん'], ['old', '古い順', 'ふるい じゅん'], ['text', '問題文の順', 'もんだいぶんの じゅん'], ['type', '形式の順', 'けいしきの じゅん']];
async function folders() { return (await dbAll('folders')).sort((a, b) => a.created - b.created); }
function folderName(fs, id) {
  if (id === 'all') return T('すべて', 'すべて');
  if (!id || id === 'none') return T('フォルダなし', 'フォルダなし');
  const f = fs.find(x => x.id === id); return f ? f.name : T('フォルダなし', 'フォルダなし');
}
async function filteredQs() {
  const fs = await folders(), ids = new Set(fs.map(f => f.id));
  let qs = await dbAll('q');
  if (LIB.folder === 'none') qs = qs.filter(q => !q.folder || !ids.has(q.folder));
  else if (LIB.folder !== 'all') qs = qs.filter(q => q.folder === LIB.folder);
  if (LIB.tags.length) qs = qs.filter(q => LIB.tags.every(t => (q.tags || []).includes(t)));
  if (LIB.kw) {
    const k = normAns(LIB.kw, true);
    qs = qs.filter(q => normAns([q.q, q.expl, q.text, answerText(q), (q.choices || []).join(' '), (q.tags || []).join(' ')].join(' '), true).includes(k));
  }
  const ti = Object.fromEntries(TYPES.map((t, i) => [t.id, i]));
  const cmp = { new: (a, b) => b.updated - a.updated, old: (a, b) => a.created - b.created, text: (a, b) => qTitle(a).localeCompare(qTitle(b), 'ja'), type: (a, b) => ti[a.type] - ti[b.type] || b.updated - a.updated }[LIB.sort];
  return qs.sort(cmp);
}
/* ---- ライブラリ画面 ---- */
async function gotoLib(opts) {
  if (opts) Object.assign(LIB, opts);
  stopBGM();
  if (LIB.tab === 'set' && !LIB.pick) return gotoSets('make');
  const s = $('#scr-lib'); s.innerHTML = '';
  const pick = LIB.pick;
  if (pick) topBar(s, T('セットに入れる問題をえらぶ', 'セットに いれる もんだいを えらぶ'), () => { const p = LIB.pick; LIB.pick = null; p.onDone(null); });
  else {
    s.append(btn('back', T('もどる', 'もどる'), () => gotoTitle(), 'tl'), btn('gear', T('設定', 'せってい'), () => openSettings(), 'tr'),
      h('div', { class: 'seg' }, btn('list', T('問題', 'もんだい'), () => {}, 'on'), btn('book', T('セット', 'セット'), () => { LIB.tab = 'set'; gotoSets('make'); })));
  }
  const fs = await folders();
  // 左：フォルダ
  const items = [{ id: 'all' }, { id: 'none' }, ...fs], per = 7, fpages = Math.max(1, Math.ceil(items.length / per));
  LIB.fpage = clamp(LIB.fpage, 0, fpages - 1);
  const fl = h('div', { class: 'f-list' });
  items.slice(LIB.fpage * per, LIB.fpage * per + per).forEach(f => fl.appendChild(h('button', { class: 'f-item' + (LIB.folder === f.id ? ' on' : ''), 'data-tip': T('このフォルダの問題を見ます', 'この フォルダの もんだいを みます'), onclick: () => { playSE('S:pon'); LIB.folder = f.id; LIB.page = 0; gotoLib(); } },
    ic(f.id === 'all' ? 'box' : 'folder'), h('span', { 'data-fit': '18,12' }, folderName(fs, f.id)))));
  const userF = fs.find(f => f.id === LIB.folder);
  s.appendChild(h('div', { class: 'fpanel' },
    h('div', { class: 'p-h' }, ic('folder'), T('フォルダ', 'フォルダ')), fl,
    h('div', { class: 'f-pg' },
      LIB.fpage > 0 ? btn('arrowup', null, () => { LIB.fpage--; gotoLib(); }, 'xs') : btnOff('arrowup', null, T('いちばん上です', 'いちばん うえです'), 'xs'),
      h('span', null, `${LIB.fpage + 1}/${fpages}`),
      LIB.fpage < fpages - 1 ? btn('arrowdown', null, () => { LIB.fpage++; gotoLib(); }, 'xs') : btnOff('arrowdown', null, T('いちばん下です', 'いちばん したです'), 'xs')),
    btn('plus', T('新しいフォルダ', 'あたらしい フォルダ'), async () => {
      const n = await askText(T('フォルダの名前', 'フォルダの なまえ'), '', 12); if (!n) return;
      const f = { id: uid(), name: n, created: Date.now() }; await dbPut('folders', f);
      LIB.folder = f.id; LIB.fpage = Math.floor((fs.length + 2) / per); gotoLib();
    }, 'sm f-new'),
    h('div', { class: 'f-ops' },
      userF ? btn('pencil', T('名前', 'なまえ'), async () => { const n = await askText(T('フォルダの名前', 'フォルダの なまえ'), userF.name, 12); if (n) { userF.name = n; await dbPut('folders', userF); gotoLib(); } }, 'xs')
        : btnOff('pencil', T('名前', 'なまえ'), T('自分で作ったフォルダをえらんでください', 'じぶんで つくった フォルダを えらんでください'), 'xs'),
      userF ? btn('trash', T('消す', 'けす'), async () => {
        if (!await okAsk(T('フォルダ「' + userF.name + '」を消しますか？', 'フォルダ「' + userF.name + '」を けしますか？'), T('中の問題は「フォルダなし」にうつります', 'なかの もんだいは「フォルダなし」に うつります'))) return;
        for (const q of (await dbAll('q')).filter(q => q.folder === userF.id)) { q.folder = ''; await dbPut('q', q); }
        await dbDel('folders', userF.id); LIB.folder = 'all'; gotoLib();
      }, 'xs dng') : btnOff('trash', T('消す', 'けす'), T('自分で作ったフォルダをえらんでください', 'じぶんで つくった フォルダを えらんでください'), 'xs'))));
  // 上：検索・タグ・ならべかえ・新しい問題
  const kw = field(LIB.kw, v => { LIB.kw = v; clearTimeout(LIB.t); LIB.t = setTimeout(() => { LIB.page = 0; drawGrid(); }, 300); },
    { ph: T('キーワードでさがす', 'キーワードで さがす'), label: T('キーワードでさがす', 'キーワードで さがす'), cls: 'sm', max: 20 });
  const sortName = SORTS.find(x => x[0] === LIB.sort);
  s.appendChild(h('div', { class: 'l-tool' },
    h('div', { class: 'l-kw' }, ic('search'), kw),
    btn('tag', LIB.tags.length ? T('タグ ', 'タグ ') + LIB.tags.length : T('タグ', 'タグ'), async () => {
      const r = await tagPicker(LIB.tags, { title: T('タグでしぼりこむ（全部ついている問題を出します）', 'タグで しぼりこむ（ぜんぶ ついている もんだいを だします）') });
      if (r) { LIB.tags = r; LIB.page = 0; gotoLib(); }
    }, 'sm l-tag' + (LIB.tags.length ? ' on' : '')),
    btn('sort', T(sortName[1], sortName[2]), async () => {
      const v = await ask(T('ならべかえ', 'ならべかえ'), SORTS.map(x => ({ label: T(x[1], x[2]), value: x[0], cls: x[0] === LIB.sort ? 'on' : '' })));
      LIB.sort = v; LIB.page = 0; gotoLib();
    }, 'sm l-sort'),
    pick ? null : btn('plus', T('新しい問題', 'あたらしい もんだい'), () => openEditor(null, { folder: ['all', 'none'].includes(LIB.folder) ? '' : LIB.folder, onDone: () => gotoLib() }), 'sm pri l-new')));
  const grid = h('div', { class: 'qgrid' }), pager = h('div', { class: 'l-pager' + (pick ? ' pick' : '') });
  s.append(grid, pager);
  async function drawGrid() {
    const qs = await filteredQs(), per = 6, pages = Math.max(1, Math.ceil(qs.length / per));
    LIB.page = clamp(LIB.page, 0, pages - 1);
    grid.innerHTML = '';
    qs.slice(LIB.page * per, LIB.page * per + per).forEach(q => grid.appendChild(qCard(q, fs, drawGrid)));
    if (!qs.length) grid.appendChild(h('div', { class: 'empty-msg' }, LIB.kw || LIB.tags.length ? T('見つかりませんでした', 'みつかりませんでした')
      : T('まだ問題がありません。「新しい問題」で作りましょう。', 'まだ もんだいが ありません。「あたらしい もんだい」で つくりましょう。')));
    pager.innerHTML = '';
    pager.append(
      LIB.page > 0 ? btn('prev', T('前へ', 'まえへ'), () => { LIB.page--; drawGrid(); }) : btnOff('prev', T('前へ', 'まえへ'), T('最初のページです', 'さいしょの ページです')),
      h('div', { class: 'pg-n' }, `${LIB.page + 1} / ${pages}`),
      LIB.page < pages - 1 ? btn('next', T('次へ', 'つぎへ'), () => { LIB.page++; drawGrid(); }) : btnOff('next', T('次へ', 'つぎへ'), T('最後のページです', 'さいごの ページです')));
    if (pick) pager.append(h('div', { class: 'pk-n' }, T('えらんだ数 ', 'えらんだ かず ') + pick.sel.size),
      pick.sel.size ? btn('check', T('セットに入れる', 'セットに いれる'), () => { const p = LIB.pick; LIB.pick = null; p.onDone([...p.sel]); }, 'pri pk-ok')
        : btnOff('check', T('セットに入れる', 'セットに いれる'), T('問題をえらんでください', 'もんだいを えらんでください'), 'pk-ok'));
    fitAll(grid);
  }
  await drawGrid();
  showScreen('lib', () => gotoLib());
}
/* 問題カード */
function qCard(q, fs, redraw) {
  const pick = LIB.pick, on = pick && pick.sel.has(q.id);
  const card = h('div', { class: 'qcard' + (on ? ' sel' : ''), 'data-tip': pick ? T('クリックでえらぶ／やめる', 'クリックで えらぶ／やめる') : T('クリックでこの問題をなおします', 'クリックで この もんだいを なおします'), onclick: () => {
    playSE('S:pon');
    if (pick) { pick.sel.has(q.id) ? pick.sel.delete(q.id) : pick.sel.add(q.id); redraw(); return; }
    openEditor(q, { onDone: () => gotoLib() });
  } },
  h('div', { class: 'qc-top' }, h('span', { class: 'tag ty' }, ic(TYPE_MAP[q.type].icon), typeName(q.type)),
    q.img ? h('span', { class: 'tag' }, ic('image')) : null,
    pick ? h('span', { class: 'qc-chk' }, on ? ic('check') : null) : null),
  h('div', { class: 'qc-q', 'data-fit': '20,14' }, qTitle(q)),
  h('div', { class: 'qc-a' }, T('答え：', 'こたえ：') + answerText(q)),
  h('div', { class: 'tags' }, (q.tags || []).slice(0, 3).map(t => h('span', { class: 'tag' }, tagName(t))), (q.tags || []).length > 3 ? h('span', { class: 'tag' }, '+' + (q.tags.length - 3)) : null));
  if (!pick) card.appendChild(h('div', { class: 'qc-btns' },
    btn('move', T('うつす', 'うつす'), async e => { e.stopPropagation(); const f = await pickFolder(T('どのフォルダにうつしますか？', 'どの フォルダに うつしますか？')); if (f !== null) { q.folder = f; await dbPut('q', q); redraw(); } }, 'xs'),
    btn('copy', T('コピー', 'コピー'), async e => { e.stopPropagation(); const c = clone(q); c.id = uid(); c.created = c.updated = Date.now(); await dbPut('q', c); toast(T('コピーしました', 'コピーしました')); redraw(); }, 'xs'),
    btn('trash', T('消す', 'けす'), async e => { e.stopPropagation(); if (await okAsk(T('この問題を消しますか？', 'この もんだいを けしますか？'), T('もとにもどせません', 'もとに もどせません'))) { await dbDel('q', q.id); redraw(); } }, 'xs dng')));
  return card;
}
/* フォルダをえらぶ（null＝やめる、''＝フォルダなし） */
function pickFolder(title) {
  return new Promise(async res => {
    const fs = await folders(); let m, page = 0;
    const items = [{ id: '' }, ...fs], per = 12, pages = Math.max(1, Math.ceil(items.length / per));
    const grid = h('div', { class: 'fold-grid' }), pg = h('div', { class: 'pager2' });
    const draw = () => {
      grid.innerHTML = '';
      items.slice(page * per, page * per + per).forEach(f => grid.appendChild(h('button', { class: 'f-item', onclick: () => { closeModal(m); res(f.id); } }, ic('folder'), h('span', { 'data-fit': '18,12' }, f.id ? f.name : T('フォルダなし', 'フォルダなし')))));
      pg.innerHTML = '';
      if (pages > 1) pg.append(page > 0 ? btn('prev', T('前へ', 'まえへ'), () => { page--; draw(); }, 'sm') : btnOff('prev', T('前へ', 'まえへ'), T('最初のページです', 'さいしょの ページです'), 'sm'),
        h('span', { class: 'pg-n' }, `${page + 1}/${pages}`),
        page < pages - 1 ? btn('next', T('次へ', 'つぎへ'), () => { page++; draw(); }, 'sm') : btnOff('next', T('次へ', 'つぎへ'), T('最後のページです', 'さいごの ページです'), 'sm'));
      fitAll(grid);
    };
    draw();
    m = openModal(h('div', { class: 'dlg dlg-fold' }, h('div', { class: 'dlg-title' }, title), grid, pg,
      h('div', { class: 'dlg-btns' }, btn('x', T('やめる', 'やめる'), () => { closeModal(m); res(null); }))));
  });
}
/* タグをえらぶ（複数） */
function tagPicker(cur, o = {}) {
  return new Promise(async res => {
    let m, page = 0; const sel = new Set(cur || []);
    const grid = h('div', { class: 'tag-grid' }), pg = h('div', { class: 'pager2' });
    const per = 20;
    const draw = async () => {
      const all = await getTags(), pages = Math.max(1, Math.ceil(all.length / per)); page = clamp(page, 0, pages - 1);
      grid.innerHTML = '';
      all.slice(page * per, page * per + per).forEach(t => grid.appendChild(h('button', { class: 'tchip' + (sel.has(t) ? ' on' : ''), onclick: () => { playSE('S:pon'); sel.has(t) ? sel.delete(t) : sel.add(t); draw(); } },
        sel.has(t) ? ic('check') : ic('tag'), h('span', { 'data-fit': '18,12' }, tagName(t)))));
      pg.innerHTML = '';
      pg.append(page > 0 ? btn('prev', T('前へ', 'まえへ'), () => { page--; draw(); }, 'sm') : btnOff('prev', T('前へ', 'まえへ'), T('最初のページです', 'さいしょの ページです'), 'sm'),
        h('span', { class: 'pg-n' }, `${page + 1}/${pages}`),
        page < pages - 1 ? btn('next', T('次へ', 'つぎへ'), () => { page++; draw(); }, 'sm') : btnOff('next', T('次へ', 'つぎへ'), T('最後のページです', 'さいごの ページです'), 'sm'),
        o.canAdd ? btn('plus', T('新しいタグ', 'あたらしい タグ'), async () => {
          const n = await askText(T('タグの名前', 'タグの なまえ'), '', 10); if (!n) return;
          await addTags([n]); sel.add(n); const all2 = await getTags(); page = Math.floor(all2.indexOf(n) / per); draw();
        }, 'sm') : null,
        btn('x', T('全部はずす', 'ぜんぶ はずす'), () => { sel.clear(); draw(); }, 'sm'));
      fitAll(grid);
    };
    await draw();
    m = openModal(h('div', { class: 'dlg dlg-tag' }, h('div', { class: 'dlg-title' }, o.title || T('タグをえらぶ', 'タグを えらぶ')), grid, pg,
      h('div', { class: 'dlg-btns' }, btn('check', T('決定', 'けってい'), () => { closeModal(m); res([...sel]); }, 'pri'), btn('x', T('やめる', 'やめる'), () => { closeModal(m); res(null); }))));
  });
}
/* ---- セットのいちらん（mode: make＝つくる、play＝あそぶ） ---- */
const SETS = { page: 0 };
async function gotoSets(mode, page) {
  stopBGM(); if (page != null) SETS.page = page;
  const s = $('#scr-sets'); s.innerHTML = '';
  if (mode === 'make') s.append(btn('back', T('もどる', 'もどる'), () => gotoTitle(), 'tl'), btn('gear', T('設定', 'せってい'), () => openSettings(), 'tr'),
    h('div', { class: 'seg' }, btn('list', T('問題', 'もんだい'), () => { LIB.tab = 'q'; gotoLib(); }), btn('book', T('セット', 'セット'), () => {}, 'on')));
  else topBar(s, T('あそぶセットをえらぶ', 'あそぶ セットを えらぶ'), () => gotoTitle());
  const sets = (await dbAll('sets')).sort((a, b) => b.updated - a.updated);
  const items = mode === 'make' ? ['new', ...sets] : sets;
  const per = 6, pages = Math.max(1, Math.ceil(items.length / per)); SETS.page = clamp(SETS.page, 0, pages - 1);
  const grid = h('div', { class: 'cards' });
  items.slice(SETS.page * per, SETS.page * per + per).forEach(st => {
    if (st === 'new') { grid.appendChild(h('button', { class: 'card card-new', 'data-tip': T('新しいセットを作ります', 'あたらしい セットを つくります'), onclick: async () => { playSE('S:pon'); const n = newSet(); n.author = (await dbGet('meta', 'author')) || ''; openSet(n, true); } }, ic('plus', 56), h('div', null, T('新しいセット', 'あたらしい セット')))); return; }
    grid.appendChild(h('div', { class: 'card', 'data-tip': mode === 'make' ? T('クリックでセットをなおします', 'クリックで セットを なおします') : T('クリックでこのセットの遊びかたをきめます', 'クリックで この セットの あそびかたを きめます'), onclick: () => { playSE('S:pon'); mode === 'make' ? openSet(st) : playSetup(st); } },
      h('div', { class: 'card-t', 'data-fit': '25,16' }, st.title || T('むだい', 'むだい')),
      h('div', { class: 'card-a' }, T('作：', 'さく：') + (st.author || T('（なし）', '（なし）'))),
      h('div', { class: 'tags' }, st.sample ? h('span', { class: 'tag smp' }, T('サンプル', 'サンプル')) : st.recv ? h('span', { class: 'tag recv' }, T('もらった', 'もらった')) : null,
        h('span', { class: 'tag' }, st.qs.length + T('問', 'もん')), h('span', { class: 'tag' }, fmtDate(st.updated))),
      h('div', { class: 'card-btns' },
        btn('play', T('あそぶ', 'あそぶ'), e => { e.stopPropagation(); playSetup(st); }, 'sm pri'),
        mode === 'make' ? btn('down', T('書き出す', 'かきだす'), e => { e.stopPropagation(); exportSet(st); }, 'sm')
          : btn('trophy', T('ランキング', 'ランキング'), e => { e.stopPropagation(); showRanking(st); }, 'sm'),
        mode === 'make' ? btn('trash', T('消す', 'けす'), async e => {
          e.stopPropagation();
          if (await okAsk(T('セット「' + (st.title || 'むだい') + '」を消しますか？', 'セット「' + (st.title || 'むだい') + '」を けしますか？'), T('ライブラリの問題は消えません', 'ライブラリの もんだいは きえません'))) { await markSampleDeleted(st); await dbDel('sets', st.id); gotoSets(mode); }
        }, 'sm dng') : null)));
  });
  if (!sets.length && mode === 'play') grid.appendChild(h('div', { class: 'empty-msg' }, T('まだセットがありません。「つくる」でセットを作るか、もらったクイズを読みこんでください。', 'まだ セットが ありません。「つくる」で セットを つくるか、もらった クイズを よみこんで ください。')));
  s.append(grid, h('div', { class: 'pager' },
    SETS.page > 0 ? btn('prev', T('前へ', 'まえへ'), () => gotoSets(mode, SETS.page - 1)) : btnOff('prev', T('前へ', 'まえへ'), T('最初のページです', 'さいしょの ページです')),
    h('div', { class: 'pg-n' }, `${SETS.page + 1} / ${pages}`),
    SETS.page < pages - 1 ? btn('next', T('次へ', 'つぎへ'), () => gotoSets(mode, SETS.page + 1)) : btnOff('next', T('次へ', 'つぎへ'), T('最後のページです', 'さいごの ページです')),
    btn('load', T('読みこむ', 'よみこむ'), async () => { await importDialog(); gotoSets(mode); })));
  SETS.mode = mode;
  showScreen('sets', () => gotoSets(mode));
}
/* ---- セットをなおす ---- */
const SE = { set: null, page: 0, libSel: null };
async function openSet(set, isNew) {
  SE.set = set; SE.page = 0; SE.libSel = null; SE.isNew = !!isNew; SE.temp = false;
  if (!isNew) await resolveSet(set);
  drawSet();
}
async function saveCurSet() { SE.set.updated = Date.now(); await dbPut('sets', SE.set); SE.isNew = false; if (SE.set.author) await dbPut('meta', SE.set.author, 'author'); }
function drawSet() {
  const st = SE.set, s = $('#scr-set'); s.innerHTML = '';
  const libMode = !!SE.libSel;
  topBar(s, libMode ? T('ライブラリに入れる問題をえらぶ', 'ライブラリに いれる もんだいを えらぶ') : T('セットを作る', 'セットを つくる'), () => {
    if (libMode && SE.temp) { SE.temp = false; SE.libSel = null; gotoLib({ tab: 'q' }); return; }
    if (libMode) { SE.libSel = null; drawSet(); return; }
    gotoSets('make');
  });
  const left = h('div', { class: 'se-left' });
  if (!libMode) {
    left.append(
      h('div', { class: 'p-cap' }, T('セットの名前', 'セットの なまえ')),
      field(st.title, v => { st.title = v; }, { label: T('セットの名前', 'セットの なまえ'), max: 24, after: () => saveCurSet() }),
      h('div', { class: 'p-cap' }, T('作った人', 'つくった ひと')),
      field(st.author, v => { st.author = v; }, { label: T('作った人', 'つくった ひと'), max: 12, after: () => saveCurSet() }),
      h('div', { class: 'se-n' }, T('問題の数　', 'もんだいの かず　') + st.qs.length + T('問', 'もん')),
      st.qs.length < 100 ? btn('plus', T('問題を入れる', 'もんだいを いれる'), () => {
        LIB.pick = { sel: new Set(), onDone: async ids => {
          if (ids) {
            for (const id of ids) { const q = await dbGet('q', id); if (q && st.qs.length < 100) st.qs.push(Object.assign(cleanQ(q), { src: q.id })); }
            await saveCurSet(); SE.page = Math.max(0, Math.ceil(st.qs.length / 7) - 1);
          }
          drawSet();
        } };
        LIB.tab = 'q'; gotoLib();
      }, 'pri') : btnOff('plus', T('問題を入れる', 'もんだいを いれる'), T('100問までです', '100もん までです')),
      st.qs.length ? btn('play', T('あそぶ', 'あそぶ'), async () => { await saveCurSet(); playSetup(st); }) : btnOff('play', T('あそぶ', 'あそぶ'), T('問題を入れてください', 'もんだいを いれてください')),
      st.qs.length ? btn('down', T('書き出す', 'かきだす'), async () => { await saveCurSet(); exportSet(st); }) : btnOff('down', T('書き出す', 'かきだす'), T('問題を入れてください', 'もんだいを いれてください')),
      st.qs.length ? btn('folderup', T('ライブラリに入れる', 'ライブラリに いれる'), () => { SE.libSel = new Set(); drawSet(); }) : btnOff('folderup', T('ライブラリに入れる', 'ライブラリに いれる'), T('問題がありません', 'もんだいが ありません')));
  } else {
    left.append(
      h('div', { class: 'hint' }, T('このセットの問題を、1問ずつえらんで自分のライブラリに入れます。', 'この セットの もんだいを、1もんずつ えらんで じぶんの ライブラリに いれます。')),
      h('div', { class: 'se-n' }, T('えらんだ数　', 'えらんだ かず　') + SE.libSel.size),
      btn('check', T('全部えらぶ', 'ぜんぶ えらぶ'), () => { st.qs.forEach((q, i) => SE.libSel.add(i)); drawSet(); }),
      btn('x', T('全部はずす', 'ぜんぶ はずす'), () => { SE.libSel.clear(); drawSet(); }),
      SE.libSel.size ? btn('folderup', T('ライブラリに入れる', 'ライブラリに いれる'), async () => {
        const f = await pickFolder(T('どのフォルダに入れますか？', 'どの フォルダに いれますか？')); if (f === null) return;
        const now = Date.now(); let n = 0;
        for (const i of [...SE.libSel].sort((a, b) => a - b)) { const q = clone(st.qs[i]); delete q.src; q.id = uid(); q.folder = f; q.created = q.updated = now + n++; await dbPut('q', q); await addTags(q.tags || []); }
        toast(T(n + '問をライブラリに入れました', n + 'もんを ライブラリに いれました')); SE.libSel = null;
        if (SE.temp) { SE.temp = false; gotoLib({ tab: 'q', folder: f || 'none', page: 0 }); } else drawSet();
      }, 'pri') : btnOff('folderup', T('ライブラリに入れる', 'ライブラリに いれる'), T('問題をえらんでください', 'もんだいを えらんでください')));
  }
  const per = 7, pages = Math.max(1, Math.ceil(st.qs.length / per)); SE.page = clamp(SE.page, 0, pages - 1);
  const list = h('div', { class: 'se-list' });
  st.qs.slice(SE.page * per, SE.page * per + per).forEach((q, k) => {
    const i = SE.page * per + k;
    const row = h('div', { class: 'se-row' + (libMode && SE.libSel.has(i) ? ' sel' : ''), onclick: libMode ? () => { playSE('S:pon'); SE.libSel.has(i) ? SE.libSel.delete(i) : SE.libSel.add(i); drawSet(); } : null },
      h('div', { class: 'se-no' }, i + 1),
      h('span', { class: 'tag ty' }, ic(TYPE_MAP[q.type].icon), typeName(q.type)),
      h('div', { class: 'se-t' }, qTitle(q)));
    if (libMode) row.appendChild(h('span', { class: 'qc-chk' }, SE.libSel.has(i) ? ic('check') : null));
    else row.append(
      i > 0 ? btn('arrowup', null, async () => { [st.qs[i - 1], st.qs[i]] = [st.qs[i], st.qs[i - 1]]; if (k === 0) SE.page--; await saveCurSet(); drawSet(); }, 'xs ic-only') : btnOff('arrowup', null, T('いちばん上です', 'いちばん うえです'), 'xs ic-only'),
      i < st.qs.length - 1 ? btn('arrowdown', null, async () => { [st.qs[i + 1], st.qs[i]] = [st.qs[i], st.qs[i + 1]]; if (k === per - 1) SE.page++; await saveCurSet(); drawSet(); }, 'xs ic-only') : btnOff('arrowdown', null, T('いちばん下です', 'いちばん したです'), 'xs ic-only'),
      btn('pencil', T('なおす', 'なおす'), async () => {
        const src = q.src && await dbGet('q', q.src);
        if (src) openEditor(src, { onDone: async () => { await resolveSet(st); drawSet(); }, note: T('ライブラリの問題をなおします（ほかのセットにも反映されます）', 'ライブラリの もんだいを なおします（ほかの セットにも はんえい されます）') });
        else openEditor(fillQ(q), { onSave: async nq => { st.qs[i] = cleanQ(nq); await saveCurSet(); }, onDone: () => drawSet() });
      }, 'xs se-b'),
      btn('x', T('はずす', 'はずす'), async () => { st.qs.splice(i, 1); await saveCurSet(); drawSet(); }, 'xs dng se-b'));
    list.appendChild(row);
  });
  if (!st.qs.length) list.appendChild(h('div', { class: 'empty-msg' }, T('「問題を入れる」で、ライブラリから問題をえらびましょう。', '「もんだいを いれる」で、ライブラリから もんだいを えらびましょう。')));
  s.append(left, list, h('div', { class: 'se-pager' },
    SE.page > 0 ? btn('prev', T('前へ', 'まえへ'), () => { SE.page--; drawSet(); }) : btnOff('prev', T('前へ', 'まえへ'), T('最初のページです', 'さいしょの ページです')),
    h('div', { class: 'pg-n' }, `${SE.page + 1} / ${pages}`),
    SE.page < pages - 1 ? btn('next', T('次へ', 'つぎへ'), () => { SE.page++; drawSet(); }) : btnOff('next', T('次へ', 'つぎへ'), T('最後のページです', 'さいごの ページです'))));
  showScreen('set', drawSet);
}
