# 07. Analisis de Arquitectura y Propuestas de Reestructuracion

Este documento evalua la arquitectura actual de **Claro**, compara cuatro enfoques arquitectonicos y define la arquitectura recomendada para reestructurar el proyecto cuando se apruebe la refactorizacion.

---

## 1. Diagnostico de la arquitectura actual

Actualmente **Claro** implementa una **Arquitectura Modular por Capas (Layered SPA/PWA)** con acceso directo a Firebase Firestore desde el navegador.

```text
src/
├── components/    (vistas completas + componentes compartidos mezclados)
├── hooks/         (hooks de PWA y conectividad)
├── services/      (firestoreService.ts concentra las 6 subcolecciones)
├── types/         (finance.ts concentra todos los tipos y constantes)
├── utils/         (finance.ts concentra fechas, analitica, validadores, CSV y JSON)
├── App.tsx        (orquesta estado global, carga, CRUD y navegacion)
└── firebase.ts    (configuracion SDK y manejador de errores)
```

### Fortalezas actuales
- Rapidez de desarrollo y baja complejidad de configuracion.
- Separacion basica clara entre tipos, utilidades puras, acceso a Firestore y componentes React.
- Sin costos ni mantenimiento de servidor propio gracias a Firebase Auth y Cloud Firestore.
- Buen aislamiento de datos por subcolecciones `/users/{uid}/...` respaldado por `firestore.rules`.

### Debilidades y deuda tecnica detectada
1. **Acoplamiento en `src/App.tsx`**: concentra el estado de las 6 colecciones, la autenticacion, los handlers CRUD, el tema, la privacidad, el toast y la navegacion en un solo archivo (mas de 480 lineas).
2. **Archivos "cajon de sastre"**: `src/types/finance.ts`, `src/utils/finance.ts` y `src/services/firestoreService.ts` crecen linealmente cada vez que se agrega un modulo nuevo.
3. **Mezcla de vistas y componentes reutilizables**: `src/components/` alberga tanto pantallas completas (`OverviewView`) como piezas transversales (`ErrorBoundary`, `PWAInstallButton`).
4. **Dificultad para pruebas unitarias aisladas**: al depender `firestoreService.ts` directamente del SDK concreto de Firestore, probar la logica de negocio requiere simular el SDK completo.
5. **Ausencia de estado de dominio por modulo**: las recargas tras cada mutacion vuelven a pedir listas completas de Firestore (`listExpenses`, `listIncomes`, etc.) en lugar de usar un gestor de cache o actualizacion optimista controlada por dominio.

---

## 2. Propuestas de arquitectura evaluadas

### Opcion A — Monolito modular por capas (Actual optimizada)
Mantiene `components/`, `services/`, `types/` y `utils/`, dividiendo archivos grandes por tipo tecnico (`expenseService.ts`, `giftService.ts`, etc.).

- Ventajas: curva de aprendizaje nula, migracion minima.
- Desventajas: al escalar nuevos modulos sigue dispersando cada funcionalidad en 4 o 5 carpetas distintas; no resuelve la organizacion por dominio de negocio.

### Opcion B — Arquitectura por Funcionalidades (Feature-Sliced Design simplificado) [RECOMENDADA]
Organiza el codigo alrededor de los **modulos de negocio reales** (`auth`, `expenses`, `incomes`, `gifts`, `loans`, `settings`, `summary`), manteniendo una capa `shared/` para UI generica, fechas, moneda y acceso a infraestructura.

```text
src/
├── app/                     (shell, proveedores de tema/privacidad/auth, rutas)
├── features/
│   ├── auth/                (AuthGate, useAuth, api)
│   ├── summary/             (OverviewView, graficas, calculos del dashboard)
│   ├── expenses/            (ExpensesView, gastos fijos, hooks, api, tipos, validadores)
│   ├── incomes/             (IncomesView, quincenas, hooks, api, tipos, validadores)
│   ├── gifts/               (GiftsView, recordatorios, hooks, api, tipos, validadores)
│   ├── loans/               (LoansView, hooks, api, tipos, validadores)
│   └── settings/            (SettingsView, categorias, respaldo JSON/CSV, borrado total)
├── shared/
│   ├── components/          (ErrorBoundary, PWAInstallButton, EmptyState, ConfirmInline)
│   ├── hooks/               (usePWAInstall, useOnlineStatus, useToast)
│   ├── lib/                 (firebase.ts, date.ts, money.ts, sort.ts, csv.ts)
│   └── types/               (common.ts)
├── main.tsx
└── index.css
```

