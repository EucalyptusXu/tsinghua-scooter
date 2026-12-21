"""Run with python tests/levels.py against game/ served at localhost:3000."""
from playwright.sync_api import sync_playwright
import os
from shutil import which

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(viewport={"width": 568, "height": 320}, has_touch=True)
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(os.getenv('GAME_URL','http://localhost:3000/')+'?level=4')
    ev = page.evaluate
    ev("saveWallet({...wallet(),ordinary:{1:{},2:{},3:{}}})")
    for stage, count in enumerate([50, 96, 160, 224], 1):
        page.locator("main .gold").tap()
        page.select_option("select", str(stage))
        page.locator("main .gold").tap()
        page.locator(".skip").tap()
        page.reload()
        page.locator("main .gold").tap()
        assert page.input_value("select") == str(stage)
        page.locator("main .gold").tap()
        page.locator("#percent").tap()
        assert page.locator(".tile").count() == count
        assert ev("""()=>[...document.querySelectorAll('.tile,.tools button,#percent')].every(el=>{
            const r=el.getBoundingClientRect()
            return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })""")
        assert ev('wallet().stock.every(n=>n===0)&&used.every(n=>n===0)')
        page.locator(".tools button").nth(1).tap()
        assert page.locator("article button:disabled").count()==4
        page.locator(".backGame").tap()
        ev('()=>{const [a,b]=lot.pair();pick(a);pick(b)}')
        assert ev('pairs===1&&score>=100')
        page.locator('[aria-label="暂停"]').tap()
        page.wait_for_timeout(150)
        assert ev("mode==='pause'")
        page.locator("dialog .gold").tap()
        assert ev("mode==='play'")
        ev("until=0")
        page.wait_for_selector("dialog[open]")
        assert "时间到了" in page.inner_text("dialog")
        page.locator("dialog .gold").tap()
        assert ev("pairs===0&&score===0&&!road&&used.every(n=>n===0)&&wallet().balance===0")
        page.locator('[aria-label="暂停"]').tap()
        page.get_by_role("button", name="返回首页",exact=True).tap()
        print("OK",stage)
    assert not errors, errors
    browser.close()
