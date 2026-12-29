"""Measure a fixed opening, then play all three rounds on desktop and touch."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.getenv('GAMEPACK_URL', (Path(__file__).resolve().parents[1] / 'index.html').as_uri())
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-gpu'])
    for w,h in [(1366,850),(390,844)]:
        touch = w < 500
        p = browser.new_page(viewport=dict(width=w,height=h),is_mobile=touch,has_touch=touch,device_scale_factor=1)
        errors = []
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(10000)
        p.add_init_script('let seed=9; Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);')
        p.goto(url)
        def press(selector):
            item = p.locator(selector).first
            if touch: item.tap()
            else: item.click()
        def snap(name):
            if os.getenv('CAPTURES'):
                p.screenshot(path=f'{os.environ["CAPTURES"]}/{name}-{w}.png',full_page=True)
        if not touch: p.mouse.move(w/2,h/2)
        p.evaluate("""([x,y])=>{
          window.trail={d:0,log:[],scrolls:0};
          document.addEventListener('pointermove',e=>{
            if(e.pointerType!=='mouse')return;
            trail.d+=Math.hypot(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY;
          });
          document.addEventListener('scroll',()=>trail.scrolls++);
          document.addEventListener('click',e=>trail.log.push([e.clientX,e.clientY,Math.round(trail.d)]));
        }""",[w/2,h/2])
        press('.tile[href="#daifugo"]')
        assert p.locator('.df-hand .chosen').get_attribute('aria-label').startswith('♦3')
        assert p.locator('.df-hand .pc').count()==13
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight")
        snap('opening')
        press('[data-act="play"]')
        assert p.locator('.df-hand .pc').count()==12
        print(w,'opening',p.evaluate('trail'),flush=True)
        assert p.evaluate("trail.scrolls===0 && trail.log.length===2")
        press('[data-act=viewHistory]')
        assert '♦3' in p.locator('dialog').inner_text()
        press('[data-act=close]')
        press('[data-act=help]')
        assert '革命' in p.locator('dialog').inner_text()
        press('[data-act=close]')
        # Shorten CPU waits after the measured first play. Keep the menu/dialog timers.
        p.evaluate("()=>{const wait=later;later=(f,ms)=>current.id==='daifugo'?wait(f,7):wait(f,ms)}")
        deals=0
        captured=False
        for step in range(220):
            option = p.locator('dialog[open] #heading, .daifugo :is([data-act=next],[data-act=trade],[data-act=play],[data-act=hint],[data-act=pass]):enabled')
            option.first.wait_for()
            if p.locator('dialog[open]').count():
                assert '総合優勝' in p.locator('#heading').inner_text()
                snap('result')
                break
            active=p.locator('.daifugo button:enabled').evaluate_all('(a)=>a.map(b=>b.dataset.act)')
            action=next(c for c in ['next','trade','play','hint','pass'] if c in active)
            if action=='next':
                assert p.locator('.df-score tbody tr').count()==4
                if deals==0:snap('score')
            if action=='trade':
                deals+=1
                snap('trade'+str(deals))
                if 'default' in active:
                    press('.df-hand .chosen')
                    assert p.locator('[data-act=trade]').is_disabled()
                    press('[data-act=default]')
            if action=='hint' and not captured:
                snap('response')
                first=p.locator('.df-hand button').first
                press('.df-hand button')
                assert first.get_attribute('aria-pressed')=='true'
                captured=True
            press('[data-act='+action+']')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert deals==2 and captured and step<219
        press('[data-act=close]')
        assert p.locator('.df-score tbody tr').count()==4
        press('[data-act=viewHistory]')
        assert '第3局の履歴' in p.locator('#heading').inner_text()
        press('[data-act=close]')
        press('[data-act=end]')
        press('dialog [data-act=again]')
        assert '1 / 3' in p.locator('.df-head').inner_text()
        press('[data-act=reset]')
        press('dialog [data-act=again]')
        press('.back')
        press('[data-fav=daifugo]')
        press('[data-filter="5"]')
        assert p.locator('.tile[href="#daifugo"]').count()==1
        press('[data-filter="1"]')
        for name,selector in [('oldmaid','.drawrow button'),('blackjack','[data-act=deal]')]:
            press('.tile[href="#'+name+'"]')
            press(selector)
            if name=='oldmaid':
                assert '引きました' in p.locator('.message').inner_text()
            else:
                assert p.locator('.bets .pc').count()>=2
            press('.back')
        assert not errors,errors
        print(w,step,'steps to final results + replay, reset, favorites, oldmaid and blackjack OK',flush=True)
        p.close()
    browser.close()
