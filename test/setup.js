window.__overflow = () => {
  const bad = [], st = document.getElementById('stage').getBoundingClientRect();
  const sc = st.width / 1280;
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const sel = '.btn,.tag,.f-item,.tchip,.bgm-c,.sw,.pill,.pchip,.kk,.qc-q,.card-t,.card-a,.sc-title,.dlg-title,.dlg-msg,.p-cap,.p-h,.se-n,.su-l,.set-l,.su-bgm,.fb-l,.fb-a,.fb-e,.qbox,.cht,.lnb,.odb,.bl-chip,.bl-sent,.ty-b span,.rk-row,.rm-row,.turn-t,.su-set,.ed-note,.hint,.qa-hint,.rs-big,.f-item span,.tchip span,.ed-fold,.snd-n,.pk-n';
  for (const el of document.querySelectorAll(sel)) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    const name = (el.className + ':' + (el.textContent || '').trim().slice(0, 20));
    if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) bad.push('OVER ' + name + ` ${el.scrollWidth}/${el.clientWidth} ${el.scrollHeight}/${el.clientHeight}`);
    if (r.left < st.left - 1 || r.top < st.top - 1 || r.right > st.right + 1 || r.bottom > st.bottom + 1) bad.push('OUT ' + name);
  }
  // 箱の外にはみ出していないか（カード・パネル・ダイアログなど）
  for (const box of document.querySelectorAll('.qcard,.card,.panel,.fpanel,.se-left,.se-row,.dlg,.su-row,.tballoon,.fb,.mcard,.turn-card,.rk,.tclear')) {
    if (!vis(box)) continue;
    const R = box.getBoundingClientRect(), cs = getComputedStyle(box);
    if (cs.animationName !== 'none' && box.getAnimations && box.getAnimations().some(a => a.playState === 'running')) continue;
    for (const el of box.querySelectorAll('.btn,.tag,.inp,.ta,.tags,.qc-q,.qc-a,.card-t,.card-a,.p-cap,.hint,.kb,.tenkey,.f-item,.tchip')) {
      if (!vis(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.left < R.left + 1 || r.top < R.top + 1 || r.right > R.right - 1 || r.bottom > R.bottom - 1) bad.push('CLIP ' + box.className.slice(0, 16) + ' > ' + el.className.slice(0, 16) + ':' + (el.textContent || '').trim().slice(0, 10) + ` ${Math.round(r.bottom - R.bottom)}`);
    }
  }
  // ボタンのかぶり（同じ親の中）
  const bs = [...document.querySelectorAll('.btn,.qcard,.card,.f-item,.se-row,.panel,.chb,.lnb,.odb,.bl-chip')].filter(vis);
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i], b = bs[j]; if (a.contains(b) || b.contains(a)) continue;
    if (a.closest('.modal') !== b.closest('.modal')) continue;
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    if (ox > 3 && oy > 3) bad.push('HIT ' + a.className.slice(0, 20) + ':' + a.textContent.trim().slice(0, 10) + ' x ' + b.className.slice(0, 20) + ':' + b.textContent.trim().slice(0, 10));
  }
  return bad;
};
window.__seed = async () => {
  for (const st of ['q', 'folders', 'sets']) for (const x of await dbAll(st)) await dbDel(st, x.id);
  const mkimg = (txt, col) => { const c = document.createElement('canvas'); c.width = 800; c.height = 500; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 800, 500); g.fillStyle = '#fff'; g.beginPath(); g.arc(600, 150, 70, 0, 7); g.fill(); g.font = '60px sans-serif'; g.fillText(txt, 40, 300); return c.toDataURL('image/jpeg', 0.8); };
  const f1 = { id: 'f1', name: 'こくごのもんだい', created: 1 }, f2 = { id: 'f2', name: 'さんすう（2学期のまとめテスト）', created: 2 };
  await dbPut('folders', f1); await dbPut('folders', f2);
  for (let i = 3; i < 10; i++) await dbPut('folders', { id: 'f' + i, name: 'フォルダ' + i, created: i });
  const L = [];
  const add = o => { const q = Object.assign(newQ(o.type), o); q.nChoice = o.choices ? o.choices.length : 4; while (q.choices.length < 4) q.choices.push(''); L.push(q); };
  add({ type: 'choice', q: '日本でいちばん高い山はどれでしょう？', choices: ['富士山', '北岳', '奥穂高岳', '間ノ岳'], ans: 0, tags: ['社会', '理科'], folder: 'f1', expl: '富士山は3776mで日本一高い山です。' });
  add({ type: 'choice', q: 'とても長い問題文のテストです。この問題文はとても長くて、何行にもわたって表示されるので、文字の大きさが自動で小さくなるかどうかをたしかめるためのものです。どうなるでしょうか？', choices: ['とても長い選択肢の文章でもはみださないかな', 'みじかい', 'ちゅうくらいのながさ'], ans: 1, tags: ['国語'], img: mkimg('れい', '#4a90d9') });
  add({ type: 'ox', q: 'クジラは魚のなかまである。', ox: false, tags: ['理科'], expl: 'クジラはほにゅうるいです。' });
  add({ type: 'word', q: '「山」の読みかたをひらがなで書きましょう。', answers: ['やま', 'さん'], tags: ['国語'], folder: 'f1' });
  add({ type: 'num', q: '25 × 4 は？', num: '100', unit: '', tags: ['算数'], folder: 'f2' });
  add({ type: 'num', q: 'この長方形のまわりの長さは？', num: '26', unit: 'cm', tags: ['算数'], folder: 'f2', img: mkimg('8cm×5cm', '#2b8a3e') });
  add({ type: 'line', q: '動物と鳴き声を線でつなごう', pairs: [['いぬ', 'ワンワン'], ['ねこ', 'ニャー'], ['うし', 'モー'], ['ひよこ', 'ピヨピヨ'], ['からす', 'カーカー']], tags: ['生活'] });
  add({ type: 'order', q: '小さい順にならべよう', items: ['1', '10', '100', '1000', '10000', '100000'], tags: ['算数'] });
  add({ type: 'blank', q: '', text: '日本の首都は【東京】で、いちばん大きい湖は【琵琶湖】です。', dummies: ['大阪', '霞ヶ浦'], tags: ['社会'] });
  add({ type: 'spot', q: '白い丸はどこ？', img: mkimg('さがそう', '#7048e8'), spot: { x: 0.75, y: 0.3, r: 0.1 }, tags: [] });
  add({ type: 'word', q: 'apple を日本語で書こう', answers: ['りんご', 'リンゴ', '林檎'], tags: ['英語'], kanaEq: true, img: mkimg('apple', '#c92a2a') });
  let t = Date.now();
  for (const q of L) { q.updated = q.created = t++; await dbPut('q', cleanQ(q)); }
  await addTags(['クイズ大会', 'しゅくだい', 'とても長いタグのなまえ']);
  const set = { id: 'set1', title: '2学期のまとめクイズ大会（ぜんぶの形式）', author: 'K.nom', qs: L.map(q => Object.assign(cleanQ(q), { src: q.id })), created: t, updated: t + 1e10, recv: false };
  await dbPut('sets', set);
  await dbPut('sets', { id: 'set2', title: 'もらったセット', author: 'ともだち', qs: L.slice(0, 3).map(cleanQ), created: t, updated: t + 1e10 - 5, recv: true });
  return L.length;
};
