# Gestión de Transporte — Turismo El Puente

Base de la aplicación interna para centralizar la operación. La interfaz implementa el acceso inicial y muestra el rol autenticado. Los módulos operativos todavía no están implementados y no se muestran métricas ni viajes ficticios. La identidad visual usa azul profundo y rojo.

## Arquitectura

- `backend/`: Java 21, Spring Boot 4, API REST, persistencia JPA, PostgreSQL, migraciones Flyway, validación, Spring Security, JWT y OpenAPI.
- `frontend/`: React + TypeScript + Vite + Tailwind CSS 4. Vite deriva `/api` al backend durante desarrollo.
- PostgreSQL es el almacén persistente. Las migraciones iniciales agregan usuarios, roles y una tabla base de auditoría; las siguientes etapas incorporarán clientes, flota, conductores, cotizaciones, servicios y novedades.

Relaciones objetivo: usuario ↔ roles; cliente → cotizaciones y servicios; cotización → servicio opcional; servicio → paradas, vehículo, conductor y novedades; vehículo → tipo, documentos y mantenimientos; cambios → auditoría. Se aplicarán restricciones e índices y las validaciones de solapamiento/capacidad estarán en servicios de negocio.

## Requisitos y puesta en marcha local

Java 21, Maven 3.9+, Node.js 20.19+ o 22.12+ y PostgreSQL 16+.

1. Crear la base `puente` y configurar `DATABASE_URL`, `DATABASE_USERNAME` y `DATABASE_PASSWORD`.
2. Configurar `JWT_SECRET` con al menos 32 bytes aleatorios. Para crear el administrador inicial, configurar `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` (mínimo 12 caracteres) y opcionalmente `BOOTSTRAP_ADMIN_NAME`. El bootstrap crea la cuenta solo si ese email todavía no existe; las variables de bootstrap se pueden quitar luego.
3. Desde la raíz ejecutar `mvn spring-boot:run`.
4. En otra terminal, ejecutar `cd frontend && npm ci && npm run dev`.
5. API de salud: `http://localhost:8080/api/health`; OpenAPI: `/swagger-ui/index.html`; frontend: puerto que indique Vite (por defecto 5173).

`POST /api/auth/login` recibe `{ "email": "...", "password": "..." }` y devuelve un access token Bearer con vencimiento. `GET /api/auth/me` devuelve la identidad autenticada. `GET /api/users` y `POST /api/users` requieren rol ADMIN; la creación acepta nombre, email, contraseña y roles. `PATCH /api/users/{id}/status` habilita o deshabilita una cuenta. Las contraseñas se guardan con BCrypt. No se crea ningún usuario ni credencial predeterminada.

La interfaz conserva el token en `sessionStorage`, lo elimina al cerrar sesión y vuelve a validar `/api/auth/me` al recargar la pestaña. El secret JWT y las contraseñas de base de datos deben mantenerse fuera del repositorio. Configurar una clave segura distinta antes de cualquier despliegue.

La compilación del frontend se verificó con `npm ci && npm run build`. El backend compiló las 17 clases con Java 21. En esta instancia Maven necesita el proxy del entorno y el JDK expone `jdk.compiler` sin el binario `javac`; por eso se compiló con un wrapper temporal, el proxy en `/tmp/puente-maven-settings.xml` y `source/target=21`. El `pom.xml` apunta explícitamente a las carpetas `backend/src/main/...`. El arranque funcional sigue pendiente de que esta instancia reciba las variables de Neon y JWT y pueda conectarse a la base.

## Etapas

1. Base técnica, modelo y autenticación/roles (en implementación).
2. Clientes, flota y conductores.
3. Cotizaciones y servicios.
4. Calendario y asignación con validación de disponibilidad.
5. Novedades, panel conectado a datos e informes.
6. Pruebas, documentación y preparación para despliegue.
