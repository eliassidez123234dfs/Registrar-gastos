# CHANGELOG

Todos los cambios relevantes de **Claro** se documentan en este archivo.

El formato sigue la convencion de **Keep a Changelog** y el versionado utiliza **Semantic Versioning (SemVer)**: `MAJOR.MINOR.PATCH`.

---

## [1.3.0] - 2026-12-22

### Modificado
- Reestructuracion completa de `src/` bajo **Feature-Sliced Design simplificado** en 6 capas (`app`, `pages`, `widgets`, `features`, `entities`, `shared`) con 78 archivos TypeScript y dependencias estrictamente unidireccionales (sin importaciones entre features ni ciclos).
- Centralizacion de la inicializacion de Firebase y de operaciones genericas por propietario en `src/shared/api/firebase/` (`client.ts`, `errors.ts`, `firestore-helpers.ts`).
- Division de `src/App.tsx` (ahora 268 lineas) delegando la orquestacion de datos en `src/app/model/useFinanceWorkspace.ts` (504 lineas), preferencias locales en `src/app/model/usePreferences.ts` y layout en `src/widgets/app-shell/`.
- Descomposicion de formularios y paneles en slices de `src/features/`, y de tarjetas de resumen en `src/widgets/overview-panels/`.
- Deduplicacion de logica comun: `resolveFortnightSlot` y `getFortnightSlotFromDate` en `entities/finance/model/income-rules.ts`, `PAYMENT_METHODS` en `entities/finance/model/types.ts`, `parseDecimalInput` y `roundMoney` en `shared/lib/number.ts`, `computeIncomeTotals` en `features/analytics/model/summary.ts`, y `ConfirmDeleteButton` en `shared/ui/ConfirmDeleteButton.tsx`.
- Eliminacion de archivos legados (`src/App.tsx`, `src/firebase.ts`, `src/types/`, `src/utils/`, `src/services/`, `src/hooks/`, `src/components/`).
- Actualizacion de `package.json` a version `1.3.0` y sincronizacion de `README.md` y documentos en `docs/`.

### Corregido
- `fetchOrCreateUserSettings` en `src/features/settings/api.ts` ahora distingue errores de lectura inicial (`OperationType.GET`) de errores de creacion (`OperationType.CREATE`).
- `QuickAddSheet` ahora protege el cierre por tecla `Escape` cuando `submitting` es verdadero, igualando el comportamiento del clic fuera de la ventana.
- `useFinanceWorkspace` envuelve las operaciones de mutacion y paginacion en `try/catch` con mensajes amigables al usuario (`getUserFriendlyErrorMessage`) y estado `loadingMoreExpenses`.
- `importBackup` valida cada registro del respaldo JSON contra los validadores de dominio antes de escribir en Firestore, omitiendo e informando registros invalidos.

### Verificado
- `tsc --noEmit` (`npm run lint`) y `vite build` (`npm run build`) ejecutados sin errores tras la limpieza final.
- No se ejecutaron pruebas unitarias automatizadas (el proyecto no tiene un runner de tests configurado en `package.json`).
- No se realizaron commits ni publicaciones en GitHub.

### Sin cambios
- Diseno visual, experiencia de usuario, funcionalidades existentes, esquema `firebase-blueprint.json` y reglas `firestore.rules`.

---

## [1.2.0] - 2026-12-22

### Agregado
- Analisis arquitectonico completo y comparativa de cuatro arquitecturas candidatas en `docs/07-arquitectura-y-propuestas.md`.
- Guia de reconstruccion de versiones, convencion de commits y comandos Git para GitHub en `docs/08-versiones-y-commits.md`.
- Archivo principal `README.md` y registro `CHANGELOG.md` en formato de texto limpio sin iconos para repositorio GitHub.

### Modificado
- Actualizacion del indice `docs/README.md` para enlazar los documentos de arquitectura y versionado.

---

## [1.1.0] - 2026-12-22

### Agregado
- Barra de avance para meta quincenal (1ra y 2da quincena) en el panel de Resumen.
- Calculo automatico de presupuesto diario disponible segun meta semanal o quincenal activa.
- Desglose porcentual de gastos por categoria y comparativa frente al mes anterior.
- Soporte para hasta 12 categorias personalizadas guardadas en el perfil del usuario.
- Selector de ordenamiento (`reciente`, `antiguo`, `mayor`, `menor`) en Gastos, Ingresos y Regalos.
- Modulo de gastos fijos mensuales (`recurringExpenses`) con accion para marcar pagado y registrar el gasto real del dia.
- Subvista de recordatorios y wishlist de regalos (`giftReminders`) con conversion directa a regalo entregado.
- Modulo de prestamos rapidos (`loans`) para control de "me deben" y "debo" con saldo neto.
- Exportacion e importacion de respaldo completo en formato JSON.
- Paginacion bajo demanda ("Cargar mas registros") en la lista de gastos.
- Modo privacidad rapida para ocultar y mostrar montos en pantalla.
- Reinicio total de datos desde Ajustes con confirmacion doble en linea.
- Soporte PWA instalable (`vite-plugin-pwa`, manifiesto, iconos PNG/SVG, boton de instalacion e indicador de estado sin conexion).
- Documentacion JSDoc en modulos de tipos, utilidades, hooks y servicios.
- Carpeta `docs/` con ficha tecnica PHVA, requisitos y UML, historias de usuario, metodologia Scrum, manual tecnico y manual de usuario.

### Seguridad
- Reglas actualizadas en `firestore.rules` y `firebase-blueprint.json` para validar `customCategories`, `recurringExpenses`, `giftReminders` y `loans`.

### Corregido
- Ajuste de `workbox.maximumFileSizeToCacheInBytes` a 5 MiB en `vite.config.ts` para permitir precacheo en compilaciones no minificadas.

---

## [1.0.1] - 2026-12-22

### Corregido
- Cierre del modal de registro rapido (`QuickAddSheet`) al presionar fuera de la tarjeta del formulario usando validacion `e.target === e.currentTarget` en `onMouseDown`, evitando cierres accidentales al seleccionar texto o durante el guardado.

---

## [1.0.0] - 2026-12-22

### Agregado
- Configuracion de Firebase Authentication (Google Sign-In) y Cloud Firestore con aislamiento por usuario.
- Esquema `firebase-blueprint.json` y reglas de seguridad Zero-Trust en `firestore.rules`.
- Registro CRUD de gastos diarios y clasificacion automatica entre semana (L-V) y fin de semana (S-D).
- Registro CRUD de ingresos quincenales (1ra y 2da quincena), mensuales y extra con repeticion rapida.
- Registro CRUD de regalos recibidos y dados con opcion de impacto en el balance mensual.
- Panel de Resumen con balance mensual, ingresos, gastos, regalos y grafico semanal L-D.
- Interfaz adaptable a movil (barra superior compacta, navegacion inferior fija y hoja deslizable) y escritorio (barra lateral fija).
- Soporte de tema claro y oscuro mediante Tailwind CSS v4 (`@custom-variant dark`).
- Exportacion de movimientos filtrados a CSV compatible con Excel y Google Sheets.
- Barrera de errores React (`ErrorBoundary`) y manejo estructurado de errores de Firestore.

---

## [0.2.0] - 2026-12-22

### Agregado
- Plan de implementacion inicial con analisis de lenguaje, arquitectura por capas, requisitos funcionales/no funcionales/de informacion y diagramas UML iniciales.

---

## [0.1.0] - 2026-12-22

### Agregado
- Estructura base del proyecto React 19, TypeScript, Vite 8 y Tailwind CSS v4.
