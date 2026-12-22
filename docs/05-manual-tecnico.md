# 05. Manual Tecnico

## 1. Arquitectura general

**Claro** (`1.3.0`) es una aplicacion SPA/PWA construida con **React 19**, **TypeScript**, **Vite 8** y **Tailwind CSS v4**, conectada directamente a **Firebase Authentication** y **Cloud Firestore** sin servidor propio de base de datos.

A partir de la version `1.3.0`, el codigo fuente sigue **Feature-Sliced Design simplificado** en 6 capas (78 archivos `.ts`/`.tsx`) con flujo de dependencias estrictamente unidireccional:

```text
main.tsx -> app -> pages -> widgets -> features -> entities -> shared
```

### Estructura real de capas en `src/`

- `src/main.tsx` — Punto de entrada de React (monta `src/app/App.tsx`).
- `src/app/` — Arranque y orquestacion general:
  - `App.tsx` (268 lineas) — Composicion principal, manejo de sesion, seleccion de pagina y modal rapido.
  - `model/useFinanceWorkspace.ts` (504 lineas) — Carga inicial, paginacion de gastos (`loadingMoreExpenses`), mutaciones con `try/catch` y `getUserFriendlyErrorMessage`, e importacion validada de respaldos JSON.
  - `model/usePreferences.ts` — Preferencias locales (tema claro/oscuro y modo privacidad).
  - `providers/ErrorBoundary.tsx` — Barrera global de errores React.
- `src/pages/` — Paginas completas: `overview`, `expenses`, `incomes`, `gifts`, `loans` y `settings` (cada una con `ui/<Nombre>Page.tsx` e `index.ts`).
- `src/widgets/` — Bloques grandes de interfaz:
  - `app-shell/` — Navegacion lateral/inferior, barra superior y aviso sin conexion.
  - `overview-panels/` — `WeeklySpendingChart`, `FortnightProgressCard`, `CategoryBreakdownCard` y `RecentFeedCard`.
  - `quick-add-sheet/` — Hoja/modal de registro rapido (cierra al presionar fuera o con `Escape`, bloqueando ambos mientras `submitting` es verdadero).
- `src/features/` — Slices de negocio independientes (sin importaciones entre si):
  - `auth/` — `api.ts` (`subscribeToAuthChanges`, `signInWithGoogle`, `signOutUser`, `getAuthErrorMessage`) y `ui/AuthGate.tsx`.
  - `pwa-install/` — `model/usePWAInstall.ts` y `ui/PWAInstallButton.tsx`.
  - `analytics/` — `model/summary.ts` (`computeMonthSummary`, `computeDailyAllowance`, `computeIncomeTotals`).
  - `expenses/`, `recurring-expenses/`, `incomes/`, `gifts/`, `gift-reminders/`, `loans/` — Cada uno encapsula `api.ts`, `model/validation.ts` y su formulario o panel en `ui/`.
  - `settings/` — `api.ts` (`fetchOrCreateUserSettings` diferenciando `OperationType.GET` y `OperationType.CREATE`), `model/validation.ts` y `model/backup.ts` (`buildCSV`, `buildBackupJSON`, `parseBackupPayload`).
- `src/entities/finance/` — Tipos y reglas puras del dominio: `model/types.ts` (incluye `PAYMENT_METHODS` y `Timestamp` solo como tipo), `categories.ts`, `income-rules.ts` (`getFortnightSlotFromDate`, `resolveFortnightSlot`), `formatters.ts` y `sorting.ts`.
- `src/shared/` — Infraestructura y utilidades reutilizables:
  - `api/firebase/` — `client.ts` (inicializacion centralizada), `errors.ts` (`handleFirestoreError`, `getUserFriendlyErrorMessage`) y `firestore-helpers.ts` (`listOwnerDocs`, `createOwnerDoc`, `updateOwnerDoc`, `deleteOwnerDoc`, `deleteOwnerCollection`, `sanitizeText`, `DEFAULT_PAGE_SIZE = 200`).
  - `hooks/useOnlineStatus.ts` — Deteccion de conectividad del navegador.
  - `lib/` — `date.ts`, `number.ts` (`roundMoney`, `parseDecimalInput`) y `download.ts` (`escapeCSV`, `triggerFileDownload`).
  - `ui/` — `ConfirmDeleteButton.tsx` y `Toast.tsx`.

### Acceso a Firestore en el codigo
Solo tres modulos importan valores en tiempo de ejecucion desde `firebase/firestore`: `src/shared/api/firebase/client.ts`, `src/shared/api/firebase/firestore-helpers.ts` y `src/features/settings/api.ts` (mas la importacion solo de tipo `Timestamp` en `src/entities/finance/model/types.ts`). Ninguna pagina ni widget accede directamente a Firestore.

---

## 2. Modelo de datos en Cloud Firestore

