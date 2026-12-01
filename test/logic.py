import asyncio, pathlib, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SETUP = (ROOT / 'test' / 'setup.js').read_text()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1280, 'height': 720}, accept_downloads=True)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + str(ROOT / 'quiz-maker.html'))
        await pg.evaluate("localStorage.setItem('qm_set', JSON.stringify({kana:true,kb:'romaji',first:false}))")
        await pg.reload(); await pg.wait_for_timeout(300); await pg.evaluate(SETUP); await pg.evaluate('__seed()')
        print('norm', await pg.evaluate("[normAns('リンゴ', true)===normAns('りんご', true), normAns('リンゴ', false)===normAns('りんご', false), normNum('１００')===normNum('100'), normNum('0.50')===normNum('.5'), normNum('1/2')]"))
        # 書き出し
        async with pg.expect_download() as d:
            await pg.evaluate("dbGet('sets','set1').then(s=>exportSet(s))")
        dl = await d.value; path = await dl.path(); data = json.loads(pathlib.Path(path).read_text())
        print('export', data['kind'], len(data['qs']), 'src' in data['qs'][0], 'folder' in data['qs'][0], dl.suggested_filename)
        # 別の端末で読みこみ：DBを空に
        await pg.evaluate("(async()=>{for (const st of ['q','folders','sets']) for (const x of await dbAll(st)) await dbDel(st,x.id)})()")
        txt = json.dumps(data)
        js = "t => { const f = new File([t], 'a.json'); window.__imp = importFile(f); }"
        await pg.evaluate(js, txt); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='セットとして いれる').click(); await pg.wait_for_timeout(300)
        print('sets after import', await pg.evaluate("dbAll('sets').then(a=>a.map(s=>[s.title,s.qs.length,s.recv]))"))
        await pg.evaluate(js, txt); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='1もんずつ えらんで ライブラリへ').click(); await pg.wait_for_timeout(300)
        await pg.locator('.se-row').nth(0).click(); await pg.locator('.se-row').nth(2).click()
        await pg.get_by_role('button', name='ライブラリに いれる').filter(visible=True).click(); await pg.wait_for_timeout(200)
        await pg.locator('.modal .f-item').nth(0).click(); await pg.wait_for_timeout(400)
        print('lib after pick', await pg.evaluate("dbAll('q').then(a=>a.map(q=>q.q))"), await pg.evaluate("APP.scr"))
        print('sets count', await pg.evaluate("dbAll('sets').then(a=>a.length)"))
        # まちがい・時間ぎれ
        await pg.evaluate("PS.mode='solo'; PS.time='q'; PS.tq=10; PS.order='keep'; dbGet('sets','set1').then(s=>playQuiz({set:s}))"); await pg.wait_for_timeout(300)
        await pg.locator('.chb', has_text='北岳').click(); await pg.wait_for_timeout(200)
        print('wrong ->', await pg.evaluate("[P.players[0].score, P.res[0].ok, document.querySelector('.fb').className]"))
        await pg.locator('.fb-b').click(); await pg.wait_for_timeout(300)
        await pg.evaluate("P.qStart -= 11000"); await pg.wait_for_timeout(500)
        print('timeup ->', await pg.evaluate("[P.res.length, P.res[1].ok, document.querySelector('.fb-l').textContent]"))
        # はやおし：まちがえた人はロック
        await pg.evaluate("PS.mode='buzz'; PS.n=2; PS.time='none'; dbGet('sets','set1').then(s=>playQuiz({set:s}))"); await pg.wait_for_timeout(300)
        await pg.locator('.chb').first.click(force=True); print('click before buzz ->', await pg.evaluate("P.done"))
        await pg.keyboard.press('q'); await pg.locator('.chb', has_text='北岳').click(); await pg.wait_for_timeout(200)
        print('after wrong ->', await pg.evaluate("[P.done, [...P.locked], P.buzz]"))
        await pg.keyboard.press('q'); print('locked buzz again ->', await pg.evaluate("P.buzz"))
        await pg.keyboard.press('z'); await pg.locator('.chb', has_text='北岳').click(); await pg.wait_for_timeout(200)
        print('all wrong ->', await pg.evaluate("[P.done, document.querySelector('.fb-l').textContent]"))
        # バックアップ
        async with pg.expect_download() as d:
            await pg.evaluate("exportBackup()")
        bk = json.loads(pathlib.Path(await (await d.value).path()).read_text()); print('backup', bk['kind'], len(bk['q']), len(bk['sets']))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
