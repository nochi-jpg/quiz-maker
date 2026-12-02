/* ===== 設定・ことば・保存 ===== */
const APP_ID = 'quiz-maker', FILE_VER = 1, APP_VER = 'ver0.4.1';
/* 設定（端末ごと） */
const SET_DEF = { kana: true, kb: 'romaji', color: 0, uifs: 2, bgm: 1, se: 1, first: true };
const SET_OPT = {
  uifs: { vals: [0.86, 0.93, 1] },
  bgm: { vals: [1, 0.6, 0.3, 0] },
  se: { vals: [1, 0.6, 0.3, 0] }
};
let SET = Object.assign({}, SET_DEF);
try { Object.assign(SET, JSON.parse(localStorage.getItem('qm_set') || '{}')); } catch (e) {}
const sv = k => SET_OPT[k].vals[clamp(SET[k], 0, SET_OPT[k].vals.length - 1)];
function saveSet() { try { localStorage.setItem('qm_set', JSON.stringify(SET)); } catch (e) {} }
/* 表記：漢字モード／ひらがなモード */
const T = (k, hi) => SET.kana ? hi : k;
/* 差し色（基本は白） */
const COLORS = [
  { k: 'こん', h: 'こん', c: '#1e3a7b', l: '#e3eaf8', l2: '#c9d3ea' },
  { k: '青', h: 'あお', c: '#1864ab', l: '#e1eefa', l2: '#c3d9ef' },
  { k: '緑', h: 'みどり', c: '#2b7a3e', l: '#e3f2e6', l2: '#c5e0cb' },
  { k: '赤', h: 'あか', c: '#b02a37', l: '#f9e3e5', l2: '#ecc6ca' },
  { k: '紫', h: 'むらさき', c: '#5f3c9c', l: '#eee7f8', l2: '#d8cbee' },
  { k: '茶', h: 'ちゃいろ', c: '#7a4b23', l: '#f4ebe2', l2: '#e2d0bf' }
];
function applyTheme() {
  const c = COLORS[clamp(SET.color, 0, COLORS.length - 1)], r = document.documentElement.style;
  r.setProperty('--brand', c.c); r.setProperty('--brand-l', c.l); r.setProperty('--line', c.l2);
  r.setProperty('--uis', sv('uifs'));
}
/* 問題の形式 */
const TYPES = [
  { id: 'choice', k: '四択', h: 'よんたく', icon: 'box' },
  { id: 'ox', k: 'まるばつ', h: 'まるばつ', icon: 'ox' },
  { id: 'word', k: 'ことば入力', h: 'ことばにゅうりょく', icon: 'text' },
  { id: 'num', k: '数字入力', h: 'すうじにゅうりょく', icon: 'hash' },
  { id: 'line', k: '線つなぎ', h: 'せんつなぎ', icon: 'link' },
  { id: 'order', k: 'ならべかえ', h: 'ならべかえ', icon: 'sort' },
  { id: 'blank', k: '穴うめ', h: 'あなうめ', icon: 'blank' },
  { id: 'spot', k: '画像クリック', h: 'がぞうクリック', icon: 'target' }
];
const TYPE_MAP = Object.fromEntries(TYPES.map(t => [t.id, t]));
const typeName = id => { const t = TYPE_MAP[id]; return t ? T(t.k, t.h) : ''; };
/* タグ：主要教科は最初からある */
const BASE_TAGS = [['国語', 'こくご'], ['算数', 'さんすう'], ['理科', 'りか'], ['社会', 'しゃかい'], ['英語', 'えいご'], ['生活', 'せいかつ']];
const tagName = t => { const b = BASE_TAGS.find(x => x[0] === t); return b ? T(b[0], b[1]) : t; };

