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
