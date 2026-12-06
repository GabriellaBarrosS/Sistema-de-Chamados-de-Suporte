import { fn, col, Op } from 'sequelize'
import { Ticket, Category } from '../models/index.js'
import { STATUS, PRIORIDADES } from '../models/constants.js'

const HORA_EM_MS = 60 * 60 * 1000

function filtroDoPerfil(user) {
  if (user.perfil === 'cliente') return { clienteId: user.id }
  if (user.perfil === 'tecnico') return { tecnicoId: user.id }
  return {}
}

async function contarPor(coluna, where) {
  const linhas = await Ticket.findAll({
    where,
    attributes: [coluna, [fn('COUNT', col('id')), 'total']],
    group: [coluna],
    raw: true,
  })
  return Object.fromEntries(linhas.map((l) => [l[coluna], Number(l.total)]))
}

const comTodas = (chaves, contagem) => Object.fromEntries(chaves.map((k) => [k, contagem[k] ?? 0]))

export async function resumo(req, res) {
  const where = filtroDoPerfil(req.user)

  const [porStatus, porPrioridade, porCategoriaId, categorias, resolvidos] = await Promise.all([
    contarPor('status', where),
    contarPor('prioridade', where),
    contarPor('categoriaId', where),
    Category.findAll({ attributes: ['id', 'nome'], order: [['nome', 'ASC']] }),
    Ticket.findAll({
      where: { ...where, resolvidoEm: { [Op.ne]: null } },
      attributes: ['criadoEm', 'resolvidoEm'],
    }),
  ])

  let tempoMedioAtendimentoHoras = null
  if (resolvidos.length) {
    const somaMs = resolvidos.reduce((soma, t) => soma + (t.resolvidoEm - t.criadoEm), 0)
    tempoMedioAtendimentoHoras = Math.round((somaMs / resolvidos.length / HORA_EM_MS) * 100) / 100
  }

  const statusCompleto = comTodas(STATUS, porStatus)

  res.json({
    total: Object.values(statusCompleto).reduce((a, b) => a + b, 0),
    porStatus: statusCompleto,
    porPrioridade: comTodas(PRIORIDADES, porPrioridade),
    porCategoria: categorias.map((c) => ({ id: c.id, nome: c.nome, total: porCategoriaId[c.id] ?? 0 })),
    tempoMedioAtendimentoHoras,
  })
}