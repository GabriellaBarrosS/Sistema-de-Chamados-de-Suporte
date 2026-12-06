import { sequelize, Ticket, Category, History } from '../models/index.js'
import { STATUS, PRIORIDADES } from '../models/constants.js'
import HttpError from '../utils/HttpError.js'
import { normalizar } from '../utils/texto.js'
import { proximosStatus } from '../services/fluxoChamado.js'
import { comentarioPublico } from './commentController.js'
import { anexoPublico } from './attachmentController.js'

const INCLUDE_BASICO = [
  { association: 'categoria', attributes: ['id', 'nome'] },
  { association: 'cliente', attributes: ['id', 'nome'] },
  { association: 'tecnico', attributes: ['id', 'nome'] },
]

export const chamadoPublico = (t) => ({
  id: t.id,
  titulo: t.titulo,
  descricao: t.descricao,
  status: t.status,
  prioridade: t.prioridade,
  categoria: t.categoria ? { id: t.categoria.id, nome: t.categoria.nome } : null,
  cliente: t.cliente ? { id: t.cliente.id, nome: t.cliente.nome } : null,
  tecnico: t.tecnico ? { id: t.tecnico.id, nome: t.tecnico.nome } : null,
  criadoEm: t.criadoEm,
  resolvidoEm: t.resolvidoEm,
})

export async function buscarChamadoVisivel(id, user, include = INCLUDE_BASICO) {
  const chamado = await Ticket.findByPk(id, { include })
  if (!chamado || (user.perfil === 'cliente' && chamado.clienteId !== user.id)) {
    throw new HttpError(404, 'Chamado não encontrado.')
  }
  return chamado
}

export async function listar(req, res) {
  const { busca, status, prioridade, categoriaId, atribuidos } = req.query
  const where = {}

  if (req.user.perfil === 'cliente') where.clienteId = req.user.id

  if (atribuidos === 'true') where.tecnicoId = req.user.id

  if (status) {
    if (!STATUS.includes(status)) throw new HttpError(400, 'Status inválido.')
    where.status = status
  }
  if (prioridade) {
    if (!PRIORIDADES.includes(prioridade)) throw new HttpError(400, 'Prioridade inválida.')
    where.prioridade = prioridade
  }
  if (categoriaId) where.categoriaId = Number(categoriaId)

  let chamados = await Ticket.findAll({
    where,
    include: INCLUDE_BASICO,
    order: [['criadoEm', 'DESC']],
  })

  const termo = normalizar(busca)
  if (termo) {
    chamados = chamados.filter(
      (t) => normalizar(t.titulo).includes(termo) || normalizar(t.descricao).includes(termo),
    )
  }

  res.json(chamados.map(chamadoPublico))
}

export async function montarDetalhe(id, user) {
  const chamado = await buscarChamadoVisivel(id, user, [
    ...INCLUDE_BASICO,
    {
      association: 'historico',
      include: [{ association: 'usuario', attributes: ['id', 'nome'] }],
    },
    {
      association: 'comentarios',
      include: [{ association: 'autor', attributes: ['id', 'nome', 'perfil'] }],
    },
    {
      association: 'anexos',
      include: [{ association: 'enviadoPor', attributes: ['id', 'nome'] }],
    },
  ])

  const porData = (a, b) => a.criadoEm - b.criadoEm || a.id - b.id

  return {
    ...chamadoPublico(chamado),
    proximosStatus: proximosStatus(chamado, user),
    comentarios: chamado.comentarios.sort(porData).map(comentarioPublico),
    anexos: chamado.anexos.sort(porData).map(anexoPublico),
    historico: chamado.historico
      .sort(porData)
      .map((h) => ({
        id: h.id,
        acao: h.acao,
        descricao: h.descricao,
        de: h.de,
        para: h.para,
        usuario: { id: h.usuario.id, nome: h.usuario.nome },
        criadoEm: h.criadoEm,
      })),
  }
}

export async function detalhar(req, res) {
  res.json(await montarDetalhe(req.params.id, req.user))
}

export async function criar(req, res) {
  const titulo = String(req.body.titulo || '').trim()
  const descricao = String(req.body.descricao || '').trim()
  const prioridade = req.body.prioridade || 'media'
  const categoriaId = Number(req.body.categoriaId)

  if (titulo.length < 3) throw new HttpError(400, 'O título deve ter pelo menos 3 caracteres.')
  if (titulo.length > 120) throw new HttpError(400, 'O título deve ter no máximo 120 caracteres.')
  if (descricao.length < 10) throw new HttpError(400, 'A descrição deve ter pelo menos 10 caracteres.')
  if (!PRIORIDADES.includes(prioridade)) throw new HttpError(400, 'Prioridade inválida.')
  if (!(await Category.findByPk(categoriaId))) throw new HttpError(400, 'Categoria inválida.')

  const chamado = await sequelize.transaction(async (transaction) => {
    const novo = await Ticket.create(
      {
        titulo,
        descricao,
        prioridade,
        categoriaId,
        status: 'aberto',
        clienteId: req.user.id,
      },
      { transaction },
    )
    await History.create(
      { chamadoId: novo.id, usuarioId: req.user.id, acao: 'criado', descricao: 'Chamado criado' },
      { transaction },
    )
    return novo
  })

  await chamado.reload({ include: INCLUDE_BASICO })
  res.status(201).json(chamadoPublico(chamado))
}