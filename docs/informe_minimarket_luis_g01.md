# ACTIVIDAD INTEGRADORA – INFORME DEL GRUPO
## API REST DEL SISTEMA DE GESTIÓN DEL MINIMARKET LUIS S.A.C. – GRUPO N.° 01

| DATO | INFORMACIÓN |
| :--- | :--- |
| **Programa de estudios** | Arquitectura de Plataformas y Servicios de Tecnologías de la Información |
| **Semestre académico** | Sexto (2026-II) |
| **Unidad didáctica** | Servicios de TI |
| **Docente** | Ing. Leticia I. Dávalos Valle |
| **Sistema** | Sistema de Gestión del Minimarket Luis S.A.C. |
| **Grupo** | G01 |
| **Fecha de entrega** | 03-12-2026 |

### INTEGRANTES

| N.° | APELLIDOS Y NOMBRES | ROL EN EL GRUPO | RECURSO A SU CARGO |
| :---: | :--- | :--- | :--- |
| 1 | Zapana Zapana, Einsten Javier | Coordinador | Productos (`sti_g01_productos`) + Auth/JWT |
| 2 | Yanapa Chambilla, Angelo | Integrante | Categorías (`sti_g01_categorias`) |
| 3 | Roque Ticona, José Luis | Integrante | Ventas (`sti_g01_ventas`) |

---

## 1. DESCRIPCIÓN DEL SISTEMA

**Problema que resuelve:**
El **Minimarket Luis S.A.C.** llevaba el control de sus categorías de góndola, inventario de productos y emisión de boletas de venta de forma manual, lo que ocasionaba quiebres de stock, errores en precios y pérdida de trazabilidad ante anulaciones. La API REST desarrollada centraliza la gestión operativa sobre MySQL, exponiendo endpoints seguros con búsqueda, paginación, validación estricta y eliminación lógica para garantizar información confiable en tiempo real.

### Usuarios y roles

| ROL | QUIÉN LO USA | QUÉ PUEDE HACER |
| :--- | :--- | :--- |
| **ADMIN** | Administrador general del Minimarket Luis S.A.C. (`admin`) | Acceso total sobre todos los recursos: consultar listados, resúmenes y detalle por ID (`GET`), registrar nuevos registros (`POST`), editar completamente (`PUT`), editar parcialmente (`PATCH`) y realizar eliminación lógica (`DELETE`). |
| **OPERADOR** | Personal de caja y reposición de tienda (`operador`) | Consultar listados paginados, resúmenes y registros por ID (`GET`) y realizar ediciones parciales operativas (`PATCH`: actualizar stock, pasillo o estado de boleta). No tiene permiso para crear (`POST`), reemplazar (`PUT`) ni eliminar (`DELETE`). |

---

## 2. ORGANIZACIÓN DEL TRABAJO

| INTEGRANTE | RECURSO | TABLA |
| :--- | :--- | :--- |
| Zapana Zapana, Einsten Javier | Productos (`/api/v1/productos`) + Auth/JWT (`/api/v1/auth/login`) | `sti_g01_productos`, `sti_g01_usuarios`, `sti_g01_roles` |
| Yanapa Chambilla, Angelo | Categorías (`/api/v1/categorias`) | `sti_g01_categorias` |
| Roque Ticona, José Luis | Ventas (`/api/v1/ventas`) | `sti_g01_ventas` |

**Partes comunes a cargo de todo el equipo:**
Configuración del pool de conexión MySQL (`src/config/db.js`), autenticación con `bcryptjs` y firma JWT (`src/controllers/auth.controller.js`), middlewares de verificación de token, autorización por roles, registro de solicitudes y manejo global de errores (`src/middlewares/`), servidor principal (`src/app.js` y `start.cjs` para compatibilidad cPanel), especificación OpenAPI 3.0.3 (`docs/openapi.yaml` + `/api-docs/`) y página web de pruebas (`public/`).

---

## 3. BASE DE DATOS

