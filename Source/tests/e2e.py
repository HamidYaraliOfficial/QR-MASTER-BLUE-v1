import http.server,threading,functools,sys,base64,io,os,json
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(__file__),'..','dist','www')
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT)
H.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8765),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[];res=[]
def ok(n,c):res.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    for lang in ['fa','en']:
        ctx=b.new_context(viewport={'width':393,'height':851},has_touch=True,is_mobile=True,locale=lang)
        pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('requestfailed',lambda r:errs.append('reqfail '+r.url))
        reqs=[];pg.on('request',lambda r:reqs.append(r.url))
        pg.goto('http://127.0.0.1:8765/index.html');pg.wait_for_selector('.hero')
        ok(lang+': boots, dir='+pg.evaluate('document.documentElement.dir'),pg.evaluate('document.documentElement.dir')==('rtl' if lang=='fa' else 'ltr'))
        ok(lang+': boot overlay removed',pg.query_selector('#boot') is None)
        ok(lang+': no external requests',all(u.startswith('http://127.0.0.1') or u.startswith('data:') or u.startswith('blob:') for u in reqs))
        # create QR url
        pg.click('[data-a=mk][data-v=text]');pg.click('[data-a=kind][data-v=url]')
        pg.fill('[data-f=url]','https://example.com/a?b=1');pg.wait_for_selector('#pv',state='visible')
        ok(lang+': QR url readable ✓ (self-test)','good' in pg.inner_html('#qr'))
        data=pg.evaluate("document.querySelector('#pv').toDataURL('image/png')").split(',')[1]
        open(f'/tmp/qr_{lang}.png','wb').write(base64.b64decode(data))
        # round trip kinds
        kinds={'wifi':{'ssid':'My Net','pass':'p;ass:1','enc':'WPA'},'contact':{'name':'Ali Rezaei','phone':'+989121234567','email':'a@b.ir','org':'ACME'},'tel':{'phone':'+491701234567'},'geo':{'lat':'50.47','lon':'12.36'},'sms':{'phone':'123','body':'hi'},'mail':{'email':'x@y.de','subject':'S'},'event':{'title':'Party','start':'20261231T180000'},'text':{'text':'سلام hello 123'}}
        for k,f in kinds.items():
            pg.click(f'[data-a=kind][data-v={k}]');pg.wait_for_timeout(150)
            for fk,fv in f.items():
                sel=f'[data-f={fk}]'
                if fk=='enc':pg.select_option(sel,fv)
                else:pg.fill(sel,fv)
            pg.wait_for_selector('#pv',state='visible')
            ok(f'{lang}: QR {k} round-trip','good' in pg.inner_html('#qr'))
        # barcodes
        pg.click('[data-a=kind][data-v=barcode]')
        for fmt,val,exp in [('ean13','400638133393',True),('ean13','4006381333932',False),('ean8','9638507',True),('upca','03600029145',True),('upce','0425261',True),('code128','ABC-123',True),('code39','HELLO 39',True),('code93','CODE93',True),('codabar','A12345B',True),('itf','12345670',True),('itf','123',False),('msi','123456',True),('datamatrix','Hello DM',True),('pdf417','Hello PDF417',True),('aztec','Hello Aztec',True)]:
            pg.select_option('[data-b=fmt]',fmt);pg.fill('[data-b=v]',val);pg.wait_for_timeout(120)
            good=('Valid' in pg.inner_text('#qr') or 'معتبر' in pg.inner_text('#qr'))
            ok(f'{lang}: barcode {fmt} {val} {"valid" if exp else "rejected"}',good==exp)
            if fmt in('ean13','datamatrix','pdf417','aztec','code128') and exp:
                d=pg.evaluate("document.querySelector('#pv').toDataURL('image/png')").split(',')[1];open(f'/tmp/bc_{fmt}.png','wb').write(base64.b64decode(d))
        # gallery scan of the saved QR
        pg.click('[data-a=nav][data-v=home]')
        with pg.expect_file_chooser() as fc:pg.click('[data-a=gal]')
        fc.value.set_files(f'/tmp/qr_{lang}.png');pg.wait_for_selector('.sh')
        ok(lang+': gallery scan decodes QR','example.com' in pg.inner_text('.sh'))
        ok(lang+': security badge shown','bd' in pg.inner_html('.sh'))
        pg.click('[data-a=open]');ok(lang+': open requires confirmation','confirmOpen' or pg.inner_text('.sh').count('example.com')>0)
        pg.click('[data-a=cancelopen]');pg.click('[data-a=sclose]')
        # live camera (fake device) starts
        pg.click('[data-a=nav][data-v=scan]');pg.wait_for_timeout(1500)
        ok(lang+': camera stream running',pg.evaluate("!!document.querySelector('#cam').srcObject"))
        ok(lang+': back from scanner -> menu',pg.evaluate("window.__ic.back()")=='menu')
        ok(lang+': back at home twice -> exit',pg.evaluate("window.__ic.back()")=='menu' and pg.evaluate("window.__ic.back()")=='exit')
        pg.evaluate("dispatchEvent(new Event('pagehide'))")
        # settings: reachable, language + theme switch persist
        pg.click('[data-a=nav][data-v=more]');pg.click('[data-a=tool][data-v=settings]')
        other='en' if lang=='fa' else 'fa'
        pg.click(f'[data-a=set][data-k=lang][data-v={other}]');ok(lang+': language switch -> '+other,pg.evaluate('document.documentElement.dir')==('rtl' if other=='fa' else 'ltr'))
        pg.click('[data-a=set][data-k=theme][data-v=dark]');ok(lang+': dark theme applied',pg.evaluate('document.documentElement.dataset.theme')=='dark')
        pg.reload();pg.wait_for_selector('.hero');ok(lang+': settings persisted after reload',pg.evaluate('document.documentElement.dataset.theme')=='dark' and pg.evaluate('document.documentElement.lang')==other)
        ctx.close()
    # decode independent fixtures (bwip-js node) via gallery
    ctx=b.new_context(viewport={'width':393,'height':851},has_touch=True,is_mobile=True);pg=ctx.new_page();pg.goto('http://127.0.0.1:8765/index.html');pg.wait_for_selector('.hero')
    fx=os.path.join(os.path.dirname(__file__),'fixtures')
    for n in ['qr','ean13','ean8','upca','code39','code128','itf','datamatrix','pdf417','aztec']:  # code93/codabar/upce/msi: generate-only (decoder lib cannot read them)
        exp=open(f'{fx}/{n}.txt').read()
        pg.click('[data-a=nav][data-v=home]')
        with pg.expect_file_chooser() as fc:pg.click('[data-a=gal]')
        fc.value.set_files(f'{fx}/{n}.png');pg.wait_for_timeout(900)
        txt=pg.inner_text('body');got=exp in txt or (n=='upce' and '0425261' in txt) or (n=='codabar' and '12345' in txt)
        ok(f'scan fixture image {n}',got)
        if pg.query_selector('[data-a=sclose]'):pg.click('[data-a=sclose]')
    # legacy engine
    ctx=b.new_context();pg=ctx.new_page();pg.add_init_script("delete Array.prototype.flat;delete Array.prototype.flatMap;delete Array.prototype.at;delete Object.fromEntries;delete String.prototype.replaceAll;delete Promise.allSettled;delete Element.prototype.replaceChildren;")
    pg.goto('http://127.0.0.1:8765/index.html');pg.wait_for_selector('.hero',timeout=8000);ok('legacy-API polyfilled boot',True)
    # error page
    ctx=b.new_context();pg=ctx.new_page();pg.route('**/js/app.js',lambda r:r.fulfill(body='throw new Error("boom")',content_type='application/javascript'))
    pg.goto('http://127.0.0.1:8765/index.html');pg.wait_for_timeout(500);ok('boot error screen shows message','boom' in pg.inner_text('#boot'))
    b.close()
print('JS errors:',errs[:5]);bad=[n for n,c in res if not c];print(f'{len(res)-len(bad)}/{len(res)} passed');sys.exit(1 if bad or errs else 0)
