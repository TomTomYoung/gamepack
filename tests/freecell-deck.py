"""Exercise the actual FreeCell table offline, including graph edits and moves."""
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
        page.evaluate(r"""async()=>{
            const cards=Array.from(document.querySelectorAll('.stack button'));
            const labels=new Set(), views=new Set();
            for(const el of cards){
                const label=el.ariaLabel.split(' ').pop(), r=label.slice(1);
                labels.add(label);
                const box=el.getBoundingClientRect(), index=el.querySelector('.fc-index').getBoundingClientRect();
                const bottom=el.nextElementSibling?.getBoundingClientRect().top??box.bottom;
                if(index.bottom>bottom || index.right>box.right || index.left<box.left || index.top<box.top)
                    throw Error('Index hidden: '+label);
                // The rank can have several contours, notably both digits of 10.
                const glyph=Array.from(el.querySelector('.fc-index').children,n=>n.getBoundingClientRect());
                const mark=glyph.pop(), height=Math.max(...glyph.map(x=>x.height));
                const gap=mark.left-Math.max(...glyph.map(x=>x.right));
                if(mark.height>height*.55 || mark.height<height*.45 || gap<height*.18 || gap>height*.28)
                    throw Error('Corner spacing: '+label);
                if(Boolean(el.querySelector('.fc-picture'))!==el.classList.contains('top'))
                    throw Error('Picture visibility: '+label);
                const id=13*suits.indexOf(label[0])+ranks.indexOf(r),g=freecellDeck.graph(id);
                const exported=freecellDeck.standalone(g);
                if(/<image|base64|NaN|undefined/.test(exported))throw Error('Broken output: '+label);
                if(+r>=2 && g.nodes.filter(n=>/^pip\d+$/.test(n.id)).length!==+r)throw Error('Pips: '+label);
                if(['J','Q','K'].includes(r))views.add(cardGraph.render(g)('picture'));
            }
            if(cards.length!==52 || labels.size!==52 || views.size!==12)throw Error('Incomplete deck');
            if(document.documentElement.scrollWidth>innerWidth)throw Error('Horizontal overflow');
        }""")
        first = '.stack:first-child .top'
        assert page.locator(first).get_attribute('aria-label').endswith('♦J')
        press(first)
        press('[data-act=r0].target')
        assert page.locator('[data-act=r0] .fc-picture').is_visible()
        assert page.locator('[data-act=r0]').get_attribute('aria-label').endswith('♦J')
        print(width, page.evaluate("moves"), flush=True)
        page.reload()
        assert page.locator('[data-act=r0] .fc-picture').is_visible()
        press('[data-act=undo]')
        assert page.locator(first+' .fc-picture').is_visible()
        if not touch:
            page.locator(first).drag_to(page.locator('[data-act=r2]'))
            assert page.locator('[data-act=r2] .fc-picture').is_visible()
            page.keyboard.press('Control+z')
        press('.stack:last-child .top')
        press('[data-act=f1].target')
        assert page.locator('[data-act=f1]').get_attribute('aria-label').endswith('♥A')
        press('[data-act=deck]')
        assert page.locator('.deck-grid .fc-face').count()==52
        crops = page.locator('.deck-grid .fc-picture > svg').evaluate_all(
            "tiles=>tiles.map(tile=>tile.getAttribute('viewBox'))")
        assert len(crops)==len(set(crops))==12
        assert page.locator('.deck-grid image[href="assets/freecell/court.webp"]').count()==12
        assert page.evaluate("""async()=>{
            const img=new Image();img.src='assets/freecell/court.webp';await img.decode();
            return img.naturalWidth===1448&&img.naturalHeight===1086;
        }""")
        press('[data-card="38"]')
        assert page.locator('#fc-from').input_value()=='gold'
        page.locator('#fc-from').select_option('cloth')
        page.locator('[data-src=cloth] input').fill('#542287')
        press('[data-fc=apply]')
        press('[data-fc=close]')
        page.reload()
        assert page.evaluate("freecellDeck.current(38).nodes.find(n=>n.id==='regalia0').inputs.fill")=='cloth'
        assert '#542287' in page.locator('.stack:nth-child(7) .top').inner_html()
        assert page.locator('.stack:nth-child(7) .top image').count()==0
        press('[data-act=deck]')
        press('[data-card="38"]')
        press('[data-fc=original]')
        press('[data-fc=close]')
        page.reload()
        assert page.locator('.stack:nth-child(7) .top image').count()==1
        assert page.evaluate("freecellDeck.current(38).nodes.find(n=>n.id==='cloth').values.ink")=='#542287'
        assert page.locator('[data-act=f1]').get_attribute('aria-label').endswith('♥A')
        assert not errors, errors
        page.close()
    browser.close()
