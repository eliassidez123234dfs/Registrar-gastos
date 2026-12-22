# 05. Manual Técnico

## 1. Arquitectura general

**Claro** es una aplicación SPA/PWA construida con **React 19**, **TypeScript**, **Vite 8** y **Tailwind CSS v4**, conectada directamente a **Firebase Authentication** y **Cloud Firestore** sin servidor propio de base de datos.

### Estructura de módulos principales

- `src/main.tsx` — Punto de entrada de React.
- `src/App.tsx` — Shell principal, estado global de sesión, carga paginada, navegación móvil/escritorio, modo oscuro, modo privacidad y aviso sin conexión.
- `src/firebase.ts` — Inicialización del SDK de Firebase con `firestoreDatabaseId` explícito, `testConnection()` y `handleFirestoreError()`.
- `src/types/finance.ts` — Contratos TypeScript, constantes de validación (`FIELD_LIMITS`) sincronizadas con `firebase-blueprint.json`, y etiquetas en español.
- `src/utils/finance.ts` — Lógica pura: formato monetario y ocultación, cálculo de entre semana (L–V) y quincenas (1–15 / 16–fin), ordenamiento, presupuesto diario disponible, desglose por categoría, validadores espejo y generación CSV/JSON.
- `src/services/firestoreService.ts` — Repositorio tipado para CRUD de las 6 subcolecciones + `UserSettings`, importación JSON y borrado total.
- `src/hooks/usePWAInstall.ts` — Detección de `beforeinstallprompt`, modo `standalone` e iOS Safari.
- `src/hooks/useOnlineStatus.ts` — Detección de conectividad del navegador.
- `src/components/` — Vistas modulares (`AuthGate`, `OverviewView`, `ExpensesView`, `IncomesView`, `GiftsView`, `LoansView`, `SettingsView`, `QuickAddSheet`, `PWAInstallButton`, `ErrorBoundary`).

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
