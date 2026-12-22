# Claro

Aplicacion web progresiva (PWA) adaptable a movil y escritorio para el control personal de gastos diarios y entre semana, gastos fijos mensuales, ingresos mensuales o quincenales ("la 15"), regalos recibidos y dados con recordatorios, y prestamos rapidos.

Version actual: `1.3.0`
Estado: Refactorizacion arquitectonica FSD completada
Lenguaje principal: TypeScript
Licencia: Por definir por el propietario del repositorio

---

## Tabla de contenidos

- [Descripcion general](#descripcion-general)
- [Modulos funcionales](#modulos-funcionales)
- [Arquitectura y stack tecnologico](#arquitectura-y-stack-tecnologico)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Requisitos previos](#requisitos-previos)
- [Instalacion y ejecucion local](#instalacion-y-ejecucion-local)
- [Variables de entorno](#variables-de-entorno)
- [Seguridad y reglas de datos](#seguridad-y-reglas-de-datos)
- [Documentacion separada](#documentacion-separada)
- [Versionado y convencion de commits](#versionado-y-convencion-de-commits)

---

## Descripcion general

Claro centraliza las finanzas cotidianas en una sola interfaz rapida para telefono y escritorio, sin depender de hojas de calculo complejas ni configuraciones pesadas:

- Clasificacion automatica de gastos entre semana (lunes a viernes) y fin de semana (sabado y domingo).
- Separacion de ingresos por corte quincenal (1ra quincena: dias 1 al 15; 2da quincena: dias 16 al fin de mes), mensual y extra.
- Registro afectivo y economico de regalos recibidos y dados, con opcion de incluir o excluir su valor del balance del mes.
- Sincronizacion segura por cuenta de Google en Cloud Firestore y soporte instalable como PWA.

---

## Modulos funcionales

| Modulo | Capacidades principales |
| :--- | :--- |
| Resumen | Balance del mes, disponible diario sugerido, barras semanales L-D, avance de metas quincenales, desglose por categoria, comparativa contra el mes anterior y accesos a prestamos y proximos regalos. |
| Gastos | Registro diario, filtro entre semana y fin de semana, selector horizontal por dia, categorias personalizadas, ordenamiento, paginacion bajo demanda y subvista de gastos fijos mensuales con marcado de pago. |
| Ingresos | Registro quincenal (1ra y 2da quincena), mensual y extra, cortes resumidos, busqueda, ordenamiento y repeticion rapida del ultimo ingreso recurrente. |
| Regalos | Historial de regalos recibidos y dados, persona, ocasion, modalidad (dinero u objeto), inclusion opcional en el balance y subvista de recordatorios con conversion en un clic. |
| Prestamos | Control de dinero pendiente o liquidado bajo las categorias "me deben" y "debo", con saldo neto calculado automaticamente. |
| Ajustes | Divisa (`MXN`, `COP`, `USD`, `EUR`, `ARS`, `CLP`), metas semanal y quincenal, hasta 12 categorias personalizadas, tema claro/oscuro, privacidad rapida (ocultar montos), instalacion PWA, exportacion CSV, respaldo/restauracion JSON y reinicio de datos. |

---

## Arquitectura y stack tecnologico

Arquitectura actual: **Feature-Sliced Design simplificado** (`app`, `pages`, `widgets`, `features`, `entities`, `shared`) con flujo de dependencias unidireccional y cliente directo a Firebase.
El analisis comparativo y el registro de la implementacion se encuentran en [docs/07-arquitectura-y-propuestas.md](./docs/07-arquitectura-y-propuestas.md).

| Capa | Tecnologia |
| :--- | :--- |
| Lenguaje | TypeScript |
| Interfaz | React 19 + Tailwind CSS v4 |
| Empaquetador | Vite 8 |
| PWA / Offline | vite-plugin-pwa (Workbox Service Worker + Web App Manifest) |
| Iconos | Lucide React |
| Autenticacion | Firebase Authentication (Google Sign-In) |
| Base de datos | Cloud Firestore (subcolecciones aisladas por usuario) |

---

## Estructura del repositorio

```text
.
├── docs/
│   ├── README.md
│   ├── 01-ficha-tecnica-phva.md
│   ├── 02-requisitos-y-uml.md
│   ├── 03-historias-de-usuario.md
│   ├── 04-metodologia-scrum.md
│   ├── 05-manual-tecnico.md
│   ├── 06-manual-de-usuario.md
│   ├── 07-arquitectura-y-propuestas.md
│   └── 08-versiones-y-commits.md
├── public/
│   ├── icon.svg
│   ├── apple-touch-icon.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── pwa-maskable-512x512.png
├── src/
│   ├── app/
│   │   ├── model/
│   │   ├── providers/
│   │   └── App.tsx
│   ├── pages/
│   │   ├── expenses/
│   │   ├── gifts/
│   │   ├── incomes/
│   │   ├── loans/
│   │   ├── overview/
│   │   └── settings/
│   ├── widgets/
│   │   ├── app-shell/
│   │   ├── overview-panels/
│   │   └── quick-add-sheet/
│   ├── features/
│   │   ├── analytics/
│   │   ├── auth/
│   │   ├── expenses/
│   │   ├── gift-reminders/
│   │   ├── gifts/
│   │   ├── incomes/
│   │   ├── loans/
│   │   ├── pwa-install/
│   │   ├── recurring-expenses/
│   │   └── settings/
│   ├── entities/
│   │   └── finance/
│   ├── shared/
│   │   ├── api/firebase/
│   │   ├── hooks/
│   │   ├── lib/
│   │   └── ui/
│   ├── index.css
│   └── main.tsx
├── CHANGELOG.md
├── README.md
├── firebase-blueprint.json
├── firestore.rules
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Requisitos previos

- Node.js 20 o superior.
- npm 10 o superior.
- Proyecto Firebase con Authentication (proveedor Google) y Cloud Firestore habilitados.

---

## Instalacion y ejecucion local

```bash
# 1. Clonar el repositorio
git clone <URL_DEL_REPOSITORIO>
cd <NOMBRE_DEL_REPOSITORIO>

# 2. Instalar dependencias
npm install

# 3. Configurar archivo de entorno y configuracion cliente de Firebase
# Verificar .env.example y firebase-applet-config.json

# 4. Iniciar servidor de desarrollo (puerto 3000)
npm run dev

# 5. Validar tipos TypeScript
npm run lint

# 6. Compilar para produccion
npm run build
```

---

## Variables de entorno

Consultar `.env.example` para la lista de variables del entorno de ejecucion. No se deben subir credenciales privadas, llaves de servicio ni secretos al repositorio de GitHub.

---

## Seguridad y reglas de datos

- Todas las colecciones se almacenan bajo `/users/{userId}` y exigen `request.auth != null`, `request.auth.token.email_verified == true` y `request.auth.uid == userId`.
- El esquema intermedio de validacion se documenta en `firebase-blueprint.json` y se aplica en `firestore.rules`.
- La regla raiz aplica denegacion por defecto (`allow read, write: if false`).
- Antes de publicar la aplicacion a un publico amplio, se recomienda auditar y endurecer nuevamente `firestore.rules`.

---

## Documentacion separada

| Documento | Descripcion |
| :--- | :--- |
| [docs/README.md](./docs/README.md) | Indice general de documentacion |
| [docs/01-ficha-tecnica-phva.md](./docs/01-ficha-tecnica-phva.md) | Ficha tecnica y objetivos en ciclo PHVA |
| [docs/02-requisitos-y-uml.md](./docs/02-requisitos-y-uml.md) | Requisitos funcionales, no funcionales, de informacion y UML |
| [docs/03-historias-de-usuario.md](./docs/03-historias-de-usuario.md) | Historias de usuario, MoSCoW y criterios de aceptacion |
| [docs/04-metodologia-scrum.md](./docs/04-metodologia-scrum.md) | Roles, eventos, Sprints, DoR, DoD y riesgos |
| [docs/05-manual-tecnico.md](./docs/05-manual-tecnico.md) | Manual tecnico y operacion |
| [docs/06-manual-de-usuario.md](./docs/06-manual-de-usuario.md) | Manual de usuario paso a paso |
| [docs/07-arquitectura-y-propuestas.md](./docs/07-arquitectura-y-propuestas.md) | Analisis arquitectonico, alternativas y plan de reestructuracion |
| [docs/08-versiones-y-commits.md](./docs/08-versiones-y-commits.md) | Historial reconstruido de versiones, etiquetas y commits para GitHub |

---

## Versionado y convencion de commits

Este proyecto sigue **Semantic Versioning (`MAJOR.MINOR.PATCH`)** y **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `security:`). Consulta el historial de cambios en [CHANGELOG.md](./CHANGELOG.md) y la guia de commits y etiquetas por version en [docs/08-versiones-y-commits.md](./docs/08-versiones-y-commits.md).
