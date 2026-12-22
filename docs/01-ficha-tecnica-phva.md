# 01. Ficha Técnica y Objetivo en Ciclo PHVA

## Ficha técnica del proyecto

| Campo | Descripción |
| :--- | :--- |
| **Nombre del sistema** | **Claro** — Control Personal de Gastos, Ingresos y Regalos |
| **Tipo de aplicación** | Aplicación Web Progresiva (PWA), adaptable (*mobile-first* y escritorio) |
| **Versión documental** | 1.1.0 |
| **Lenguaje principal** | TypeScript (tipado estático) |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, Lucide React |
| **Persistencia y Auth** | Google Firebase — Cloud Firestore (NoSQL por subcolecciones) y Firebase Auth (Google Sign-In) |
| **Soporte offline / instalación** | `vite-plugin-pwa` (Workbox Service Worker + Web App Manifest + íconos PNG/SVG) |
| **Modelo de seguridad** | Reglas declarativas Zero-Trust en `firestore.rules` aisladas por `uid` y validación sincronizada con `firebase-blueprint.json` |
| **Divisas soportadas** | `MXN`, `COP`, `USD`, `EUR`, `ARS`, `CLP` |
| **Exportación / Respaldo** | CSV (Excel/Sheets) y JSON completo (exportación e importación) |
| **Dispositivos objetivo** | Teléfonos inteligentes (desde 360px), tabletas y escritorio (1024px–1440px+) |
| **Público objetivo** | Personas que requieren control financiero cotidiano rápido y sincronizado entre dispositivos |

---

## Declaración del problema

Muchas personas registran sus gastos en notas sueltas o dejan de anotarlos porque las aplicaciones tradicionales resultan complejas, lentas en el celular o no separan con claridad:

1. El gasto cotidiano **entre semana (lunes a viernes)** frente al **fin de semana**.
2. Los ingresos por **quincena ("la 15")**, sueldo mensual o entradas extraordinarias.
3. Los **regalos recibidos y dados** (en objeto o dinero), junto con los obsequios próximos por comprar.
4. Los **préstamos rápidos** entre amigos o familiares (*me deben* / *debo*).

---

## Objetivo general

Desarrollar e implementar **Claro**, una aplicación web progresiva y segura que centralice el registro y análisis de gastos diarios/fijos, ingresos quincenales/mensuales, regalos y préstamos personales, permitiendo tomar decisiones financieras claras en tiempo real desde cualquier dispositivo.

---

## Objetivos estructurados bajo el ciclo PHVA

El proyecto aplica el ciclo de mejora continua **PHVA** (Planear – Hacer – Verificar – Actuar) de Deming:

```text
   ┌─────────────────────────────────┐
   │          1. PLANEAR             │
   │  Requisitos, UML, arquitectura, │
   │  historias, Sprints y seguridad │
   └───────────────┬─────────────────┘
                   ▼
   ┌─────────────────────────────────┐
   │           2. HACER              │
   │  Desarrollo modular React/TS,   │
   │  Firestore, PWA y documentación │
   └───────────────┬─────────────────┘
                   ▼
   ┌─────────────────────────────────┐
   │         3. VERIFICAR            │
   │  Compilación, tipado estricto,  │
   │  auditoría de reglas y UX móvil │
   └───────────────┬─────────────────┘
                   ▼
   ┌─────────────────────────────────┐
   │           4. ACTUAR             │
   │  Mejora continua, respaldos,    │
   │  nuevos requisitos y ajustes    │
   └─────────────────────────────────┘
```

### P — Planear (*Plan*)
- Levantar requisitos funcionales (`RF-01`–`RF-16`), no funcionales (`RNF-01`–`RNF-12`) y de información (`RI-01`–`RI-08`).
- Definir la arquitectura por capas, el esquema intermedio `firebase-blueprint.json` y los diagramas UML.
- Organizar el backlog en historias de usuario priorizadas con método MoSCoW y planificar 4 Sprints bajo Scrum.
- Establecer metas de diseño: áreas táctiles ≥ 44px, barras fijas móviles ≤ 15% de altura y contraste WCAG AA.

### H — Hacer (*Do*)
- Configurar el entorno TypeScript + React 19 + Vite 8 + Tailwind CSS v4 + Firebase Firestore/Auth.
- Implementar los módulos de **Resumen**, **Gastos y Fijos**, **Ingresos**, **Regalos y Recordatorios**, **Préstamos** y **Ajustes**.
- Integrar soporte PWA (manifiesto, íconos, Service Worker, botón de instalación y aviso sin conexión).
- Escribir las reglas endurecidas `firestore.rules`, los validadores espejo y la documentación en `/docs` y JSDoc.

### V — Verificar (*Check*)
- Ejecutar compilación de producción (`vite build`) y validación de tipos (`tsc --noEmit`).
- Comprobar la consistencia entre los campos escritos por `src/services/firestoreService.ts` y las restricciones de `firestore.rules` (`hasAll`, `hasOnly`, `request.time`, inmutabilidad de `userId` y `createdAt`).
- Validar visualmente el flujo táctil móvil (hoja inferior con cierre al tocar fuera, navegación de 5 pestañas) y escritorio (barra lateral de 6 vistas).
- Confirmar la integridad de cálculos monetarios (redondeo a 2 decimales, numerales tabulares, cortes día 15, lunes–viernes vs sábado–domingo).

### A — Actuar (*Act*)
- Incorporar retroalimentación real de uso (por ejemplo, cierre al tocar fuera del modal de registro, modo privacidad para ocultar montos y repetición rápida de quincena).
- Revisar y endurecer las reglas de seguridad antes de compartir la aplicación de forma amplia.
- Mantener el ciclo activo agregando futuras mejoras (por ejemplo, sincronización multi-dispositivo de recordatorios con notificaciones push o gráficos históricos anuales).

---

## Indicadores de éxito (KPIs del producto)

| Indicador | Meta | Cómo se mide |
| :--- | :--- | :--- |
| **Tiempo de registro rápido** | ≤ 10 segundos desde cualquier vista | Pulsaciones necesarias en la hoja inferior (*Registrar* → monto/concepto → *Guardar*) |
| **Altura fija en móvil** | ≤ 15% del viewport | Cabecera (52px) + barra inferior (60px) = 112px en pantallas ≥ 750px |
| **Errores de compilación/tipos** | 0 errores | Salida limpia de `npm run build` y `npm run lint` |
| **Cobertura de aislamiento de datos** | 100% de colecciones con `isOwner(userId)` | Auditoría de `firestore.rules` |
| **Portabilidad de datos** | Exportación CSV y respaldo/restauración JSON | Prueba de exportación y reimportación desde *Ajustes* |
