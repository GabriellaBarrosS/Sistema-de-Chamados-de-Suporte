import bcrypt from 'bcryptjs'
import { User } from '../models/index.js'
import HttpError from '../utils/HttpError.js'
import { gerarToken } from '../utils/token.js'
import { EMAIL_VALIDO, SENHA_MINIMA } from '../utils/validacao.js'

export const usuarioPublico = (u) => ({ id: u.id, nome: u.nome, email: u.email, perfil: u.perfil })

export async function login(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase()
  const senha = String(req.body.senha || '')
  if (!email || !senha) throw new HttpError(400, 'Informe e-mail e senha.')

  const user = await User.scope('comSenha').findOne({ where: { email } })

  if (!user || !(await bcrypt.compare(senha, user.senhaHash))) {
    throw new HttpError(401, 'E-mail ou senha inválidos.')
  }

  res.json({ token: gerarToken(user), user: usuarioPublico(user) })
}

export async function register(req, res) {
  const nome = String(req.body.nome || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const senha = String(req.body.senha || '')

  if (!nome || !email || !senha) throw new HttpError(400, 'Preencha nome, e-mail e senha.')
  if (!EMAIL_VALIDO.test(email)) throw new HttpError(400, 'E-mail inválido.')
  if (senha.length < SENHA_MINIMA) throw new HttpError(400, `A senha deve ter ao menos ${SENHA_MINIMA} caracteres.`)
  if (await User.findOne({ where: { email } })) throw new HttpError(409, 'E-mail já cadastrado.')

  const user = await User.create({
    nome,
    email,
    perfil: 'cliente',
    senhaHash: await bcrypt.hash(senha, 10),
  })

  res.status(201).json(usuarioPublico(user))
}

export function me(req, res) {
  res.json(usuarioPublico(req.user))
}