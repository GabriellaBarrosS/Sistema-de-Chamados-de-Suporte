import fs from 'node:fs/promises'
import path from 'node:path'
import { sequelize, Attachment, History } from '../models/index.js'
import HttpError from '../utils/HttpError.js'
import { PASTA_UPLOADS } from '../config/upload.js'

export const anexoPublico = (a) => ({
  id: a.id,
  nome: a.nome,
  mimetype: a.mimetype,
  tamanho: a.tamanho,
  enviadoPor: { id: a.enviadoPor.id, nome: a.enviadoPor.nome },
  criadoEm: a.criadoEm,
  url: `/tickets/${a.chamadoId}/anexos/${a.id}`,
})

export async function enviarAnexo(req, res) {
  if (!req.file) throw new HttpError(400, 'Envie um arquivo no campo "arquivo".')

  try {
    const anexo = await sequelize.transaction(async (transaction) => {
      const novo = await Attachment.create(
        {
          chamadoId: req.chamado.id,
          usuarioId: req.user.id,
          nome: req.file.originalname,
          arquivo: req.file.filename,
          mimetype: req.file.mimetype,
          tamanho: req.file.size,
        },
        { transaction },
      )
      await History.create(
        {
          chamadoId: req.chamado.id,
          usuarioId: req.user.id,
          acao: 'anexo',
          descricao: `Anexo adicionado: ${req.file.originalname}`,
          para: req.file.originalname,
        },
        { transaction },
      )
      return novo
    })

    await anexo.reload({ include: [{ association: 'enviadoPor', attributes: ['id', 'nome'] }] })
    res.status(201).json(anexoPublico(anexo))
  } catch (err) {
    await fs.unlink(req.file.path).catch(() => {})
    throw err
  }
}

export async function baixarAnexo(req, res) {
  const anexo = await Attachment.findOne({
    where: { id: req.params.anexoId, chamadoId: req.chamado.id },
  })
  if (!anexo) throw new HttpError(404, 'Anexo não encontrado.')

  const caminho = path.join(PASTA_UPLOADS, anexo.arquivo)
  try {
    await fs.access(caminho)
  } catch {
    throw new HttpError(404, 'Arquivo não encontrado no servidor.')
  }

  res.type(anexo.mimetype)
  res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(anexo.nome)}`)
  res.sendFile(caminho)
}