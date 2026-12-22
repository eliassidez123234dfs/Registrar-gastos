# 03. Historias de Usuario

Backlog funcional de **Claro** redactado bajo el formato *Como / Quiero / Para*, con criterios de aceptación verificables (*Dado / Cuando / Entonces*), prioridad **MoSCoW** y estimación relativa en puntos de historia (escala Fibonacci).

| ID | Título | Prioridad | Puntos | Requisito |
| :--- | :--- | :---: | :---: | :--- |
| **HU-01** | Inicio de sesión seguro con Google | Must | 3 | RF-01 |
| **HU-02** | Registrar gasto diario desde el celular | Must | 5 | RF-02, RF-10 |
| **HU-03** | Filtrar gastos entre semana (L–V) y fin de semana | Must | 3 | RF-02, RF-06 |
| **HU-04** | Cerrar modal rápido tocando fuera | Must | 1 | RF-10 |
| **HU-05** | Registrar ingreso quincenal ("la 15") y mensual | Must | 5 | RF-03 |
| **HU-06** | Repetir último ingreso recurrente con un toque | Should | 2 | RF-03 |
| **HU-07** | Registrar regalos dados y recibidos | Must | 5 | RF-04 |
| **HU-08** | Visualizar balance mensual y barras semanales | Must | 5 | RF-05, RF-06 |
| **HU-09** | Definir metas semanal/quincenal y disponible diario | Should | 3 | RF-07, RF-12 |
| **HU-10** | Crear categorías personalizadas de gasto | Should | 3 | RF-07 |
| **HU-11** | Buscar y ordenar movimientos por fecha o monto | Should | 2 | RF-08 |
| **HU-12** | Gestionar gastos fijos y marcarlos pagados | Should | 5 | RF-11 |
| **HU-13** | Ver desglose por categoría y comparativa mensual | Should | 3 | RF-13 |
| **HU-14** | Guardar recordatorios y convertirlos en regalo dado | Could | 5 | RF-14 |
| **HU-15** | Controlar préstamos rápidos (me deben / debo) | Could | 5 | RF-15 |
| **HU-16** | Exportar CSV y respaldar/restaurar JSON | Should | 3 | RF-09, RF-16 |
| **HU-17** | Instalar Claro como PWA y ver aviso sin conexión | Should | 3 | RNF-09 |
| **HU-18** | Ocultar montos en público y borrar todos los datos | Could | 2 | RNF-11, RNF-12 |

---

## Criterios de aceptación detallados (muestra representativa)

### HU-02 — Registrar gasto diario desde el celular
- **Como** usuario que compra entre semana,
- **Quiero** registrar un gasto rápidamente desde una hoja inferior en mi teléfono,
- **Para** no olvidar en qué se fue el dinero del día.
- **Criterios:**
  - *Dado* que estoy autenticado en cualquier vista, *cuando* pulso **Registrar**, *entonces* se abre la hoja en la pestaña **Gasto**.
  - *Dado* que ingreso un monto `> 0`, concepto y fecha de martes, *cuando* pulso **Guardar**, *entonces* el gasto se guarda en Firestore clasificado automáticamente como `entre semana`.

### HU-04 — Cerrar modal rápido tocando fuera
- **Como** usuario móvil o de escritorio,
- **Quiero** cerrar la ventana de registro al tocar el fondo oscuro fuera del formulario,
- **Para** salir con comodidad sin buscar obligatoriamente el botón **X**.
- **Criterios:**
  - *Dado* que el modal está abierto y no está guardando, *cuando* presiono fuera de la tarjeta del formulario, *entonces* se cierra inmediatamente.
  - *Dado* que selecciono texto dentro de un campo y suelto el cursor fuera, *entonces* el modal **no** se cierra por error.

### HU-05 — Registrar ingreso quincenal ("la 15") y mensual
- **Como** empleado o trabajador independiente,
- **Quiero** clasificar mis entradas como 1ª quincena, 2ª quincena, mensual o extra,
- **Para** saber cuánto dinero entró en cada corte del mes.
- **Criterios:**
  - *Dado* que elijo frecuencia **Quincenal (15)** y fecha `15`, *cuando* guardo, *entonces* se asigna a la **1ª quincena** y se refleja en *Resumen* e *Ingresos*.

### HU-12 — Gestionar gastos fijos y marcarlos pagados
- **Como** usuario con pagos recurrentes (arriendo, internet, luz),
- **Quiero** registrar una plantilla mensual y marcarla como pagada,
- **Para** llevar al día mis obligaciones sin reescribirlas cada mes.
- **Criterios:**
  - *Dado* un gasto fijo pendiente en el mes actual, *cuando* pulso **Marcar pagado**, *entonces* se crea automáticamente el gasto real del día y el fijo cambia a estado `Pagado`.

### HU-14 — Guardar recordatorios y convertirlos en regalo dado
- **Como** usuario organizado con fechas especiales,
- **Quiero** anotar cumpleaños próximos con idea y presupuesto planeado,
- **Para** anticipar el gasto y registrarlo al entregar el obsequio.
- **Criterios:**
  - *Dado* un recordatorio en la pestaña **Próximos**, *cuando* pulso **Ya lo di**, *entonces* se registra como regalo entregado en el historial y se elimina el recordatorio.

### HU-17 — Instalar Claro como PWA y trabajar sin conexión
- **Como** usuario móvil,
- **Quiero** añadir Claro a mi pantalla de inicio y recibir aviso si pierdo internet,
- **Para** abrirla como una aplicación nativa y conocer el estado de red.
- **Criterios:**
  - *Dado* un navegador Chromium compatible, *cuando* pulso **Instalar app**, *entonces* se dispara el diálogo nativo de instalación.
  - *Dado* iOS Safari, *cuando* pulso **Instalar en iPhone**, *entonces* se muestra la guía paso a paso de Safari.
