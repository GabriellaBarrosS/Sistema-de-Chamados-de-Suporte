const SUPORTE = ['tecnico', 'admin']

export const TRANSICOES = {
  aberto: {
    em_andamento: SUPORTE,
  },
  em_andamento: {
    aguardando: SUPORTE,
    resolvido: SUPORTE,
  },
  aguardando: {
    em_andamento: SUPORTE,
    resolvido: SUPORTE,
  },
  resolvido: {
    fechado: ['cliente', ...SUPORTE],
    aberto: ['cliente'],
    em_andamento: SUPORTE,
  },
  fechado: {
    aberto: SUPORTE,
  },
}

export function podeAtuar(chamado, user) {
  if (user.perfil === 'tecnico') return !chamado.tecnicoId || chamado.tecnicoId === user.id
  return true
}

export function proximosStatus(chamado, user) {
  if (!podeAtuar(chamado, user)) return []
  const opcoes = TRANSICOES[chamado.status] || {}
  return Object.keys(opcoes).filter((status) => opcoes[status].includes(user.perfil))
}