- **Nombre de la base:** `sistema_minimarket_luis_g01` (entorno local MySQL / XAMPP).

| TABLA | DESCRIPCIÓN | CAMPO ÚNICO | N.° REGISTROS |
| :--- | :--- | :--- | :---: |
| `sti_g01_roles` | Roles del sistema (`ADMIN`, `OPERADOR`) | `nombre` | 2 |
| `sti_g01_usuarios` | Usuarios con contraseña cifrada en `bcryptjs` (salt 10) | `username`, `email` | 2 |
| `sti_g01_categorias` | Categorías de minimarket, pasillo y tipo de almacenamiento | `codigo` | 10 |
| `sti_g01_productos` | Catálogo de productos reales peruanos, precio, stock y categoría | `codigo_barras` | 10 |
| `sti_g01_ventas` | Boletas de venta con producto, cajero, totales, pago y estado | `numero_boleta` | 10 |

![Captura 3.1: Diagrama de relaciones (phpMyAdmin → Diseñador) con las 5 tablas sti_g01_* y sus llaves foráneas](./capturas/captura_3_1.png)
*Captura 3.1: Diagrama de relaciones (`phpMyAdmin → Diseñador`) de la base `sistema_minimarket_luis_g01` con las 5 tablas `sti_g01_*` y sus llaves foráneas.*

![Captura 3.2: Tabla sti_g01_productos con sus 10 registros simulados en vista Examinar](./capturas/captura_3_2.png)
*Captura 3.2: Tabla `sti_g01_productos` en vista Examinar mostrando los 10 registros reales de minimarket peruano.*

---

## 4. SEGURIDAD: AUTENTICACIÓN Y ROLES

### Matriz de permisos (`ADMIN / OPERADOR`)

| RECURSO | GET `/` | GET `/resumen` | GET `/:id` | POST `/` | PUT `/:id` | PATCH `/:id` | DELETE `/:id` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Productos** (`ADMIN` / `OPERADOR`) | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ | ✓ / ✗ |
| **Categorías** (`ADMIN` / `OPERADOR`) | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ | ✓ / ✗ |
| **Ventas** (`ADMIN` / `OPERADOR`) | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ | ✓ / ✗ |

- **Duración del token:** `8 horas` (`JWT_EXPIRES=8h` en `.env`, con valor de respaldo `2h` definido en `src/controllers/auth.controller.js`).
- **Dónde lo guarda la página:** `sessionStorage` (`minimarket_token` y `minimarket_usuario`), sin tokens escritos en el código fuente y con cierre automático ante cualquier respuesta `401`.

![Captura 4.1a: Inicio de sesión en la página con rol ADMIN](./capturas/captura_4_1_admin.png)
*Captura 4.1 (a): Inicio de sesión en la página de pruebas con rol `ADMIN` (`Luis Alberto Mendoza Quispe (ADMIN)` — `HTTP 200`).*

![Captura 4.1b: Inicio de sesión en la página con rol OPERADOR](./capturas/captura_4_1_operador.png)
*Captura 4.1 (b): Inicio de sesión en la página de pruebas con rol `OPERADOR` (`Carla Sofía Rojas Paredes (OPERADOR)` — `HTTP 200`).*

![Captura 4.2: Solicitud sin token (401 Unauthorized) y con rol OPERADOR no permitido en DELETE (403 Forbidden)](./capturas/captura_4_2.png)
*Captura 4.2: Evidencia de seguridad en `/api-docs/`: solicitud sin token en `GET /api/v1/productos` (`401 Unauthorized`) y solicitud con rol `OPERADOR` en `DELETE /api/v1/productos/1` (`403 Forbidden`).*

---

## 5. RECURSO: PRODUCTOS

