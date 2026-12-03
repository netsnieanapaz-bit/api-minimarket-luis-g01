import {
  listarProductos,
  resumenProductos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProductoCompleto,
  actualizarProductoParcial,
  eliminarProductoLogico,
} from "../models/producto.model.js";

const LIMITE_MAXIMO = 50;
const CAMPOS_EDITABLES = [
  "codigo_barras",
  "nombre",
  "marca",
  "precio",
  "stock",
  "categoria_id",
];

const parsearId = (valor) => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const validarProducto = (body, { parcial = false } = {}) => {
  const errores = [];
  const datos = {};

  const tiene = (campo) => Object.prototype.hasOwnProperty.call(body, campo);

  if (!parcial || tiene("codigo_barras")) {
    const val = body.codigo_barras;
    if (typeof val !== "string" || !val.trim()) {
      errores.push("El campo 'codigo_barras' es obligatorio y debe ser texto");
    } else if (val.trim().length > 50) {
      errores.push("El campo 'codigo_barras' no debe exceder 50 caracteres");
    } else {
      datos.codigo_barras = val.trim();
    }
  }

  if (!parcial || tiene("nombre")) {
    const val = body.nombre;
    if (typeof val !== "string" || !val.trim()) {
      errores.push("El campo 'nombre' es obligatorio y debe ser texto");
    } else if (val.trim().length > 150) {
      errores.push("El campo 'nombre' no debe exceder 150 caracteres");
    } else {
      datos.nombre = val.trim();
    }
  }

  if (!parcial || tiene("marca")) {
    const val = body.marca;
    if (typeof val !== "string" || !val.trim()) {
      errores.push("El campo 'marca' es obligatorio y debe ser texto");
    } else if (val.trim().length > 100) {
      errores.push("El campo 'marca' no debe exceder 100 caracteres");
    } else {
      datos.marca = val.trim();
    }
  }

  if (!parcial || tiene("precio")) {
    const num = Number(body.precio);
    if (
      body.precio === undefined ||
      body.precio === null ||
      body.precio === "" ||
      Number.isNaN(num) ||
      !Number.isFinite(num) ||
      num < 0 ||
      num > 99999999.99
    ) {
      errores.push("El campo 'precio' debe ser un número válido entre 0 y 99999999.99");
    } else {
      datos.precio = Number(num.toFixed(2));
    }
  }

  if (!parcial || tiene("stock")) {
    const num = Number(body.stock);
    if (
      body.stock === undefined ||
      body.stock === null ||
      body.stock === "" ||
      !Number.isInteger(num) ||
      num < 0
    ) {
      errores.push("El campo 'stock' debe ser un número entero mayor o igual a 0");
    } else {
      datos.stock = num;
    }
  }

  if (!parcial || tiene("categoria_id")) {
    const num = Number(body.categoria_id);
    if (
      body.categoria_id === undefined ||
      body.categoria_id === null ||
      body.categoria_id === "" ||
      !Number.isInteger(num) ||
      num <= 0
    ) {
      errores.push("El campo 'categoria_id' debe ser un entero positivo");
    } else {
      datos.categoria_id = num;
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

    const { total, datos } = await listarProductos({ buscar, limite, offset });
    const totalPaginas = Math.ceil(total / limite);

    return res.json({ pagina, limite, total, totalPaginas, datos });
  } catch (error) {
    return next(error);
  }
};

export const resumen = async (req, res, next) => {
  try {
    const datos = await resumenProductos();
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

    const producto = await obtenerProductoPorId(id);
    if (!producto) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    return res.json(producto);
  } catch (error) {
    return next(error);
  }
};

export const crear = async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { errores, datos } = validarProducto(body, { parcial: false });

    if (errores.length > 0) {
      return res.status(400).json({ error: "Datos inválidos", errores });
    }

    const creado = await crearProducto(datos);
    return res.status(201).json(creado);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El código de barras ya existe" });
    }
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ error: "La categoría indicada no existe" });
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
    const { errores, datos } = validarProducto(body, { parcial: false });

    if (errores.length > 0) {
      return res.status(400).json({ error: "Datos inválidos", errores });
    }

    const actualizado = await actualizarProductoCompleto(id, datos);
    if (!actualizado) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    return res.json(actualizado);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El código de barras ya existe" });
    }
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ error: "La categoría indicada no existe" });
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

    const { errores, datos } = validarProducto(body, { parcial: true });
    if (errores.length > 0) {
      return res.status(400).json({ error: "Datos inválidos", errores });
    }

    const actualizado = await actualizarProductoParcial(id, datos);
    if (!actualizado) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    return res.json(actualizado);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El código de barras ya existe" });
    }
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ error: "La categoría indicada no existe" });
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

    const affectedRows = await eliminarProductoLogico(id);
    if (affectedRows === 0) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    return res.json({ mensaje: "Producto eliminado correctamente" });
  } catch (error) {
    return next(error);
  }
};
