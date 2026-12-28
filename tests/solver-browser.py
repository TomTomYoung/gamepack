"""Run against the same local server and CHROMIUM setting as browser.py."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get('GAMEPACK_URL', 'http://127.0.0.1:8735/')
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                           args=['--disable-dev-shm-usage', '--disable-gpu'])
    errors = []
    for w, h in [(1366, 850), (390, 844)]:
        touch = w < 500
        p = b.new_page(viewport=dict(width=w, height=h), has_touch=touch,
                       is_mobile=touch, device_scale_factor=1)
        p.set_default_timeout(12000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(url)
        p.evaluate("""()=>{
          const d=patienceCatalog('freecell',1)[0],initial=patienceSeeded('freecell',1,d.seed);
          save('table.freecell',{s:initial,initial,history:[],seed:d.seed});
          save('sound',false);
        }""")
        p.goto(url + '#freecell')
        p.locator('.solguide').wait_for()

        def click(action):
            target = p.locator('[data-act="'+action+'"]').first
            target.tap() if touch else target.click()

        def saved(kind='freecell'):
            return p.evaluate("kind=>read('table.'+kind,null)", kind)

        if not touch:
            p.mouse.move(w/2, h/2)
        p.evaluate("""([x,y])=>{
          const r=window.travel={x,y,d:0,clicks:[]};
          document.addEventListener('pointermove',e=>{
            r.d+=Math.hypot(e.clientX-r.x,e.clientY-r.y);r.x=e.clientX;r.y=e.clientY;
          });
          document.addEventListener('click',e=>r.clicks.push([e.clientX,e.clientY,Math.round(r.d),scrollY]));
        }""", [w/2, h/2])
        click('deals')
        assert '全30問' in p.locator('#dialog').inner_text()
        click('deal-3')
        assert '上級' in p.locator('.solguide').inner_text()
        click('solve')
        assert p.locator('button.tip').count() == 1
        click('step')
        assert saved()['s']['steps'] == 1
        print(w, p.evaluate('travel.clicks'), flush=True)
        click('undo')
        assert saved()['s']['steps'] == 0
        click('deals')
        click('deal-random')
        assert 'クリア保証なし' in p.locator('.solguide').inner_text()
        assert 'seed' not in saved()
        click('deals')
        p.locator('#dealnumber').select_option('12')
        click('numbered')
        assert '中級 #12' in p.locator('.solguide').inner_text()
        initial = saved()['initial']
        click('solve')
        click('play')
        p.wait_for_function("read('table.freecell').s.steps>0")
        click('pause')
        at_pause = saved()
        p.wait_for_timeout(430)
        assert at_pause == saved()
        p.reload()
        assert saved() == at_pause
        click('solve')
        assert p.locator('[data-act=step]').count() == 1
        click('stop')
        click('reset')
        click('retry')
        assert saved()['s'] == initial
        click('reset')
        click('again')
        assert saved()['s'] != initial
        assert '中級' in p.locator('.solguide').inner_text()
        # Load a pre-solver save, including its history, and solve from mid-game.
        p.evaluate("""()=>{
          const initial=patienceSeeded('freecell',1,1),s=structuredClone(initial);
          patienceMove(s,'t0','r0');save('table.freecell',{s,initial,history:[initial]});
        }""")
        legacy = saved()
        p.reload()
        assert legacy == saved()
        click('solve')
        p.locator('[data-act=step]').wait_for()
        click('step')
        assert saved()['s']['steps'] == 2
        click('undo')
        click('undo')
        assert saved()['s'] == legacy['initial']

        # During a UI search, timeouts and an exhausted stock cycle are distinct.
        p.evaluate("""()=>{
          const initial=patienceSeeded('klondike',3,462);
          save('table.klondike',{s:initial,initial,history:[]});
        }""")
        p.goto(url+'#klondike')
        p.locator('.klondike').wait_for()
        p.evaluate("""()=>{
          window.originalSearch=patienceSearch;
          patienceSearch=(s,opts)=>originalSearch(s,{...opts,maxMs:0});
        }""")
        click('solve')
        p.get_by_text('時間切れ', exact=False).wait_for()
        assert '未判定' in p.locator('.solguide').inner_text()
        p.evaluate('()=>{patienceSearch=originalSearch}')
        click('solve')
        p.get_by_text('解なし', exact=False).wait_for()
        assert saved('klondike')['s']['steps'] == 0
        # Use real game actions for every step. Shorten only the playback delay.
        p.evaluate("""()=>{
          const delay=window.setTimeout.bind(window);
          window.setTimeout=(f,t,...args)=>delay(f,t===350?0:t,...args);
        }""")
        for kind, levels in [('freecell',[1]), ('klondike',[1,3]), ('spider',[1,2,4])]:
            p.goto(url+'#'+kind)
            p.locator('#field.'+kind).wait_for()
            for level in levels:
                if kind != 'freecell':
                    click('mode')
                    click('mode'+str(level))
                click('deals')
                p.locator('#dealnumber').select_option('30')
                click('numbered')
                assert saved(kind)['s']['level'] == level
                assert '上級 #30' in p.locator('.solguide').inner_text()
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
                click('hint')
                assert p.locator('button.tip').count() == 1
                click('solve')
                assert p.locator('button.tip').count() == 1
                click('play')
                p.get_by_text('解答の再生完了', exact=True).wait_for(timeout=45000)
                assert saved(kind) is None
                assert p.evaluate("k=>read('record.'+k,null)",kind) is None
                click('again')
                print(w,kind,level,'autoplay OK',flush=True)
        assert not errors, errors
        p.close()

    p=b.new_page()
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri()+'#spider')
    p.locator('[data-act=solve]').click()
    p.locator('[data-act=step]').click()
    assert '1 手' in p.locator('.soltools').inner_text()
    assert not errors, errors
    print('Local file OK')
    b.close()
