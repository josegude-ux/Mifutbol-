import sys,json,pathlib,threading,http.server,urllib.parse,tempfile,shutil,subprocess,time,hashlib,email.utils,datetime,io
from playwright.sync_api import sync_playwright,expect
ROOT=pathlib.Path(__file__).resolve().parents[1]
OLD=ROOT/'.upgrade-fixtures/cp040'
PHOTO=ROOT/'.upgrade-fixtures/cp046'
assert OLD.is_dir() and PHOTO.is_dir()
# Same origin, same /Mifutbol-/ scope, actual historical checkouts, no SW replacement in test.
active={'root':OLD,'fail':None}
class Handler(http.server.SimpleHTTPRequestHandler):
 def translate_path(self,path):
  p=urllib.parse.urlsplit(path).path
  if p.startswith('/Mifutbol-/'):
   rel=p.removeprefix('/Mifutbol-/') or 'index.html'
   target=(active['root']/rel).resolve()
   if target.is_relative_to(active['root'].resolve()) and target.is_file():return str(target)
  return str(ROOT/'__nonexistent__')
 def do_GET(self):
  p=urllib.parse.urlsplit(self.path).path
  if p=='/outside.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(b'<html>Outside scope</html>');return
  if active['fail'] and p.endswith(active['fail']):self.send_error(503);return
  super().do_GET()
 def send_head(self):
  # Checkouts can have timestamps in reverse release order. Model a content-
  # validated HTTP response for the worker rather than a false mtime 304.
  if urllib.parse.urlsplit(self.path).path=='/Mifutbol-/sw.js':
   p=pathlib.Path(self.translate_path(self.path));b=p.read_bytes()
   tag='"'+hashlib.sha256(b).hexdigest()+'"'
   ims=self.headers.get('If-Modified-Since')
   inm=self.headers.get('If-None-Match')
   old_mtime_304=False
   if ims and not inm:
    try:
     old_mtime_304=int(p.stat().st_mtime)<=int(email.utils.parsedate_to_datetime(ims).timestamp())
    except (ValueError,TypeError,OverflowError):pass
   unchanged=inm==tag
   print('SW HTTP',json.dumps({'root':active['root'].name,'etag':tag,'ifNoneMatch':inm,'ifModifiedSince':ims,'oldMtimeWould304':old_mtime_304,'response':304 if unchanged else 200}),flush=True)
   self.send_response(304 if unchanged else 200)
   self.send_header('ETag',tag)
   if not unchanged:
    self.send_header('Content-Type','text/javascript')
    self.send_header('Content-Length',str(len(b)))
   self.end_headers()
   return None if unchanged else io.BytesIO(b)
  return super().send_head()
 def end_headers(self):
  self.send_header('Cache-Control','public, max-age=600' if self.path.endswith('sw.js') else 'no-store')
  super().end_headers()
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
url=base+'/Mifutbol-/'
engine=sys.argv[1]
def wait_until(page,expression,arg=None,timeout=30):
 deadline=time.monotonic()+timeout
 while time.monotonic()<deadline:
  if page.evaluate(expression,arg):return
  time.sleep(.2)
 raise AssertionError('Condition not reached: '+expression)
