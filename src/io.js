/* ===== 読みこみ・書き出し ===== */
async function exportSet(set) {
  set = await resolveSet(set);
  const data = { app: APP_ID, kind: 'set', ver: FILE_VER, id: set.id, title: set.title || T('むだい', 'むだい'), author: set.author || '', created: set.created, updated: set.updated,
    qs: set.qs.map(q => { const c = cleanQ(q); delete c.src; delete c.folder; return c; }) };
  const txt = JSON.stringify(data);
  download(safeName(data.title) + '.json', txt);
  toast(T('書き出しました（' + fmtSize(txt.length) + '）。Teamsなどで送れます', 'かきだしました（' + fmtSize(txt.length) + '）。Teamsなどで おくれます'), 3200);
}
async function exportBackup() {
  const data = { app: APP_ID, kind: 'backup', ver: FILE_VER, date: Date.now(), q: await dbAll('q'), folders: await dbAll('folders'), sets: await dbAll('sets'), tags: (await dbGet('meta', 'tags')) || [] };
  const d = new Date(), p = n => String(n).padStart(2, '0');
  download(`quiz-backup-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`, JSON.stringify(data));
  toast(T('バックアップを書き出しました', 'バックアップを かきだしました'));
}
async function importDialog() {
  const fs = await pickFiles('.json,application/json');
  SE.fromImport = false;
  for (const f of fs) await importFile(f);
  if (!SE.fromImport && APP.redraw && APP.scr !== 'title') APP.redraw();
}
async function importFile(f) {
  let d;
  try { d = JSON.parse(await readAsText(f)); } catch (e) { toast(T('このファイルは読みこめません', 'この ファイルは よみこめません')); return; }
  if (!d || d.app !== APP_ID) { toast(T('クイズメーカーのファイルではありません', 'クイズメーカーの ファイルでは ありません'), 3000); return; }
  if (d.kind === 'backup') return importBackup(d);
  if (d.kind !== 'set' || !Array.isArray(d.qs)) { toast(T('このファイルは読みこめません', 'この ファイルは よみこめません')); return; }
  const qs = d.qs.filter(validQ).map(q => { const c = cleanQ(fillQ(q)); c.folder = ''; return c; });
  if (!qs.length) { toast(T('問題が入っていません', 'もんだいが はいって いません')); return; }
  const v = await ask(T('「' + (d.title || 'むだい') + '」（' + qs.length + '問）をどうしますか？', '「' + (d.title || 'むだい') + '」（' + qs.length + 'もん）を どうしますか？'), [
    { label: T('セットとして入れる', 'セットとして いれる'), value: 'set', icon: 'book', cls: 'pri' },
    { label: T('1問ずつえらんでライブラリへ', '1もんずつ えらんで ライブラリへ'), value: 'lib', icon: 'folderup' },
    { label: T('やめる', 'やめる'), value: null, icon: 'x' }],
  T('作：', 'さく：') + (d.author || T('（なし）', '（なし）')));
  if (!v) return;
  await addTags(qs.flatMap(q => q.tags || []));
  if (v === 'set') {
    let set = await dbGet('sets', d.id);
    if (set && !await okAsk(T('同じセットがもうあります。新しいものにおきかえますか？', 'おなじ セットが もう あります。あたらしい ものに おきかえますか？'))) return;
    set = { id: d.id || uid(), title: d.title || '', author: d.author || '', qs, created: d.created || Date.now(), updated: Date.now(), recv: true };
    await dbPut('sets', set);
    toast(T('セットに入れました', 'セットに いれました'));
    return set;
  }
  // 1問ずつえらぶ（セットとしては保存しない）
  SE.set = { id: uid(), title: d.title || '', author: d.author || '', qs, created: Date.now(), updated: Date.now(), recv: true };
  SE.page = 0; SE.libSel = new Set(); SE.temp = true; SE.fromImport = true;
  drawSet();
}
async function importBackup(d) {
  const nq = (d.q || []).length, ns = (d.sets || []).length;
  if (!await okAsk(T('バックアップを読みこみますか？', 'バックアップを よみこみますか？'), T('問題 ' + nq + '問、セット ' + ns + 'こ。同じものは上書きします。', 'もんだい ' + nq + 'もん、セット ' + ns + 'こ。おなじ ものは うわがき します。'))) return;
  for (const q of d.q || []) if (validQ(q)) await dbPut('q', q);
  for (const f of d.folders || []) if (f && f.id) await dbPut('folders', f);
  for (const s of d.sets || []) if (s && s.id && Array.isArray(s.qs)) await dbPut('sets', s);
  await addTags(d.tags || []);
  toast(T('バックアップを読みこみました', 'バックアップを よみこみました'));
}
