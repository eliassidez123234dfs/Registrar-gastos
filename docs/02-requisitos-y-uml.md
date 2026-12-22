# 02. Requisitos y Diagramas UML

Este documento consolida la especificación actualizada de **Claro** tras incorporar las mejoras propuestas al diseño inicial.

## 1. Requisitos Funcionales (RF)

| Código | Requisito | Estado | Descripción y criterio de aceptación |
| :--- | :--- | :---: | :--- |
| **RF-01** | Autenticación privada con Google | Implementado | Permite iniciar/cerrar sesión mediante Google Sign-In (`signInWithPopup`). Cada usuario accede solo a sus propios documentos. |
| **RF-02** | Gastos diarios y entre semana | Implementado | CRUD de gastos con monto, categoría, método de pago, fecha y nota. Clasifica automáticamente **entre semana (L–V)** y **fin de semana (S–D)**. |
| **RF-03** | Ingresos mensuales y quincenales ("la 15") | Implementado | CRUD de ingresos `quincenal` (1ª: días 1–15 / 2ª: 16–fin), `mensual` y `extra`, con botón para repetir el último ingreso recurrente. |
| **RF-04** | Regalos recibidos y dados | Implementado | CRUD de regalos diferenciando dirección (`recibido` / `dado`), persona, ocasión, modalidad (`dinero` / `objeto`), valor estimado e inclusión opcional en el balance. |
| **RF-05** | Panel resumen y cortes | Implementado | Muestra balance mensual, ingresos, gastos, regalos, barras semanales L–D y desglose de 1ª/2ª quincena. |
| **RF-06** | Visualización temporal | Implementado | Selector mensual `< Mes >`, selector horizontal diario semanal en gastos y comparativa gráfica L–V vs S–D. |
| **RF-07** | Categorías personalizadas y metas | Implementado | Divisa configurable, meta semanal y meta quincenal (con barras de progreso visibles en Resumen) y hasta 12 categorías personalizadas. |
| **RF-08** | Búsqueda, filtros y ordenamiento | Implementado | Búsqueda por texto, filtros por periodo/categoría/tipo y ordenamiento por *Más reciente*, *Más antiguo*, *Mayor monto* o *Menor monto*. |
| **RF-09** | Exportación CSV | Implementado | Descarga de archivo CSV con BOM UTF-8 compatible con Excel y Google Sheets. |
| **RF-10** | Hoja de registro rápido móvil | Implementado | Modal/bottom sheet accesible desde cualquier vista con pestañas *Gasto*, *Ingreso* y *Regalo*, cierre por **X**, **Cancelar**, **Esc** o **clic fuera**. |
| **RF-11** | Gastos fijos y recurrentes | Implementado | Registro de pagos mensuales con día de pago (1–31) y botón *Marcar pagado* que crea el gasto del mes y actualiza el estado. |
| **RF-12** | Presupuesto diario disponible | Implementado | Calcula automáticamente cuánto puedes gastar hoy dividiendo el saldo restante de tu meta semanal o quincenal entre los días que faltan. |
| **RF-13** | Desglose por categoría y comparativa mensual | Implementado | Muestra barras de participación porcentual por categoría y la variación (`±%`) del gasto mensual frente al mes anterior. |
| **RF-14** | Recordatorios y wishlist de regalos | Implementado | Registra próximos cumpleaños/aniversarios con persona, fecha, idea y presupuesto planeado, permitiendo convertirlos en regalo dado con un toque. |
| **RF-15** | Préstamos rápidos (me deben / debo) | Implementado | Control de dinero pendiente o pagado entre personas con cálculo de saldo neto. |
| **RF-16** | Respaldo e importación JSON | Implementado | Exporta un respaldo completo JSON de todas las colecciones y permite restaurarlo con validación previa. |

---

## 2. Requisitos No Funcionales (RNF)

