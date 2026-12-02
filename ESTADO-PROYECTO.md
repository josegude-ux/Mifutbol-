# MI FÚTBOL — Estado del proyecto

## Continuidad
- Diseño: MI-FUTBOL-CP-DISENO-F1-20261202-007.
- Actas: MI-FUTBOL-CP-ACTAS-20261202-011 (12 referencias; ninguna incluida en este repositorio).
- Referencia histórica de MI BOWLING: c4573806b9ac77dde6847b8f1d3468f8c3feebd7; no modificarla ni repetir auditoría.
- Repositorio público autorizado el 02/12/2026. Se amplía la finalidad a consulta por todos los jugadores del club. El usuario comunica autorización para utilizar actas y datos reales, incluso en GitHub. Se permiten resultados colectivos oficiales; no incorporar actas originales, identificadores ni datos nominales de menores al repositorio público mientras no se delimite y compruebe el alcance de las autorizaciones para difusión abierta. Sin despliegue ni GitHub Pages hasta homologación y autorización específica.
- Rama de trabajo: lab/fase1-20261202. Main protegido de cambios de LAB.

## Alcance F1
PWA independiente, local-first, sin cuentas, servidores ni IA externa. Observador de equipo completo con jugador destacado por ID estable. Pantallas: inicio, equipo, plantilla, partidos, preparar partido, directo, cambios, revisión, estadísticas, importación PDF múltiple, conflictos, configuración/copias. Fútbol 11, duración y partes configurables, tiempo corrido, sin reentrada por defecto. Modo sol y controles para una mano.

## Reglas
- IndexedDB transaccional; guardar inmediatamente acciones y reloj, recuperar tras cierre, corregir y deshacer con trazabilidad; evitar duplicados y concurrencia insegura.
- Minutos reglamentarios estimados; conservar minuto literal, descuento separado; cambios al descanso corregibles. Alineación incompleta implica minutos desconocidos; distinguir cero, desconocido y no aplicable. Goles, asistencias y tarjetas con procedencia y cobertura. Expulsión solo reduce efectivos si jugador estaba en campo. Identidad independiente del dorsal.
- Importar PDFs locales por lotes, identificar lado del equipo, detectar duplicados, revisar iconos de tarjetas, correcciones y conflictos sin borrar observaciones. No almacenar rivales individuales ni PDFs reales en GitHub. Revisar antes de confirmar. Sin datos externos ni telemetría.
- Copias completas verificadas antes de restaurar, almacenamiento persistente si disponible, avisos de pérdida. Actualización solo tras aprobación y nunca durante partido. Informes anonimizables.

## Plan
1. Motor deportivo puro y pruebas sintéticas. 2. Persistencia y PWA. 3. Pantallas y registro directo. 4. Importador PDF y revisión. 5. Copias y recuperación. 6. Homologación Chromium/WebKit e iPhone físico (18 grupos IMP, 16 LIVE, 14 iPhone). No dar por ejecutada ninguna prueba sin evidencia.

## Estado inicial
Diseño aprobado; implementación y pruebas de la nueva aplicación pendientes. No se incluyen datos personales ni actas originales. Se admite historial colectivo real separado del motor y de las pruebas sintéticas. No se autoriza modificar MI BOWLING, VISURA, crear MI CORE ni desarrollar otras aplicaciones. No activar alojamiento ni despliegue.

## CP013 — Base colectiva real (02/12/2026)
- Base anterior: 4c384779a204aefe265a0e7a2a426defe89bae3d; motor deportivo con 21 comprobaciones sintéticas ejecutadas en el entorno de desarrollo, no homologación de navegador.
- Datos: data/temporada-2026-2027.json, 12 resultados de actas RFFM aportadas. 8 V, 1 E, 3 D; 23 GF, 19 GC; 25 puntos deportivos sin sanciones. Siete comprobaciones agregadas ejecutadas correctamente sobre la base en memoria. No hay clasificación oficial verificada ni registros individuales en esta base.
- Diseño nuevo: vista colectiva de consulta, registro y corrección reservados al responsable; datos privados locales separados del conjunto compartible. Sin servidor ni cuentas por ahora. Cada jornada se incorporará de forma incremental, con revisión y control de duplicados. Si se requiere compartir datos nominales, definir público destinatario, permisos y mecanismo de acceso antes de publicar.
- Pendiente: IndexedDB, pantallas, importador PDF, estadísticas individuales, copias, pruebas Chromium/WebKit e iPhone físico. No se publica ni despliega la PWA.

