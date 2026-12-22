# 08. Versiones, Estrategia Git y Commits Reconstruidos para GitHub

Este documento define la estrategia de versionado del proyecto **Claro**, la convencion de mensajes de commit y el historial completo de commits y etiquetas (`tags`) que corresponden a cada version construida hasta la `1.2.0`, para que puedas cargar el proyecto en GitHub con trazabilidad ordenada.

---

## 1. Esquema de versionado (Semantic Versioning)

Se utiliza `MAJOR.MINOR.PATCH`:

- **MAJOR (`X.0.0`)**: cambios incompatibles en el modelo de datos, reglas de seguridad o arquitectura publica.
- **MINOR (`1.X.0`)**: nuevas funcionalidades compatibles hacia atras (por ejemplo, gastos fijos, prestamos, PWA, documentacion de arquitectura).
- **PATCH (`1.0.X`)**: correcciones puntuales de errores o ajustes de experiencia de usuario (por ejemplo, cierre del modal al hacer clic fuera).

---

## 2. Convencion de commits (Conventional Commits)

Formato:

```text
<tipo>(<alcance>): <descripcion corta en imperativo>
```

Tipos permitidos:
- `feat`: nueva funcionalidad visible para el usuario.
- `fix`: correccion de error o comportamiento inesperado.
- `docs`: cambios exclusivamente en documentacion (`README.md`, `CHANGELOG.md`, `docs/`).
- `refactor`: mejora interna de codigo sin cambiar comportamiento funcional.
- `security`: cambios en `firestore.rules`, `firebase-blueprint.json` o validaciones.
- `chore`: configuracion del proyecto, dependencias, build o herramientas.
- `perf`: optimizacion de carga, bundle o consultas.

Alcances recomendados: `auth`, `summary`, `expenses`, `incomes`, `gifts`, `loans`, `settings`, `pwa`, `firestore`, `ui`, `arch`, `docs`.

---

## 3. Estrategia de ramas en GitHub

- `main`: rama estable con versiones etiquetadas (`v0.1.0`, `v0.2.0`, `v1.0.0`, `v1.0.1`, `v1.1.0`, `v1.2.0`).
- `develop`: integracion continua de cambios antes de liberar una nueva version.
- `feat/<nombre>`: nuevas funcionalidades.
- `fix/<nombre>`: correcciones puntuales.
- `docs/<nombre>`: actualizaciones documentales.
- `refactor/<nombre>`: reestructuracion arquitectonica.

---

## 4. Historial reconstruido de versiones y commits

### Version `v0.1.0` — Base del proyecto
1. `chore(init): initialize react 19 typescript vite and tailwind v4 base`
2. `chore(config): configure metadata html title and base stylesheets`

### Version `v0.2.0` — Planificacion inicial
3. `docs(plan): add initial requirements architecture review and uml diagrams`

### Version `v1.0.0` — Lanzamiento funcional nucleo
4. `chore(deps): install firebase client sdk`
5. `security(firestore): add firebase blueprint schema and initial zero-trust rules`
6. `feat(auth): integrate google sign-in and auth readiness gate`
7. `feat(core): add domain types validation utilities and firestore service layer`
8. `feat(ui): add error boundary theme toggle and responsive navigation shell`
9. `feat(expenses): add daily weekday and weekend expense tracking`
10. `feat(incomes): add monthly and fortnightly income tracking with quick repeat`
11. `feat(gifts): add received and given gifts ledger with optional cashflow impact`
12. `feat(summary): add monthly balance kpis weekly bars and fortnight breakdown`
13. `feat(settings): add currency budgets and csv export`

### Version `v1.0.1` — Ajuste de interaccion en modal
14. `fix(ui): close quick add modal when clicking outside backdrop safely`

### Version `v1.1.0` — Funcionalidades avanzadas, PWA y documentacion
15. `chore(pwa): install vite-plugin-pwa and generate manifest png and svg icons`
16. `feat(pwa): configure service worker caching install prompt and offline banner`
17. `security(firestore): add rules for custom categories recurring expenses reminders and loans`
18. `feat(expenses): add recurring monthly expenses with one-click mark as paid`
19. `feat(expenses): add custom categories sorting and load-more pagination`
20. `feat(summary): add fortnight progress bars daily allowance category breakdown and monthly delta`
21. `feat(gifts): add upcoming gift reminders with one-click conversion to gift`
22. `feat(loans): add quick loans tracker for owed and owing balances`
23. `feat(settings): add json backup export import privacy mask and full data reset`
24. `fix(pwa): increase workbox maximumFileSizeToCacheInBytes for unminified builds`
25. `docs(project): add jsdoc comments and docs folder with phva uml user stories scrum and manuals`

### Version `v1.2.0` — Analisis arquitectonico y paquete GitHub
26. `docs(arch): add architecture diagnosis alternatives comparison and restructuring plan`
27. `docs(github): add text-only readme changelog and reconstructed commit history`

---

## 5. Comandos para subir el repositorio y etiquetar versiones en GitHub

Si subes el estado actual del proyecto como un repositorio nuevo en GitHub:

```bash
# 1. Inicializar Git en la carpeta del proyecto
git init
git branch -M main

# 2. Agregar todos los archivos y verificar que no existan secretos
git status
git add .

# 3. Crear el commit inicial alineado con la version actual
git commit -m "chore(release): publish claro v1.2.0 with full features pwa and docs"

# 4. Etiquetar la version actual
git tag -a v1.2.0 -m "Release v1.2.0 - arquitectura propuesta y documentacion github"

# 5. Conectar con tu repositorio remoto en GitHub y subir codigo y etiquetas
git remote add origin https://github.com/<USUARIO>/<REPOSITORIO>.git
git push -u origin main
git push origin --tags
```

### Nota para cargar el historial paso a paso
En Git, cada etiqueta (`git tag`) apunta a un commit existente. Como el codigo actual ya contiene la version `1.2.0`, si deseas que GitHub muestre todas las versiones anteriores (`v0.1.0` a `v1.2.0`) en la seccion **Releases / Tags** con commits separados, debes crear esos commits en orden cronologico conforme avanzas las ramas o partir de una copia limpia por cada hito. Para futuros cambios, basta con aplicar un commit por tarea y etiquetar cada cierre de Sprint:

```bash
git add <archivos>
git commit -m "feat(expenses): add feature description"
git tag -a v1.3.0 -m "Release v1.3.0 - reestructuracion feature-sliced"
git push origin main --tags
```

---

## 6. Siguiente version planificada (`v1.3.0` — Reestructuracion arquitectonica)

Commits previstos al ejecutar la migracion a **Feature-Sliced Design simplificado** descrita en [07-arquitectura-y-propuestas.md](./07-arquitectura-y-propuestas.md):

1. `refactor(shared): move common ui hooks firebase and pure libs into src/shared`
2. `refactor(loans): extract loans feature module with api hook and view`
3. `refactor(gifts): extract gifts and reminders feature module`
4. `refactor(incomes): extract incomes feature module`
5. `refactor(expenses): extract expenses and recurring expenses feature module`
6. `refactor(summary): extract overview analytics feature module`
7. `refactor(settings): extract settings backup and categories feature module`
8. `refactor(app): slim app shell with providers and lazy loaded views`
9. `docs(arch): update technical manual to reflect final feature-sliced tree`
