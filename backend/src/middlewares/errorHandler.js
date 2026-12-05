import HttpError from '../utils/HttpError.js'

export function notFound(req, res, next) {
  next(new HttpError(404, 'Rota não encontrada.'))
}

export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON inválido.' })
  }

  const status = err instanceof HttpError ? err.status : err.status || 500
  if (status >= 500) console.error(err)

  res.status(status).json({
    message: status >= 500 ? 'Erro interno do servidor.' : err.message,
  })
}