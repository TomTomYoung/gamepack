"""Check that FreeCell help follows the current board without changing a selection."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

uri = os.getenv('GAMEPACK_URL', (Path(__file__).resolve().parents[1] / 'index.html').as_uri())
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=['--disable-gpu'])
    for w, h in [(1366, 850), (390, 844), (320, 568)]:
        mobile = w < 600
        page = browser.new_page(viewport=dict(width=w, height=h), device_scale_factor=1,
                                has_touch=mobile, is_mobile=mobile)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(10000)
        page.goto(uri + '#freecell')
        page.wait_for_selector('.freecell .stack')
        # Only one spare cell. Moving the two of spades and the three of hearts
        # clears column five and makes the three-card move possible.
        page.evaluate("""()=>{
            const s=makePatience('freecell',1,range(52));
            const columns=['♥7 ♠9 ♦4 ♦Q ♥9 ♣2 ♣Q ♦J ♠10','♠Q ♦5 ♥J ♠6 ♠3 ♠5 ♠K',
                '♦9 ♣3 ♥4 ♥K ♥2 ♣8 ♠7 ♦6','♣K ♠4 ♣6 ♦10 ♥Q ♥8 ♣4','♥3 ♠2',
                '♠8 ♦7 ♣9 ♦8','♦K','♥10 ♥5 ♣5 ♣7 ♥6'];
            const ids=str=>str.split(' ').map(t=>range(52).find(c=>nameCard(c)===t));
            columns.forEach((str,i)=>s.piles['t'+i]=ids(str));
            ['♠J','♣10','♣J'].forEach((t,i)=>s.piles['r'+i]=ids(t));
            ['♠A','♥A','♦A ♦2 ♦3','♣A'].forEach((t,i)=>s.piles['f'+i]=ids(t));
            const all=Object.values(s.piles).flat();
            if(all.length!==52||new Set(all).size!==52||all.includes(undefined))throw Error('fixture');
            save('table.freecell',{s,initial:structuredClone(s),history:[]});
        }""")
        page.reload()
        page.wait_for_selector('[data-act="t0:6"]')

        def press(action):
            el = page.locator(f'[data-act="{action}"]')
            # Overlapping cards expose only their top strip.
            pos = dict(x=10, y=10) if action=="t0:6" else None
            (el.tap if mobile else el.click)(position=pos)

        press('t0:6')
        assert page.locator('.source').count()==3
        assert page.locator('[data-place="t6"].target').count()==0
        if not mobile:
            page.mouse.move(w/2, h/2)
        page.evaluate("""()=>{
            let x=innerWidth/2,y=innerHeight/2;
            window.metrics={distance:0,presses:[],scroll:0};
            addEventListener('pointermove', e=>{
                if(e.pointerType!=='mouse')return;
                metrics.distance+=Math.hypot(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY;
            });
            addEventListener('click', e=>metrics.presses.push([e.clientX,e.clientY]));
            addEventListener('scroll', ()=>metrics.scroll++,true);
        }""")
        press('help')
        box = page.locator('#dialog .fc-capacity')
        assert box.locator('strong').all_text_contents()==['2枚まで']
        assert '選択中の3枚' in box.inner_text()
        assert page.locator('.fc-example li').count()==3
        assert page.locator('.fc-help tbody tr').count()==5
        assert page.evaluate("""()=>{
            const d=document.querySelector('#dialog'),c=d.querySelector('.copy');
            return d.scrollWidth<=d.clientWidth && c.scrollWidth<=c.clientWidth &&
                c.scrollTop===0 && d.scrollTop===0 &&
                d.querySelector('.fc-capacity').getBoundingClientRect().bottom<=c.getBoundingClientRect().bottom;
        }""")
        print(w, 'help', page.evaluate("metrics"),flush=True)
        if os.getenv('HELP_PREVIEW'):
            page.locator('#dialog').screenshot(path=f'{w}-selected.png')
        page.locator('.fc-help table').scroll_into_view_if_needed()
        assert page.locator('#dialog [data-act=close]').is_visible()
        press('close')
        assert page.locator('.source').count()==3
        press('auto')
        press('t4:0')
        press('t3:6')
        press('t0:6')
        assert page.locator('[data-place="t6"].target').count()==1
        assert page.locator('[data-place="t4"].target').count()==0
        press('help')
        assert box.locator('strong').all_text_contents()==['4枚まで','2枚まで']
        assert not box.locator('p').count()
        assert page.locator('#dialog .copy').evaluate('el=>el.scrollTop')==0
        if os.getenv('HELP_PREVIEW'):
            page.locator('#dialog').screenshot(path=f'{w}-freed.png')
        press('close')
        press('t6:0')
        assert page.locator('.stack[data-place=t6] button').evaluate_all(
            'els=>els.map(e=>e.ariaLabel.split(" ").pop())')==['♦K','♣Q','♦J','♠10']
        press('undo')
        press('undo')
        press('help')
        assert box.locator('strong').all_text_contents()==['2枚まで']
        press('close')
        assert not errors, errors
        print(w,'blocked, empty column, move, undo OK',flush=True)
        page.close()
    browser.close()
