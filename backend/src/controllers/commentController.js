import { Comment } from '../models/index.js'
import HttpError from '../utils/HttpError.js'

export const comentarioPublico = (c) => ({
  id: c.id,
  mensagem: c.mensagem,
  autor: { id: c.autor.id, nome: c.autor.nome, perfil: c.autor.perfil },
  criadoEm: c.criadoEm,
})

export async function comentar(req, res) {
  const mensagem = String(req.body.mensagem || '').trim()
  if (!mensagem) throw new HttpError(400, 'Escreva o comentário.')
  if (mensagem.length > 2000) throw new HttpError(400, 'O comentário deve ter no máximo 2000 caracteres.')

  const comentario = await Comment.create({
    chamadoId: req.chamado.id,
    autorId: req.user.id,
    mensagem,
  })

  await comentario.reload({ include: [{ association: 'autor', attributes: ['id', 'nome', 'perfil'] }] })
  res.status(201).json(comentarioPublico(comentario))
}