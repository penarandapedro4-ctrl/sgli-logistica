# Historias de usuario del prototipo SGLI

Todas las historias se prueban con **datos simulados**: 50 vehículos (placas TLN101 a TLN150), conductores, clientes, envíos y posiciones GPS generados con una semilla fija (`src/infraestructura/datos-simulados.ts`). Ningún dato corresponde a personas o vehículos reales.

| HU | Como… | Quiero… | Para… | Módulo de la formulación |
|----|-------|---------|-------|--------------------------|
| HU1 | usuario del sistema | ingresar con mi correo y contraseña | ver solo las funciones de mi rol | Seguridad / acceso |
| HU2 | administrador | ver los indicadores de la flota | conocer el estado de la operación en un vistazo | Gestión de Flota |
| HU3 | administrador | filtrar vehículos por estado, zona, placa o conductor | encontrar rápido un vehículo | Gestión de Flota |
| HU4 | administrador | ver la flota en un mapa que se actualiza y recibir alertas de vehículos sin señal | rastrear los vehículos en tiempo real | Monitoreo GPS |
| HU5 | administrador | registrar envíos y asignarlos al vehículo sugerido | despachar más rápido | Gestión de Flota / despachos |
| HU6 | conductor | iniciar mi recorrido, reportar mi ubicación y confirmar la entrega, aunque pierda la señal | no perder información en zonas sin cobertura | App del conductor (caché sin conexión) |
| HU7 | cliente | consultar mis envíos por número de guía | saber dónde va mi pedido sin llamar a soporte | Portal de Clientes |

## Criterios de aceptación

**HU1 · Autenticación por roles**
1. Con `admin@logistica.com / Admin2026*` entra al Panel de flota; con `conductor1@logistica.com / Driver2026*` a Mi ruta; con `cliente@logistica.com / Cliente2026*` a Mis envíos.
2. Con datos erróneos muestra "Correo o contraseña incorrectos." y no revela cuál de los dos falló.
3. Después de 5 intentos fallidos la cuenta queda bloqueada en esa sesión.
4. Sin sesión, cualquier ruta lleva al ingreso; con sesión, una ruta sin permiso lleva a la pantalla de inicio del rol.
5. Las contraseñas no se guardan en texto plano: se comparan resúmenes SHA-256.

**HU2 · Indicadores**
1. Muestra total, en ruta, disponibles, sin señal, mantenimiento y porcentaje de ocupación.
2. Con los datos iniciales: 50 / 12 / 30 / 2 / 6 / 32 %.
3. Los valores se recalculan en cada ciclo de 2 segundos.

**HU3 · Filtros**
1. Los filtros de estado, zona y texto se combinan.
2. El texto busca por placa o por nombre del conductor, sin distinguir mayúsculas.
3. Se muestra "N de 50 vehículos" y un mensaje cuando ningún vehículo cumple el filtro.

**HU4 · Rastreo GPS simulado**
1. Cada 2 segundos los vehículos en tránsito avanzan hacia la zona de destino.
2. Un vehículo sin reportes por más de 2 minutos pasa a "Sin señal" y aparece en la alerta.
3. Al hacer clic en una fila se resalta el vehículo en el mapa.

**HU5 · Despachos**
1. El envío recibe una guía consecutiva con formato SG-00000.
2. El sistema sugiere el vehículo disponible, con señal y capacidad suficiente, más cercano a la bodega.
3. Si ningún vehículo puede cargar el peso, lo informa.
4. Un envío solo se cancela antes de salir y con motivo; al cancelarlo el vehículo queda disponible.

**HU6 · Conductor y modo sin conexión**
1. "Iniciar recorrido" solo está activo con un envío asignado; "Confirmar entrega" solo en tránsito.
2. Sin señal, los reportes se guardan en el teléfono (máximo 500) y se informa cuántos hay pendientes.
3. Al recuperar la señal se envían en orden cronológico y la cola queda vacía.
4. Al confirmar la entrega el vehículo vuelve a estar disponible.

**HU7 · Portal del cliente**
1. El cliente ve solo los envíos de su empresa.
2. La consulta por guía muestra el estado y la línea de tiempo con fecha y hora.
3. Una guía de otra empresa responde "La guía consultada no pertenece a su cuenta."; una inexistente, "No existe un envío con la guía…".
