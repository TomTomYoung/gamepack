"""Smoke-test the shared deck on actual tables and inside the smallest slots."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.getenv('GAMEPACK_URL', (Path(__file__).resolve().parents[1] / 'index.html').as_uri())
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-gpu'])
    print('Chromium', b.version, flush=True)
    for width, height in [(1366, 850), (390, 844), (320, 568)]:
        touch = width < 600
        p = b.new_page(viewport=dict(width=width, height=height), has_touch=touch,
                       is_mobile=touch, device_scale_factor=1)
        p.set_default_timeout(22000)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('requestfailed', lambda req: errors.append(req.url[:120]))
        p.add_init_script("let seed=9; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)")
        p.goto(url)
        def press(sel):
            link = p.locator(sel).first
            link.tap() if touch else link.click()

        ids = ['blackjack','oldmaid','memory','hearts','pageone','bridge','sevens',
               'spider','klondike','freecell']
        if p.locator('.tile[href="#daifugo"]').count():
            ids.insert(0, 'daifugo')
        for name in ids:
            assert p.locator(f'.tile[href="#{name}"] .fc-face').count()
        if not touch:
            p.mouse.move(width/2, height/2)
        p.evaluate("""()=>{
            let x=innerWidth/2,y=innerHeight/2,d=0;
            window.trace={presses:[],scrolls:0};
            addEventListener('scroll',()=>trace.scrolls++);
            addEventListener('pointermove',e=>{
                if(e.pointerType!=='mouse')return;
                d+=Math.hypot(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY;
            });
            addEventListener('click',e=>trace.presses.push([e.clientX,e.clientY,Math.round(d),scrollY]));
        }""")
        for id in ids:
            if id==ids[0]:
                press(f'.tile[href="#{id}"]')
            else:
                p.evaluate('id=>location.hash=id', id)
            p.wait_for_selector('#field.'+id)
            if id=='daifugo':
                assert p.locator('.df-hand .pc .fc-face').count()==13
                assert p.locator('.df-hand .chosen').get_attribute('aria-label').startswith('♦3')
                press('[data-act=play]')
                assert p.locator('.df-pile .fc-face').count()>=1
                print(width, id, p.evaluate('trace'), flush=True)
            if id=='blackjack':
                press('[data-act=deal]')
                assert p.locator('.bets .fc-face').count()>=2
                if id==ids[0]:
                    print(width, id, p.evaluate('trace'), flush=True)
            if id=='memory':
                assert not p.locator('.memoryGrid .fc-face').count()
                press('[data-act=m1]')
                assert p.locator('.memoryGrid .fc-face').count()==1
            if id=='hearts':
                press('.hand button.pc')
                assert p.locator('.trickcards .fc-face').count()==1
            if id=='bridge':
                press('[data-act=draw]')
                assert p.locator('.hand .fc-face').count()==8
            if id=='klondike':
                press('[data-act=mode]')
                press('[data-act=mode3]')
                press('[data-act=stock]')
                assert p.locator('.fan .fc-face').count()==3
            if id=='spider':
                press('[data-act=stock]')
                assert p.locator('.stack .fc-face').count()==20
            p.evaluate("""()=>{
                if(document.documentElement.scrollWidth>innerWidth)throw Error('Overflow: '+current.id);
                const area=document.querySelector('#field');
                if(area.querySelector('.backcard .fc-face,.scard.down .fc-face'))throw Error('Revealed back');
                const cards=area.querySelectorAll('.pc:not(.backcard),.scard:not(.vacant,.down)');
                if(!cards.length)throw Error('Empty table: '+current.id);
                for(const el of cards){
                    const front=el.querySelector('.fc-index');
                    if(!front)throw Error('Missing card: '+current.id);
                    const box=el.getBoundingClientRect(),index=front.getBoundingClientRect();
                    const next=el.nextElementSibling?.getBoundingClientRect();
                    const right=el.matches('.fan span')?next.left:box.right;
                    const bottom=el.matches('.stack .scard:not(.top)')?next.top:box.bottom;
                    if(index.right>right+.1||index.bottom>bottom+.1||index.left<box.left-.1)
                        throw Error('Index clipped '+current.id+' '+el.ariaLabel);
                }
            }""")
        # Check every rank, including ten and the two distinguishable jokers.
        p.evaluate("""()=>{
            const field=document.querySelector('#field');
            const fixture=document.createElement('div');field.append(fixture);
            fixture.innerHTML='<div class="sevensBoard">'+range(52).map(i=>card(i)).join('')+'</div>'+
                '<div class="hand mini">'+card(52)+card(53)+'</div>';
            if(fixture.querySelectorAll('.fc-illustrated').length!==12||card(52)===card(53))throw Error('Special cards');
            for(const el of fixture.querySelectorAll('.pc')){
                const glyphs=Array.from(el.querySelector('.fc-index').children,n=>n.getBoundingClientRect());
                const index=el.querySelector('.fc-index').getBoundingClientRect(),box=el.getBoundingClientRect();
                if(index.right>box.right||index.width<5)throw Error('Small card '+el.ariaLabel);
                if(el.querySelector('.fc-joker'))continue;
                const mark=glyphs.pop(),rankH=Math.max(...glyphs.map(x=>x.height));
                const gap=mark.left-Math.max(...glyphs.map(x=>x.right));
                if(mark.height>rankH*.55||mark.height<rankH*.45||gap<rankH*.18||gap>rankH*.28)
                    throw Error('Corner geometry '+el.ariaLabel);
            }
            // Older node files must retain edits while inheriting the new corner.
            for(let id=0;id<52;id++){
                const g=freecellDeck.graph(id),old=structuredClone(g);
                const small=old.nodes.find(n=>n.id==='small').values;
                small.dx=Math.round((small.dx+1.5)*10)/10;
                small.sx=small.sy=.62;
                if(JSON.stringify(freecellDeck.restore(id,old))!==JSON.stringify(g))
                    throw Error('Legacy corner '+id);
            }
            fixture.remove();
        }""")
        press('[data-act=deck]')
        press('[data-card="38"]')
        press('[data-fc=apply]')
        press('[data-fc=close]')
        p.evaluate("location.hash='menu'")
        p.wait_for_selector('#grid')
        assert not p.locator('.tile[href="#blackjack"] .fc-illustrated').count()
        p.reload()
        assert p.evaluate("!freecellDeck.illustrated(38) && card(38).includes('fc-picture')")
        assert not errors, errors
        print(width,len(ids),'games, geometry, hidden cards, settings OK',flush=True)
        p.close()
    b.close()
