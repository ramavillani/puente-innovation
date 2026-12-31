# Sistema de Gestión Integral de Transporte — Turismo El Puente

Aplicación interna para centralizar la operación de Turismo El Puente. La Fase 1 (acceso, autenticación y despliegue) está publicada. La etapa de clientes ya cuenta con API y pantalla para alta, edición, búsqueda y activación.

## Arquitectura

- `backend/`: Java 21, Spring Boot 4, API REST, JPA, PostgreSQL, Flyway, Spring Security y JWT.
- `frontend/`: React, TypeScript, Vite y Tailwind CSS 4. Un servidor Node entrega los recursos y deriva `/api` al backend.
- `pom.xml`: Maven configura Java 21 y las carpetas de fuentes del backend.
- `.railway/railway.ts`: servicios `backend` y `frontend`, conectados a GitHub `main`.
- Neon es la base PostgreSQL persistente. Las migraciones agregan usuarios, roles, auditoría y clientes.

## Módulo de clientes

Los roles `ADMIN` y `OPERADOR` pueden consultar y administrar clientes persona o empresa. El tipo de cliente y el nombre (nombre y apellido o razón social) son obligatorios. La persona de contacto solo se solicita para empresas y es opcional. Email, teléfono, CUIT/CUIL y notas también son opcionales; el identificador tributario es único cuando se informa. Los registros se pueden activar o desactivar; no se eliminan para preservar el historial.

- `GET /api/clients?search=texto`: lista y búsqueda por nombre, contacto, email, teléfono o CUIT.
- `POST /api/clients`: crea un cliente.
- `PUT /api/clients/{id}`: edita sus datos.
- `PATCH /api/clients/{id}/status`: cambia `{ "active": true|false }`.

La interfaz está en la sección **Clientes** del menú superior. No incluye registros ficticios.

## Módulo de flota y conductores

Las secciones **Flota → Vehículos** y **Flota → Conductores** permiten a ADMIN y OPERADOR administrar registros reales. Conductores tiene vistas de tarjetas con foto y tabla; las fotos se optimizan en el navegador y se guardan con el registro. No se cargan unidades ni personas de ejemplo.

- Vehículos: galería por tipo (Bus 46, Bus 37, Minibus, Sprinter y Hiace) con capacidades de referencia y conteos tomados de la base. Cada tarjeta abre el detalle de las unidades reales. La ficha registra patente única, tipo, marca, modelo, año, capacidad, estado, documentación, vencimiento y mantenimiento.
- Conductores: nombre, DNI único, contacto, licencia, categoría, vencimiento, estado y observaciones.
- Los estados de vehículo son disponible, asignado, en servicio, en mantenimiento y fuera de servicio. Los conductores pueden activarse o desactivarse.
- Los vencimientos de documentación y licencias aparecen señalados en la lista. Cada creación, edición o cambio de estado queda asociado al usuario que lo realizó en `audit_logs`; además, cada registro conserva el usuario y fecha de su última actualización.
- `GET /api/vehicles?search=texto`, `POST /api/vehicles`, `PUT /api/vehicles/{id}`, `PATCH /api/vehicles/{id}/status`.
- `GET /api/drivers?search=texto`, `POST /api/drivers`, `PUT /api/drivers/{id}`, `PATCH /api/drivers/{id}/status`.

## Servicios

La sección **Servicios** muestra por defecto el calendario mensual, con alternativas de semana y día, o una lista cronológica del mismo período. La vista semanal distribuye los viajes en columnas por día y franjas horarias. Permite navegar fechas, filtrar por estado y buscar por cliente, tipo o recorrido. ADMIN y OPERADOR pueden crear, editar y cambiar el estado de los servicios; cada cambio queda auditado. Los servicios nuevos parten pendientes de asignación.

- `GET /api/services?from=2026-05-01&to=2026-05-31&search=texto&status=PROGRAMADO` — `search` y `status` son opcionales.
- `POST /api/services` — crea un servicio asociado a un cliente y opcionalmente un vehículo y conductor.
- Una cotización aceptada se vincula desde ambos registros al convertirse; el servicio conserva el número de cotización de origen.
- `PUT /api/services/{id}` — edita los datos y asignaciones del servicio.
- `PATCH /api/services/{id}/status` — cambia el estado.

La API valida que la finalización estimada sea posterior al inicio y que el cliente exista. Para iniciar un viaje se requieren vehículo y conductor. La asignación valida capacidad, estado del vehículo, estado y vigencia de licencia del conductor, y evita superponer servicios activos para cualquiera de los dos recursos.

Al pasar un servicio a **En curso**, se registra su inicio real; al finalizarlo se registra el fin real. Ambos horarios se pueden corregir desde la edición del servicio. Para una liquidación solo cuentan servicios finalizados con los dos horarios reales.

## Liquidaciones de conductores

La sección **Liquidaciones** está disponible para ADMIN y muestra períodos por mes calendario. Se puede guardar una tarifa por hora y un monto fijo mensual por conductor, con vigencia desde un mes determinado. Las tarifas anteriores se conservan.

