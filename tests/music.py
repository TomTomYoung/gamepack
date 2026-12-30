"""Exercise real MP3 playback, lifecycle, and saved controls with Playwright."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
uri=os.getenv('GAMEPACK_URL',(root/'index.html').as_uri())
plan={
    'terrace':'freecell klondike life','trick':'daifugo blackjack bridge hearts yacht',
    'confetti':'sevens memory oldmaid pageone sugoroku','slate':'spider gomoku reversi',
    'ink':'koi hasami','current':'hockey','lagoon':'volley'
}
# Observe native media playback. Don't replace play() or change autoplay policy.
probe="""()=>{
    const players=window.playersForTest=new Set();
    const Original=window.Audio;
    window.Audio=class extends Original{constructor(...args){super(...args);players.add(this)}};
    window.musicForTest=()=>[...players].filter(p=>p.loop);
    window.audible=()=>musicForTest().filter(p=>!p.paused&&p.currentTime>0&&!p.muted&&p.volume>0&&p.readyState>=2);
}"""
def active(page):
    page.wait_for_function('audible().length===1')
    a=page.evaluate('audible()[0].currentTime')
    page.wait_for_function('x=>audible().length===1&&audible()[0].currentTime!==x',arg=a)
def quiet(page):
    page.wait_for_function('musicForTest().every(p=>p.paused)')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    p=b.new_page(viewport={'width':1366,'height':850})
    p.set_default_timeout(14000)
    p.add_init_script('('+probe+')()')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(uri)
    quiet(p)
    for track,ids in plan.items():
        for name in ids.split():
            p.locator('.tile[href="#'+name+'"]').click()
            p.wait_for_selector('#field.'+name)
            active(p)
            assert p.evaluate("track=>audible()[0].src.endsWith('/'+track+'.mp3')",track)
            assert p.evaluate('musicForTest().length===1 && audible()[0].duration>40')
            if name==ids.split()[0]:
                p.evaluate('()=>{const m=audible()[0]; m.currentTime=m.duration-.25}')
                p.wait_for_function('audible().length===1&&audible()[0].currentTime<2')
            if name=='freecell':
                p.mouse.move(683,425)
                p.evaluate("""()=>{
                    window.travel={x:683,y:425,d:0,log:[]};
                    addEventListener('pointermove',e=>{
                        travel.d+=Math.hypot(e.clientX-travel.x,e.clientY-travel.y);
                        travel.x=e.clientX;travel.y=e.clientY;
                    });
                    addEventListener('click',e=>travel.log.push([e.clientX,e.clientY,Math.round(travel.d),scrollY]));
                }""")
                p.click('[data-act=music]');quiet(p)
                print('BGM off',p.evaluate('travel.log'),flush=True)
                p.click('.stack:first-child .top')
                assert p.evaluate("context.state==='running'")
                p.reload()
                p.wait_for_selector('[data-act=music][aria-pressed=false]');quiet(p)
                p.click('[data-act=music]');active(p)
                p.click('[data-act=sound]');quiet(p)
                p.click('[data-act=sound]');active(p)
                p.evaluate('''()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});
                    document.dispatchEvent(new Event('visibilitychange'))}''')
                quiet(p)
                p.evaluate("()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}")
                active(p)
            if name in ('hockey','volley'):
                p.click('#start');p.click('#pause');quiet(p)
                p.click('#start');active(p)
            print(name,track,'OK',flush=True)
            p.click('.back');p.wait_for_selector('#grid');quiet(p)
            assert not p.evaluate('musicForTest()[0].hasAttribute("src")')
    p.locator('.tile[href="#shogi"]').click()
    p.wait_for_selector('iframe')
    f=p.frames[-1]
    f.wait_for_selector('#sound')
    f.locator('#help').click()
    active(f);quiet(p)
    f.locator('#dismiss').click()
    f.locator('nav .pieceMusic').click();quiet(f)
    f.locator('#grandEntry').click()
    f.wait_for_selector('#gSound')
    assert f.locator('.gOptions .pieceMusic').get_attribute('aria-pressed')=='false'
    f.locator('.gOptions .pieceMusic').click();active(f)
    f.click('#gSound');quiet(f);f.click('#gSound');active(f)
    print('shogi / grand OK',flush=True)
    p.click('.back');p.wait_for_selector('#grid');quiet(p)
    assert not errors,errors
    b.close()