## CP014 — Historial individual y consulta LAB
- Extracción local de 12 actas únicas (13 copias), 27 identidades nominales normalizadas, 214 convocatorias, 81 sustituciones, 23 goles propios; 12 balances de minutos con expulsiones explícitas coherentes. Cuatro casos de doble amarilla pendientes de revisión; fichero nominal fuera de GitHub. No se suben actas ni identificadores personales.
- Vista inicial de consulta: inicio, partidos, plantilla, ficha, estadísticas y configuración. Importación incremental JSON de revisión, detección de duplicados y bloqueo de conflictos. IndexedDB con comparación de revisión y confirmación transaccional. Modo edición local no equivale a autenticación. La importación directa PDF, resolución de conflictos, reloj en UI, PWA offline, copias completas y homologación de navegador siguen pendientes.
- 15 comprobaciones nuevas del módulo history ejecutadas en el entorno JS, no pruebas de navegador. Sin despliegue. Main intacto.

## CP015 — Continuidad incremental y validación privada
- Histórico extraído localmente: 132 titularidades, 213 participaciones efectivas, 214 convocatorias, 27 identidades normalizadas (pendientes de revisión de identidad), 81 sustituciones y 23 goles propios reconciliados. Cuatro dobles amarillas pendientes de interpretación; tres participaciones tienen minutos desconocidos por ese motivo. Asistencias no documentadas. La base individual nominal se conserva fuera de GitHub.
- Vista colectiva incorpora jornadas locales nuevas; si el marcador difiere del histórico oficial inicial, la importación se bloquea para revisión. Cinco comprobaciones nuevas del comportamiento en JS: PASS. Acumulado nuevo CP014–015: 20 comprobaciones de lógica. No equivale a homologación.
- Chromium: intento real de navegación local y de origen de prueba interceptado bloqueado por ERR_BLOCKED_BY_ADMINISTRATOR antes de ejecutar IndexedDB. No se pudo clonar desde el entorno local por DNS. Chromium/IndexedDB, WebKit y iPhone: no homologados. PDF directo pendiente. Modo edición no es control de acceso; para consulta compartida hay que definir distribución y autorización nominal. Main no modificado. No despliegue.

## CP016 — Motor de directo
- Motor de convocatoria, reloj con ancla temporal, goles pendientes, corrección auditada, cambios agrupados, expulsión y doble amarilla explícitas, cálculo final con motor de minutos existente. 19 comprobaciones sintéticas de lógica ejecutadas (no navegador). UI y almacenamiento integrado pendientes en este bloque. Histórico privado intacto; ninguna modificación de main ni datos nominales en GitHub.

## CP017 — Interfaz de directo y copias
- Pantalla de preparación con convocatoria y dorsal por partido, directo con marcador, reloj, anotaciones, sustituciones agrupadas, revisión de acciones y cierre a histórico. Persistencia mediante revisión IndexedDB existente; escrituras serializadas desde interfaz. El modo edición local no es autenticación. No se afirma todavía ergonomía homologada.
- Copia privada JSON del estado completo, validación de estructura e historial antes de restaurar, confirmación y revisión incrementada. 7 comprobaciones de lógica de la copia ejecutadas con dobles de validación. Integración y almacenamiento físico pendientes. No se incorpora fichero privado a GitHub.
- Pendientes: PDF directo, PWA offline, alta manual de jugadores, revisión tras cierre definitivo y pruebas reales en navegador/iPhone.

