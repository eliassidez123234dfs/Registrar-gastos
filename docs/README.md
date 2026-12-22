# Documentacion del Proyecto — Claro

Indice central de documentacion de **Claro**, una aplicacion web progresiva (PWA) adaptable a movil y escritorio para el control personal de gastos diarios y entre semana, gastos fijos, ingresos mensuales y quincenales ("la 15"), regalos dados/recibidos con recordatorios, y prestamos rapidos.

Version documental: `1.2.0`

## Indice de documentos

| N. | Documento | Contenido principal |
| :---: | :--- | :--- |
| **01** | [Ficha Tecnica y Ciclo PHVA](./01-ficha-tecnica-phva.md) | Datos generales, alcance, stack, KPIs y objetivo estructurado bajo **Planear, Hacer, Verificar, Actuar (PHVA)**. |
| **02** | [Requisitos y Diagramas UML](./02-requisitos-y-uml.md) | Requisitos funcionales (`RF-01`-`RF-16`), no funcionales (`RNF-01`-`RNF-12`), de informacion (`RI-01`-`RI-08`), trazabilidad y diagramas UML. |
| **03** | [Historias de Usuario](./03-historias-de-usuario.md) | Backlog de historias (`HU-01`-`HU-18`) con criterios de aceptacion *Dado / Cuando / Entonces*, prioridad MoSCoW y estimacion. |
| **04** | [Metodologia Scrum](./04-metodologia-scrum.md) | Roles, artefactos, ceremonias, planificacion por Sprints (1 a 4), *Definition of Ready*, *Definition of Done* y riesgos. |
| **05** | [Manual Tecnico](./05-manual-tecnico.md) | Arquitectura actual, estructura de codigo, modelo Cloud Firestore, reglas de seguridad, PWA/Service Worker, instalacion y despliegue. |
| **06** | [Manual de Usuario](./06-manual-de-usuario.md) | Guia practica en lenguaje sencillo para usar cada modulo en celular y computadora, respaldar datos e instalar la app. |
| **07** | [Analisis de Arquitectura y Propuestas](./07-arquitectura-y-propuestas.md) | Diagnostico de la arquitectura actual, comparativa de cuatro arquitecturas, eleccion recomendada (*Feature-Sliced Design*) y plan de reestructuracion. |
| **08** | [Versiones y Commits para GitHub](./08-versiones-y-commits.md) | Esquema SemVer, Conventional Commits, estrategia de ramas, historial reconstruido (`v0.1.0`-`v1.2.0`) y comandos para publicar en GitHub. |

## Documentos en la raiz del repositorio

- [README.md](../README.md) — Presentacion principal del proyecto para GitHub (texto limpio sin iconos).
- [CHANGELOG.md](../CHANGELOG.md) — Registro cronologico de versiones y cambios.

## Convenciones

- Idioma de la documentacion e interfaz: **Espanol**.
- Formato de fechas interno: ISO `YYYY-MM-DD`.
- Cortes quincenales: **1ra quincena** (dias 1-15) y **2da quincena** (dias 16-fin de mes).
- Semana calendario: **Lunes a Domingo** (`entre semana` = lunes a viernes; `fin de semana` = sabado y domingo).
