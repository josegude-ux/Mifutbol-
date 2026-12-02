import sys,json,pathlib,threading,functools,http.server,gzip,base64
from playwright.sync_api import sync_playwright,expect
ROOT=pathlib.Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  engine=sys.argv[1]
  browser=getattr(pw,engine).launch()
  ctx=browser.new_context(viewport={'width':428,'height':926},device_scale_factor=3,is_mobile=True,has_touch=True)
  page=ctx.new_page()
  errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto('http://127.0.0.1:'+str(server.server_port)+'/index.html')
  expect(page.locator('#status')).to_contain_text('Datos individuales solo en este dispositivo')
  base=json.loads((ROOT/'data/temporada-2026-2027.json').read_text())
  profiles=[{'id':f'demo-{i}','name':f'Jugador ficticio {i}'} for i in range(1,14)]
  matches=[{'round':13,'date':'2026-12-05','opponent':'Rival ficticio','venue':'home','gf':1,'ga':0,'duration':90,'participation':[{'playerId':p['id'],'dorsal':i,'starter':i<=11,'played':i<=11 or i==12,'minutes':(90 if i<=10 else 60 if i==11 else 30 if i==12 else 0),'goals':0,'assists':None,'yellow':0,'redRecorded':0} for i,p in enumerate(profiles,1)]}]
  batch={'schemaVersion':1,'team':base['team'],'season':base['season'],'profiles':profiles,'matches':matches}
  page.get_by_role('button',name='Más',exact=True).click()
  page.get_by_role('button',name='Habilitar edición local').click()
  # iOS picker compatibility: no MIME filter, accept mislabeled file; validate content locally.
  picker=page.get_by_label('Selecciona histórico (JSON o TXT)')
  assert picker.get_attribute('accept') is None
  save=page.get_by_role('button',name='Confirmar importación')
  summary=page.locator('#history-import-summary')
  paste=page.get_by_label('Pegar histórico privado')
  picker.set_input_files({'name':'historico.txt','mimeType':'application/octet-stream','buffer':json.dumps(batch).encode()})
  expect(summary).to_contain_text('Nuevas: 1')
  expect(save).to_be_enabled()
  paste.fill('contenido inválido')
  expect(save).to_be_disabled()
  page.get_by_role('button',name='Revisar texto pegado').click()
  expect(summary).to_contain_text('Archivo o texto no válido')
  expect(save).to_be_disabled()
  paste.fill(json.dumps(batch))
  page.get_by_role('button',name='Revisar texto pegado').click()
  expect(summary).to_contain_text('Nuevas: 1')
  expect(save).to_be_enabled()
  code='MIFUTBOL1:'+base64.b64encode(gzip.compress(json.dumps(batch).encode())).decode()
  paste.fill(code)
  expect(save).to_be_disabled()
  page.get_by_role('button',name='Revisar texto pegado').click()
  expect(summary).to_contain_text('Nuevas: 1')
  expect(save).to_be_enabled()
  save.click()
  expect(page.locator('#status')).to_contain_text('Importación confirmada')
  # Reimport through the unrestricted picker is idempotent.
  before=page.evaluate("""async()=>{const m=await import('./src/storage.mjs');const db=await m.openDB();try{return await m.readState(db)}finally{db.close()}}""")
  picker.set_input_files({'name':'historico','mimeType':'application/octet-stream','buffer':json.dumps(batch).encode()})
  expect(summary).to_contain_text('Duplicadas: 1')
  save.click()
  expect(page.locator('#status')).to_contain_text('Importación confirmada')
  assert page.evaluate("""async()=>{const m=await import('./src/storage.mjs');const db=await m.openDB();try{return await m.readState(db)}finally{db.close()}}""")==before
  print(engine,'PASS CP059: unrestricted picker, plain JSON paste, compressed private code, invalid blocked, duplicate exact snapshot',flush=True)
  def check_layout(label):
   for width in [320,375,428]:
    page.set_viewport_size({'width':width,'height':926})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),label+str(width)
    assert page.locator('#nav').evaluate('(n)=>Math.abs(n.getBoundingClientRect().bottom-innerHeight)<2'),label
   page.set_viewport_size({'width':428,'height':926})
  out=ROOT/'ux-screens';out.mkdir(exist_ok=True)
  # Actual local SVG resources, not remotely hosted and not screenshots of mockups.
  for asset in ['stadium','jersey','pitch','ball']:
   assert page.evaluate('async a=>{const r=await fetch("./assets/"+a+".svg");return r.ok&&(await r.text()).includes("<svg")}',asset),asset
  # Generated WebP images are decoded by the real browser and constrained by a byte budget.
  for asset,size in [('stadium',[420,210]),('jersey',[148,160])]:
   info=page.evaluate("""async a=>{const url='./assets/'+a+'.webp',r=await fetch(url),b=await r.arrayBuffer(),i=new Image();i.src=url;await i.decode();return {ok:r.ok,mime:r.headers.get('content-type'),size:b.byteLength,width:i.naturalWidth,height:i.naturalHeight}}""",asset)
   assert info['ok'] and 'image/webp' in info['mime'] and [info['width'],info['height']]==size and 0<info['size']<10000,info
  page.evaluate('async()=>await navigator.serviceWorker.ready')
  page.wait_for_function('navigator.serviceWorker.controller !== null')
  assert page.evaluate('async()=>{const c=await caches.open("mi-futbol-shell-lab-dorsales-cp064");return (await c.keys()).length===22 && (await c.keys()).filter(x=>x.url.includes("/assets/")).length===6 && (await c.keys()).filter(x=>x.url.endsWith(".webp")).length===2}')
  for view in ['Inicio','Partidos','Plantilla','Estadísticas']:
   page.get_by_role('button',name=view,exact=True).click()
   check_layout(view)
   if view=='Inicio':
    assert 'stadium.webp' in page.locator('.stadium-banner').evaluate('e=>getComputedStyle(e).backgroundImage')
    assert 'jersey.webp' in page.locator('.spotlight .kit-dorsal').evaluate('e=>getComputedStyle(e).backgroundImage')
    page.screenshot(path=str(out/(engine+'-Inicio-viewport.png')))
   if view=='Partidos':
    page.get_by_role('button',name='Alineación J13',exact=True).click()
    expect(page.locator('.pitch-player')).to_have_count(11)
    expect(page.locator('.bench-player')).to_have_count(2)
    check_layout('Alineación')
    page.screenshot(path=str(out/(engine+'-alineacion.png')),full_page=True)
    page.get_by_role('button',name='Volver a partidos').click()
   if view=='Plantilla':
    # Whole-season projection contains twelve collective-only rounds plus one local round.
    # Known lower-bound minutes must be colored despite incomplete coverage.
    row=page.locator('.featured-row')
    expect(row.locator('.bar-percent')).to_contain_text('≥')
    expect(row.locator('.participation-bar.low')).to_be_visible()
    expect(row.locator('.heat-value.low')).to_have_css('color','rgb(227, 76, 82)')
    expect(row).to_contain_text('mínimo confirmado')
    row.click()
    expect(page.get_by_text('Participación comparada',exact=True)).to_be_visible()
    expect(page.get_by_text('mínimo confirmado; cobertura incompleta.',exact=False)).to_be_visible()
    expect(page.locator('section').filter(has=page.get_by_role('heading',name='Participación comparada',exact=True)).locator('progress.low')).to_be_visible()
    page.get_by_role('button',name='Volver a plantilla',exact=True).click()
    print(engine,'PASS CP063: partial known lower bound colored in roster and profile, uncertainty retained',flush=True)
    page.get_by_role('button',name='Dorsal',exact=True).click()
    assert page.locator('.player-row .kit-number').all_text_contents()==[str(i) for i in range(1,14)]
    page.get_by_role('button',name='Minutos',exact=True).click()
   if view=='Estadísticas':
    page.get_by_role('button',name='Intervalo').click()
    page.get_by_label('Desde jornada').fill('13')
    page.get_by_label('Hasta jornada').fill('13')
    page.get_by_role('button',name='Aplicar').click()
    expect(page.locator('.player-row .participation-bar.high').first).to_be_visible()
    expect(page.locator('.player-row .participation-bar.low').first).to_be_visible()
    expect(page.locator('.featured-row')).to_contain_text('Jugador ficticio 12')
    expect(page.locator('.player-row .heat-value.low').first).to_have_text('0%')
    page.get_by_role('button',name='Equipo',exact=True).click()
    expect(page.get_by_text('Forma reciente')).to_be_visible()
    check_layout('Equipo')
    page.screenshot(path=str(out/(engine+'-equipo.png')),full_page=True)
    page.get_by_role('button',name='Plantilla completa',exact=True).click()
   page.screenshot(path=str(out/(engine+'-'+view+'.png')),full_page=True)
  page.locator('.featured-row').click()
  expect(page.get_by_text('Evolución por jornadas')).to_be_visible()
  check_layout('Ficha')
  assert 'jersey.webp' in page.locator('.identity .kit-dorsal').evaluate('e=>getComputedStyle(e).backgroundImage')
  page.screenshot(path=str(out/(engine+'-ficha.png')),full_page=True)
  page.get_by_role('button',name='Directo',exact=True).click()
  page.get_by_label('Rival',exact=True).fill('Rival prueba directo')
  for i in range(1,14):
   shirt=page.get_by_label('Dorsal de Jugador ficticio '+str(i),exact=True)
   expect(shirt).to_have_value(str(i))
   assert shirt.get_attribute('readonly') is not None
  for i,s in enumerate(page.locator('select').all()[1:],1): s.select_option('starter' if i<=11 else 'bench')
  page.get_by_role('button',name='Preparar encuentro').click()
  page.get_by_role('button',name='Iniciar',exact=True).click()
  expect(page.locator('#live-clock')).to_be_visible()
  assert 'stadium.webp' in page.locator('.scoreboard').evaluate('e=>getComputedStyle(e).backgroundImage')
  page.get_by_role('button',name='GOL',exact=True).click()
  expect(page.locator('.score-line')).to_contain_text('1 – 0')
  page.screenshot(path=str(out/(engine+'-directo.png')),full_page=True)
  page.once('dialog',lambda dialog:dialog.accept())
  page.get_by_role('button',name='Deshacer última acción').click()
  expect(page.locator('.score-line')).to_contain_text('0 – 0')
  check_layout('Directo')
  page.reload()
  page.get_by_role('button',name='Más',exact=True).click()
  page.get_by_role('button',name='Habilitar edición local').click()
  page.get_by_role('button',name='Directo',exact=True).click()
  expect(page.locator('#live-clock')).to_be_visible()
  page.locator('.lineup-details summary').click()
  expect(page.locator('.pitch-player')).to_have_count(11)
  expect(page.locator('.bench-player')).to_have_count(2)
  page.locator('#nav').get_by_role('button',name='Más',exact=True).click()
  page.get_by_role('button',name='Cambiar contraste').click()
  expect(page.locator('body')).to_have_class('sun')
  check_layout('Más contraste')
  page.screenshot(path=str(out/(engine+'-mas-contraste.png')),full_page=True)
  page.get_by_role('button',name='Cambiar contraste').click()
  check_layout('Más')
  page.screenshot(path=str(out/(engine+'-mas.png')),full_page=True)
  # Real origin shutdown independently of browser offline emulation.
  server.shutdown();server.server_close()
  for asset in ['stadium','jersey']:
   assert page.evaluate("""async a=>{const r=await fetch('./assets/'+a+'.webp');return r.ok&&(await r.arrayBuffer()).byteLength>0}""",asset),asset
  assert not errors,errors
  print(engine,'PASS UX PHOTO: vistas, alineaciones, 320/375/428px, contraste, 22 recursos cache, WebP decodificados y origen apagado, intervalo, colores, ficha, gol/anulación, persistencia',flush=True)
  browser.close()
finally:
 server.shutdown();server.server_close()