| Código | Atributo | Especificación |
| :--- | :--- | :--- |
| **RNF-01** | Adaptabilidad móvil | Funcional desde **360px** hasta **1440px+**, sin desbordamiento horizontal. Barra inferior en móvil y barra lateral fija en escritorio. |
| **RNF-02** | Ergonomía táctil | Área mínima **44×44 px** en controles interactivos. Elementos fijos móviles ≤ **15%** de la altura del viewport (112px). |
| **RNF-03** | Rendimiento UI | Transiciones ≤ **200 ms** usando `transform`/`opacity` y respeto por `prefers-reduced-motion`. |
| **RNF-04** | Accesibilidad WCAG AA | Contraste ≥ **4.5:1**, foco visible, etiquetas `aria-label`, y estados expresados con texto/signo además de color. |
| **RNF-05** | Precisión numérica | Importes con redondeo seguro a 2 decimales y alineación `tabular-nums`. |
| **RNF-06** | Seguridad Zero-Trust | `firestore.rules` exige usuario autenticado con correo verificado, `request.auth.uid == userId`, validación de tipos/longitudes y timestamps del servidor. |
| **RNF-07** | Estados completos de UI | Todas las vistas cubren estados de carga, vacío, poblado y error con recuperación. |
| **RNF-08** | Eficiencia de cuota | Consultas acotadas con `limit(...)` y escrituras únicamente al confirmar formularios. |
| **RNF-09** | Instalable y offline (PWA) | Web App Manifest completo, íconos PNG/SVG (incluido *maskable*), Service Worker Workbox, botón de instalación integrado y aviso sin conexión. |
| **RNF-10** | Paginación bajo demanda | Botón *Cargar más registros* cuando el historial alcanza el límite inicial (`200`). |
| **RNF-11** | Privacidad rápida | Botón de ojo para enmascarar montos (`••••`) persistido en `localStorage`. |
| **RNF-12** | Reinicio / borrado total | Confirmación en dos pasos dentro de *Ajustes* para eliminar todos los registros del usuario. |

---

## 3. Requisitos de Información (RI)

| Código | Entidad / Colección | Campos principales |
| :--- | :--- | :--- |
| **RI-01** | `UserSettings` (`/users/{uid}`) | `userId`, `displayName`, `currency`, `weeklyBudget`, `fortnightlyTarget`, `customCategories[]`, `createdAt`, `updatedAt`. |
| **RI-02** | `Expense` (`/users/{uid}/expenses/{id}`) | `userId`, `title`, `amount`, `category`, `paymentMethod`, `date`, `isWeekday`, `notes`, `createdAt`, `updatedAt`. |
| **RI-03** | `Income` (`/users/{uid}/incomes/{id}`) | `userId`, `source`, `amount`, `frequency`, `fortnightSlot` (`0\|1\|2`), `date`, `notes`, `createdAt`, `updatedAt`. |
| **RI-04** | `Gift` (`/users/{uid}/gifts/{id}`) | `userId`, `direction`, `person`, `occasion`, `kind`, `title`, `estimatedValue`, `includeInCashflow`, `date`, `notes`, `createdAt`, `updatedAt`. |
| **RI-05** | `RecurringExpense` (`/users/{uid}/recurringExpenses/{id}`) | `userId`, `title`, `amount`, `category`, `paymentMethod`, `dueDay` (1–31), `lastPaidMonth`, `notes`, `createdAt`, `updatedAt`. |
| **RI-06** | `GiftReminder` (`/users/{uid}/giftReminders/{id}`) | `userId`, `person`, `occasion`, `eventDate`, `idea`, `plannedBudget`, `notes`, `createdAt`, `updatedAt`. |
| **RI-07** | `Loan` (`/users/{uid}/loans/{id}`) | `userId`, `direction` (`me_deben\|debo`), `person`, `amount`, `date`, `status` (`pendiente\|pagado`), `notes`, `createdAt`, `updatedAt`. |
| **RI-08** | Resumen derivado (en memoria) | Balance mensual, disponible hoy, gasto L–V vs S–D, gasto/ingreso por quincena, desglose por categoría, `%` vs mes anterior y neto de préstamos. |

---

## 4. Diagramas UML

### 4.1 Diagrama de Casos de Uso

```text
                                 ┌─────────────────────────────────────────────┐
                                 │              Sistema PWA: Claro             │
                                 │                                             │
                                 │   ( Iniciar / Cerrar sesión con Google )    │
                                 │   ( Registrar gasto diario / entre semana ) │
                                 │   ( Gestionar gastos fijos y marcar pagos ) │
  ┌───────────┐                  │   ( Registrar ingreso mensual / la 15 )     │
  │           │─────────────────►│   ( Registrar regalo dado / recibido )      │
  │  Usuario  │                  │   ( Gestionar recordatorios de regalos )    │
  │ Personal  │                  │   ( Registrar préstamos me deben / debo )   │
  │           │                  │   ( Ver resumen, metas y disponible hoy )   │
  │           │                  │   ( Ocultar montos / Tema claro-oscuro )    │
  │           │                  │   ( Exportar CSV / Respaldo e importar JSON)│
  └───────────┘                  │   ( Instalar app PWA en móvil/escritorio )  │
                                 └──────────────────────┬──────────────────────┘
                                                        │
                                                        ▼
                                            ┌───────────────────────┐
                                            │ Firebase Auth /       │
                                            │ Cloud Firestore       │
                                            └───────────────────────┘
```

### 4.2 Diagrama de Clases / Modelo de Dominio

