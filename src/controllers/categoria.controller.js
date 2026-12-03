import {
  listarCategorias,
  resumenCategorias,
  obtenerCategoriaPorId,
  crearCategoria,
  actualizarCategoriaCompleta,
  actualizarCategoriaParcial,
  eliminarCategoriaLogico,
} from "../models/categoria.model.js";

const LIMITE_MAXIMO = 50;
const CAMPOS_EDITABLES = [
  "codigo",
  "nombre",
  "descripcion",
  "pasillo",
  "tipo_almacenamiento",
];

const parsearId = (valor) => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const validarCategoria = (body, { parcial = false } = {}) => {
  const errores = [];
  const datos = {};

  const tiene = (campo) => Object.prototype.hasOwnProperty.call(body, campo);

  if (!parcial || tiene("codigo")) {
    const val = body.codigo;
    if (typeof val !== "string" || !val.trim()) {
      errores.push("El campo 'codigo' es obligatorio y debe ser texto");
    } else if (val.trim().length > 30) {
      errores.push("El campo 'codigo' no debe exceder 30 caracteres");
    } else {
      datos.codigo = val.trim();
    }
  }

  if (!parcial || tiene("nombre")) {
    const val = body.nombre;
    if (typeof val !== "string" || !val.trim()) {
      errores.push("El campo 'nombre' es obligatorio y debe ser texto");
    } else if (val.trim().length > 100) {
      errores.push("El campo 'nombre' no debe exceder 100 caracteres");
    } else {
      datos.nombre = val.trim();
    }
  }

  if (tiene("descripcion")) {
    const val = body.descripcion;
    if (val === null || val === "") {
      datos.descripcion = null;
    } else if (typeof val !== "string") {
      errores.push("El campo 'descripcion' debe ser texto o null");
    } else if (val.trim().length > 255) {
      errores.push("El campo 'descripcion' no debe exceder 255 caracteres");
    } else {
      datos.descripcion = val.trim();
    }
  } else if (!parcial) {
    datos.descripcion = null;
  }

  if (!parcial || tiene("pasillo")) {
    const val = body.pasillo;
    if (typeof val !== "string" || !val.trim()) {
      errores.push("El campo 'pasillo' es obligatorio y debe ser texto");
    } else if (val.trim().length > 50) {
      errores.push("El campo 'pasillo' no debe exceder 50 caracteres");
    } else {
      datos.pasillo = val.trim();
    }
  }

  if (!parcial || tiene("tipo_almacenamiento")) {
    const val = body.tipo_almacenamiento;
    if (typeof val !== "string" || !val.trim()) {
      errores.push("El campo 'tipo_almacenamiento' es obligatorio y debe ser texto");
    } else if (val.trim().length > 50) {
      errores.push("El campo 'tipo_almacenamiento' no debe exceder 50 caracteres");
    } else {
      datos.tipo_almacenamiento = val.trim();
    }
  }

  return { errores, datos };
};

export const listar = async (req, res, next) => {
  try {
    const buscar = typeof req.query.buscar === "string" ? req.query.buscar.trim() : "";
    const paginaRaw = Number.parseInt(req.query.pagina, 10);
    const limiteRaw = Number.parseInt(req.query.limite, 10);

    const pagina = Number.isInteger(paginaRaw) && paginaRaw > 0 ? paginaRaw : 1;
    const limite =
      Number.isInteger(limiteRaw) && limiteRaw > 0
        ? Math.min(limiteRaw, LIMITE_MAXIMO)
        : 10;
    const offset = (pagina - 1) * limite;

    const { total, datos } = await listarCategorias({ buscar, limite, offset });
    const totalPaginas = Math.ceil(total / limite);

    return res.json({ pagina, limite, total, totalPaginas, datos });
  } catch (error) {
    return next(error);
  }
};

export const resumen = async (req, res, next) => {
  try {
    const datos = await resumenCategorias();
    return res.json(datos);
  } catch (error) {
    return next(error);
  }
};

export const obtenerPorId = async (req, res, next) => {
  try {
    const id = parsearId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const categoria = await obtenerCategoriaPorId(id);
    if (!categoria) {
      return res.status(404).json({ error: "Categoría no encontrada" });
    }

    return res.json(categoria);
  } catch (error) {
    return next(error);
  }
};

export const crear = async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { errores, datos } = validarCategoria(body, { parcial: false });

    if (errores.length > 0) {
      return res.status(400).json({ error: "Datos inválidos", errores });
    }

    const creada = await crearCategoria(datos);
    return res.status(201).json(creada);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El código de categoría ya existe" });
    }
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ error: "Referencia foránea no válida" });
    }
    return next(error);
  }
};

export const actualizarCompleto = async (req, res, next) => {
  try {
    const id = parsearId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { errores, datos } = validarCategoria(body, { parcial: false });

    if (errores.length > 0) {
      return res.status(400).json({ error: "Datos inválidos", errores });
    }

    const actualizada = await actualizarCategoriaCompleta(id, datos);
    if (!actualizada) {
      return res.status(404).json({ error: "Categoría no encontrada" });
    }

    return res.json(actualizada);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El código de categoría ya existe" });
    }
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ error: "Referencia foránea no válida" });
    }
    return next(error);
  }
};

export const actualizarParcial = async (req, res, next) => {
  try {
    const id = parsearId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const clavesPresentes = Object.keys(body).filter((k) =>
      CAMPOS_EDITABLES.includes(k)
    );

    if (clavesPresentes.length === 0) {
      return res.status(400).json({
        error: "Datos inválidos",
        errores: ["Debe enviar al menos un campo válido para actualizar"],
      });
    }

    const { errores, datos } = validarCategoria(body, { parcial: true });
    if (errores.length > 0) {
      return res.status(400).json({ error: "Datos inválidos", errores });
    }

    const actualizada = await actualizarCategoriaParcial(id, datos);
    if (!actualizada) {
      return res.status(404).json({ error: "Categoría no encontrada" });
    }

    return res.json(actualizada);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El código de categoría ya existe" });
    }
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ error: "Referencia foránea no válida" });
    }
    return next(error);
  }
};

export const eliminar = async (req, res, next) => {
  try {
    const id = parsearId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const affectedRows = await eliminarCategoriaLogico(id);
    if (affectedRows === 0) {
      return res.status(404).json({ error: "Categoría no encontrada" });
    }

    return res.json({ mensaje: "Categoría eliminada correctamente" });
  } catch (error) {
    return next(error);
  }
};