- El borrador se calcula como `monto fijo mensual + horas reales × tarifa por hora`.
- Se incluyen servicios finalizados asignados al conductor; si un servicio cruza el límite de mes, se prorratean los segundos que caen dentro del mes elegido.
- La liquidación se crea como borrador, se puede recalcular mientras siga en borrador, y luego pasa por **Aprobada** y **Pagada**. Los importes quedan guardados como snapshot para no cambiar una liquidación ya aprobada.
- `GET /api/settlements?month=AAAA-MM`, `PUT /api/settlements/rates/{driverId}`, `POST /api/settlements/{driverId}/calculate?month=AAAA-MM`, `PATCH /api/settlements/{id}/status`.
- La primera versión no contempla horas extra, viáticos, anticipos, ausencias ni otros ajustes; esas reglas deben acordarse antes de agregarlas.

## Cotizaciones

ADMIN y OPERADOR pueden registrar solicitudes que ingresan por llamada, WhatsApp, email, formulario web o carga manual. Cada cotización se asocia a un cliente y conserva recorrido, fechas, pasajeros, equipaje, unidad solicitada, importe, moneda, condiciones comerciales, vigencia y observaciones internas. El importe se carga manualmente; no se aplica una tarifa calculada.

- Estados: nueva, en análisis, presupuestada, enviada, aceptada, rechazada y vencida. Las cotizaciones abiertas con vigencia pasada se marcan vencidas.
- `GET /api/quotes?search=texto&status=ENVIADA`, `POST /api/quotes`, `PUT /api/quotes/{id}`.
- `POST /api/quotes/{id}/convert` convierte una cotización aceptada en un servicio pendiente de asignación y guarda el vínculo entre ambos registros.
- Las altas, ediciones, vencimientos y conversiones quedan registradas en `audit_logs`.

## Configuración local

Requisitos: Java 21, Maven 3.9+, Node.js 20.19+ o 22.12+ y PostgreSQL 16+.

1. Crear una base PostgreSQL y configurar `DATABASE_URL`, `DATABASE_USERNAME` y `DATABASE_PASSWORD`.
2. Configurar `JWT_SECRET` con al menos 32 bytes aleatorios. Para crear el administrador inicial, configurar `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` (mínimo 12 caracteres) y opcionalmente `BOOTSTRAP_ADMIN_NAME`.
3. Desde la raíz ejecutar `mvn spring-boot:run`.
4. En otra terminal ejecutar `cd frontend && npm ci && npm run dev`.
5. API de salud: `http://localhost:8080/api/health`; OpenAPI: `/swagger-ui/index.html`; frontend: puerto que indique Vite (por defecto 5173).

`POST /api/auth/login` recibe `{ "email": "...", "password": "..." }` y devuelve un token Bearer. `GET /api/auth/me` devuelve la identidad autenticada. La administración de usuarios requiere el rol `ADMIN`. Las contraseñas se guardan con BCrypt.

## Railway

- Frontend: https://frontend-production-7b9c23af.up.railway.app
- Backend health: https://backend-production-e84f580d.up.railway.app/api/health
- Ambos servicios despliegan desde `main`. Las variables de Neon y JWT se administran en Railway, fuera del repositorio.

### Envío de cotizaciones por email

El guardado de una cotización no envía correos. El operador debe usar el botón **Enviar** de la fila; entonces se prepara el PDF actual, se envía al email del cliente y el estado pasa a **Enviada**. Para habilitarlo, configurar en las variables del backend:

- `MAIL_HOST`: host SMTP del proveedor de prueba o de la empresa.
- `MAIL_PORT`: `587` con STARTTLS o `465` con SSL/TLS implícito, según el proveedor.
- `MAIL_USERNAME` y `MAIL_PASSWORD`: credenciales SMTP (guardar en Railway, nunca en el repositorio).
- `MAIL_FROM`: dirección autorizada para enviar. Para Gmail API, usar la cuenta autorizada, por ejemplo `ramirovilani96@gmail.com`.
- `MAIL_SMTP_AUTH=true`. Para cPanel con puerto `465`, usar `MAIL_SMTP_SSL=true` y `MAIL_SMTP_STARTTLS=false`. Para puerto `587`, usar `MAIL_SMTP_SSL=false` y `MAIL_SMTP_STARTTLS=true`.
- En Railway Trial, usar Gmail API por HTTPS: configurar `GMAIL_OAUTH_CLIENT_ID`, `GMAIL_OAUTH_CLIENT_SECRET`, `GMAIL_OAUTH_REFRESH_TOKEN` y `MAIL_FROM` con la cuenta de Gmail autorizada. Si están presentes las tres credenciales OAuth, se usa Gmail API en lugar de SMTP. La cuenta OAuth debe tener habilitada Gmail API y autorizar el alcance `https://www.googleapis.com/auth/gmail.send`.

Si el SMTP no está configurado o el cliente no tiene email, no se manda nada y la pantalla informa el motivo. Después se puede volver a usar **Enviar** desde el listado.

## Roadmap

1. Base técnica, modelo inicial, autenticación y roles — completado.
2. Clientes, vehículos y conductores — completado.
3. Servicios con calendario mensual, semanal por horario, diario y lista — implementado.
4. Cotizaciones y conversión a servicio — implementado; importes manuales hasta definir las reglas de tarifa.
5. Asignaciones, validación de capacidad y disponibilidad — implementado.
6. Dashboard conectado, informes iniciales y liquidaciones mensuales de conductores — implementado; novedades e incidencias quedan para una etapa futura.
7. Verificación de flujos, documentación y preparación para operación.
8. Seguimiento GPS en vivo cuando esté disponible el acceso al proveedor — pendiente; ver [To-do GPS](docs/ROADMAP.md).