/* ---- IndexedDB ---- */
let DB_NAME = 'quizmaker';
let _db = null;
function dbOpen() {
  if (_db) return Promise.resolve(_db);
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      for (const s of ['q', 'folders', 'sets', 'sounds']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
    };
    r.onsuccess = () => { _db = r.result; res(_db); };
    r.onerror = () => rej(r.error);
  });
}
async function dbReq(store, mode, fn) {
  const d = await dbOpen();
  return new Promise((res, rej) => {
    const tx = d.transaction(store, mode), st = tx.objectStore(store);
    const r = fn(st);
    tx.oncomplete = () => res(r && 'result' in r ? r.result : undefined);
    tx.onerror = () => rej(tx.error);
  });
}
const dbGet = (s, k) => dbReq(s, 'readonly', st => st.get(k));
const dbPut = (s, v, k) => dbReq(s, 'readwrite', st => k === undefined ? st.put(v) : st.put(v, k));
const dbDel = (s, k) => dbReq(s, 'readwrite', st => st.delete(k));
const dbAll = s => dbReq(s, 'readonly', st => st.getAll());
async function getTags() {
  const extra = (await dbGet('meta', 'tags')) || [];
  return [...BASE_TAGS.map(b => b[0]), ...extra.filter(t => !BASE_TAGS.some(b => b[0] === t))];
}
async function addTags(list) {
  const extra = (await dbGet('meta', 'tags')) || [];
  let ch = false;
  for (const t of list) if (t && !BASE_TAGS.some(b => b[0] === t) && !extra.includes(t)) { extra.push(t); ch = true; }
  if (ch) await dbPut('meta', extra, 'tags');
}
async function removeTag(t) {
  const extra = ((await dbGet('meta', 'tags')) || []).filter(x => x !== t);
  await dbPut('meta', extra, 'tags');
}

