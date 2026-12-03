import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const openapiPath = path.resolve(__dirname, "../../docs/openapi.yaml");

const router = Router();

// Redirección 301 si se accede a /api-docs sin barra final
router.use((req, res, next) => {
  const [pathname, query] = req.originalUrl.split("?");
  if (req.path === "/" && !pathname.endsWith("/")) {
    const destino = query ? `${pathname}/?${query}` : `${pathname}/`;
    return res.redirect(301, destino);
  }
  return next();
});

// Especificación OpenAPI en formato JSON leída desde docs/openapi.yaml
router.get("/openapi.json", (req, res, next) => {
  try {
    const contenido = fs.readFileSync(openapiPath, "utf8");
    const documento = YAML.parse(contenido);
    return res.json(documento);
  } catch (error) {
    return next(error);
  }
});

// Interfaz Swagger UI apuntando a ./openapi.json
router.use(
  "/",
  swaggerUi.serve,
  swaggerUi.setup(null, {
    swaggerOptions: {
      url: "./openapi.json",
    },
  })
);

export default router;
