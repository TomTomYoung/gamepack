"""Exercise the actual FreeCell table offline, including portrait loading and moves."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = (Path(__file__).resolve().parents[1] / 'index.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width, height in [(1366, 850), (390, 844), (320, 568), (812, 375)]:
        touch = width < 600
        page = browser.new_page(viewport=dict(width=width, height=height),
                                device_scale_factor=1, is_mobile=touch, has_touch=touch)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("requestfailed", lambda request: errors.append(request.url))
        page.goto(url)
        if not touch:
            page.mouse.move(width/2, height/2)
        page.evaluate("""()=>{
            const d=patienceCatalog('freecell',1)[19],initial=patienceSeeded('freecell',1,d.seed);
            save('table.freecell',{s:initial,initial,history:[],seed:d.seed});
            let x=innerWidth/2, y=innerHeight/2, distance=0;
            window.moves=[];
            addEventListener('pointermove',e=>{
                distance+=Math.hypot(e.clientX-x,e.clientY-y); x=e.clientX; y=e.clientY;
            });
            addEventListener('click',e=>moves.push([e.clientX,e.clientY,Math.round(distance),scrollY]));
        }""")

        def press(selector):
            element = page.locator(selector)
            element.tap() if touch else element.click()

        press('[href="#freecell"]')
        page.locator('.freecell').wait_for()
        page.evaluate("""async()=>{
            const cards=Array.from(document.querySelectorAll('.stack button'));
            const labels=new Set(), views=new Set();
            for(const el of cards){
                const label=el.ariaLabel.split(' ').pop(), r=label.slice(1);
                labels.add(label);
                const box=el.getBoundingClientRect(), index=el.querySelector('.fc-index').getBoundingClientRect();
                const bottom=el.nextElementSibling?.getBoundingClientRect().top??box.bottom;
                if(index.bottom>bottom || index.right>box.right || index.left<box.left || index.top<box.top)
                    throw Error('Index hidden: '+label);
                const picture=el.querySelector('.fc-picture');
                if((getComputedStyle(picture).display!=='none')!==el.classList.contains('top'))
                    throw Error('Picture visibility: '+label);
                if(+r>=2 && picture.children.length!==+r) throw Error('Pips: '+label);
                if(['J','Q','K'].includes(r))views.add(picture.querySelector('svg').getAttribute('viewBox'));
            }
            if(cards.length!==52 || labels.size!==52 || views.size!==12)throw Error('Incomplete deck');
            const img=new Image();
            img.src=document.querySelector('.fc-picture image').href.baseVal;
            await img.decode();
            if(img.naturalWidth!==1448 || img.naturalHeight!==1086)throw Error('Wrong portrait sheet');
            if(document.documentElement.scrollWidth>innerWidth)throw Error('Horizontal overflow');
        }""")
        first = '.stack:first-child .top'
        assert page.locator(first).get_attribute('aria-label').endswith('♦J')
        press(first)
        press('[data-act=r0].target')
        assert page.locator('[data-act=r0] .fc-picture image').is_visible()
        assert page.locator('[data-act=r0]').get_attribute('aria-label').endswith('♦J')
        print(width, page.evaluate("moves"), flush=True)
        page.reload()
        assert page.locator('[data-act=r0] .fc-picture image').is_visible()
        press('[data-act=undo]')
        assert page.locator(first+' image').is_visible()
        if not touch:
            page.locator(first).drag_to(page.locator('[data-act=r2]'))
            assert page.locator('[data-act=r2] image').is_visible()
            page.keyboard.press('Control+z')
        press('.stack:last-child .top')
        press('[data-act=f1].target')
        assert page.locator('[data-act=f1]').get_attribute('aria-label').endswith('♥A')
        assert not errors, errors
        page.close()
    browser.close()
