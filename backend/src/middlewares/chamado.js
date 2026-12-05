import HttpError from '../utils/HttpError.js'
import { buscarChamadoVisivel } from '../controllers/ticketController.js'
import { podeAtuar } from '../services/fluxoChamado.js'

export async function carregarChamado(req, res, next) {
  req.chamado = await buscarChamadoVisivel(req.params.id, req.user)
  next()
}

export function exigirParticipacao(req, res, next) {
  if (req.chamado.status === 'fechado') {
    throw new HttpError(400, 'Chamado fechado não aceita comentários nem anexos.')
  }
  if (!podeAtuar(req.chamado, req.user)) {
    throw new HttpError(403, 'Este chamado está atribuído a outro técnico.')
  }
  next()
}