- Ventajas:
  - Cada funcionalidad es autocontenida (facil de leer, probar, modificar o eliminar sin tocar otros modulos).
  - Elimina el peso de `App.tsx` al delegar estado y mutaciones a hooks propios (`useExpenses`, `useIncomes`, `useGifts`, `useLoans`).
  - Se adapta naturalmente a un repositorio GitHub organizado por PRs y Conventional Commits por alcance (`feat(expenses):`, `refactor(gifts):`).
  - Permite agregar pruebas unitarias por dominio y futura carga diferida (`React.lazy`) para mejorar el arranque movil.
- Desventajas: requiere una refactorizacion ordenada inicial y disciplina para respetar que un modulo no importe internos de otro modulo hermano.

### Opcion C — Arquitectura Hexagonal / Clean Architecture estricta (Ports & Adapters)
Divide cada dominio en `domain/` (entidades y casos de uso puros), `application/` (puertos e interfaces), `infrastructure/` (adaptadores Firestore y localStorage) y `presentation/` (UI React).

- Ventajas: maxima independencia del proveedor de base de datos (cambiar de Firestore a PostgreSQL o Supabase solo cambia adaptadores) y alta testabilidad.
- Desventajas: sobrecosto de archivos, interfaces y mapeadores excesivo para una app personal de tamano medio; ralentiza cambios pequeños de UI.

### Opcion D — Full-Stack con API REST / BFF propio (Node/Express + PostgreSQL)
Desplaza toda la logica y acceso a datos detras de un servidor Express con base relacional SQL.

- Ventajas: consultas analiticas SQL avanzadas, control de transacciones complejas, tareas programadas en servidor (notificaciones reales de vencimientos y cumpleanos).
- Desventajas: aumenta complejidad de despliegue, costos de hosting, mantenimiento de backend y requiere gestionar autenticacion/autorizacion en servidor cuando Firebase ya resuelve estos casos para usuarios individuales.

---

## 3. Matriz comparativa

| Criterio | Opcion A (Capas) | Opcion B (Feature-Sliced) | Opcion C (Hexagonal estricta) | Opcion D (BFF + SQL) |
| :--- | :---: | :---: | :---: | :---: |
| Claridad de codigo a mediano plazo | Media | Alta | Alta | Alta |
| Complejidad operativa | Baja | Baja | Media-Alta | Alta |
| Facilidad para pruebas por modulo | Media | Alta | Muy alta | Alta |
| Velocidad para agregar nuevas funciones | Alta | Muy alta | Media | Media-Baja |
| Costo de mantenimiento | Bajo | Bajo | Medio | Alto |
| Encaje con el estado actual de Claro | Alto | Optimo | Excesivo hoy | Excesivo hoy |

---

## 4. Decision: arquitectura elegida para reestructurar

**Se elige la Opcion B: Arquitectura por Funcionalidades (Feature-Sliced Design simplificado)**, incorporando una sola regla ligera tomada de la Opcion C: **separar contratos de repositorio por feature** (`expenses/api.ts`, `incomes/api.ts`, etc.) para que en el futuro se pueda migrar de Firestore a otra base de datos sin reescribir la UI.

### Por que esta eleccion
1. Resuelve de raiz el crecimiento de `App.tsx`, `firestoreService.ts` y `utils/finance.ts`.
2. No introduce sobre-ingenieria innecesaria para un proyecto personal que ya funciona sobre Firebase.
3. Permite dividir el desarrollo futuro en **lazy chunks** por vista (`React.lazy`), reduciendo el peso inicial en telefono movil.
4. Deja el codigo limpio y listo para crecer hacia la Opcion D (backend propio) solo si algun dia se necesitan notificaciones push programadas, multiusuario colaborativo o integraciones bancarias.

---

## 5. Plan de reestructuracion por fases (sin romper produccion)

1. **Fase 1 — Base compartida (`shared/`)**: mover utilidades puras (`date.ts`, `money.ts`, `sort.ts`, `csv.ts`), `firebase.ts`, `ErrorBoundary`, `PWAInstallButton`, `usePWAInstall` y `useOnlineStatus` a `src/shared/`.
2. **Fase 2 — Extraccion de features independientes**: crear `src/features/loans/`, `src/features/gifts/`, `src/features/incomes/` y `src/features/expenses/` moviendo sus vistas, tipos, validadores, servicios Firestore y un hook controlador por feature.
3. **Fase 3 — Modulo de resumen y ajustes**: extraer `src/features/summary/` (solo consume datos agregados) y `src/features/settings/` (divisa, metas, categorias, respaldo JSON/CSV, borrado).
4. **Fase 4 — Shell ligero (`src/app/`)**: reducir `App.tsx` a menos de 150 lineas delegando autenticacion a `AuthProvider`, preferencias a `PreferencesProvider` y carga diferida de vistas.
5. **Fase 5 — Validacion y optimizacion**: agregar pruebas unitarias para `shared/lib` y `features/*/validators.ts`, dividir el bundle con `React.lazy` y verificar compilacion y reglas Firestore.
