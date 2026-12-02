# MI FÚTBOL — Estado del proyecto

## Continuidad
- Diseño: MI-FUTBOL-CP-DISENO-F1-20261202-007.
- Actas: MI-FUTBOL-CP-ACTAS-20261202-011 (12 referencias; ninguna incluida en este repositorio).
- Referencia histórica de MI BOWLING: c4573806b9ac77dde6847b8f1d3468f8c3feebd7; no modificarla ni repetir auditoría.
- Repositorio público autorizado el 02/12/2026. Solo código y datos sintéticos; nunca datos de jugadores reales. Sin despliegue, publicación de la aplicación ni GitHub Pages.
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
Diseño aprobado; implementación y pruebas de la nueva aplicación pendientes. No se incluyen nombres, equipos reales ni actas originales. No se autoriza modificar MI BOWLING, VISURA, crear MI CORE ni desarrollar otras aplicaciones. No activar alojamiento ni despliegue.