## CP018 — Adaptador PDF local experimental
- PDF.js y licencia Apache copiados byte a byte desde la referencia aprobada MI BOWLING (sin modificarla). Blobs: 16352967e5499ab28ca5c5caf433509822d2d357, c83df7da98164a3da9f1055a3e758a87df208c65, f433b1a53f5b830a205fd2df78e2b34974656c7b.
- Adaptador experimental de coordenadas, color y texto, deduplicación, identidad por nombre normalizado, reconstrucción y conciliación de marcador; ante formato ambiguo falla cerrado. Ocho comprobaciones sintéticas de normalización y detección de píxeles superadas. Aún no verificado con PDFs reales en PDF.js/browser; no equivale a importador homologado. Pendiente integración UI y pruebas de parser completo.
- Revisión local visual de cuatro incidencias confirma dos iconos amarillos, no roja visible en esas filas; conservar incertidumbre, sin inferir expulsiones. Histórico privado original sin cambios.

## CP019 — Integración experimental PDF múltiple y shell offline
- Interfaz de lectura local (máximo 20 PDF por lote), revisión de participantes y advertencias, confirmación explícita de jornadas nuevas, bloqueo de versiones ambiguas y de cambios sobre histórico. Sin corrección automática de actas existentes. PDF.js no validado con las doce actas dentro del navegador. La revisión de tarjetas debe ser manual hasta homologar.
- Manifest, icono, SW cache-first con lista cerrada de recursos, biblioteca PDF local incluida; no cachea ficheros privados ni fuerza skipWaiting. Una actualización de SW puede activarse al cerrar todas las pestañas: política de actualización explícita pendiente de diseño y homologación. Sin despliegue. Cierre del directo bloqueado si no se ha alcanzado duración nominal.
- Reintento real: Chromium ERR_BLOCKED_BY_ADMINISTRATOR en loopback; WebKit ejecutable ausente. No se han ejecutado pruebas de navegador ni offline. Revisión visual local de cuatro incidencias confirma dos iconos amarillos en cada fila y ninguna roja visible; permanecen pendientes de aclaración. Main intacto.

## CP020 — Integración de lógica y cautela en incidencias
- Se ejecutan pruebas de integración contra los módulos de LAB recuperados por GitHub, incluyendo minutos de sustituciones al descanso, goles/asistencias, copia/restauración con validación real de histórico, acta sintética con alineación completa, cambio, gol, tarjeta, duplicado, marcador en conflicto e incidencia sin clasificar. Resultado: 19/19 PASS en JS. Las nuevas incidencias sin clasificar dejan disciplina y minutos afectados como desconocidos.
- Browser/IndexedDB físico, PDF.js con actas reales, SW offline y ergonomía siguen no homologados. Los cuatro casos disciplinarios reales no se han cerrado sin confirmación. Sin datos nominales en GitHub, sin despliegue.

## CP021 — Evidencias y protocolo de homologación
- Verificación de sintaxis de 14 archivos JS recuperados del HEAD CP020 (compilación en entorno JS, adaptando únicamente envoltorio de módulos/import.meta para análisis). PASS. Reejecución de seis suites de funciones sobre fuentes recuperadas: 21 dominio + 15 histórico + 19 directo + 7 copia + 8 PDF auxiliares + 19 integración = 89 comprobaciones PASS; se conservan también 5 comprobaciones de unión colectiva y 7 controles de base colectiva anteriores. 101 comprobaciones acumuladas, no 101 pruebas de navegador ni grupos de homologación.
- Revisión privada de cuatro filas de las actas (J4 p9, J7 p2, J10 p2, J12 p2): dos iconos amarillos visibles y ninguna roja visible en esas filas. Copia privada sucesora deja cuatro recuentos de roja/expulsión desconocidos, preserva los tres minutos desconocidos y el original CP015. No se modifica ni publica el histórico nominal.
- Se incorpora script reproducible Chromium/WebKit y guía de homologación. No se ha ejecutado el script completo por los bloqueos descritos. PWA offline, importación real PDF.js, copias físicas, acceso compartido autorizado y iPhone pendientes de validación. NO GO publicación. Sin cambios en main.

## CP022 — Mantenimiento local y copias íntegras
- Alta manual con ID estable y control de nombre normalizado; edición de acciones de encuentros personales ya cerrados, motivo obligatorio, recálculo y revisiones anteriores preservadas, bloqueo ante discrepancia oficial. Actas originales no editables. Copia v2 SHA-256 mediante WebCrypto, compatibilidad v1 mediante aceptación explícita; no es firma ni cifrado. 16 comprobaciones nuevas ejecutadas en JS, usando doble de digest; prueba criptográfica real preparada para Node, no ejecutada aún. Interfaz y cache actualizadas; navegador pendiente. Histórico privado intacto.

