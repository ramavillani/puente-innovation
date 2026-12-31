# To-do futuro: seguimiento GPS en vivo

**Estado:** pendiente de acceso a la plataforma del proveedor de GPS.

## Objetivo

Agregar una vista **Mapa en vivo** dentro de Operativa para ubicar los vehículos de Turismo El Puente y consultar su estado de señal.

## Pasos cuando esté disponible el acceso

1. Identificar la marca y plataforma de los dispositivos instalados en los vehículos.
2. Confirmar con el proveedor si ofrece API, webhooks, credenciales de integración y frecuencia de actualización.
3. Conectar el backend Java con ese proveedor y asociar cada identificador GPS con la patente correspondiente.
4. Agregar en Operativa un mapa con los vehículos, conductor y servicio asignado, junto con la hora de la última ubicación recibida.
5. Mostrar estados claros para vehículos reportando, con señal atrasada o desconectados.
6. Definir quién puede ver ubicaciones y cuánto tiempo se conserva el historial, si se decide registrar recorridos.
7. Validar la integración con una unidad antes de habilitarla para toda la flota.

## Si el proveedor actual no permite integración

Evaluar dispositivos o una plataforma de flota que exponga ubicaciones por API. El seguimiento desde celulares de conductores queda como alternativa, con las limitaciones de batería, cobertura y permisos de ubicación.

# To-do futuro: ingresos y rentabilidad

**Estado:** previsto para una etapa posterior. La primera versión de Reportes no presenta cotizaciones como dinero cobrado.

## Para habilitar reportes financieros

1. Registrar facturas emitidas y su relación con cotizaciones y servicios.
2. Registrar pagos, fechas, medios de pago, saldos y notas de crédito.
3. Incorporar gastos operativos y costos por unidad o servicio, si se necesita medir rentabilidad.
4. Mostrar ingresos facturados, cobrados y pendientes por período, cliente y servicio.
5. Acordar moneda, impuestos y criterios de contabilización con la empresa.

## Indicadores pendientes para reportes económicos

- Ingresos pendientes de cobro.
- Ingresos cobrados.
- Gastos operativos.
- Costos por vehículo.
- Rentabilidad estimada por servicio.

La primera etapa puede mostrar importes cotizados por mes, cliente y tipo de vehículo usando el precio que ya figura en los servicios. Esos importes deben mantenerse identificados como cotizaciones hasta que existan facturas registradas.

# To-do futuro: métricas avanzadas de flota

- Kilómetros recorridos por servicio y por unidad, con odómetro inicial y final.
- Porcentaje de utilización por unidad, después de definir horas disponibles y guardar horarios reales.
- Costos de mantenimiento asociados a cada vehículo.

La cantidad de servicios, las horas programadas y el vencimiento documental ya se pueden consultar con los datos actuales.

# To-do futuro: registro de incidencias

**Estado:** fuera del alcance actual; implementar en una etapa futura.

## Alcance previsto

- Registrar cada incidencia con fecha, servicio relacionado y, cuando corresponda, vehículo o conductor.
- Clasificarla por tipo y gravedad, agregar descripción y estado de seguimiento.
- Consultar el historial y usar esos registros para los reportes de incidencias.
- Mostrar estados vacíos en Reportes hasta que exista información registrada; no inventar estadísticas.

# To-do futuro: configuración de correo SMTP

**Estado:** pendiente de confirmar proveedor, credenciales y disponibilidad de SMTP saliente en el hosting.

## Para retomar el envío SMTP de cotizaciones

1. Confirmar qué cuenta y proveedor se usarán como remitente (por ejemplo, la casilla de cPanel de Libreag).
2. Obtener desde el proveedor el host, puerto, usuario, contraseña y modo de cifrado (SSL/TLS o STARTTLS).
3. Confirmar que el plan de hosting permita conexiones SMTP salientes desde Railway. En Railway Trial, los puertos SMTP salientes están restringidos; no alcanza con cambiar de puerto o contraseña.
4. Cargar las credenciales como variables privadas en Railway, sin guardarlas en el repositorio ni compartirlas por chat.
5. Probar el envío manual de una cotización con PDF y revisar entrega, remitente, errores y tiempos de respuesta.
6. Documentar la configuración final y retirar las variables del proveedor que ya no se utilice.

Mientras SMTP no esté disponible, la aplicación puede enviar mediante Gmail API por HTTPS cuando estén configuradas las credenciales OAuth de la cuenta remitente.

# To-do futuro: liquidación mensual de conductores

**Estado:** idea pendiente de definir reglas de cálculo. No implementar importes automáticos hasta acordar esas reglas.

## Alcance inicial a planificar

- Consultar una liquidación por conductor y por mes calendario completo (del día 1 al último día del mes).
- Poder definir condiciones económicas distintas por conductor, incluyendo un valor por hora y, si corresponde, un monto fijo mensual.
- Mostrar las horas trabajadas del mes y el cálculo desglosado para que el operador pueda revisar de dónde sale el importe.
- Definir cómo se combinan el monto fijo y las horas, y cómo se tratan horas extra, francos, viáticos, anticipos, ajustes y ausencias antes de programar el cálculo.
- Registrar estados de revisión, aprobación y pago, con fecha y usuario que confirma cada cambio.
- Conservar la tarifa y condiciones que aplicaban en cada período, para que cambios futuros no alteren liquidaciones anteriores.

Para calcular horas trabajadas se deben guardar horarios reales de inicio y fin; los horarios programados de los servicios no alcanzan para una liquidación correcta. Este módulo es de pagos a conductores, separado de las cobranzas a clientes y de los reportes de facturación.
