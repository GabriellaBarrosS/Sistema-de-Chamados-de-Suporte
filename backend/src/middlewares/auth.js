import HttpError from '../utils/HttpError.js'
import { verificarToken } from '../utils/token.js'
import { User } from '../models/index.js'

export async function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ')
  if (tipo !== 'Bearer' || !token) {
    throw new HttpError(401, 'Faça login para continuar.')
  }

  let payload
  try {
    payload = verificarToken(token)
  } catch {
    throw new HttpError(401, 'Sessão expirada. Faça login novamente.')
  }

  const user = await User.findByPk(payload.sub)
  if (!user) throw new HttpError(401, 'Sessão expirada. Faça login novamente.')

  req.user = user
  next()
}

export function exigirPerfil(...perfis) {
  return (req, res, next) => {
    if (!perfis.includes(req.user.perfil)) {
      throw new HttpError(403, 'Você não tem permissão para esta ação.')
    }
    next()
  }
}