## CP023 — Importación y fixture PDF de homologación
- Identidad de partido compara fecha, condición local/visitante y rival además de estadísticas; orden de claves JSON no provoca duplicados falsos. Cuatro comprobaciones de lógica PASS. Revisión por lotes bloquea confirmación al cambiar archivo, captura selección y revisión inicial, omite copia exacta existente y conserva conflictos. Liberación de recursos PDF.js incluso si falla la carga. Cache CP023.
- Se añade generador de PDF sintético y prueba browser con lectura real PDF.js, confirmación, persistencia, conflicto de revisión y offline. Preparadas, no ejecutadas aún. No hay actas originales ni datos nominales en el repositorio.

## CP024 — CI real y diagnóstico PDF
- Workflow limitado a LAB (sin permisos de escritura ni despliegue). Run 46925351597, HEAD 3ee9fbc4d3128551e3c4e948ddd903bc4a2bf134: job logic PASS (8 suites, SHA-256 WebCrypto real y vector conocido). Reejecución de lógica: 121 comprobaciones históricas y nuevas acumuladas. Sintaxis 17 archivos JS PASS.
- WebKit instaló el motor y superó carga, JSON, recarga y reimportación; FAIL en vista previa del PDF sintético (timeout, sin causa exacta todavía). Chromium seguía instalando dependencias al consultar. Se reordena prueba para comprobar IndexedDB/concurrencia/offline antes de PDF y añade diagnóstico exclusivamente de fixture ficticio, sin datos reales.

## CP025 — Corrección de cierre PDF.js y prueba de origen desconectado
- Run 46925830599 (CP024): logic PASS; Chromium supera JSON, reimportación, recarga, conflicto de revisión IndexedDB y recarga offline emulada. PDF FAIL por `doc.destroy is not a function`. WebKit FAIL al recargar con `context.set_offline(True)` (internal error de WebKit), antes del PDF; los pasos anteriores incluido conflicto IndexedDB completados. Se verifica en vendor que PDFDocumentProxy no expone destroy y la tarea de carga sí. Corregido finally a `task.destroy()`; cache CP025.
- Nueva prueba separa pérdida real del servidor local (socket inaccesible) y emulación offline de Playwright. No se convierte una prueba fallida en PASS. Si falla la emulación, se conserva su fallo y se intenta el PDF después de recuperar conectividad. Sin modificación de datos privados ni main.

## CP026 — Regresión real Chromium y diagnóstico WebKit
- Run 46926848007, HEAD 1ffd6e1eaee0f880481451bba8c20615ca1fadaa: Node PASS (8 suites); Chromium PASS (JSON, reimportación, recarga, conflicto de revisión, origen desconectado, emulación offline y PDF.js sintético). WebKit 18.4 PASS para JSON/IndexedDB y origen realmente desconectado; FAIL emulación offline con error interno y PDF con error `undefined is not a function`. No se da por validado WebKit completo.
- Actualización controlada de Playwright de 1.51.0 a 1.56.1, versión de referencia utilizada en homologación PDF de MI BOWLING. Se conserva la prueba offline emulada y la de origen desconectado, y se añade versión, detección de capacidades y etapa/stack de fallo PDF sobre fixture sintético. No se presupone que el cambio de motor resuelva el fallo. Cache CP026. Pendiente verificar nueva ejecución; Safari físico sigue pendiente.
- Histórico privado CP020 comprobado localmente: 12 jornadas, 27 identidades, 23-19, 3 minutos y 4 rojas desconocidos, 0 errores estructurales. Sin cambios en archivo nominal ni inclusión en GitHub. Main intacto.

## CP027 — Corrección de versión CI
- Run 46927635709 (CP026): Node PASS; ambos jobs browser bloqueados en pip, `playwright==1.56.1` no existe en el índice Python aunque sí sea la referencia npm. El log lista 1.56.0 disponible. Se fija 1.56.0 para el runner Python, sin cambiar aplicación ni pruebas. Nueva ejecución requerida; no se atribuye el fallo a la PWA.