```text
┌──────────────────────────────┐
│        UserSettings          │
├──────────────────────────────┤
│ - userId: string             │
│ - displayName: string        │
│ - currency: CurrencyCode     │
│ - weeklyBudget: number       │
│ - fortnightlyTarget: number  │
│ - customCategories: string[] │
└──────────────┬───────────────┘
               │ 1 posee 0..*
   ┌───────────┼───────────────┬──────────────────┬──────────────────┬──────────────┐
   ▼           ▼               ▼                  ▼                  ▼              ▼
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐ ┌──────────────┐ ┌──────────┐
│ Expense  │ │  Income  │ │   Gift   │ │ RecurringExpense │ │ GiftReminder │ │   Loan   │
├──────────┤ ├──────────┤ ├──────────┤ ├──────────────────┤ ├──────────────┤ ├──────────┤
│ title    │ │ source   │ │ direction│ │ title            │ │ person       │ │ direction│
│ amount   │ │ amount   │ │ person   │ │ amount           │ │ occasion     │ │ person   │
│ category │ │ frequency│ │ occasion │ │ category         │ │ eventDate    │ │ amount   │
│ payment  │ │ slot:0|1|2│ │ kind     │ │ dueDay: 1..31    │ │ idea         │ │ date     │
│ date     │ │ date     │ │ title    │ │ lastPaidMonth    │ │ plannedBudget│ │ status   │
│ isWeekday│ │ notes    │ │ estValue │ │ notes            │ │ notes        │ │ notes    │
│ notes    │ └──────────┘ │ inCashflw│ └──────────────────┘ └──────────────┘ └──────────┘
└──────────┘              └──────────┘
```

### 4.3 Diagrama de Arquitectura de Componentes

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                   Capa de Presentación (React 19 + Tailwind)               │
│  App Shell (Sidebar escritorio / Bottom Tab Bar móvil / Banner Offline)    │
│  ├── AuthGate                                                              │
│  ├── OverviewView       (KPIs, disponible hoy, barras L-D, quincenas, cat) │
│  ├── ExpensesView       (Movimientos + Fijos + Orden + Paginación)         │
│  ├── IncomesView        (1ª/2ª quincena + Mensual + Repetir)               │
│  ├── GiftsView          (Registro + Próximos recordatorios)                │
│  ├── LoansView          (Me deben / Debo + Liquidación)                    │
│  ├── SettingsView       (Metas, Categorías, PWA, CSV/JSON, Borrado total)  │
│  └── QuickAddSheet      (Bottom sheet táctil con cierre al clic fuera)     │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     │
┌────────────────────────────────────▼───────────────────────────────────────┐
│              Capa de Hooks, Validación y Analítica Pura                    │
│  usePWAInstall · useOnlineStatus · utils/finance.ts · types/finance.ts     │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     │
┌────────────────────────────────────▼───────────────────────────────────────┐
│          Capa de Persistencia y Seguridad (Firebase SDK + Workbox)         │
│  services/firestoreService.ts · firebase.ts · firestore.rules              │
└────────────────────────────────────────────────────────────────────────────┘
```

### 4.4 Diagrama de Secuencia — Marcar un gasto fijo como pagado

```text
Usuario        ExpensesView            App.tsx             firestoreService        Firestore
  │                  │                    │                       │                    │
  │── pulsa "Marcar  │                    │                       │                    │
  │   pagado" ──────►│── onPayRecurring()─►│                       │                    │
  │                  │                    │── createExpense() ───►│── addDoc(expenses)►│
  │                  │                    │◄── ok ────────────────│◄── docId ──────────│
  │                  │                    │── updateRecurring() ─►│── updateDoc() ────►│
  │                  │                    │◄── ok ────────────────│◄── commit ─────────│
  │                  │                    │── refrescar listas ──►│── getDocs() ──────►│
  │◄── toast "Pagado"│◄── UI actualizada ──│◄── nuevos registros ──│◄── docs ───────────│
```

### 4.5 Diagrama de Estados — Navegación de la aplicación

```text
[ Inicio ]
   ├── Sin sesión ────────► [ AuthGate (Google) ]
   ├── Con sesión (carga) ► [ Skeleton de carga ]
   │                            ├── Error red ──► [ Vista de error + Reintentar ]
   │                            └── Éxito ──────► [ Espacio Principal ]
   │                                                 ├── Resumen
   │                                                 ├── Gastos (Movimientos | Fijos)
   │                                                 ├── Ingresos
   │                                                 ├── Regalos (Registro | Próximos)
   │                                                 ├── Préstamos (Escritorio / Resumen)
   │                                                 ├── Ajustes
   │                                                 └── Hoja rápida (Gasto | Ingreso | Regalo)
```