/* ---- 問題データ ---- */
function newQ(type = 'choice') {
  const t = Date.now();
  return { id: uid(), type, q: '', img: null, expl: '', tags: [], folder: '', author: '', created: t, updated: t,
    choices: ['', '', '', ''], nChoice: 4, ans: 0, ox: true, answers: [''], kanaEq: true, num: '', unit: '',
    pairs: [['', ''], ['', ''], ['', '']], items: ['', '', ''], text: '', dummies: [], spot: { x: 0.5, y: 0.5, r: 0.1 } };
}
/* 保存・書き出し用：その形式で使う項目だけにする */
const Q_COMMON = ['id', 'type', 'q', 'img', 'expl', 'tags', 'folder', 'author', 'created', 'updated', 'src'];
const Q_FIELDS = { choice: ['choices', 'ans'], ox: ['ox'], word: ['answers', 'kanaEq'], num: ['num', 'unit'], line: ['pairs'], order: ['items'], blank: ['text', 'dummies'], spot: ['spot'] };
function cleanQ(q) {
  const o = {};
  for (const k of [...Q_COMMON, ...(Q_FIELDS[q.type] || [])]) if (q[k] !== undefined) o[k] = clone(q[k]);
  if (q.type === 'choice') o.choices = (q.choices || []).slice(0, q.nChoice || q.choices.length);
  return o;
}
/* 読みこんだ問題を、エディタで使える形にもどす */
function fillQ(q) {
  const base = newQ(q.type);
  const o = Object.assign(base, clone(q));
  if (q.type === 'choice') { o.nChoice = clamp(o.choices.length, 2, 4); while (o.choices.length < 4) o.choices.push(''); }
  if (!Array.isArray(o.tags)) o.tags = [];
  return o;
}
function validQ(q) {
  if (!q || !TYPE_MAP[q.type]) return false;
  const f = Q_FIELDS[q.type];
  return f.every(k => q[k] !== undefined);
}
/* 答えを文字で表す（結果・一覧用） */
function answerText(q) {
  switch (q.type) {
    case 'choice': return q.choices[q.ans] || '';
    case 'ox': return q.ox ? '〇' : '×';
    case 'word': return q.answers.filter(Boolean).join(T(' / ', ' / '));
    case 'num': return q.num + (q.unit || '');
    case 'line': return q.pairs.map(p => p[0] + '－' + p[1]).join('　');
    case 'order': return q.items.join(' → ');
    case 'blank': return blankAnswers(q.text).join('、');
    case 'spot': return T('丸のところ', 'まるのところ');
  }
  return '';
}
/* 穴うめ：【 】の中が答え */
const blankAnswers = text => [...(text || '').matchAll(/【([^】]*)】/g)].map(m => m[1]);
const blankParts = text => (text || '').split(/【[^】]*】/);
function qTitle(q) {
  if (q.q && q.q.trim()) return q.q.trim();
  if (q.type === 'blank' && q.text) return q.text.replace(/【[^】]*】/g, '（　）');
  return T('（問題文なし）', '（もんだいぶん なし）');
}
/* 問題のチェック：だめなら理由を返す */
function checkQ(q) {
  const need = T('問題文を書いてください', 'もんだいぶんを かいてください');
  if (q.type !== 'blank' && q.type !== 'spot' && !q.q.trim()) return need;
  switch (q.type) {
    case 'choice': {
      const c = q.choices.slice(0, q.nChoice);
      if (c.some(x => !x.trim())) return T('選択肢をすべて書いてください', 'せんたくしを ぜんぶ かいてください');
      if (new Set(c.map(x => x.trim())).size < c.length) return T('同じ選択肢があります', 'おなじ せんたくしが あります');
      if (q.ans >= q.nChoice) return T('正解をえらんでください', 'せいかいを えらんでください');
      break;
    }
    case 'word': if (!q.answers.some(a => a.trim())) return T('正解を1つ以上書いてください', 'せいかいを 1つ いじょう かいてください'); break;
    case 'num': if (!normNum(q.num)) return T('正解の数字を書いてください', 'せいかいの すうじを かいてください'); break;
    case 'line':
      if (q.pairs.some(p => !p[0].trim() || !p[1].trim())) return T('左と右をすべて書いてください', 'ひだりと みぎを ぜんぶ かいてください');
      if (new Set(q.pairs.map(p => p[1].trim())).size < q.pairs.length) return T('右に同じことばがあります', 'みぎに おなじ ことばが あります');
      break;
    case 'order':
      if (q.items.some(x => !x.trim())) return T('ならべるものをすべて書いてください', 'ならべるものを ぜんぶ かいてください');
      if (new Set(q.items.map(x => x.trim())).size < q.items.length) return T('同じものがあります', 'おなじものが あります');
      break;
    case 'blank':
      if (!blankAnswers(q.text).length) return T('文の中に【 】を1つ以上入れてください', 'ぶんの なかに 【 】を 1つ いじょう いれてください');
      if (blankAnswers(q.text).some(a => !a.trim())) return T('【 】の中に答えを書いてください', '【 】の なかに こたえを かいてください');
      break;
    case 'spot': if (!q.img) return T('画像を入れてください', 'がぞうを いれてください'); break;
  }
  return null;
}
/* ---- セット ---- */
function newSet() { return { id: uid(), title: '', author: '', qs: [], created: Date.now(), updated: Date.now(), recv: false }; }
/* 自分のライブラリから入れた問題は、ライブラリの最新にあわせる */
async function resolveSet(set) {
  let ch = false;
  for (let i = 0; i < set.qs.length; i++) {
    const s = set.qs[i].src; if (!s) continue;
    const lq = await dbGet('q', s);
    if (lq && lq.updated !== set.qs[i].updated) { set.qs[i] = Object.assign(cleanQ(lq), { src: s }); ch = true; }
  }
  if (ch) await dbPut('sets', set);
  return set;
}
/* ---- 内蔵サンプル：入っていなければ入れる（消したものは版が上がるまで入れない） ---- */
async function installSamples(force) {
  const del = (await dbGet('meta', 'sampleDel')) || {};
  let t = Date.now() - 100;
  for (const smp of SAMPLE_SETS) {
    const cur = await dbGet('sets', smp.id);
    const need = force || (cur ? (cur.sver || 0) < smp.sver : !(del[smp.id] >= smp.sver));
    if (!need) continue;
    const s = clone(smp); s.created = s.updated = t--; s.qs.forEach((q, i) => { q.created = q.updated = t - i; });
    await dbPut('sets', s); delete del[smp.id];
  }
  await dbPut('meta', del, 'sampleDel');
  // ライブラリにもサンプル問題を入れる（「サンプル」フォルダ）。版ごとに1回だけ（消したものは版が上がるまで入れない）
  const ver = SAMPLE_SETS[0].sver, libv = (await dbGet('meta', 'sampleLibVer')) || 0;
  if (force || libv < ver) {
    await dbPut('folders', { id: 'f-sample', name: T('サンプル', 'サンプル'), created: 0 });
    let k = 0;
    for (const smp of SAMPLE_SETS) for (const q of smp.qs) {
      const c = clone(q); c.id = 'lib-' + q.id; c.folder = 'f-sample'; c.created = c.updated = Date.now() - 200000 - k++ * 10;
      await dbPut('q', c); await addTags(c.tags || []);
    }
    await dbPut('meta', ver, 'sampleLibVer');
  }
}
async function markSampleDeleted(set) {
  if (!set.sample) return;
  const del = (await dbGet('meta', 'sampleDel')) || {}; del[set.id] = set.sver || 1; await dbPut('meta', del, 'sampleDel');
}