## CP028 — Geometría real del acta RFFM y regresiones
- Diagnóstico privado sobre 13 copias originales con PyMuPDF (coordenadas y raster local a 1.5x) y réplica local del parser JS, contrastado con CP020: antes de corregir, 12 actas modernas conciliaban participantes, cambios, goles e identidad, pero 10 presentaban avisos disciplinarios adicionales; copia antigua J1 rechazada por márgenes. Se identifica ancho real de bloques de tarjeta ~193 pt frente al límite 150, borde de bloque x=296 y margen antiguo de 23 pt.
- Ajustes: ancho máximo 220 pt, tolerancia de borde centrada, normalización horizontal de margen antiguo, raster de dorsales desplazados; segunda amarilla posterior a salida documentada no invalida minutos, no presupone expulsión. Repetición diagnóstica privada: 13/13 copias, 12 únicas, 214 convocatorias, 81 cambios, 23 goles, sin discrepancias en minutos/goles/amarillas/rojas frente a histórico CP020; 4 casos pendientes preservados, 3 minutos desconocidos. No es lectura PDF.js real ni sustituye homologación iPhone. No se suben archivos ni coordenadas privadas.
- Pruebas sintéticas: 9/9 auxiliares PDF y 23/23 integración (5 nuevas comprobaciones de lógica PASS, acumulado 126), pendientes de CI en el nuevo HEAD. Chromium 141 PASS en run 46927797919 antes de estos cambios. Main intacto.

## CP029 — Compatibilidad de flujo de texto PDF.js con WebKit
- Run 46927797919: Chromium 141 PASS; WebKit 26.0 supera JSON, IndexedDB y origen inaccesible, pero emulación offline falla con internal error. Diagnóstico de PDF: `getTextContent` en vendor/pdfjs/pdf.min.mjs línea 25 col 316125, `for await(const t of e)` sobre ReadableStream. Las actas RFFM se leen ahora por `streamTextContent().getReader().read()` explícito, sin modificar vendor ni exigir iterador asíncrono. Liberación/cancelación del lector; 3 comprobaciones sintéticas nuevas PASS. Fixture PDF de browser amplía bloque de tarjeta a 193 pt. Acumulado 129 comprobaciones de lógica. Pendiente nueva CI; iPhone físico pendiente. Cache CP029.

## CP030 — Cierre documental y homologación física preparada
- Código candidato CP029: 53fec005f2a6af22ca5c4208a1ca6116a4c11246. Run 46929083824: Node PASS (8 suites; 122 comprobaciones de suites + 7 controles colectivos históricos = 129 acumuladas), Chromium 141 PASS en JSON, revisión concurrente, origen apagado, emulación offline y PDF sintético con tarjeta ancha. WebKit: en curso al cierre documental; no homologado. La emulación offline WebKit falló previamente incluso con origen desconectado PASS, y no se da por superada sin evidencia.
- Validación diagnóstica privada por extracción PyMuPDF y réplica del parser: 13/13 copias, 12 únicas, 214 convocatorias, 81 sustituciones, 23 goles, cero discrepancias de los cuatro campos cotejados con CP020, 4 incidencias pendientes y 3 minutos desconocidos. CP020 intacto. No equivale a importación real PDF.js de originales.
- Guía física ampliada; no existe origen HTTPS autorizado, no despliegue. Commit documental sin nueva CI: el candidato de código es CP029. Main no modificado, rama única LAB, no datos nominales publicados. NO GO publicación.

## CP032 — Preparación GitHub Pages (sin desplegar)
- CP031 preparador HTTPS Windows descartado por decisión del usuario. GitHub Pages y Safari directo elegidos para prueba física. Sin activar alojamiento, sin workflow de despliegue activo, sin merge ni nuevas ramas. URL prevista no verificada como activa.
- Reintento exclusivo WebKit run 46929083824 aceptado previamente; estado observado queued, jobs 0. Cancelación anterior en instalación, no prueba de código. Chromium y Node PASS del intento previo CP029. Conservadas 129 comprobaciones y validación privada de 13 copias; las 8 del preparador descartado no forman parte del total de la aplicación.
- 12 comprobaciones estáticas del candidato CP029 superadas (rutas, manifest, scope, DB/cache, estructura colectiva, ausencia de archivos privados por nombre y extensión, recursos y lista cerrada). Manifiesto final de 18 archivos incluye sw.js y licencia; no actas ni fichero nominal. Protocolo en docs/PUBLICACION-PAGES.md; acceso Pages no verificable mediante conector, HTTP 400. Publicación de prueba exige autorización y revisión WebKit. Histórico privado CP020 sin modificaciones. Main intacto.

