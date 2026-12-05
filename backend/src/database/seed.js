import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import { sequelize, User, Category, Ticket, History } from '../models/index.js'
import { PASTA_UPLOADS } from '../config/upload.js'

const HORA = 60 * 60 * 1000
const haHoras = (h) => new Date(Date.now() - h * HORA)

const USUARIOS = [
  ['Ana Admin', 'admin@teste.com', 'admin'],
  ['Carlos Técnico', 'tecnico@teste.com', 'tecnico'],
  ['Paula Técnica', 'tecnico2@teste.com', 'tecnico'],
  ['Maria Cliente', 'cliente@teste.com', 'cliente'],
  ['João Cliente', 'cliente2@teste.com', 'cliente'],
]

const CATEGORIAS = [
  ['Rede', 'Internet, Wi-Fi e VPN'],
  ['Hardware', 'Computadores, monitores e periféricos'],
  ['Software', 'Instalação e erros de programas'],
  ['Acesso e senhas', 'Contas, permissões e redefinição de senha'],
  ['Impressoras', ''],
]

const CHAMADOS = [
  ['Sem acesso à internet na sala 3', 'Desde a manhã nenhum computador da sala 3 abre sites.', 1, 'alta', 'em_andamento', 4, 2, 30],
  ['Computador não liga', 'Aperto o botão e nada acontece, nem as luzes acendem.', 2, 'critica', 'aberto', 4, null, 3],
  ['Instalar pacote Office', 'Preciso do Word e do Excel instalados na minha máquina.', 3, 'baixa', 'resolvido', 4, 2, 120, 6],
  ['Esqueci minha senha do sistema', 'Não consigo entrar e o e-mail de recuperação não chega.', 4, 'media', 'resolvido', 5, 3, 96, 1.5],
  ['Impressora com papel atolado', 'A impressora do corredor trava sempre na bandeja 2.', 5, 'baixa', 'fechado', 5, 3, 200, 26],
  ['Wi-Fi instável no 2º andar', 'A conexão cai várias vezes por hora, principalmente à tarde.', 1, 'alta', 'aguardando', 5, 2, 50],
  ['Monitor piscando', 'A tela pisca a cada poucos segundos, atrapalha o trabalho.', 2, 'media', 'aberto', 5, null, 10],
  ['Erro ao abrir planilha', 'Aparece uma mensagem de arquivo corrompido ao abrir o relatório.', 3, 'media', 'em_andamento', 4, 3, 20],
  ['Acesso à pasta compartilhada', 'Preciso de permissão para a pasta do financeiro.', 4, 'baixa', 'resolvido', 4, 2, 72, 3],
  ['Impressora não imprime colorido', 'Só sai preto e branco, mesmo escolhendo a opção colorida.', 5, 'media', 'aberto', 4, null, 5],
  ['VPN não conecta', 'Trabalhando de casa, a VPN dá erro de tempo esgotado.', 1, 'critica', 'em_andamento', 5, 2, 8],
  ['Teclado com teclas falhando', 'As teclas A e S às vezes não registram o que digito.', 2, 'baixa', 'resolvido', 5, 3, 150, 48],
]

async function seed() {
  await sequelize.sync({ force: true })

  for (const arquivo of fs.readdirSync(PASTA_UPLOADS)) {
    if (arquivo !== '.gitkeep') fs.rmSync(path.join(PASTA_UPLOADS, arquivo))
  }

  const senhaHash = await bcrypt.hash('123456', 10)
  await User.bulkCreate(USUARIOS.map(([nome, email, perfil]) => ({ nome, email, perfil, senhaHash })))
  await Category.bulkCreate(CATEGORIAS.map(([nome, descricao]) => ({ nome, descricao })))

  for (const [titulo, descricao, categoriaId, prioridade, status, clienteId, tecnicoId, abertoHa, durH] of CHAMADOS) {
    const criadoEm = haHoras(abertoHa)
    const ticket = await Ticket.create(
      {
        titulo,
        descricao,
        categoriaId,
        prioridade,
        status,
        clienteId,
        tecnicoId,
        criadoEm,
        atualizadoEm: criadoEm,
        resolvidoEm: durH ? new Date(criadoEm.getTime() + durH * HORA) : null,
      },
      { silent: true },
    )
    await History.create({
      chamadoId: ticket.id,
      usuarioId: clienteId,
      acao: 'criado',
      descricao: 'Chamado criado',
      criadoEm,
    })
  }

  console.log('Banco recriado com dados de teste. Senha de todos os usuários: 123456')
  console.log('  admin@teste.com · tecnico@teste.com · tecnico2@teste.com · cliente@teste.com · cliente2@teste.com')
  await sequelize.close()
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})