- **Responsable:** Zapana Zapana, Einsten Javier
- **Tabla:** `sti_g01_productos`
- **Campos:** `id` (`INT UNSIGNED PK AUTO_INCREMENT`), `codigo_barras` (`VARCHAR(50) UNIQUE NOT NULL`), `nombre` (`VARCHAR(150) NOT NULL`), `marca` (`VARCHAR(100) NOT NULL`), `precio` (`DECIMAL(10,2) NOT NULL`), `stock` (`INT NOT NULL DEFAULT 0`), `categoria_id` (`INT UNSIGNED FK -> sti_g01_categorias.id`), `activo` (`TINYINT(1) NOT NULL DEFAULT 1`), `created_at` (`TIMESTAMP`), `updated_at` (`TIMESTAMP`).

| N.° | MÉTODO Y RUTA | DATOS DE PRUEBA | CÓDIGO OBTENIDO |
| :---: | :--- | :--- | :---: |
| 1 | `GET /api/v1/productos?buscar=Gloria&pagina=1&limite=5` | Query: `buscar=Gloria`, `pagina=1`, `limite=5` | `200` |
| 2 | `GET /api/v1/productos/resumen` | Sin cuerpo (cabecera `Authorization: Bearer <token>`) | `200` |
| 3 | `GET /api/v1/productos/2` | Parámetro de ruta: `id = 2` (Leche Evaporada Entera Lata 390 g) | `200` |
| 4 | `POST /api/v1/productos` | `{"codigo_barras":"7750243009999","nombre":"Azúcar Rubia Bolsa 1 kg","marca":"Cartavio","precio":4.50,"stock":60,"categoria_id":1}` | `201` |
| 5 | `PUT /api/v1/productos/11` | `{"codigo_barras":"7750243009999","nombre":"Azúcar Rubia Doméstica 1 kg","marca":"Cartavio","precio":4.70,"stock":75,"categoria_id":1}` | `200` |
| 6 | `PATCH /api/v1/productos/11` | `{"stock":90}` | `200` |
| 7 | `DELETE /api/v1/productos/11` *(lógico)* | Parámetro de ruta: `id = 11` (`activo = 0`) | `200` |

| ERROR PROVOCADO | SOLICITUD | CÓDIGO Y MENSAJE |
| :--- | :--- | :--- |
| **Validación (400)** | `POST /api/v1/productos` con cuerpo `{}` o `precio: -5` | `400` — `{"error":"Datos inválidos","errores":["El campo 'codigo_barras' es obligatorio y debe ser texto", ...]}` |
| **Registro inexistente (404)** | `GET /api/v1/productos/99999` | `404` — `{"error":"Producto no encontrado"}` |
| **Campo único duplicado (409)** | `POST /api/v1/productos` con `"codigo_barras":"7750243001014"` | `409` — `{"error":"El código de barras ya existe"}` |

![Captura 5.1: GET /api/v1/productos con búsqueda y paginación](./capturas/captura_5_1.png)
*Captura 5.1: `GET /api/v1/productos?buscar=Gloria&pagina=1&limite=5` — `200 OK`.*

![Captura 5.2: GET /api/v1/productos/resumen](./capturas/captura_5_2.png)
*Captura 5.2: `GET /api/v1/productos/resumen` — `200 OK`.*

![Captura 5.3: GET /api/v1/productos/2](./capturas/captura_5_3.png)
*Captura 5.3: `GET /api/v1/productos/2` — `200 OK`.*

![Captura 5.4: POST /api/v1/productos](./capturas/captura_5_4.png)
*Captura 5.4: `POST /api/v1/productos` — `201 Created` (`id = 11`).*

![Captura 5.5: PUT /api/v1/productos/11](./capturas/captura_5_5.png)
*Captura 5.5: `PUT /api/v1/productos/11` — `200 OK`.*

![Captura 5.6: PATCH /api/v1/productos/11](./capturas/captura_5_6.png)
*Captura 5.6: `PATCH /api/v1/productos/11` (`stock = 90`) — `200 OK`.*

![Captura 5.7: DELETE /api/v1/productos/11](./capturas/captura_5_7.png)
*Captura 5.7: `DELETE /api/v1/productos/11` (eliminación lógica) — `200 OK`.*

