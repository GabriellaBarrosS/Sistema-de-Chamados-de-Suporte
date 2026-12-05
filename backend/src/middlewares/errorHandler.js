import multer from 'multer'
import HttpError from '../utils/HttpError.js'
import { MENSAGEM_TAMANHO } from '../config/upload.js'

export function notFound(req, res, next) {
  next(new HttpError(404, 'Rota não encontrada.'))
}

export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON inválido.' })
  }

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? MENSAGEM_TAMANHO : 'Envie um único arquivo no campo "arquivo".'
    return res.status(400).json({ message })
  }

  const status = err instanceof HttpError ? err.status : err.status || 500
  if (status >= 500) console.error(err)

  res.status(status).json({
    message: status >= 500 ? 'Erro interno do servidor.' : err.message,
  })
}