# 04. Metodología Scrum

**Claro** se gestiona bajo el marco ágil **Scrum** adaptado a equipos pequeños o desarrollo incremental asistido, priorizando entregas funcionales verificables en cada iteración.

## 1. Roles

| Rol | Responsabilidades en Claro |
| :--- | :--- |
| **Product Owner (PO)** | Define la visión del producto, prioriza el *Product Backlog* (ej. gastos entre semana, "la 15", regalos, préstamos) y valida cada incremento. |
| **Scrum Master (SM)** | Facilita las ceremonias, elimina bloqueos técnicos o de diseño y vela por el cumplimiento de *DoR* y *DoD*. |
| **Equipo de Desarrollo** | Diseña la arquitectura, escribe código TypeScript/React, mantiene `firestore.rules`, pruebas de compilación y documentación en `/docs`. |

---

## 2. Artefactos

1. **Product Backlog:** lista ordenada de requisitos (`RF-01`–`RF-16`, `RNF-01`–`RNF-12`) e historias (`HU-01`–`HU-18`).
2. **Sprint Backlog:** conjunto de historias seleccionadas para la iteración activa junto con sus tareas técnicas.
3. **Incremento:** versión compilada y desplegable (`vite build` + `tsc --noEmit` sin errores y reglas desplegadas en Firestore).

---

## 3. Ceremonias / Eventos

- **Sprint Planning (al inicio del Sprint):** selección de historias desde el backlog y definición del objetivo del Sprint.
- **Daily Sync (10–15 min):** qué se completó, qué se hará hoy y si existe algún bloqueo (por ejemplo, permisos de Firestore o ajustes visuales móviles).
- **Sprint Review (al cierre del Sprint):** demostración funcional del incremento al Product Owner y recopilación de ajustes (ejemplo real: cierre del modal al tocar fuera).
- **Sprint Retrospective:** identificación de mejoras en proceso, código y documentación para el siguiente ciclo (alineado con *Actuar* del ciclo PHVA).

---

## 4. Planificación de Sprints ejecutados

| Sprint | Objetivo del Sprint | Historias incluidas | Entregable clave |
| :---: | :--- | :--- | :--- |
| **Sprint 1** | Base segura, autenticación y CRUD núcleo | HU-01, HU-02, HU-03, HU-05, HU-07 | Esquema Firestore, reglas iniciales, auth Google y registro de gastos/ingresos/regalos. |
| **Sprint 2** | Panel analítico, diseño móvil y pulido UX | HU-04, HU-06, HU-08, HU-16 (CSV) | Resumen con barras L–D, cortes quincenales, cierre de modal al tocar fuera y exportación CSV. |
| **Sprint 3** | Control avanzado de finanzas personales | HU-09, HU-10, HU-11, HU-12, HU-13, HU-14, HU-15 | Metas quincenales visibles, disponible hoy, categorías propias, gastos fijos, recordatorios y préstamos. |
| **Sprint 4** | PWA, privacidad, respaldo y documentación | HU-16 (JSON), HU-17, HU-18 | Manifiesto PWA, Service Worker, íconos, ocultar montos, borrado total, JSDoc y carpeta `/docs`. |

---

## 5. Definition of Ready (DoR)

Una historia está lista para entrar a un Sprint cuando:
- Tiene descripción clara en formato *Como / Quiero / Para*.
- Cuenta con criterios de aceptación verificables.
- Tiene definidos sus campos de datos y reglas de seguridad en Firestore (si aplica).
- Está estimada en puntos de historia.

## 6. Definition of Done (DoD)

Una historia se considera terminada cuando:
- El código está implementado en TypeScript limpio y documentado con JSDoc en funciones clave.
- Funciona tanto en **móvil (360–430px)** como en **escritorio (≥ 1024px)**.
- Las reglas de `firestore.rules` y `firebase-blueprint.json` están sincronizadas y desplegadas si cambió el modelo.
- `tsc --noEmit` y `vite build` finalizan con **0 errores**.
- La documentación correspondiente en `/docs` refleja el cambio.

---

## 7. Matriz básica de riesgos

| Riesgo | Probabilidad | Impacto | Mitigación |
| :--- | :---: | :---: | :--- |
| Exceso de lecturas/escrituras en Firestore | Media | Alto | Consultas acotadas con `limit(...)`, orden en cliente sin índices compuestos innecesarios y paginación bajo demanda. |
| Regla de seguridad demasiado permisiva | Baja | Alto | Catch-all `allow read, write: if false;`, validación estricta de esquema, `email_verified == true` e inmutabilidad de `userId`/`createdAt`. |
| Pérdida accidental de datos por usuario | Baja | Alto | Confirmación en dos pasos para borrados y exportación CSV/JSON para respaldo local. |
| Intermitencia de red en celular | Media | Medio | Caché Workbox para activos estáticos, banner de estado sin conexión e instalación PWA. |