![Captura 5.8: phpMyAdmin mostrando producto id=11 con activo=0](./capturas/captura_5_8.png)
*Captura 5.8: `phpMyAdmin` en `sti_g01_productos` mostrando el registro `id = 11` eliminado lógicamente con `activo = 0`.*

---

## 6. RECURSO: CATEGORÍAS

- **Responsable:** Yanapa Chambilla, Angelo
- **Tabla:** `sti_g01_categorias`
- **Campos:** `id` (`INT UNSIGNED PK AUTO_INCREMENT`), `codigo` (`VARCHAR(30) UNIQUE NOT NULL`), `nombre` (`VARCHAR(100) NOT NULL`), `descripcion` (`VARCHAR(255) NULL`), `pasillo` (`VARCHAR(50) NOT NULL`), `tipo_almacenamiento` (`VARCHAR(50) NOT NULL`), `activo` (`TINYINT(1) NOT NULL DEFAULT 1`), `created_at` (`TIMESTAMP`), `updated_at` (`TIMESTAMP`).

| N.° | MÉTODO Y RUTA | DATOS DE PRUEBA | CÓDIGO OBTENIDO |
| :---: | :--- | :--- | :---: |
| 1 | `GET /api/v1/categorias?buscar=Refrigerado&pagina=1&limite=5` | Query: `buscar=Refrigerado`, `pagina=1`, `limite=5` | `200` |
| 2 | `GET /api/v1/categorias/resumen` | Sin cuerpo (cabecera `Authorization: Bearer <token>`) | `200` |
| 3 | `GET /api/v1/categorias/1` | Parámetro de ruta: `id = 1` (`CAT-001` Abarrotes) | `200` |
| 4 | `POST /api/v1/categorias` | `{"codigo":"CAT-011","nombre":"Frutas y Verduras","descripcion":"Productos frescos del día","pasillo":"Pasillo 7","tipo_almacenamiento":"Refrigerado"}` | `201` |
| 5 | `PUT /api/v1/categorias/13` | `{"codigo":"CAT-011","nombre":"Frutas y Verduras Selectas","descripcion":"Frutas y hortalizas frescas","pasillo":"Pasillo 7","tipo_almacenamiento":"Refrigerado"}` | `200` |
| 6 | `PATCH /api/v1/categorias/13` | `{"pasillo":"Pasillo 8"}` | `200` |
| 7 | `DELETE /api/v1/categorias/13` *(lógico)* | Parámetro de ruta: `id = 13` (`activo = 0`) | `200` |

| ERROR PROVOCADO | SOLICITUD | CÓDIGO Y MENSAJE |
| :--- | :--- | :--- |
| **Validación (400)** | `POST /api/v1/categorias` con cuerpo `{}` | `400` — `{"error":"Datos inválidos","errores":["El campo 'codigo' es obligatorio y debe ser texto","El campo 'nombre' es obligatorio y debe ser texto","El campo 'pasillo' es obligatorio y debe ser texto","El campo 'tipo_almacenamiento' es obligatorio y debe ser texto"]}` |
| **Registro inexistente (404)** | `GET /api/v1/categorias/99999` | `404` — `{"error":"Categoría no encontrada"}` |
| **Campo único duplicado (409)** | `POST /api/v1/categorias` con `"codigo":"CAT-001"` | `409` — `{"error":"El código de categoría ya existe"}` |

![Captura 6.1: GET /api/v1/categorias con búsqueda y paginación](./capturas/captura_6_1.png)
*Captura 6.1: `GET /api/v1/categorias?buscar=Refrigerado&pagina=1&limite=5` — `200 OK`.*

![Captura 6.2: GET /api/v1/categorias/resumen](./capturas/captura_6_2.png)
*Captura 6.2: `GET /api/v1/categorias/resumen` — `200 OK`.*

