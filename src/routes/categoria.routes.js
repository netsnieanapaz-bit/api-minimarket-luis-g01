import { Router } from "express";
import { verificarToken, autorizar } from "../middlewares/auth.js";
import {
  listar,
  resumen,
  obtenerPorId,
  crear,
  actualizarCompleto,
  actualizarParcial,
  eliminar,
} from "../controllers/categoria.controller.js";

const router = Router();

router.use(verificarToken);

router.get("/", autorizar("ADMIN", "OPERADOR"), listar);
router.get("/resumen", autorizar("ADMIN", "OPERADOR"), resumen);
router.get("/:id", autorizar("ADMIN", "OPERADOR"), obtenerPorId);
router.post("/", autorizar("ADMIN"), crear);
router.put("/:id", autorizar("ADMIN"), actualizarCompleto);
router.patch("/:id", autorizar("ADMIN", "OPERADOR"), actualizarParcial);
router.delete("/:id", autorizar("ADMIN"), eliminar);

export default router;
