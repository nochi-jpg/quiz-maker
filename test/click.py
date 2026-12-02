import asyncio, pathlib, sys, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
MODE = sys.argv[1] if len(sys.argv) > 1 else 'kana'   # kana / kanji
KB = sys.argv[2] if len(sys.argv) > 2 else 'kana'      # kana / romaji
OUT = ROOT / 'test' / ('out_' + MODE + '_' + KB); OUT.mkdir(parents=True, exist_ok=True)
for f in OUT.glob('*.png'): f.unlink()
SETUP = (ROOT / 'test' / 'setup.js').read_text()
KANA = MODE == 'kana'
t = lambda k, h: h if KANA else k
async def solve(pg, t, shot, KB, tag):
    async def click(name):
        await pg.wait_for_timeout(150); await pg.get_by_role('button', name=name, exact=True).filter(visible=True).click(); await pg.wait_for_timeout(150)
    qn = await pg.evaluate('P.qs.length')
    for i in range(qn):
        await pg.wait_for_timeout(200)
        ty = await pg.evaluate('P.q.type'); q = await pg.evaluate('P.q')
        await shot(f'{tag}q{i}_{ty}')
        if ty == 'choice': await pg.locator('.chb', has_text=q['choices'][q['ans']]).click()
        elif ty == 'ox': await pg.locator('.oxp').nth(0 if q['ox'] else 1).click()
        elif ty in ('word', 'num'):
            a = q['answers'][0] if ty == 'word' else q['num']
            if ty == 'word' and KB == 'kana':
                pass
            if ty == 'word' and KB == 'kana':
                import unicodedata
                for ch in a:
                    kata = '\u30a1' <= ch <= '\u30f6'
                    await pg.locator('.kb .kk.fn').get_by_text('カタカナ' if kata else 'ひらがな', exact=True).click()
                    d = unicodedata.normalize('NFD', ch)
                    await pg.locator('.kb .kk').get_by_text(d[0], exact=True).first.click()
                    if len(d) > 1: await pg.locator('.kb .kk').get_by_text('゛' if d[1] == '\u3099' else '゜', exact=True).click()
            elif ty == 'num':
                for ch in a: await pg.locator('.kk.tk').get_by_text(ch, exact=True).click()
            else: await pg.locator('.qf-in').fill(a)
            await shot(f'{tag}q{i}_typed'); await click(t('答える', 'こたえる'))
        elif ty == 'line':
            for k, (l, r) in enumerate(q['pairs']):
                await pg.locator('.lnb:not(.r)').nth(k).click(); await pg.locator('.lnb.r', has_text=r).click()
            await shot(f'{tag}q{i}_lined'); await click(t('答える', 'こたえる'))
        elif ty == 'order':
            for it in q['items']: await pg.locator('.odb:not(.slot)').get_by_text(it, exact=True).click()
            await shot(f'{tag}q{i}_ordered'); await click(t('答える', 'こたえる'))
        elif ty == 'blank':
            import re
            for a in re.findall(r'【([^】]*)】', q['text']): await pg.locator('.bl-chip', has_text=a).click()
            await shot(f'{tag}q{i}_filled'); await click(t('答える', 'こたえる'))
        elif ty == 'spot':
            box = await pg.locator('.sp-wrap img').bounding_box()
            await pg.mouse.click(box['x'] + box['width'] * q['spot']['x'], box['y'] + box['height'] * q['spot']['y'])
        await shot(f'{tag}q{i}_fb')
        await pg.locator('.fb-b').click()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        await pg.add_init_script("""document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='@font-face{font-family:"BIZ UDPGothic";src:url(FONT400) format("woff2");font-weight:400}@font-face{font-family:"BIZ UDPGothic";src:url(FONT700) format("woff2");font-weight:700}';document.head.appendChild(s)})""".replace('FONT400', 'file://' + str(ROOT / 'test' / 'biz-udpgothic-japanese-400-normal.woff2')).replace('FONT700', 'file://' + str(ROOT / 'test' / 'biz-udpgothic-japanese-700-normal.woff2')))
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        url = 'file://' + str(ROOT / 'quiz-maker.html')
        await pg.goto(url); await pg.wait_for_timeout(400)
        await pg.evaluate(SETUP)
        n = [0]; allbad = []
        async def shot(name):
            n[0] += 1
            await pg.wait_for_timeout(650)
            await pg.screenshot(path=str(OUT / f'{n[0]:02d}_{name}.png'))
            bad = await pg.evaluate('__overflow()')
            if bad: print(name, bad[:8]); allbad.append(name)
        if n[0] == 0: await shot('first_run')
        await pg.evaluate(f"localStorage.setItem('qm_set', JSON.stringify({{kana:{'true' if KANA else 'false'},kb:'{KB}',first:false}}))")
        await pg.evaluate('__seed()')
        await pg.reload(); await pg.wait_for_timeout(400); await pg.evaluate(SETUP)
        await pg.evaluate('installSamples()')
        B = lambda name: pg.get_by_role('button', name=name, exact=True).filter(visible=True)
        async def click(name, nth=0):
            await pg.wait_for_timeout(150); await B(name).nth(nth).click(); await pg.wait_for_timeout(150)
        await shot('title')
        await pg.hover('.m-make'); await pg.wait_for_timeout(700); await shot('title_hover')
        await pg.locator('.m-make').click(); await shot('lib')
        await pg.hover('.l-new'); await pg.wait_for_timeout(700); await shot('lib_tip'); await pg.mouse.move(5, 700)
        await pg.locator('.f-item').nth(3).click(); await shot('lib_f2')
        await pg.locator('.f-item').nth(0).click()
        await pg.locator('.l-tag').click(); await shot('tagdlg'); await click(t('やめる', 'やめる'))
        await pg.locator('.l-sort').click(); await shot('sortdlg'); await pg.locator('.modal .btn').nth(2).click()
        await click(t('次へ', 'つぎへ')); await shot('lib_p2')
        await pg.locator('.qcard').nth(1).click(); await shot('edit_existing')
        await click(t('もどる', 'もどる'))
        await pg.locator('.l-new').click(); await shot('edit_new')
        for i in range(8):
            await pg.locator('.ty-b').nth(i).click(); await shot(f'edit_type{i}')
        await pg.locator('.ed-q').click()
        if KB == 'kana': await shot('kbdialog'); await click(t('やめる', 'やめる'))
        await pg.locator('.ty-b').nth(6).click()
        await pg.locator('.ed-bt').click()
        if KB == 'kana': await shot('kbdialog_blank'); await click(t('やめる', 'やめる'))
        await pg.locator('.ed-l .btn', has_text=t('タグをつける', 'タグを つける')).click(); await shot('tag_edit'); await click(t('やめる', 'やめる'))
        await pg.locator('.ed-l .btn', has_text=t('フォルダをかえる', 'フォルダを かえる')).click(); await shot('folder_pick'); await click(t('やめる', 'やめる'))
        await pg.locator('.ed-foot .btn').nth(1).click(); await shot('save_error')
        await click(t('もどる', 'もどる'))
        if await pg.locator('.modal').count(): await shot('unsaved'); await pg.locator('.modal .btn').nth(1).click()
        await click(t('セット', 'セット')); await shot('sets')
        await pg.locator('.card').nth(1).click(); await shot('set_edit')
        await click(t('ライブラリに入れる', 'ライブラリに いれる')); await pg.locator('.se-row').nth(0).click(); await shot('set_tolib'); await click(t('もどる', 'もどる'))
        await click(t('問題を入れる', 'もんだいを いれる')); await pg.locator('.qcard').nth(0).click(); await shot('pick'); await click(t('もどる', 'もどる'))
        await click(t('もどる', 'もどる'))
        # 設定
        await click(t('設定', 'せってい')); await shot('settings')
        await pg.locator('.set-tabs .btn').nth(1).click(); await shot('settings_sound')
        await pg.locator('.set-tabs .btn').nth(2).click(); await shot('settings_data')
        await click(t('とじる', 'とじる'))
        # あそぶ
        await click(t('もどる', 'もどる')); await pg.locator('.m-play').click(); await shot('sets_play')
        await pg.locator('.card').nth(0).click(); await shot('setup')
        await click(t('みんなで（はやおし）', 'みんなで（はやおし）')); await click(t('4人', '4にん')); await click(t('1問ごと', '1もんごと')); await shot('setup_buzz')
        await click(t('えらぶ', 'えらぶ')); await shot('bgm'); await click(t('やめる', 'やめる'))
        await click(t('ひとりで', 'ひとりで')); await click(t('そのまま', 'そのまま'))
        await click(t('スタート', 'スタート'))
        await solve(pg, t, shot, KB, '')
        await shot('result')
        print('SCORE', await pg.evaluate('P.players[0].score'), '/', await pg.evaluate('P.qs.length'))
        await pg.locator('.rs-reg .btn').click(); await shot('result_rank')
        # はやおし
        await click(t('セットをえらぶ', 'セットを えらぶ')); await pg.locator('.card').nth(0).click()
        await click(t('みんなで（はやおし）', 'みんなで（はやおし）')); await click(t('スタート', 'スタート'))
        await shot('buzz_q'); await pg.keyboard.press('p'); await shot('buzz_p')
        await pg.locator('.chb').nth(0).click(); await pg.wait_for_timeout(200)
        if await pg.locator('.fb').count() == 0:
            await shot('buzz_wrong'); await pg.keyboard.press('q'); await pg.locator('.chb', has_text='富士山').click()
        await shot('buzz_fb')
        await click(t('やめる', 'やめる')); await click(t('はい', 'はい'))
        await pg.locator('.card').nth(0).click(); await click(t('みんなで（じゅんばん）', 'みんなで（じゅんばん）')); await click(t('2人', '2にん'))
        await click(t('スタート', 'スタート')); await shot('turn_card')
        await click(t('はじめる', 'はじめる')); await shot('turn_q')
        await click(t('やめる', 'やめる')); await click(t('はい', 'はい'))
        # サンプル
        for sid in ['sample-1', 'sample-2', 'sample-3']:
            await pg.evaluate("PS.mode='solo'; PS.time='none'; PS.order='keep'; dbGet('sets','%s').then(s=>playQuiz({set:s}))" % sid); await pg.wait_for_timeout(300)
            await solve(pg, t, shot, KB, sid[-1] + '_'); await pg.wait_for_timeout(500)
            print(sid, 'SCORE', await pg.evaluate('P.players[0].score'), '/', await pg.evaluate('P.qs.length'))
        await pg.evaluate("gotoSets('play')"); await shot('sets_with_samples')
        print('ERRORS', errs[:10]); print('BAD SHOTS', allbad)
        await b.close()
asyncio.run(main())