![Captura 6.3: GET /api/v1/categorias/1](./capturas/captura_6_3.png)
*Captura 6.3: `GET /api/v1/categorias/1` — `200 OK`.*

![Captura 6.4: POST /api/v1/categorias](./capturas/captura_6_4.png)
*Captura 6.4: `POST /api/v1/categorias` — `201 Created` (`id = 13`).*

![Captura 6.5: PUT /api/v1/categorias/13](./capturas/captura_6_5.png)
*Captura 6.5: `PUT /api/v1/categorias/13` — `200 OK`.*

![Captura 6.6: PATCH /api/v1/categorias/13](./capturas/captura_6_6.png)
*Captura 6.6: `PATCH /api/v1/categorias/13` (`pasillo = "Pasillo 8"`) — `200 OK`.*

![Captura 6.7: DELETE /api/v1/categorias/13](./capturas/captura_6_7.png)
*Captura 6.7: `DELETE /api/v1/categorias/13` (eliminación lógica) — `200 OK`.*

![Captura 6.8: phpMyAdmin mostrando categoría id=13 con activo=0](./capturas/captura_6_8.png)
*Captura 6.8: `phpMyAdmin` en `sti_g01_categorias` mostrando el registro `id = 13` eliminado lógicamente con `activo = 0`.*

---

## 7. RECURSO: VENTAS

- **Responsable:** Roque Ticona, José Luis
- **Tabla:** `sti_g01_ventas`
- **Campos:** `id` (`INT UNSIGNED PK AUTO_INCREMENT`), `numero_boleta` (`VARCHAR(30) UNIQUE NOT NULL`), `producto_id` (`INT UNSIGNED FK -> sti_g01_productos.id`), `usuario_id` (`INT UNSIGNED FK -> sti_g01_usuarios.id`), `cantidad` (`INT NOT NULL`), `precio_unitario` (`DECIMAL(10,2) NOT NULL`), `total` (`DECIMAL(10,2) NOT NULL`), `metodo_pago` (`ENUM('EFECTIVO','YAPE','PLIN','TARJETA') NOT NULL`), `estado` (`ENUM('PAGADA','PENDIENTE','ANULADA') NOT NULL DEFAULT 'PAGADA'`), `activo` (`TINYINT(1) NOT NULL DEFAULT 1`), `created_at` (`TIMESTAMP`), `updated_at` (`TIMESTAMP`).

| N.° | MÉTODO Y RUTA | DATOS DE PRUEBA | CÓDIGO OBTENIDO |
| :---: | :--- | :--- | :---: |
| 1 | `GET /api/v1/ventas?buscar=YAPE&pagina=1&limite=5` | Query: `buscar=YAPE`, `pagina=1`, `limite=5` | `200` |
| 2 | `GET /api/v1/ventas/resumen` | Sin cuerpo (cabecera `Authorization: Bearer <token>`) | `200` |
| 3 | `GET /api/v1/ventas/1` | Parámetro de ruta: `id = 1` (`B001-000001`) | `200` |
| 4 | `POST /api/v1/ventas` | `{"numero_boleta":"B001-000011","producto_id":2,"usuario_id":2,"cantidad":3,"precio_unitario":4.20,"total":12.60,"metodo_pago":"YAPE","estado":"PENDIENTE"}` | `201` |
| 5 | `PUT /api/v1/ventas/11` | `{"numero_boleta":"B001-000011","producto_id":2,"usuario_id":2,"cantidad":4,"precio_unitario":4.20,"total":16.80,"metodo_pago":"PLIN","estado":"PENDIENTE"}` | `200` |
| 6 | `PATCH /api/v1/ventas/11` | `{"estado":"PAGADA"}` | `200` |
| 7 | `DELETE /api/v1/ventas/11` *(lógico)* | Parámetro de ruta: `id = 11` (`activo = 0`) | `200` |

