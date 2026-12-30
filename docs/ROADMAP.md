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
