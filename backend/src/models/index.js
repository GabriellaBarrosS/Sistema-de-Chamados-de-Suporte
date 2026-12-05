import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'
import { PERFIS, STATUS, PRIORIDADES } from './constants.js'

const opcoes = { timestamps: true, createdAt: 'criadoEm', updatedAt: 'atualizadoEm' }

export const User = sequelize.define(
  'User',
  {
    nome: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    senhaHash: { type: DataTypes.STRING, allowNull: false },
    perfil: { type: DataTypes.ENUM(...PERFIS), allowNull: false, defaultValue: 'cliente' },
  },
  {
    ...opcoes,
    tableName: 'usuarios',
    defaultScope: { attributes: { exclude: ['senhaHash'] } }, // nunca devolve a senha
    scopes: { comSenha: { attributes: { include: ['senhaHash'] } } },
  },
)

export const Category = sequelize.define(
  'Category',
  {
    nome: { type: DataTypes.STRING, allowNull: false, unique: true },
    descricao: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
  },
  { ...opcoes, tableName: 'categorias' },
)

export const Ticket = sequelize.define(
  'Ticket',
  {
    titulo: { type: DataTypes.STRING(120), allowNull: false },
    descricao: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.ENUM(...STATUS), allowNull: false, defaultValue: 'aberto' },
    prioridade: { type: DataTypes.ENUM(...PRIORIDADES), allowNull: false, defaultValue: 'media' },
    resolvidoEm: { type: DataTypes.DATE, allowNull: true },
  },
  { ...opcoes, tableName: 'chamados' },
)

export const Comment = sequelize.define(
  'Comment',
  {
    mensagem: { type: DataTypes.TEXT, allowNull: false },
  },
  { ...opcoes, tableName: 'comentarios' },
)

export const Attachment = sequelize.define(
  'Attachment',
  {
    nome: { type: DataTypes.STRING, allowNull: false }, // nome original
    arquivo: { type: DataTypes.STRING, allowNull: false }, // nome salvo em disco
    mimetype: { type: DataTypes.STRING, allowNull: false },
    tamanho: { type: DataTypes.INTEGER, allowNull: false }, // em bytes
  },
  { ...opcoes, tableName: 'anexos' },
)

export const History = sequelize.define(
  'History',
  {
    acao: { type: DataTypes.STRING, allowNull: false }, // ex.: 'status', 'prioridade', 'criado'
    descricao: { type: DataTypes.STRING, allowNull: false }, // texto pronto para a timeline
    de: { type: DataTypes.STRING, allowNull: true },
    para: { type: DataTypes.STRING, allowNull: true },
  },
  { ...opcoes, updatedAt: false, tableName: 'historico' },
)

Ticket.belongsTo(Category, { as: 'categoria', foreignKey: { name: 'categoriaId', allowNull: false } })
Ticket.belongsTo(User, { as: 'cliente', foreignKey: { name: 'clienteId', allowNull: false } })
Ticket.belongsTo(User, { as: 'tecnico', foreignKey: { name: 'tecnicoId', allowNull: true } })
Category.hasMany(Ticket, { foreignKey: 'categoriaId' })

Ticket.hasMany(Comment, { as: 'comentarios', foreignKey: { name: 'chamadoId', allowNull: false }, onDelete: 'CASCADE' })
Comment.belongsTo(Ticket, { foreignKey: 'chamadoId' })
Comment.belongsTo(User, { as: 'autor', foreignKey: { name: 'autorId', allowNull: false } })

Ticket.hasMany(Attachment, { as: 'anexos', foreignKey: { name: 'chamadoId', allowNull: false }, onDelete: 'CASCADE' })
Attachment.belongsTo(Ticket, { foreignKey: 'chamadoId' })
Attachment.belongsTo(User, { as: 'enviadoPor', foreignKey: { name: 'usuarioId', allowNull: false } })

Ticket.hasMany(History, { as: 'historico', foreignKey: { name: 'chamadoId', allowNull: false }, onDelete: 'CASCADE' })
History.belongsTo(Ticket, { foreignKey: 'chamadoId' })
History.belongsTo(User, { as: 'usuario', foreignKey: { name: 'usuarioId', allowNull: false } })

export { sequelize }