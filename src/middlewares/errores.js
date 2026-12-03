export const noEncontrado = (req, res) => {
  res.status(404).json({
    error: "Ruta no encontrada",
    ruta: req.originalUrl,
  });
};

export const manejadorErrores = (err, req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "JSON inválido en el cuerpo de la solicitud",
    });
  }

  console.error("[ERROR]", err);

  return res.status(500).json({
    error: "Error interno del servidor",
  });
};
