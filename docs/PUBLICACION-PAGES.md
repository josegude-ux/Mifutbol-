# Publicación controlada — MI FÚTBOL (CP032)
Estado: PREPARADA, NO AUTORIZADA. Sustituye el preparador HTTPS local CP031.
Destino previsto: https://josegude-ux.github.io/Mifutbol-/ (no confirmado como activo).
Acceso Safari directo, HTTPS de GitHub Pages, sin PC encendido, certificados ni apps adicionales.

## Candidato y alcance
- Código CP029: 53fec005f2a6af22ca5c4208a1ca6116a4c11246. Main previo: 7116af7c04490a7b860feae984102d0034304358. No modificar main ni habilitar Pages hasta autorización.
- Manifest pages-cp029-manifest.json: 18 archivos exactos, SHA de blob Git y tamaño. Incluye SW, manifest, icono, PDF.js y licencia, código y resultados colectivos. No actas, nombres reales, copias privadas, documentación ni tests en el artefacto.
- 12 controles estáticos de rutas, caché, recursos y estructura colectiva superados; el manifiesto definitivo añade explícitamente sw.js a los 17 archivos inicialmente listados. Los controles no son pruebas del alojamiento real.
- GitHub Pages de repositorio público es público. El nombre propio de IndexedDB evita colisiones accidentales, no constituye separación de seguridad entre proyectos del mismo origen github.io. Modo edición local no equivale a autenticación. Prueba pública inicial SOLO con datos ficticios individuales, además de resultados colectivos ya autorizados; no distribuir histórico nominal ni importarlo en esta prueba. Conservar CP020 fuera del sitio. Antes de uso nominal compartido, resolver aislamiento/consentimiento y permisos.

## Condiciones antes de activar
1. Recuperar reintento WebKit 46929083824; conservar evidencia de Node y Chromium sobre el mismo candidato. Si WebKit falla, diagnosticar sin ocultar el resultado; no publicar con un fallo PDF sin resolver. Si solo falla la emulación y pasa origen apagado, documentar la limitación y solicitar aprobación de prueba física limitada.
2. Verificar diff main/LAB y hashes de manifiesto. Confirmar configuración de Pages y permisos; la conexión disponible no expone activación de Pages ni lectura de configuración (HTTP 400 en consulta). El propietario puede necesitar seleccionar Settings > Pages > Source > GitHub Actions y ejecutar manualmente el workflow tras autorización.
3. Tras autorización explícita, preparar publicación manual de un artefacto de lista cerrada, sin trigger automático por push. Verificar hashes y tamaño antes de empaquetar, no servir árbol completo; sin desplegar otros repositorios. No crear rama adicional. No se ha instalado workflow de publicación en CP032.
4. Verificar URL final, HTTPS, código esperado, respuesta de index, manifest y módulos PDF.js; scope del SW bajo /Mifutbol-/. No borrar caches ni bases de MI BOWLING. Registrar resultado de despliegue. Si falla, detener y retirar sitio de prueba si autorizado; no tocar datos de usuarios.
5. Homologación Safari física con datos ficticios (ver HOMOLOGACION.md): importar, reloj bloqueo, cambios, tarjetas, cierre y corrección, modo avión, recuperación y copia SHA-256. No dar GO de uso real hasta verificar. Actualizaciones posteriores requieren autorización.

## CP035 — Resultado y puerta de autorización
WebKit 26.0, run 46940697493: PASS fixture PDF.js, JSON, persistencia, concurrencia y origen apagado; FAIL emulación offline Playwright. Se cumple condición para solicitar autorización de publicación limitada de prueba, no para uso definitivo. Los 18 blobs y tamaños del candidato CP029 permanecen idénticos. No publicar nombres ni actas; durante la prueba no importar histórico nominal. No activar alojamiento antes de autorización. No modificar main si se puede usar un artefacto manual de LAB. Pendientes configuración efectiva de Pages, verificación HTTPS y homologación física.