| ERROR PROVOCADO | SOLICITUD | CÓDIGO Y MENSAJE |
| :--- | :--- | :--- |
| **Validación (400)** | `POST /api/v1/ventas` con `"metodo_pago":"BITCOIN"` o `"cantidad":0` | `400` — `{"error":"Datos inválidos","errores":["El campo 'cantidad' debe ser un entero mayor a 0","El campo 'metodo_pago' debe ser uno de: EFECTIVO, YAPE, PLIN, TARJETA"]}` |
| **Registro inexistente (404)** | `GET /api/v1/ventas/99999` | `404` — `{"error":"Venta no encontrada"}` |
| **Campo único duplicado (409)** | `POST /api/v1/ventas` con `"numero_boleta":"B001-000001"` | `409` — `{"error":"El número de boleta ya existe"}` |

![Captura 7.1: GET /api/v1/ventas con búsqueda y paginación](./capturas/captura_7_1.png)
*Captura 7.1: `GET /api/v1/ventas?buscar=YAPE&pagina=1&limite=5` — `200 OK`.*

![Captura 7.2: GET /api/v1/ventas/resumen](./capturas/captura_7_2.png)
*Captura 7.2: `GET /api/v1/ventas/resumen` — `200 OK`.*

![Captura 7.3: GET /api/v1/ventas/1](./capturas/captura_7_3.png)
*Captura 7.3: `GET /api/v1/ventas/1` — `200 OK`.*

![Captura 7.4: POST /api/v1/ventas](./capturas/captura_7_4.png)
*Captura 7.4: `POST /api/v1/ventas` — `201 Created` (`id = 11`).*

![Captura 7.5: PUT /api/v1/ventas/11](./capturas/captura_7_5.png)
*Captura 7.5: `PUT /api/v1/ventas/11` — `200 OK`.*

![Captura 7.6: PATCH /api/v1/ventas/11](./capturas/captura_7_6.png)
*Captura 7.6: `PATCH /api/v1/ventas/11` (`estado = "PAGADA"`) — `200 OK`.*

![Captura 7.7: DELETE /api/v1/ventas/11](./capturas/captura_7_7.png)
*Captura 7.7: `DELETE /api/v1/ventas/11` (eliminación lógica) — `200 OK`.*

![Captura 7.8: phpMyAdmin mostrando venta id=11 con activo=0](./capturas/captura_7_8.png)
*Captura 7.8: `phpMyAdmin` en `sti_g01_ventas` mostrando el registro `id = 11` eliminado lógicamente con `activo = 0`.*

---

## 8. PÁGINA DE PRUEBAS

- **Tecnología:** HTML5, CSS3, Bootstrap 5 y JavaScript con `fetch`.
- **URL:** `http://localhost:3000/` (entorno local verificado).

![Captura 8.1: Vista general de la página con el menú/pestañas de recursos](./capturas/captura_8_1.png)
*Captura 8.1: Vista general de la página de pruebas mostrando la barra de sesión y las pestañas Categorías, Productos y Ventas.*

![Captura 8.2: Listado completo con búsqueda y paginación](./capturas/captura_8_2.png)
*Captura 8.2: Listado de Productos con búsqueda activa y controles de paginación (`Anterior` / `Siguiente`).*

![Captura 8.3: Lista desplegable select cargada desde /categorias/resumen](./capturas/captura_8_3.png)
*Captura 8.3: Lista desplegable `<select>` cargada dinámicamente desde `GET /api/v1/categorias/resumen` dentro del formulario de Productos.*

![Captura 8.4: Edición completa PUT y edición parcial PATCH con mensajes HTTP 200](./capturas/captura_8_4.png)
*Captura 8.4: Edición completa (`PUT`, arriba) y edición parcial (`PATCH`, abajo) mostrando el banner verde `HTTP 200` y los cambios reflejados en tabla.*

![Captura 8.5: Eliminación lógica DELETE con confirmación y registro fuera del listado](./capturas/captura_8_5.png)
*Captura 8.5: Eliminación lógica (`DELETE`) tras confirmar el diálogo, mostrando `HTTP 200: Producto eliminado correctamente` y el registro temporal fuera del listado.*

