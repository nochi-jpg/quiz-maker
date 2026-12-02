import asyncio, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
MODE = sys.argv[1] if len(sys.argv) > 1 else 'kana'
OUT = ROOT / 'test' / ('out_tut_' + MODE); OUT.mkdir(parents=True, exist_ok=True)
for f in OUT.glob('*.png'): f.unlink()
SETUP = (ROOT / 'test' / 'setup.js').read_text()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1280, 'height': 720}, accept_downloads=True)
        await pg.add_init_script("""document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='@font-face{font-family:"BIZ UDPGothic";src:url(FONT400) format("woff2");font-weight:400}@font-face{font-family:"BIZ UDPGothic";src:url(FONT700) format("woff2");font-weight:700}';document.head.appendChild(s)})""".replace('FONT400', 'file://' + str(ROOT / 'test' / 'biz-udpgothic-japanese-400-normal.woff2')).replace('FONT700', 'file://' + str(ROOT / 'test' / 'biz-udpgothic-japanese-700-normal.woff2')))
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + str(ROOT / 'quiz-maker.html'))
        await pg.evaluate("localStorage.setItem('qm_set', JSON.stringify({kana:%s,kb:'kana',first:false}))" % ('true' if MODE == 'kana' else 'false'))
        await pg.reload(); await pg.wait_for_timeout(500); await pg.evaluate(SETUP)
        before = await pg.evaluate("dbAll('sets').then(a=>a.length)")
        n = [0]
        async def shot(name):
            n[0] += 1; await pg.wait_for_timeout(350)
            await pg.screenshot(path=str(OUT / f'{n[0]:02d}_{name}.png'))
            bad = await pg.evaluate('__overflow()')
            bad = [x for x in bad if not any(k in x for k in ('tb-', 'tballoon', 'チュートリアルを え', 'タイトルへ'))]
            # ふきだしと光っているところがかさならないか
            hit = await pg.evaluate("""(()=>{const a=document.querySelector('.thole'),b=document.querySelector('.tballoon');if(!a||!b||a.style.display==='none')return null;const r=a.getBoundingClientRect(),q=b.getBoundingClientRect();const ox=Math.min(r.right,q.right)-Math.max(r.left,q.left),oy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);return ox>2&&oy>2?'BALLOON HIT':null})()""")
            if hit: bad.append(hit)
            msg = await pg.evaluate("(()=>{const m=document.querySelector('.tb-msg');return m?[m.scrollHeight>m.clientHeight+1, getComputedStyle(m).fontSize]:null})()")
            if msg and msg[0]: bad.append('MSG OVER')
            if bad: print(name, bad[:6])
        await pg.locator('.tt-tut').click(); await shot('menu')
        for ci in range(5):
            await pg.locator('#scr-tut .card').nth(ci).click(); await pg.wait_for_timeout(500)
            steps = await pg.evaluate(f'TUT_CH[{ci}].steps.length')
            for si in range(steps):
                await pg.wait_for_selector('.tballoon.show', timeout=5000); await pg.wait_for_timeout(250)
                await shot(f'c{ci}_s{si}')
                st = await pg.evaluate(f"(()=>{{const s=TUT_CH[{ci}].steps[{si}];return {{next:!!s.next, keys:s.keys||null}}}})()")
                # 光っていないボタンを押しても、なにも起きないか（JSでclickを送る＝すりぬけテスト）
                leak = await pg.evaluate('''(()=>{const before=[APP.scr,document.querySelectorAll('.modal').length,TUT.i,P&&P.done];
                  const bs=[...document.querySelectorAll('.screen.show button, .modal button')].filter(b=>!b.closest('#tut')&&b!==TUT.el&&!(TUT.el&&TUT.el.contains(b)&&b===TUT.el));
                  let n=0; for(const b of bs){ if(TUT.el && b.contains(TUT.el)) continue; if(TUT.el && TUT.el.contains(b) && !TUT.ch.steps[TUT.i].next && b===TUT.el) continue; b.click(); n++; if(n>25)break; }
                  const after=[APP.scr,document.querySelectorAll('.modal').length,TUT.i,P&&P.done];
                  return JSON.stringify(before)===JSON.stringify(after)?null:[before,after,n];})()''')
                if leak: print('LEAK', ci, si, leak)
                if st['next']: await pg.locator('.tb-next').click()
                elif st['keys']: await pg.keyboard.press(st['keys'][0])
                else:
                    r = await pg.locator('.thole').bounding_box()
                    await pg.mouse.click(r['x'] + r['width'] / 2, r['y'] + r['height'] / 2)
                await pg.wait_for_timeout(120)
                cur = await pg.evaluate('TUT.i')
                if cur != si + 1 and not await pg.locator('.tclear').count(): print('STUCK', ci, si, cur)
            await pg.wait_for_timeout(500); await shot(f'c{ci}_clear')
            await pg.locator('.tclear .btn').first.click(); await pg.wait_for_timeout(500)
        await shot('menu_after')
        # やめるボタン
        await pg.locator('#scr-tut .card').nth(1).click(); await pg.wait_for_timeout(500)
        await pg.locator('.tb-quit').click(); await pg.wait_for_timeout(500)
        print('after quit scr', await pg.evaluate('APP.scr'), 'DB', await pg.evaluate('DB_NAME'), 'sets', await pg.evaluate("dbAll('sets').then(a=>a.length)"), 'before', before, 'qs', await pg.evaluate("dbAll('q').then(a=>a.length)"))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
