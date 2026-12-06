import { sequelize, User, History } from '../models/index.js'
import { STATUS, PRIORIDADES, STATUS_LABELS, PRIORIDADE_LABELS } from '../models/constants.js'
import HttpError from '../utils/HttpError.js'
import { buscarChamadoVisivel, montarDetalhe } from './ticketController.js'
import { TRANSICOES, podeAtuar, proximosStatus } from '../services/fluxoChamado.js'

function registrar(chamado, user, acao, descricao, de, para, transaction) {
  return History.create(
    { chamadoId: chamado.id, usuarioId: user.id, acao, descricao, de, para },
    { transaction },
  )
}

function exigirPodeAtuar(chamado, user) {
  if (!podeAtuar(chamado, user)) {
    throw new HttpError(403, 'Este chamado está atribuído a outro técnico.')
  }
}

export async function alterarStatus(req, res) {
  const chamado = await buscarChamadoVisivel(req.params.id, req.user)
  const novo = req.body.status
  const atual = chamado.status

  if (!STATUS.includes(novo)) throw new HttpError(400, 'Status inválido.')
  exigirPodeAtuar(chamado, req.user)

  if (!proximosStatus(chamado, req.user).includes(novo)) {
    const existe = Boolean(TRANSICOES[atual]?.[novo])
    throw new HttpError(
      existe ? 403 : 400,
      existe
        ? 'Seu perfil não pode fazer essa mudança de status.'
        : `Não é possível mudar de "${STATUS_LABELS[atual]}" para "${STATUS_LABELS[novo]}".`,
    )
  }

  await sequelize.transaction(async (transaction) => {
    if (novo === 'em_andamento' && !chamado.tecnicoId && req.user.perfil === 'tecnico') {
      chamado.tecnicoId = req.user.id
      await registrar(chamado, req.user, 'tecnico', `Chamado assumido por ${req.user.nome}`, null, req.user.nome, transaction)
    }

    if (novo === 'resolvido') chamado.resolvidoEm = new Date()
    else if (novo !== 'fechado') chamado.resolvidoEm = null

    chamado.status = novo
    await chamado.save({ transaction })
    await registrar(
      chamado,
      req.user,
      'status',
      `Status alterado de "${STATUS_LABELS[atual]}" para "${STATUS_LABELS[novo]}"`,
      atual,
      novo,
      transaction,
    )
  })

  res.json(await montarDetalhe(chamado.id, req.user))
}

export async function alterarPrioridade(req, res) {
  const chamado = await buscarChamadoVisivel(req.params.id, req.user)
  const nova = req.body.prioridade
  const atual = chamado.prioridade

  if (!PRIORIDADES.includes(nova)) throw new HttpError(400, 'Prioridade inválida.')
  exigirPodeAtuar(chamado, req.user)
  if (chamado.status === 'fechado') throw new HttpError(400, 'Chamado fechado não pode ser alterado.')
  if (nova === atual) throw new HttpError(400, 'O chamado já está com essa prioridade.')

  await sequelize.transaction(async (transaction) => {
    chamado.prioridade = nova
    await chamado.save({ transaction })
    await registrar(
      chamado,
      req.user,
      'prioridade',
      `Prioridade alterada de "${PRIORIDADE_LABELS[atual]}" para "${PRIORIDADE_LABELS[nova]}"`,
      atual,
      nova,
      transaction,
    )
  })

  res.json(await montarDetalhe(chamado.id, req.user))
}

export async function atribuirTecnico(req, res) {
  const chamado = await buscarChamadoVisivel(req.params.id, req.user, ['tecnico'])
  const tecnicoId = req.body.tecnicoId == null || req.body.tecnicoId === '' ? null : Number(req.body.tecnicoId)

  if (chamado.status === 'fechado') throw new HttpError(400, 'Chamado fechado não pode ser alterado.')
  if (tecnicoId === chamado.tecnicoId) throw new HttpError(400, 'Esse já é o técnico do chamado.')

  if (req.user.perfil === 'tecnico') {
    if (tecnicoId !== req.user.id) throw new HttpError(403, 'Você só pode assumir chamados para si mesmo.')
    if (chamado.tecnicoId) throw new HttpError(409, 'Este chamado já está com outro técnico.')
  }

  let novoTecnico = null
  if (tecnicoId !== null) {
    novoTecnico = await User.findByPk(tecnicoId)
    if (!novoTecnico || novoTecnico.perfil !== 'tecnico') throw new HttpError(400, 'Técnico inválido.')
  }

  const anterior = chamado.tecnico?.nome || null

  await sequelize.transaction(async (transaction) => {
    chamado.tecnicoId = tecnicoId
    await chamado.save({ transaction })
    await registrar(
      chamado,
      req.user,
      'tecnico',
      novoTecnico ? `Chamado atribuído a ${novoTecnico.nome}` : 'Técnico removido do chamado',
      anterior,
      novoTecnico?.nome || null,
      transaction,
    )
  })

  res.json(await montarDetalhe(chamado.id, req.user))
}