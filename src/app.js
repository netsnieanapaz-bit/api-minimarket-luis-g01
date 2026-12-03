import "dotenv/config";
import express from "express";
import cors from "cors";
import { registrarSolicitud } from "./middlewares/registrarSolicitud.js";
import { noEncontrado, manejadorErrores } from "./middlewares/errores.js";
import authRoutes from "./routes/auth.routes.js";
import categoriaRoutes from "./routes/categoria.routes.js";
import productoRoutes from "./routes/producto.routes.js";
import ventaRoutes from "./routes/venta.routes.js";
import docsRoutes from "./routes/docs.routes.js";

const app = express();

// 1. CORS
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
  })
);

// 2. Parseo JSON
app.use(express.json());

// 3. Registro de solicitudes
app.use(registrarSolicitud);

// 4. Archivos estáticos
app.use(express.static("public"));

// 5. Enrutador principal bajo BASE_PATH (cPanel / local)
const rutas = express.Router();
rutas.use("/api-docs", docsRoutes);
rutas.use("/api/v1/auth", authRoutes);
rutas.use("/api/v1/categorias", categoriaRoutes);
rutas.use("/api/v1/productos", productoRoutes);
rutas.use("/api/v1/ventas", ventaRoutes);

app.use(process.env.BASE_PATH || "/", rutas);

// 6. Manejo de 404 y errores globales
app.use(noEncontrado);
app.use(manejadorErrores);

// 7. Arranque del servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API Minimarket Luis S.A.C. (Grupo 01) escuchando en el puerto ${PORT}`);
});
