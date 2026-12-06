import bcrypt from 'bcryptjs'
import { Op } from 'sequelize'
import { User, Ticket } from '../models/index.js'
import { PERFIS } from '../models/constants.js'
import HttpError from '../utils/HttpError.js'
import { EMAIL_VALIDO, SENHA_MINIMA } from '../utils/validacao.js'
import { usuarioPublico } from './authController.js'

async function buscarUsuario(id) {
  const user = await User.findByPk(id)
  if (!user) throw new HttpError(404, 'Usuário não encontrado.')
  return user
}

export async function listar(req, res) {
  const users = await User.findAll({ order: [['nome', 'ASC']] })
  res.json(users.map(usuarioPublico))
}

export async function criar(req, res) {
  const nome = String(req.body.nome || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const senha = String(req.body.senha || '')
  const { perfil } = req.body

  if (!nome || !email || !senha) throw new HttpError(400, 'Preencha nome, e-mail e senha.')
  if (!EMAIL_VALIDO.test(email)) throw new HttpError(400, 'E-mail inválido.')
  if (senha.length < SENHA_MINIMA) throw new HttpError(400, `A senha deve ter ao menos ${SENHA_MINIMA} caracteres.`)
  if (!PERFIS.includes(perfil)) throw new HttpError(400, 'Perfil inválido.')
  if (await User.findOne({ where: { email } })) throw new HttpError(409, 'E-mail já cadastrado.')

  const user = await User.create({ nome, email, perfil, senhaHash: await bcrypt.hash(senha, 10) })
  res.status(201).json(usuarioPublico(user))
}

export async function atualizar(req, res) {
  const user = await buscarUsuario(req.params.id)
  const { nome, email, perfil, senha } = req.body

  if (nome !== undefined) {
    if (!String(nome).trim()) throw new HttpError(400, 'O nome não pode ficar vazio.')
    user.nome = String(nome).trim()
  }

  if (email !== undefined) {
    const novoEmail = String(email).trim().toLowerCase()
    if (!EMAIL_VALIDO.test(novoEmail)) throw new HttpError(400, 'E-mail inválido.')
    const emUso = await User.findOne({ where: { email: novoEmail, id: { [Op.ne]: user.id } } })
    if (emUso) throw new HttpError(409, 'E-mail já cadastrado.')
    user.email = novoEmail
  }

  if (perfil !== undefined && perfil !== user.perfil) {
    if (!PERFIS.includes(perfil)) throw new HttpError(400, 'Perfil inválido.')
    if (user.id === req.user.id) throw new HttpError(400, 'Você não pode alterar o próprio perfil.')
    user.perfil = perfil
  }

  if (senha) {
    if (String(senha).length < SENHA_MINIMA) throw new HttpError(400, `A senha deve ter ao menos ${SENHA_MINIMA} caracteres.`)
    user.senhaHash = await bcrypt.hash(String(senha), 10)
  }

  await user.save()
  res.json(usuarioPublico(user))
}

export async function excluir(req, res) {
  const user = await buscarUsuario(req.params.id)

  if (user.id === req.user.id) throw new HttpError(400, 'Você não pode excluir o próprio usuário.')

  const temChamados = await Ticket.count({
    where: { [Op.or]: [{ clienteId: user.id }, { tecnicoId: user.id }] },
  })
  if (temChamados) throw new HttpError(409, 'Este usuário possui chamados e não pode ser excluído.')

  await user.destroy()
  res.status(204).end()
}