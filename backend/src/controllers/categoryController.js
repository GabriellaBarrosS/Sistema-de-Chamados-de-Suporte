import { Category, Ticket } from '../models/index.js'
import HttpError from '../utils/HttpError.js'

const categoriaPublica = (c) => ({ id: c.id, nome: c.nome, descricao: c.descricao })

const normalizar = (texto) =>
  String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()

async function nomeEmUso(nome, ignorarId = null) {
  const categorias = await Category.findAll({ attributes: ['id', 'nome'] })
  return categorias.some((c) => c.id !== ignorarId && normalizar(c.nome) === normalizar(nome))
}

async function buscarCategoria(id) {
  const categoria = await Category.findByPk(id)
  if (!categoria) throw new HttpError(404, 'Categoria não encontrada.')
  return categoria
}

export async function listar(req, res) {
  const categorias = await Category.findAll({ order: [['nome', 'ASC']] })
  res.json(categorias.map(categoriaPublica))
}

export async function criar(req, res) {
  const nome = String(req.body.nome || '').trim()
  const descricao = String(req.body.descricao || '').trim()

  if (!nome) throw new HttpError(400, 'Informe o nome da categoria.')
  if (await nomeEmUso(nome)) throw new HttpError(409, 'Categoria já cadastrada.')

  const categoria = await Category.create({ nome, descricao })
  res.status(201).json(categoriaPublica(categoria))
}

export async function atualizar(req, res) {
  const categoria = await buscarCategoria(req.params.id)
  const { nome, descricao } = req.body

  if (nome !== undefined) {
    const novoNome = String(nome).trim()
    if (!novoNome) throw new HttpError(400, 'Informe o nome da categoria.')
    if (await nomeEmUso(novoNome, categoria.id)) throw new HttpError(409, 'Categoria já cadastrada.')
    categoria.nome = novoNome
  }

  if (descricao !== undefined) {
    categoria.descricao = String(descricao || '').trim()
  }

  await categoria.save()
  res.json(categoriaPublica(categoria))
}

export async function excluir(req, res) {
  const categoria = await buscarCategoria(req.params.id)

  const emUso = await Ticket.count({ where: { categoriaId: categoria.id } })
  if (emUso) throw new HttpError(409, 'Esta categoria está em uso por chamados e não pode ser excluída.')

  await categoria.destroy()
  res.status(204).end()
}