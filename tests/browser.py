from playwright.sync_api import sync_playwright
import os,sys
url=os.environ.get('GAMEPACK_URL','http://127.0.0.1:8735/')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-dev-shm-usage','--disable-gpu'])
    for w,h in [(1366,850),(390,844)]:
        touch=w<500
        p=b.new_page(viewport=dict(width=w,height=h),has_touch=touch,is_mobile=touch,device_scale_factor=1)
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r: errors.append(str(r.status)+r.url[:100]) if r.status>399 else None)
        p.goto(url)
        assert p.locator('#grid article').count()==28
        assert p.locator('.tile[href="#daifugo"], .tile[href="#bowling-3d"]').count()==2
        p.set_default_timeout(8000)
        def click(sel):
            t=p.locator(sel).first
            if touch:t.tap()
            else:t.click()
        if not touch:p.mouse.move(w/2,h/2)
        p.evaluate("""([x,y])=>{window.travel={x,y,d:0,logs:[]};document.addEventListener('pointermove',e=>{travel.d+=Math.hypot(e.clientX-travel.x,e.clientY-travel.y);travel.x=e.clientX;travel.y=e.clientY});document.addEventListener('click',e=>travel.logs.push([e.clientX,e.clientY,Math.round(travel.d),scrollY]))}""",[w/2,h/2])
        click('[href="#freecell"]')
        first='.stack:first-child .top'
        saved=p.locator(first).get_attribute("aria-label")
        click(first)
        assert p.locator('[data-act=r0].target').count()==1
        click('[data-act=r0]')
        assert p.locator('[data-act=r0]').get_attribute('aria-label').split(' ')[-1]==saved.split(' ')[-1]
        print('freecell',w,p.evaluate("travel.logs"),flush=True)
        click('.back')
        click('[href="#freecell"]')
        assert '1 手' in p.locator('.soltools').inner_text()
        click('[data-act=undo]')
        assert saved==p.locator(first).get_attribute("aria-label")
        if not touch:
            p.locator(first).drag_to(p.locator('[data-act=r2]'))
            assert '1 手' in p.locator('.soltools').inner_text()
            p.keyboard.press('Control+z')
            assert '0 手' in p.locator('.soltools').inner_text()
        click('[data-act=hint]')
        click('button.tip')
        assert '1 手' in p.locator('.soltools').inner_text()
        click('[data-act=reset]');click('[data-act=retry]')
        assert saved==p.locator(first).get_attribute("aria-label")
        click('.back')
        p.evaluate("()=>{travel.logs=[];travel.d=0;}")
        if not touch:
            p.mouse.move(w/2,h/2)
            p.evaluate("()=>{travel.d=0;}")

        click('[href="#yacht"]')
        assert p.locator('h1').inner_text()=='YACHT'
        click('[data-act=roll]')
        click('[data-act=d1]')
        click('[data-act=roll]')
        click('[data-act=row6]')
        print(w,p.evaluate("travel.logs"),flush=True)
        assert '2 / 12' in p.locator('.seats').inner_text()
        click('[data-act=help]');click('[data-act=close]');click('[data-act=reset]');click('[data-act=again]')
        assert '1 / 12' in p.locator('.seats').inner_text()
        click('.back');click('[data-fav=volley]');click('[data-filter="5"]');assert p.locator('#grid article').count()==1
        click('[data-fav=volley]');click('[data-filter="0"]')
        for name,mode in [('klondike',3),('spider',4)]:
            click('[href="#'+name+'"]')
            click('[data-act=mode]');click('[data-act=mode'+str(mode)+']')
            stock=p.locator('[data-act=stock]')
            original=stock.inner_text()
            click('[data-act=stock]')
            assert int(stock.inner_text())==int(original)-(3 if mode==3 else 10)
            if mode==3:assert p.locator('.fan .scard').count()==3
            click('[data-act=undo]');assert stock.inner_text()==original
            click('.back')
        click('[href="#hearts"]')
        for i in (1,2,3):
            click('.hand button:nth-child('+str(i)+')')
        click('[data-act=pass]');click('[data-act=play]')
        click('.hand button')
        assert p.locator('.heart-info').is_visible()
        click('.back')
        for name,cell in [('reversi',19),('gomoku',112)]:
            click('[href="#'+name+'"]')
            click('[data-act=put'+str(cell)+']')
            click('[data-act=undo]:enabled')
            assert p.locator('.stone').count()==(4 if name=='reversi' else 0)
            click('.back')
        assert not errors,errors

        if 'minimal' in sys.argv:continue
        for name,sel in [('daifugo','button.pc,button[data-act=pass]:enabled'),('blackjack','[data-act=deal]'),('memory','[data-act=m0]'),('bridge','[data-act=draw]'),('hasami','[data-act=b76]'),('pageone','button.pc'),('sevens','button.pc,button[data-act=pass]:enabled'),('koi','button.hana'),('oldmaid','button.pc'),('hockey','#start'),('volley','#start')]:
            click('[href="#'+name+'"]')
            click(sel)
            if name=='hasami':click('[data-act=b58]')
            if name in ['hockey','volley']:
                canvas=p.locator('canvas')
                box=canvas.bounding_box()
                assert box['x']>=0
                if touch:canvas.tap(position=dict(x=box['width']*.32,y=box['height']*.49))
                else:p.mouse.move(box['x']+box['width']*.35,box['y']+box['height']*.48,steps=10)
                click('#pause');click('#start')
            p.wait_for_timeout(160)
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert 'undefined' not in p.locator('#field').inner_text()
            if p.locator('dialog[open]').count():click('[data-act=close]')
            click('.back')
        click('[data-filter="4"]')
        for name in ['sumo','pro-wrestling','chinchiro','bowling','nabe','shogi','lab']:
            click('[href="#'+name+'"]')
            frame=p.frame_locator('iframe')
            frame.locator('body').wait_for(state='attached')
            p.wait_for_timeout(500)
            actions={'sumo':['solo'],'pro-wrestling':['start'],'chinchiro':['roll'],'bowling':['bowl','bowl'],'nabe':['start','drop'],'shogi':['grandEntry'],'lab':['pudding','shake']}
            for action in actions[name]:
                target=frame.locator('#'+action)
                if touch:target.tap()
                else:target.click()
                p.wait_for_timeout(250)
            p.wait_for_timeout(300)
            if name=='shogi':assert '36×36' in frame.locator('body').inner_text() or '402枚' in frame.locator('body').inner_text()
            if name=='lab':assert 'プリンの物理演算' in frame.locator('body').inner_text()
            print(w,name,frame.locator('body').inner_text().replace('\n',' ')[:78],flush=True)
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            click('.back')
        print('errors',errors,flush=True);assert not errors
        p.close()
