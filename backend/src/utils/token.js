import jwt from 'jsonwebtoken'

export function gerarToken(user) {
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  })
}

export function verificarToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET)
}