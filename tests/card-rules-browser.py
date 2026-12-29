"""Exercise the settings editor on the repository and the offline build."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.getenv('GAMEPACK_URL', (Path(__file__).resolve().parents[1]/'index.html').as_uri())
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    for w,h in [(1366,850),(390,844)]:
        touch=w<500
        p=b.new_page(viewport=dict(width=w,height=h),is_mobile=touch,has_touch=touch,device_scale_factor=1)
        p.set_default_timeout(5000)
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.add_init_script("let seed=9; Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)")
        def click(sel):
            el=p.locator(sel).first
            if touch: el.tap()
            else: el.click()
        def snap(name):
            if os.getenv('CAPTURES'):p.screenshot(path=f'{os.environ["CAPTURES"]}/{name}-{w}.png',full_page=True)
        def get(k):
            return p.evaluate('(k)=>game.settings[k]',k)
        def width_ok():
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth && (!dialog.open||dialog.scrollWidth<=dialog.clientWidth)")
        p.goto(url+'#daifugo')
        if not touch:p.mouse.move(w/2,h/2)
        p.evaluate("""([x,y])=>{
            window.travel={d:0,points:[],scrolls:0};
            document.addEventListener('pointermove',e=>{
                if(e.pointerType!=='mouse')return;
                travel.d+=Math.hypot(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY;
            });
            document.addEventListener('click',e=>travel.points.push([e.clientX,e.clientY,Math.round(travel.d)]));
            document.addEventListener('scroll',()=>travel.scrolls++,true);
        }""",[w/2,h/2])
        open_rules='[data-act=viewRules]'
        click(open_rules)
        click('[data-preset="3"]')
        click('#cr-apply')
        assert get('bomb')==1 and get('back') and get('fall') and get('four')
        print(w,'local preset',p.evaluate('travel'),flush=True)
        p.reload()
        assert get('bomb')==1 and get('back')
        click(open_rules)
        click('[data-tab="2"]')
        click('#cr-back')
        assert p.locator('#cr-apply').is_enabled()
        click('[data-act=close]')
        assert get('back')
        click(open_rules)
        click('[data-tab="2"]')
        click('#cr-back')
        click('#cr-apply')
        p.reload()
        assert not get('back') and get('four') and get('bomb')==1
        click(open_rules)
        p.select_option('#cr-jokers','0')
        click('[data-tab="1"]')
        assert p.locator('#cr-counter').is_disabled()
        p.select_option('#cr-runs','0')
        click('[data-tab="2"]')
        assert p.locator('#cr-runRev').is_disabled()
        click('[data-tab="3"]')
        p.select_option('#cr-give','3')
        p.select_option('#cr-sendTo','1')
        click('[data-tab="0"]')
        p.select_option('#cr-opening','2')
        p.select_option('#cr-rounds','1')
        click('#cr-apply')
        assert get('jokers')==0 and get('runs')==0 and get('give')==3 and get('sendTo')==1
        assert 'JK' not in p.locator('.df-head').inner_text()
        def force_hand(first):
            # Construct a valid shuffled deck with these cards in seat zero for deterministic UI checks.
            p.evaluate("""first=>{
                const rest=range(52).filter(c=>!first.includes(c));
                const hand=[...first,...rest.splice(0,13-first.length)];
                const deck=range(52).map(i=>i%4===0?hand.shift():rest.shift());
                const old=dfDeal;dfDeal=(prev,unused,r)=>{const s=old(prev,deck,r);
                  if(!first.every(c=>s.hands[0].includes(c))){
                    const a=s.hands.findIndex(h=>h.includes(first[0]));[s.hands[0],s.hands[a]]=[s.hands[a],s.hands[0]];
                  }return s};
                openGame();dfDeal=old;
            }""",first)
        force_hand([6,11,9,1])
        click('[data-act=c6]');click('[data-act=play]')
        assert p.locator('[data-act=resolve]').is_disabled()
        click('[data-act=to2]');click('[data-act=c1]')
        snap('give');width_ok()
        click('[data-act=resolve]');click('[data-act=viewHistory]')
        assert 'レンに1枚' in p.locator('dialog').inner_text()
        click('[data-act=close]')
        force_hand([11])
        click('[data-act=c11]');click('[data-act=play]')
        assert p.locator('.df-bomb button').count()==13
        snap('bomb');width_ok()
        click('[data-act=bomb0]');click('[data-act=viewHistory]')
        assert 'Qボンバー 3（4枚）' in p.locator('dialog').inner_text()
        click('[data-act=close]')
        click(open_rules);click('[data-preset="0"]');click('#cr-apply')
        assert get('rounds')==3 and get('jokers')==1
        for name,idx,key,value in [('oldmaid',1,'mode',1),('blackjack',2,'max',4)]:
            p.goto(url+'#'+name)
            p.locator('#field.'+name).wait_for()
            click(open_rules)
            click('[data-preset="'+str(idx)+'"]')
            snap(name+'Config');width_ok()
            click('#cr-apply')
            p.reload()
            assert get(key)==value
            if name=='oldmaid':
                assert 'ジジ抜き' in p.locator('.cr-bar').inner_text()
                click('.drawrow button')
            else:
                click('[data-act=deal]')
                assert p.locator('.bets .pc').count()>=2
            width_ok()
        assert not errors,errors
        print(w,'persistence, cancel, dependency, effects, reset and two other games OK',flush=True)
        p.close()
    b.close()
