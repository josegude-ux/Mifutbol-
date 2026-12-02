import sys, json, threading, functools, http.server, pathlib, os, base64
from playwright.sync_api import sync_playwright, expect
from synthetic_pdf import make_acta
ROOT=pathlib.Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
class LocalServer(http.server.ThreadingHTTPServer):
    allow_reuse_address=True

def start_server(port=0):
    instance=LocalServer(('127.0.0.1',port),functools.partial(Quiet,directory=str(ROOT)))
    threading.Thread(target=instance.serve_forever,daemon=True).start()
    return instance

server=start_server()
port=server.server_port
try:
    engine=sys.argv[1] if len(sys.argv)>1 else 'chromium'
    if engine not in ('chromium','webkit'): raise ValueError('Motor no admitido')
    with sync_playwright() as pw:
        browser=getattr(pw,engine).launch()
        print('BROWSER VERSION:',engine,browser.version,flush=True)
        ctx=browser.new_context()
        page=ctx.new_page()
        page.on('pageerror',lambda e: print('PAGE ERROR:', e,flush=True))
        page.on('console',lambda msg: print('CONSOLE:',msg.text,flush=True) if msg.type in ('error','warning') else None)
        url='http://127.0.0.1:'+str(server.server_port)+'/index.html'
        page.goto(url)
        expect(page.locator('#status')).to_contain_text('Datos individuales solo en este dispositivo')
        base=json.loads((ROOT/'data/temporada-2026-2027.json').read_text())
        profile={'id':'synthetic-browser','name':'Jugador de prueba ficticio'}
        batch={'schemaVersion':1,'team':base['team'],'season':base['season'],'profiles':[profile],'matches':[{'round':13,'date':'2026-12-05','opponent':'Rival ficticio','venue':'home','gf':1,'ga':0,'duration':90,'participation':[{'playerId':profile['id'],'dorsal':1,'starter':True,'played':True,'minutes':90,'goals':1,'assists':None,'yellow':0,'redRecorded':0}]}]}
        def import_batch():
            page.locator('#nav').get_by_role('button',name='Más',exact=True).click()
            page.get_by_role('button',name='Habilitar edición local').click()
            page.locator('input[type=file]').last.set_input_files({'name':'synthetic.json','mimeType':'application/json','buffer':json.dumps(batch).encode()})
        import_batch()
        expect(page.get_by_text('Nuevas: 1',exact=False)).to_be_visible()
        page.get_by_role('button',name='Confirmar importación').click()
        expect(page.locator('#status')).to_contain_text('Importación confirmada')
        page.reload()
        page.locator('#nav').get_by_role('button',name='Plantilla',exact=True).click()
        expect(page.get_by_text('Jugador de prueba ficticio',exact=True)).to_be_visible()
        page.locator('#nav').get_by_role('button',name='Partidos',exact=True).click()
        expect(page.get_by_text('Rival ficticio',exact=True)).to_be_visible()
        import_batch()
        expect(page.get_by_text('Duplicadas: 1',exact=False)).to_be_visible()
        # Real transactional revision contention using the actual storage module.
        result=page.evaluate("""async()=>{const m=await import('./src/storage.mjs');const a=await m.openDB(),b=await m.openDB();const old=await m.readState(a);const next={...old,revision:old.revision+1};const p=await Promise.allSettled([m.writeState(a,next,old.revision),m.writeState(b,next,old.revision)]);const after=await m.readState(a);a.close();b.close();return p.filter(x=>x.status==='fulfilled').length===1&&after.matches.length===1&&after.revision===old.revision+1}""")
        assert result, 'Concurrent write protection'
        page.evaluate("async()=>{await navigator.serviceWorker.ready}")
        page.wait_for_function("navigator.serviceWorker.controller !== null")
        print(engine, 'PASS: JSON, reimport, reload, revision conflict',flush=True)
        # Independently test origin loss: no server listening, no HTTP cache fallback.
        # WebKit's Playwright set_offline failed navigation in CP024; keep that probe separate.
        server.shutdown()
        server.server_close()
        server=None
        import socket
        with socket.socket() as sock:
            assert sock.connect_ex(('127.0.0.1',port))!=0, 'Origin still reachable'
        page.reload()
        expect(page.locator('#status')).to_contain_text('Datos individuales solo en este dispositivo')
        assert page.evaluate("navigator.serviceWorker.controller !== null")
        page.locator('#nav').get_by_role('button',name='Plantilla',exact=True).click()
        expect(page.get_by_text('Jugador de prueba ficticio',exact=True)).to_be_visible()
        print(engine, 'PASS: reload with origin unavailable',flush=True)
        server=start_server(port)
        # This is distinct from origin loss; a failure remains a failed check.
        network_emulation_error=None
        ctx.set_offline(True)
        try:
            page.reload()
            expect(page.locator('#status')).to_contain_text('Datos individuales solo en este dispositivo')
            page.locator('#nav').get_by_role('button',name='Plantilla',exact=True).click()
            expect(page.get_by_text('Jugador de prueba ficticio',exact=True)).to_be_visible()
            print(engine, 'PASS: Playwright offline emulation',flush=True)
        except Exception as error:
            network_emulation_error=str(error)
            print(engine, 'FAIL: Playwright offline emulation:',network_emulation_error,flush=True)
        finally:
            ctx.set_offline(False)
            page.goto(url)
            expect(page.locator('#status')).to_contain_text('Datos individuales solo en este dispositivo')
        # Real PDF.js extraction of an invented six-page acta.
        page.locator('#nav').get_by_role('button',name='Más',exact=True).click()
        page.get_by_role('button',name='Habilitar edición local').click()
        pdf=make_acta(base['team'])
        print('BROWSER FEATURES:',page.evaluate("()=>({iterator:typeof Iterator, mapInsert:typeof Map.prototype.getOrInsertComputed, promiseResolvers:typeof Promise.withResolvers, typedHex:typeof Uint8Array.prototype.toHex, transfer:typeof ArrayBuffer.prototype.transferToFixedLength, ua:navigator.userAgent})"),flush=True)
        page.get_by_label('Selecciona actas PDF').set_input_files({'name':'synthetic.pdf','mimeType':'application/pdf','buffer':pdf})
        page.get_by_role('button',name='Leer PDFs seleccionados').click()
        try:
            expect(page.get_by_text('Listas para revisión: 1',exact=False)).to_be_visible(timeout=30000)
        except AssertionError:
            print('SYNTHETIC PDF UI:',page.locator('main').inner_text(),flush=True)
            try:
                extracted=page.evaluate("""async b64=>{const {pdfPages}=await import('./src/pdf-rffm.mjs');const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));try{return {pages:await pdfPages(new File([bytes],'synthetic.pdf',{type:'application/pdf'}))}}catch(e){return {message:e.message,stack:e.stack,cause:e.cause?.stack??String(e.cause??'')}}}""",base64.b64encode(pdf).decode('ascii'))
                print('SYNTHETIC PDF COORDINATES:',json.dumps(extracted,ensure_ascii=False),flush=True)
            except Exception as error:
                print('SYNTHETIC PDF EXTRACTION ERROR:',str(error),flush=True)
            raise
        page.get_by_label('He revisado los datos de las actas y las incidencias').check()
        page.get_by_role('button',name='Confirmar nuevas jornadas revisadas').click()
        expect(page.locator('#status')).to_contain_text('Actas confirmadas')
        page.locator('#nav').get_by_role('button',name='Partidos',exact=True).click()
        expect(page.get_by_text('Demo rival',exact=True)).to_be_visible()
        print(engine, 'PASS: PDF.js fixture',flush=True)
        browser.close()
        if network_emulation_error:
            raise AssertionError('Offline emulation failed: '+network_emulation_error)
finally:
    if server is not None:
        server.shutdown()
        server.server_close()