def recovery_ready(page):
 try:
  expect(page.locator('#recovery-apply')).to_be_enabled(timeout=40000)
 except Exception:
  print('RECOVERY DIAGNOSTIC',page.locator('#recovery-status').inner_text(),page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration();return {waiting:r?.waiting?.state,installing:r?.installing?.state,active:r?.active?.state,controller:navigator.serviceWorker.controller?.state,cache:await caches.keys()}}"""),flush=True);raise
with sync_playwright() as pw:
 browser=getattr(pw,engine).launch()
 ctx=browser.new_context()
 outside=ctx.new_page();outside.goto(base+'/outside.html')
 page=ctx.new_page();page.goto(url)
 expect(page.locator('.hero')).to_be_visible()
 wait_until(page,'()=>navigator.serviceWorker.controller !== null')
 # Seed fictitious data using the actual app import.
 coll=json.loads((OLD/'data/temporada-2026-2027.json').read_text())
 profiles=[{'id':f'upgrade-{i}','name':f'Jugador ficticio {i}'} for i in range(1,12)]
 batch={'schemaVersion':1,'team':coll['team'],'season':coll['season'],'profiles':profiles,'matches':[{'round':13,'date':'2026-12-05','opponent':'Rival ficticio','venue':'home','gf':1,'ga':0,'duration':90,'participation':[{'playerId':p['id'],'dorsal':i,'starter':True,'played':True,'minutes':90,'goals':0,'assists':None,'yellow':0,'redRecorded':0} for i,p in enumerate(profiles,1)]}]}
 def enable(p):
  p.locator('#nav').get_by_role('button',name='Más',exact=True).click()
  p.get_by_role('button',name='Habilitar edición local').click()
 def snapshot(p):
  return p.evaluate("""async()=>{const m=await import('./src/storage.mjs');const db=await m.openDB();try{return await m.readState(db)}finally{db.close()}}""")
 enable(page);page.locator('input[type=file]').last.set_input_files({'name':'demo.json','mimeType':'application/json','buffer':json.dumps(batch).encode()})
 page.get_by_role('button',name='Confirmar importación').click()
 expect(page.locator('#status')).to_contain_text('Importación confirmada')
 before=snapshot(page)
 # Another same-origin project cache must never be touched.
 outside.evaluate("""async()=>{const c=await caches.open('other-project-sentinel');await c.put('/outside.html',new Response('keep'))}""")
 active['root']=PHOTO
 # CP040 cannot activate CP046 in-place: exercise real historical waiting lifecycle.
 page.evaluate("""async()=>{const r=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});await r.update()}""")
 wait_until(page,"""async()=>!!(await navigator.serviceWorker.getRegistration()).waiting""")
 page.locator('#nav').get_by_role('button',name='Inicio',exact=True).click()
 expect(page.locator('.hero')).to_be_visible()
 assert page.locator('.stadium-banner').count()==0
 assert snapshot(page)==before
 page.close()
 wait_until(outside,"""async u=>{const r=await navigator.serviceWorker.getRegistration(u);return r?.active?.state==='activated'&&!r.waiting&&!r.installing}""",arg=url)
 page=ctx.new_page();page.goto(url)
 expect(page.locator('.stadium-banner')).to_be_visible(timeout=30000)
 assert 'stadium.webp' in page.locator('.stadium-banner').evaluate('e=>getComputedStyle(e).backgroundImage')
 assert snapshot(page)==before
 print(engine,'PASS CP040 -> CP046: actual waiting lifecycle and exact IndexedDB snapshot',flush=True)
 # Prepare a live match with actual UI (no state fabrication).
 enable(page);page.locator('#nav').get_by_role('button',name='Directo',exact=True).click()
 page.get_by_label('Rival',exact=True).fill('Rival directo ficticio')
 for i in range(1,12):page.get_by_label('Dorsal de Jugador ficticio '+str(i),exact=True).fill(str(i))
 for s in page.locator('select').all()[1:]:s.select_option('starter')
 page.get_by_role('button',name='Preparar encuentro').click()
 page.get_by_role('button',name='Iniciar',exact=True).click()
 page.get_by_role('button',name='GOL',exact=True).click()
 expect(page.locator('.score-line')).to_contain_text('1 – 0')
 live=snapshot(page);assert live['live']
 # New release is served at identical origin, with a stale-cache-compatible recovery URL.
 active['root']=ROOT
 page.goto(url+'actualizar.html')
 recovery_ready(page)
 page.locator('#recovery-apply').click()
 expect(page.locator('#recovery-status')).to_contain_text('Partido pendiente')
 assert page.evaluate("""async()=>!!(await navigator.serviceWorker.getRegistration()).waiting""")
 page.goto(url);expect(page.locator('.hero')).to_be_visible()
 assert snapshot(page)==live
 enable(page);page.locator('#nav').get_by_role('button',name='Directo',exact=True).click()
 expect(page.locator('.score-line')).to_contain_text('1 – 0')
 # Complete a nominal match via the existing clock correction, not by altering IndexedDB.
 page.once('dialog',lambda d:d.accept('2700'));page.get_by_role('button',name='Corregir reloj').click()
 page.get_by_role('button',name='Descanso',exact=True).click()
 page.get_by_role('button',name='Segunda parte',exact=True).click()
 page.once('dialog',lambda d:d.accept('5400'));page.get_by_role('button',name='Corregir reloj').click()
 page.once('dialog',lambda d:d.accept());page.get_by_role('button',name='Finalizar reloj').click()
 page.once('dialog',lambda d:d.accept());page.get_by_role('button',name='Confirmar partido en historial').click()
 expect(page.locator('#status')).to_contain_text('Partido guardado en historial')
 closed=snapshot(page);assert not closed['live'] and len(closed['matches'])==2
 # A second scoped client must block activation even without a match.
 other=ctx.new_page();other.goto(url)
 expect(other.locator('.hero')).to_be_visible()
 page.goto(url+'actualizar.html');recovery_ready(page)
 page.locator('#recovery-apply').click()
 expect(page.locator('#recovery-status')).to_contain_text('Cierra las demás ventanas')
 other.close()
 page.locator('#recovery-apply').click()
 expect(page.locator('#app-version')).to_have_text('CP068',timeout=40000)
 assert snapshot(page)==closed
 assert page.evaluate("""async()=> (await navigator.serviceWorker.getRegistration()).updateViaCache==='none'""")
 assert outside.evaluate("""async()=>await (await (await caches.open('other-project-sentinel')).match('/outside.html')).text()""")=='keep'
 print(engine,'PASS CP046 -> CP068: active match blocked, second window blocked, explicit activation, exact stored state and unrelated cache preserved',flush=True)
 # Synthetic successor of CP068 tests the in-app detection and button, not a published release.
 with tempfile.TemporaryDirectory() as tmp:
  nxt=pathlib.Path(tmp)
  for rel in ['index.html','manifest.webmanifest','sw.js','actualizar.html','src','assets','icons','data','vendor']:
   src=ROOT/rel
   if src.is_dir():shutil.copytree(src,nxt/rel)
   else:shutil.copy2(src,nxt/rel)
  for rel in ['index.html','sw.js']:
   p=nxt/rel;p.write_text(p.read_text().replace('CP068','CP068-TEST').replace('directory-cp068','directory-cp068-test'))
  active['root']=nxt
  page.locator('#update-check').click()
  expect(page.locator('#update-apply')).to_be_visible(timeout=40000)
  enable(page)
  page.locator('#update-apply').click()
  expect(page.locator('#update-status')).to_contain_text('Actualización bloqueada')
  page.get_by_role('button',name='Volver a consulta').click()
  page.once('dialog',lambda d:d.accept())
  page.locator('#update-apply').click()
  recovery_ready(page)
  page.locator('#recovery-apply').click()
  expect(page.locator('#app-version')).to_have_text('CP068-TEST',timeout=40000)
  assert snapshot(page)==closed
  print(engine,'PASS CP068 -> synthetic successor: detection, editing blocked, user button, exact stored state',flush=True)
  page.close()
 browser.close()
server.shutdown();server.server_close()
