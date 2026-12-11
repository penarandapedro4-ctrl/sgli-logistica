# Evaluación del prototipo y refinamientos

La evaluación se hizo de dos formas:

1. **Pruebas unitarias** (Vitest): 33 pruebas sobre dominio, servicios e infraestructura (incluida una de rendimiento: 500 reportes en menos de 200 ms). Cobertura de líneas: 98 %.
2. **Recorrido automatizado de la interfaz** (Playwright, `docs/recorrido_pruebas.py`): recorre las 7 historias con los tres roles, toma las capturas de `docs/capturas/` y revisa que la consola no tenga errores.

## Hallazgos y cambios aplicados

| # | Hallazgo en la evaluación | Refinamiento aplicado | Prueba que lo verifica |
|---|---------------------------|-----------------------|------------------------|
| R1 | Al filtrar por "Zona Industrial" aparecían 30 vehículos que en realidad estaban estacionados en la bodega, porque la bodega queda cerca de esa zona. | Los vehículos a menos de 1,5 km de la bodega se ubican en "Bodega principal", que se agregó al filtro de zonas. | `R1 · los vehículos estacionados se ubican en la bodega…` |
| R2 | Al escribir la guía en minúsculas (sg-77777) el navegador bloqueaba la consulta y no aparecía ningún mensaje; quedaba visible el resultado anterior. | Se quitó la restricción del campo; el servicio normaliza mayúsculas y responde "Formato de guía inválido" o "No existe un envío con la guía…". | `R2 · la guía acepta minúsculas…` |
| R3 | El vehículo del conductor de prueba (TLN101) pasaba a "Sin señal" a los 2 minutos aunque el conductor tenía conexión, porque solo se actualizaba cuando pulsaba "Reportar ubicación". | La app del conductor envía una señal de vida en cada ciclo mientras tenga red; sin red deja de enviarla y la central lo ve "Sin señal", como en la realidad. | `R3 · el vehículo del conductor no se mueve solo…` |
| R4 | En el celular los avisos se acumulaban y tapaban el estado de la red y los botones. | Máximo dos avisos a la vez y se limpian al cambiar de pantalla. | Captura `08-conductor-sin-senal.png` |

## Resultado del recorrido final

| Verificación | Resultado |
|--------------|-----------|
| Ingreso con contraseña errónea | "Correo o contraseña incorrectos." |
| Indicadores iniciales | 50 · 12 en ruta · 30 disponibles · 2 sin señal · 6 mantenimiento · 32 % |
| Alerta de conectividad | TLN113 y TLN127 sin reportar hace más de 2 minutos |
| Filtro "Sin señal" | 2 de 50 vehículos |
| Registro y asignación de envío de 2.500 kg | Guía SG-10026 asignada a un camión |
| Administrador abre `#conductor` | Redirigido a `#panel` |
| Usuario sin sesión abre `#panel` | Redirigido a `#ingreso` |
| Conductor sin señal reporta 2 veces | "Sin conexión · 2 reporte(s) en cola local" |
| Conductor recupera la señal | "Señal recuperada: 2 reporte(s) sincronizados." |
| Cliente consulta guía de otra empresa | "La guía consultada no pertenece a su cuenta." |
| Recarga del navegador | Se conservan la sesión y los envíos registrados |
| Errores en la consola del navegador | Ninguno |