![Captura 8.6: Vista con rol OPERADOR mostrando botones ocultos](./capturas/captura_8_6.png)
*Captura 8.6: Sesión con rol `OPERADOR`: los formularios `POST`/`PUT` y los botones `Editar`/`Eliminar` quedan ocultos, habilitando únicamente la edición rápida `PATCH`.*

---

## 9. DOCUMENTACIÓN Y PUBLICACIÓN

| ELEMENTO | URL |
| :--- | :--- |
| **Repositorio de GitHub** | `https://github.com/netsnieanapaz-bit/api-minimarket-luis-g01` |
| **API publicada** | `http://localhost:3000/api/v1` |
| **Documentación (`/api-docs`)** | `http://localhost:3000/api-docs/` |

![Captura 9.1: Documentación Swagger UI en /api-docs/ con los 4 grupos visibles](./capturas/captura_9_1.png)
*Captura 9.1: Documentación interactiva OpenAPI 3.0.3 en `/api-docs/` mostrando los 4 grupos (`Autenticación`, `Categorías`, `Productos` y `Ventas`) y sus 22 endpoints.*

![Captura 9.2: Especificación OpenAPI 3.0.3 y API respondiendo en entorno local (http://localhost:3000)](./capturas/captura_9_2.png)
*Captura 9.2: Especificación OpenAPI 3.0.3 y API respondiendo en entorno local (`http://localhost:3000`).*

---

## 10. CONCLUSIONES Y DIFICULTADES

| INTEGRANTE | DIFICULTAD QUE ENCONTRÉ Y CÓMO LA RESOLVÍ |
| :--- | :--- |
| **Zapana Zapana, Einsten Javier** | Al integrar ES Modules (`"type": "module"`) con la autenticación JWT y la integridad referencial de `sti_g01_productos`, era necesario evitar errores SQL crudos en llaves foráneas/duplicados y garantizar compatibilidad con Passenger en cPanel. Se resolvió capturando `ER_DUP_ENTRY` (`409`) y `ER_NO_REFERENCED_ROW_2` (`400`), implementando `verificarToken`/`autorizar` y creando `start.cjs` como punto de entrada CommonJS. |
| **Yanapa Chambilla, Angelo** | Al construir las rutas de Categorías en Express, la ruta paramétrica `GET /:id` podía interceptar `GET /resumen` y devolver un error `400 ID inválido`. Se resolvió declarando estrictamente `router.get("/resumen", ...)` antes de `router.get("/:id", ...)` y validando cada campo en `PUT` y `PATCH` según las longitudes exactas del esquema MySQL. |
| **Roque Ticona, José Luis** | En el recurso Ventas se debía mostrar en cada fila tanto el nombre del producto como el usuario que registró la boleta, sin afectar la paginación ni los conteos totales filtrados. Se resolvió implementando consultas `INNER JOIN` hacia `sti_g01_productos` y `sti_g01_usuarios` con condiciones parametrizadas y validación estricta de los `ENUM` `metodo_pago` y `estado`. |

**Conclusión del grupo:**
La implementación de la API REST del **Sistema de Gestión del Minimarket Luis S.A.C.** permitió consolidar una arquitectura en capas (`routes → middlewares → controllers → models → MySQL`) segura, modular y fácil de mantener. Mediante autenticación JWT por roles (`ADMIN` y `OPERADOR`), validaciones consistentes, eliminación lógica con `activo = 0`, documentación OpenAPI 3.0.3 en `/api-docs/` y una interfaz web desacoplada con `fetch`, el servicio cumple al 100% los requisitos operativos del negocio y queda listo para su despliegue productivo.

---

## 11. ANEXO

- **Script de base de datos:** `database/bd_g01.sql` *(adjunto en la entrega junto con este informe, sin sentencias `CREATE DATABASE` ni `USE` para importación directa en local y cPanel).*