Todas las colecciones de negocio cuelgan del documento raíz privado `/users/{userId}` para garantizar aislamiento estricto por propietario:

| Ruta Firestore | Descripción | Campos obligatorios |
| :--- | :--- | :--- |
| `/users/{userId}` | Preferencias, metas y categorías propias | `userId`, `displayName`, `currency`, `weeklyBudget`, `fortnightlyTarget`, `createdAt`, `updatedAt` (opcional: `customCategories` ≤ 12) |
| `/users/{userId}/expenses/{id}` | Gastos diarios, L–V y S–D | `userId`, `title`, `amount`, `category`, `paymentMethod`, `date`, `isWeekday`, `notes`, `createdAt`, `updatedAt` |
| `/users/{userId}/incomes/{id}` | Ingresos quincenales, mensuales y extra | `userId`, `source`, `amount`, `frequency`, `fortnightSlot` (`0\|1\|2`), `date`, `notes`, `createdAt`, `updatedAt` |
| `/users/{userId}/gifts/{id}` | Regalos recibidos y dados | `userId`, `direction`, `person`, `occasion`, `kind`, `title`, `estimatedValue`, `includeInCashflow`, `date`, `notes`, `createdAt`, `updatedAt` |
| `/users/{userId}/recurringExpenses/{id}` | Gastos fijos mensuales | `userId`, `title`, `amount`, `category`, `paymentMethod`, `dueDay` (1–31), `lastPaidMonth`, `notes`, `createdAt`, `updatedAt` |
| `/users/{userId}/giftReminders/{id}` | Recordatorios y wishlist | `userId`, `person`, `occasion`, `eventDate`, `idea`, `plannedBudget`, `notes`, `createdAt`, `updatedAt` |
| `/users/{userId}/loans/{id}` | Préstamos rápidos | `userId`, `direction`, `person`, `amount`, `date`, `status`, `notes`, `createdAt`, `updatedAt` |

### Estrategia de consultas y cuota
- Todas las consultas de listado incluyen `where('userId', '==', userId)` y `limit(...)` para cumplir las reglas de seguridad y cuidar la cuota de lecturas.
- El ordenamiento por fecha o monto se resuelve en cliente, evitando errores por índices compuestos faltantes.

---

## 3. Reglas de seguridad (`firestore.rules`)

Principios aplicados:
1. **Catch-all denegado**: `match /{document=**} { allow read, write: if false; }`.
2. **Aislamiento estricto por dueño**: `isOwner(userId)` exige `request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`.
3. **Validación por entidad**: cada colección tiene su función `isValid[Entity](data, userId)` con `hasAll`, `hasOnly`, tipos, longitudes máximas y expresiones regulares (`^\d{4}-\d{2}-\d{2}$`).
4. **Inmutabilidad y timestamps del servidor**: `userId` y `createdAt` no pueden alterarse; `createdAt`/`updatedAt` deben coincidir con `request.time`.
5. **Protección de arreglos**: `customCategories` está acotado a máximo 12 elementos y verifica el tipo y tamaño del primer elemento.

> **Nota importante:** antes de compartir la aplicación con un público amplio, revisa y audita `firestore.rules` para adaptarlo a tus políticas de seguridad.

---

## 4. Configuración PWA

- **Configuración:** `vite.config.ts` mediante `vite-plugin-pwa` con `registerType: 'autoUpdate'` y caché `CacheFirst` para Google Fonts.
- **Íconos en `/public`:** `icon.svg`, `apple-touch-icon.png` (180×180), `pwa-192x192.png`, `pwa-512x512.png` y `pwa-maskable-512x512.png` (con margen seguro para Android).
- **Metadatos iOS/Android:** declarados en `index.html`.
- **Tipos TypeScript:** `"vite-plugin-pwa/client"` habilitado en `tsconfig.json`.

---

## 5. Variables de entorno y archivos de configuración

- `firebase-applet-config.json`: configuración pública del cliente web de Firebase (`projectId`, `appId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, etc.). **No** almacenes claves privadas ni secretos de servidor aquí.
- `.env.example`: documenta variables de entorno del entorno de ejecución (`GEMINI_API_KEY`, `APP_URL`).

---

## 6. Comandos de desarrollo, verificación y despliegue

```bash
# Instalar dependencias
npm install

# Desarrollo local (puerto 3000)
npm run dev

# Validación de tipos TypeScript
npm run lint

# Compilación de producción
npm run build
```

### Solución de errores comunes
- **`Missing or insufficient permissions`:** el método `handleFirestoreError` registra en consola un JSON estructurado (`operationType`, `path`, `authInfo`) para diagnosticar qué campo o regla rechazó la operación.
- **`auth/popup-blocked`:** habilitar ventanas emergentes en el navegador para completar Google Sign-In.
- **Caché PWA desactualizada:** recargar forzadamente o esperar la actualización automática del Service Worker (`autoUpdate`).
