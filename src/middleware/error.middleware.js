function notFound(req, res, _next) {
  res.status(404).json({
    success: false,
    message: `Rota não encontrada: ${req.method} ${req.originalUrl}`
  });
}

function errorHandler(err, _req, res, _next) {
  console.error(err);

  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      message: "Já existe um cliente com este número de telefone."
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.expose ? err.message : "Ocorreu um erro interno no servidor."
  });
}

module.exports = { notFound, errorHandler };
