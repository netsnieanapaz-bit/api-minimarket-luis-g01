import {
  listarVentas,
  resumenVentas,
  obtenerVentaPorId,
  crearVenta,
  actualizarVentaCompleta,
  actualizarVentaParcial,
  eliminarVentaLogico,
} from "../models/venta.model.js";

const LIMITE_MAXIMO = 50;
const METODOS_PAGO = ["EFECTIVO", "YAPE", "PLIN", "TARJETA"];
const ESTADOS_VENTA = ["PAGADA", "PENDIENTE", "ANULADA"];
const CAMPOS_EDITABLES = [
  "numero_boleta",
  "producto_id",
  "usuario_id",
  "cantidad",
  "precio_unitario",
  "total",
  "metodo_pago",
  "estado",
];

const parsearId = (valor) => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const validarVenta = (body, { parcial = false } = {}) => {
  const errores = [];
  const datos = {};

  const tiene = (campo) => Object.prototype.hasOwnProperty.call(body, campo);

  if (!parcial || tiene("numero_boleta")) {
    const val = body.numero_boleta;
    if (typeof val !== "string" || !val.trim()) {
      errores.push("El campo 'numero_boleta' es obligatorio y debe ser texto");
    } else if (val.trim().length > 30) {
      errores.push("El campo 'numero_boleta' no debe exceder 30 caracteres");
    } else {
      datos.numero_boleta = val.trim();
    }
  }

  if (!parcial || tiene("producto_id")) {
    const num = Number(body.producto_id);
    if (
      body.producto_id === undefined ||
      body.producto_id === null ||
      body.producto_id === "" ||
      !Number.isInteger(num) ||
      num <= 0
    ) {
      errores.push("El campo 'producto_id' debe ser un entero positivo");
    } else {
      datos.producto_id = num;
    }
  }

  if (!parcial || tiene("usuario_id")) {
    const num = Number(body.usuario_id);
    if (
      body.usuario_id === undefined ||
      body.usuario_id === null ||
      body.usuario_id === "" ||
      !Number.isInteger(num) ||
      num <= 0
    ) {
      errores.push("El campo 'usuario_id' debe ser un entero positivo");
    } else {
      datos.usuario_id = num;
    }
  }

  if (!parcial || tiene("cantidad")) {
    const num = Number(body.cantidad);
    if (
      body.cantidad === undefined ||
      body.cantidad === null ||
      body.cantidad === "" ||
      !Number.isInteger(num) ||
      num <= 0
    ) {
      errores.push("El campo 'cantidad' debe ser un entero mayor a 0");
    } else {
      datos.cantidad = num;
    }
  }

  if (!parcial || tiene("precio_unitario")) {
    const num = Number(body.precio_unitario);
    if (
      body.precio_unitario === undefined ||
      body.precio_unitario === null ||
      body.precio_unitario === "" ||
      Number.isNaN(num) ||
      !Number.isFinite(num) ||
      num < 0 ||
      num > 99999999.99
    ) {
      errores.push(
        "El campo 'precio_unitario' debe ser un número válido entre 0 y 99999999.99"
      );
    } else {
      datos.precio_unitario = Number(num.toFixed(2));
    }
  }

  if (!parcial || tiene("total")) {
    const num = Number(body.total);
    if (
      body.total === undefined ||
      body.total === null ||
      body.total === "" ||
      Number.isNaN(num) ||
      !Number.isFinite(num) ||
      num < 0 ||
      num > 99999999.99
    ) {
      errores.push("El campo 'total' debe ser un número válido entre 0 y 99999999.99");
    } else {
      datos.total = Number(num.toFixed(2));
    }
  }

  if (!parcial || tiene("metodo_pago")) {
    const val = typeof body.metodo_pago === "string" ? body.metodo_pago.trim() : "";
    if (!METODOS_PAGO.includes(val)) {
      errores.push(
        `El campo 'metodo_pago' debe ser uno de: ${METODOS_PAGO.join(", ")}`
      );
    } else {
      datos.metodo_pago = val;
    }
  }

  if (!parcial || tiene("estado")) {
    const val = typeof body.estado === "string" ? body.estado.trim() : "";
    if (!ESTADOS_VENTA.includes(val)) {
      errores.push(
        `El campo 'estado' debe ser uno de: ${ESTADOS_VENTA.join(", ")}`
      );
    } else {
      datos.estado = val;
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

    const { total, datos } = await listarVentas({ buscar, limite, offset });
    const totalPaginas = Math.ceil(total / limite);

    return res.json({ pagina, limite, total, totalPaginas, datos });
  } catch (error) {
    return next(error);
  }
};

export const resumen = async (req, res, next) => {
  try {
    const datos = await resumenVentas();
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

    const venta = await obtenerVentaPorId(id);
    if (!venta) {
      return res.status(404).json({ error: "Venta no encontrada" });
    }

    return res.json(venta);
  } catch (error) {
    return next(error);
  }
};

export const crear = async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { errores, datos } = validarVenta(body, { parcial: false });

    if (errores.length > 0) {
      return res.status(400).json({ error: "Datos inválidos", errores });
    }

    const creada = await crearVenta(datos);
    return res.status(201).json(creada);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El número de boleta ya existe" });
    }
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res
        .status(400)
        .json({ error: "El producto o usuario indicado no existe" });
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
    const { errores, datos } = validarVenta(body, { parcial: false });

    if (errores.length > 0) {
      return res.status(400).json({ error: "Datos inválidos", errores });
    }

    const actualizada = await actualizarVentaCompleta(id, datos);
    if (!actualizada) {
      return res.status(404).json({ error: "Venta no encontrada" });
    }

    return res.json(actualizada);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El número de boleta ya existe" });
    }
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res
        .status(400)
        .json({ error: "El producto o usuario indicado no existe" });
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

    const { errores, datos } = validarVenta(body, { parcial: true });
    if (errores.length > 0) {
      return res.status(400).json({ error: "Datos inválidos", errores });
    }

    const actualizada = await actualizarVentaParcial(id, datos);
    if (!actualizada) {
      return res.status(404).json({ error: "Venta no encontrada" });
    }

    return res.json(actualizada);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El número de boleta ya existe" });
    }
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res
        .status(400)
        .json({ error: "El producto o usuario indicado no existe" });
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

    const affectedRows = await eliminarVentaLogico(id);
    if (affectedRows === 0) {
      return res.status(404).json({ error: "Venta no encontrada" });
    }

    return res.json({ mensaje: "Venta eliminada correctamente" });
  } catch (error) {
    return next(error);
  }
};
