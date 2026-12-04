function responder(res, status, cuerpo) {
  return res.status(status).json({
    ok: cuerpo.ok,
    data: cuerpo.data ?? null,
    meta: cuerpo.meta ?? null,
    error: cuerpo.error ?? null,
  });
}

function responderExito(res, data = null, meta = null, status = 200) {
  return responder(res, status, {
    ok: true,
    data,
    meta,
    error: null,
  });
}

function responderError(res, status, error) {
  return responder(res, status, {
    ok: false,
    data: null,
    meta: null,
    error: {
      code: error.code,
      message: error.message,
      details: error.details ?? null,
    },
  });
}

module.exports = {
  responderExito,
  responderError,
};