## CP033 — Reintento aislado WebKit
- Run 46929083824 reintento sigue queued; consulta jobs?filter=all confirma Node/Chromium PASS y WebKit cancelado al descargar dependencias apt, antes de ejecutar el test. No defecto nuevo demostrado ni cambio de aplicación.
- Se añade workflow exclusivamente WebKit que fija checkout al candidato CP029 exacto, con contenedor oficial Playwright Python 1.56.0-noble (dependencias de navegador preinstaladas), sin repetir Node ni Chromium, sin despliegue. Su resultado queda pendiente de consultar; no se da PASS por preparación. 129 comprobaciones y 12 controles de publicación históricos preservados, histórico nominal fuera de GitHub. NO GO publicación hasta revisión del resultado.

## CP034 — Corrección del entorno contenedor
- Run 46940259448: checkout exacto CP029 y contenedor iniciados; FAIL en comprobación git rev-parse por dubious ownership. No se ejecutó el navegador. Se limita la excepción de propiedad al directorio GITHUB_WORKSPACE y solo a ese comando, sin desactivar controles globales. Se excluyen del disparador completo los cambios documentales y del workflow aislado para evitar suites redundantes futuras. No cambio del código candidato ni del histórico. 18/18 blobs y tamaños del manifiesto CP029 coinciden con LAB. Nueva prueba requerida.

## CP035 — GO condicionado para publicación de prueba
- Run WebKit 46940697493, job 143674130714: checkout del candidato 53fec005f2a6af22ca5c4208a1ca6116a4c11246 confirmado; WebKit 26.0 PASS JSON, reimportación, recarga, conflicto de revisión, recarga con origen inaccesible y fixture PDF.js. FAIL emulación offline Playwright (Page.reload: WebKit encountered an internal error), job global FAILURE. No atribuir definitivamente el fallo al emulador ni marcarlo PASS. Node y Chromium PASS del mismo candidato en run 46929083824, sin repetir suites. No cambio de aplicación.
- Manifiesto de publicación cotejado de nuevo: 18/18 blobs y tamaños coinciden, 1.899.473 bytes, 129 comprobaciones de aplicación y 12 controles estáticos previos conservados. Histórico nominal fuera del repositorio; no se ha modificado. Main intacto.
- Conforme a condición 1 del protocolo CP032, se solicita autorización expresa exclusivamente para publicar candidato de prueba CP029 en GitHub Pages mediante artefacto de lista cerrada y disparo manual. No autorización de uso nominal, distribución al club ni homologación definitiva. Probar Safari físico, modo avión y PDF local con datos ficticios antes de uso real. No se activa Pages ni se instala workflow de despliegue en CP035. Conector no permite configurar Pages directamente; puede ser necesario ajuste del propietario en Settings > Pages. Sin ordenador, apps ni certificados.

## CP036 — Publicación autorizada, ejecución pendiente de evidencia
- Autorización explícita de publicación de prueba recibida para CP035 y candidato 53fec005f2a6af22ca5c4208a1ca6116a4c11246; únicamente 18 archivos verificados. Se instala workflow .github/workflows/pages-cp035.yml en LAB, sin modificar main. Disparo inicial de una sola vez condicionado al HEAD anterior autorizado; reintento manual de ese mismo candidato con código CP035. No publicación automática de cambios futuros de la aplicación.
- Empaquetado de lista cerrada con hashes y tamaños, permisos de despliegue limitados a job Pages, verificación HTTPS de recursos y smoke Chromium de service worker y recarga offline en contexto nuevo. No se usa histórico privado ni se sirve árbol completo. Se solicita despliegue mediante acciones oficiales; puede requerir activar Pages desde Settings. No dar por publicado sin evidencia de ejecución y URL.

