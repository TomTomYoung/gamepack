"""Use CHROMIUM and GAMEPACK_URL to override the browser and local build."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url=os.environ.get('GAMEPACK_URL',(Path(__file__).resolve().parents[1]/'index.html').as_uri())
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    for w,h in [(1366,850),(320,568)]:
        mobile=w<500
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
        p.set_default_timeout(12000)
        errors=[]
        p.on('pageerror',lambda e:(print('pageerror',str(e)[:100],flush=True),errors.append(str(e))))
        def press(selector):
            target=p.locator(selector)
            if mobile:target.tap()
            else:target.click()
        def action(a):
            press('[data-act="'+a+'"]')
        p.goto(url)
        p.evaluate('Math.random=(()=>{let n=7;return ()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/2**32})()')
        assert p.locator('.tile').count()==28
        press('[data-filter="3"]')
        for name in ['sugoroku','life']:
            life=name=='life'
            press('.tile[href="#'+name+'"]')
            p.wait_for_selector('.trip-map')
            assert p.locator('.trip-spot').count()==30
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert p.evaluate("document.querySelector('#trip-panel').getBoundingClientRect().bottom<=innerHeight")
            action('help');p.wait_for_selector('.trip-help');action('close')
            action('viewTile7');p.wait_for_selector('dialog[open]');action('close')
            action('viewParty')
            p.select_option('#trip-total','4')
            p.select_option('#trip-local','4')
            if not life:p.select_option('#trip-exact','1')
            action('viewPartyStart')
            assert p.locator('.trip-seat').count()==4
            assert p.locator('.trip-seat i').count()==0
            if life:action('option1')
            # A 1 lands on a non-choice tile for both boards.
            p.evaluate('window.savedRandom=Math.random; Math.random=()=>0.02')
            action('throw')
            p.evaluate('Math.random=window.savedRandom')
            p.wait_for_selector('.trip-seat:nth-child(2).is-up')
            if life:p.wait_for_selector('[data-act=option2]')
            action('viewLog')
            assert p.locator('.trip-log li').count()
            action('close')
            saved=p.locator('#trip-scores').inner_text()
            press('.back');p.wait_for_selector('#grid');press('.tile[href="#'+name+'"]')
            p.wait_for_selector('.trip-seat:nth-child(2).is-up')
            assert p.locator('#trip-scores').inner_text()==saved
            action('viewParty')
            p.select_option('#trip-total','2')
            p.select_option('#trip-local','1')
            if not life:p.select_option('#trip-exact','0')
            action('viewPartyStart')
            assert p.locator('.trip-seat i').count()==1
            if p.locator('[data-act=quick]').get_attribute('aria-pressed')!='true':action('quick')
            # First roll / career, with native mouse or touch. Then play the rest
            # using the same buttons and unmodified game timers.
            p.evaluate("""()=>{window.clicks=[];window.moved=0;
                let last=[innerWidth/2,innerHeight/2];
                document.querySelector('#trip-panel').addEventListener('pointermove',e=>{
                  moved+=Math.hypot(e.clientX-last[0],e.clientY-last[1]);
                  last=[e.clientX,e.clientY];
                });
                document.addEventListener('click',e=>clicks.push([e.clientX,e.clientY,Math.round(moved),scrollY]),{once:true});
            }""")
            if not mobile:p.mouse.move(w/2,h/2)
            action('option0' if life else 'throw')
            clicks=p.evaluate('clicks')
            assert len(clicks)==1 and clicks[0][3]==0,clicks
            print(name,w,clicks,flush=True)
            p.evaluate("""()=>{const play=setInterval(()=>{
                if(document.querySelector('dialog[open]')){clearInterval(play);return}
                document.querySelector('#trip-panel button:enabled')?.click();
            },80)}""")
            p.wait_for_selector('dialog[open] .record',timeout=95000)
            summary=p.locator('dialog').inner_text()
            assert 'の勝ち' in summary and '2位' in summary and 'NaN' not in summary
            if life:assert '到着' in summary and '資産' in summary
            action('close');p.wait_for_selector('#result')
            action('end');press('dialog[open] [data-act=again]')
            assert p.locator('.trip-seat').count()==2
            assert p.locator('.trip-seat:nth-child(1).is-up').count()==1
            assert 'undefined' not in p.locator('#field').inner_text()
            print('finished',name,w,summary.splitlines()[0],flush=True)
            press('.back');p.wait_for_selector('#grid')
        assert not errors,errors
        p.close()
    browser.close()
