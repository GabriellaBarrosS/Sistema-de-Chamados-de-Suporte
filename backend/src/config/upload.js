import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import multer from 'multer'
import HttpError from '../utils/HttpError.js'

export const PASTA_UPLOADS = fileURLToPath(new URL('../../uploads', import.meta.url))
fs.mkdirSync(PASTA_UPLOADS, { recursive: true })

const TAMANHO_MAXIMO_MB = 5
const TIPOS_PERMITIDOS = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf']

const storage = multer.diskStorage({
  destination: PASTA_UPLOADS,
  filename: (req, file, cb) => {
    const extensao = path.extname(file.originalname).toLowerCase()
    cb(null, `${Date.now()}-${crypto.randomUUID()}${extensao}`)
  },
})

export const upload = multer({
  storage,
  defParamCharset: 'utf8',
  limits: { fileSize: TAMANHO_MAXIMO_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!TIPOS_PERMITIDOS.includes(file.mimetype)) {
      return cb(new HttpError(400, 'Tipo de arquivo não permitido. Envie imagem (PNG, JPG, GIF, WEBP) ou PDF.'))
    }
    cb(null, true)
  },
})

export const MENSAGEM_TAMANHO = `O arquivo deve ter no máximo ${TAMANHO_MAXIMO_MB} MB.`