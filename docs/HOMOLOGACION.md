# Homologación de MI FÚTBOL (LAB)

No publicar ni desplegar. Utilizar solo datos ficticios en las pruebas automatizadas.
La base individual real se importa privadamente desde el dispositivo; no copiarla al repo ni al directorio servido.

## Prueba de lógica
Node 22 o superior: `npm test`. No requiere instalar paquetes. Las suites se han ejecutado
en un entorno JS contra funciones de los módulos; este comando facilita repetirlas en Node.
Las comprobaciones de navegador se registran aparte.

## Prueba local Chromium/WebKit
Requisitos: Python 3 y Playwright con Chromium y WebKit instalados.
`python tests/browser-smoke.py chromium`
`python tests/browser-smoke.py webkit`
Servidor de prueba temporal limitado a 127.0.0.1. No despliegue. No descargar ni incorporar actas reales.
El script comprueba UI, importación de datos ficticios, reimportación, IndexedDB y recarga offline.
No se ejecutó con éxito en el entorno de ChatGPT: Chromium bloquea la navegación local
(ERR_BLOCKED_BY_ADMINISTRATOR), WebKit no está instalado.
Para ejecutar los motores con Playwright desde un entorno autorizado, instalar sus binarios
según las instrucciones de Playwright. No eludir restricciones del entorno.

## iPhone físico (pendiente)
Probar en Safari en un origen HTTPS LAB autorizado (no hay alojamiento habilitado en CP021).
1. Inicio, contraste, una mano y orientación. 2. Importar varios PDF ficticios, revisar cada fila y confirmar.
3. Reimportar sin duplicados. 4. Preparar convocatoria y comprobar once titulares.
5. Iniciar reloj y bloquear 5 minutos. 6. Desbloquear y comprobar tiempo y datos.
7. Gol pendiente y posterior goleador/asistencia. 8. Tarjeta y expulsión.
9. Cambios simultáneos al descanso. 10. Cerrar y recuperar partido.
11. Revisar y finalizar, comprobar minutos y marcador. 12. Modo avión y recarga.
13. Exportar copia privada y restaurarla en un entorno de prueba. 14. Verificar accesibilidad y errores.
No dar PASS sin ejecución y evidencia. Verificar también los cuatro casos disciplinarios ambiguos
con información oficial adicional antes de fijar expulsiones. Los iconos de dos amarillas no resuelven
por sí solos esa ambigüedad en la extracción.

## CP030 — Preparación de homologación física, sin publicar
- Código candidato: 53fec005f2a6af22ca5c4208a1ca6116a4c11246 (CP029). CI: 46929083824. Node y Chromium PASS; WebKit: en curso al cierre documental; no homologado.
- No existe URL de LAB HTTPS habilitada; no instalar apps adicionales ni abrir acceso público. Antes de probar en iPhone, autorizar un origen HTTPS aislado y verificar que sirve exclusivamente este código candidato y datos ficticios. El modo edición local no es autenticación.
- Registrar modelo de iPhone, versión iOS, Safari, orientación y versión/HEAD candidato; no utilizar datos nominales en capturas o logs.
- Primero usar dos actas inventadas (incluido formato de margen distinto y tarjeta ancha), reimportar duplicado, corregir una incidencia y comparar marcador/participación. Verificar exportación SHA-256 y rechazo de copia alterada. La copia no es cifrada.
- Con app cargada, probar bloqueo 5 min, retorno, cambios agrupados y guardado transaccional. En modo avión con Wi-Fi apagada: recargar, abrir historial, importar PDF ficticio, registrar acción, cerrar y reabrir; verificar datos y reloj. Repetir en Safari y, si se autoriza, acceso desde pantalla de inicio. No confundir origen inaccesible en CI con modo avión físico.
- Si todas las pruebas ficticias pasan, la revisión de las 13 copias originales será únicamente local en dispositivo autorizado, con 12 jornadas únicas, 214 convocatorias, 81 sustituciones, 23 goles, 4 incidencias disciplinarias y 3 minutos desconocidos como referencia. Comparar por jugador en privado sin subir actas ni histórico. No sustituir CP020 hasta revisar; exportar respaldo previo. NO GO publicación hasta evidencia física y permisos reales de consulta/edición.

## CP032 — Sustitución del acceso físico
Se descarta el preparador Windows CP031. La prueba física se realizará desde Safari en GitHub Pages tras autorización explícita. Ver PUBLICACION-PAGES.md. El sitio será público; únicamente resultados colectivos y datos individuales ficticios durante la prueba. Sin certificados adicionales ni aplicaciones. No importar histórico nominal en ese origen hasta revisar aislamiento y autorización. Las condiciones de prueba física anteriores siguen vigentes.

## CP035 — Evidencia previa a prueba física
WebKit 26.0 supera el PDF sintético y la recarga con origen apagado (run 46940697493), pero falla emulación offline de Playwright; no es PASS integral. Tras autorización y verificación del sitio, el modo avión del iPhone es obligatorio, con Wi-Fi y datos móviles desactivados, comprobando recarga, PDF local, acciones y recuperación. Usar solo datos individuales ficticios. El histórico nominal se conserva aparte. No instalar certificados ni depender del ordenador.
