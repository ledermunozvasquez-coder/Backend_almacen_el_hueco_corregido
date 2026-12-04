class ErrorAplicacion extends Error {
  constructor(
    message,
    {
      statusCode = 500,
      code = 'ERROR_INTERNO',
      details = null,
      cause,
    } = {}
  ) {
    super(message, { cause });
    this.name = 'ErrorAplicacion';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

module.exports = ErrorAplicacion;
