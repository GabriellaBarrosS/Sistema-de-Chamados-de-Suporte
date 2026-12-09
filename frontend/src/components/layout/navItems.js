import {
  Ticket,
  PlusCircle,
  BarChart3,
  Inbox,
  ClipboardCheck,
  LayoutDashboard,
  Users,
  Tags,
  FolderKanban,
} from 'lucide-react'
import { ROLES } from '../../constants'

// Itens do menu e perfis que podem vê-los
export const NAV_ITEMS = [
  { to: '/chamados', label: 'Meus chamados', icon: Ticket, roles: [ROLES.CLIENTE] },
  { to: '/chamados/novo', label: 'Abrir chamado', icon: PlusCircle, roles: [ROLES.CLIENTE] },
  { to: '/resumo', label: 'Meu resumo', icon: BarChart3, roles: [ROLES.CLIENTE] },
  { to: '/fila', label: 'Fila de atendimento', icon: Inbox, roles: [ROLES.TECNICO] },
  { to: '/atendimentos', label: 'Meus atendimentos', icon: ClipboardCheck, roles: [ROLES.TECNICO] },
  { to: '/resumo-atendimentos', label: 'Resumo dos atendimentos', icon: BarChart3, roles: [ROLES.TECNICO] },
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: [ROLES.ADMIN] },
  { to: '/admin/usuarios', label: 'Usuários', icon: Users, roles: [ROLES.ADMIN] },
  { to: '/admin/categorias', label: 'Categorias', icon: Tags, roles: [ROLES.ADMIN] },
  { to: '/admin/chamados', label: 'Todos os chamados', icon: FolderKanban, roles: [ROLES.ADMIN] },
]