## CP037 — Publicación bloqueada por activación de Pages
- Run 46941656124: package SUCCESS (job 143677564250), checkout exacto CP029 y comprobación de hashes/tamaños de 18 archivos PASS. Artefacto github-pages ID 15640212604, SHA256 fce73deebe6163b72e33d3007dec383c1f9cfbee2ccabdcc17037e12cc62d85d, 565703 bytes comprimidos. Deploy FAILURE (job 143677693847): configure-pages devuelve Not Found al consultar sitio Pages. No se ejecutó deploy-pages; smoke SKIPPED. Sin URL publicada confirmada.
- Bloqueo de configuración: habilitar GitHub Pages con Source GitHub Actions en Settings del repositorio Mifutbol-. La conexión actual no ofrece escritura de configuración Pages. No solicitar credenciales ni modificar main. Tras habilitación, reutilizar la autorización CP035 y reejecutar jobs fallidos del mismo run; comprobar HTTPS, 17 recursos públicos y SW en navegador limpio. Si artefacto ha expirado, regenerar solo el mismo candidato autorizado. Prueba Safari física pendiente; no importar datos nominales en sitio de prueba. Main 7116af7c04490a7b860feae984102d0034304358 intacto, ningún otro proyecto modificado.

## CP038 — Rediseño visual LAB (no publicado)
- Publicación CP029 confirmada, run 46941656124 intento 5 SUCCESS; job deploy 143749233904 HTTPS y 17 recursos, smoke 143749507356 SW/offline Chromium PASS. Main intacto.
- Auditoría interfaz: CSS oscuro básico, navegación superior, Inicio cuatro métricas, tabla idéntica en Plantilla/Estadísticas y ficha tabular; cronómetro existente sin jerarquía. Se desarrolla navegación fija inferior, tarjetas compactas, resultados, dorsal destacado por última camiseta conocida, comparación roja-verde por intervalo, ficha y evolución de minutos, marcador/reloj destacado y anulación auditada con confirmación. Sin inventar calendario, posiciones, asistencias ni notas. Datos incompletos se muestran como mínimo conocido/gris y cobertura, no como cero; duración nominal 90 cuando falta acta local. Las 129 comprobaciones y 12 controles previos se conservan; nuevas pruebas de proyección y UX con datos ficticios. El modo edición sigue siendo local, no autenticación.
- No se cambia almacenamiento, contratos, motor, importadores, copia, datos colectivos ni candidato CP029. Nuevo nombre de caché LAB y módulo de proyección añadido. Workflow de Pages sin cambios; no publicar. Pruebas CI pendientes de resultado real. Las maquetas y capturas no constituyen prueba de Safari físico. No se utilizan nombres nominales en fixtures.

## CP039 — Selector de navegación de regresión
- Run 46962779286: Node 12/12 suites/subtests PASS; nuevas pruebas UX Chromium y WebKit PASS (6 vistas, 320/375/428px, intervalo, colores, ficha, gol/anulación y persistencia). Capturas reales con datos ficticios en artefactos ux-chromium 15648149110 y ux-webkit 15649114851. Regresión antigua falla en ambos motores por selector global Partidos ambiguo con selector de criterio estadístico; se restringe exclusivamente el locator al nav, sin cambio de código de aplicación, de sus pruebas de negocio ni de sus expectativas. Reejecución requerida. NO GO publicación.

## CP040 — Revisión de capturas y refinamiento visual
- CP039 run 46963132955: Node SUCCESS; Chromium regresión y UX SUCCESS; WebKit JSON/persistencia/origen apagado/PDF y UX SUCCESS, solo emulación offline WebKit FAIL histórico (error interno al recargar). No se oculta ni elimina la comprobación.
- Revisadas capturas reales Chromium de CP038: navegación inferior, color de participación y vistas correctas, pero el cero no se percibía rojo y el jugador destacado quedaba fuera del primer tramo. Refinamiento: porcentaje con color explícito, cabecera deportiva compacta, iconos SVG vectoriales propios, destacado antes de resultados, acceso rápido a tarjeta/cambios/revisión y vista Equipo con datos conocidos y cobertura. Se conserva dorsal histórico. No se inventan próximas jornadas ni posiciones. Se amplían pruebas UX para color cero y vista Equipo. Nueva CI pendiente. Sin publicación.
