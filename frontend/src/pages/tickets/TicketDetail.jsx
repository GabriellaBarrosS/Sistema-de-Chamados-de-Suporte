import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  getTicket,
  changeStatus,
  changePriority,
  addComment,
  uploadAttachment,
  openAttachment,
  downloadAttachment,
} from '../../services/ticketService'
import { getErrorMessage } from '../../services/api'
import { STATUS, PRIORIDADES } from '../../constants'
import Button from '../../components/ui/Button'
import { Select, Textarea } from '../../components/ui/Input'
import { StatusBadge, PriorityBadge, RoleBadge } from '../../components/ui/Badge'

const PRIORIDADE_OPTIONS = Object.entries(PRIORIDADES).map(([value, p]) => ({ value, label: p.label }))

// Data no formato "13/11/2026 às 08:30"
const formatarData = (iso) => {
  const d = new Date(iso)
  return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

// Tamanho em bytes para "420.0 KB" ou "1.2 MB"
const formatarTamanho = (bytes) =>
  bytes < 1024 * 1024 ? (bytes / 1024).toFixed(1) + ' KB' : (bytes / 1024 / 1024).toFixed(1) + ' MB'

// Texto do botão conforme o destino, o status atual e quem está logado
function rotuloAcao(destino, chamado, perfil) {
  switch (destino) {
    case 'em_andamento':
      return chamado.status === 'aberto' ? 'Iniciar atendimento' : 'Retomar atendimento'
    case 'aguardando':
      return 'Aguardar retorno'
    case 'resolvido':
      return 'Marcar como resolvido'
    case 'fechado':
      return perfil === 'cliente' ? 'Confirmar solução e fechar' : 'Encerrar chamado'
    case 'aberto':
      return perfil === 'cliente' ? 'Problema persiste (reabrir)' : 'Reabrir chamado'
    default:
      return STATUS[destino]?.label || destino
  }
}

// Reabrir e aguardar são ações secundárias; as que fazem o chamado avançar ficam em destaque
const varianteAcao = (destino) => (destino === 'aberto' || destino === 'aguardando' ? 'secondary' : 'primary')

export default function TicketDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const inputArquivo = useRef(null)

  // Chamado completo vindo da API: dados + proximosStatus + comentarios + anexos + historico
  const [chamado, setChamado] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [novoComentario, setNovoComentario] = useState('')

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro('')
    try {
      setChamado(await getTicket(id))
    } catch (err) {
      setErro(getErrorMessage(err, 'Não foi possível carregar o chamado.'))
    } finally {
      setCarregando(false)
    }
  }, [id])

  useEffect(() => {
    carregar()
  }, [carregar])

  // Roda uma ação na API, mostra o erro (se houver) e trava os botões enquanto isso
  const executar = async (acao) => {
    setSalvando(true)
    setErro('')
    try {
      await acao()
    } catch (err) {
      setErro(getErrorMessage(err, 'Não foi possível concluir a ação.'))
    } finally {
      setSalvando(false)
    }
  }

  if (carregando && !chamado) return <p className="muted">Carregando...</p>
  if (!chamado) {
    return (
      <>
        <div className="page-header">
          <h1 className="page-title">Chamado</h1>
          <Button variant="secondary" onClick={() => navigate(-1)}>
            Voltar
          </Button>
        </div>
        <div className="alert alert-error">{erro}</div>
      </>
    )
  }

  // O que a tela mostra para quem está logado. As regras de verdade ficam na API:
  // aqui só escondemos o que ela recusaria.
  const perfil = user.perfil
  const ehSuporte = perfil === 'tecnico' || perfil === 'admin'
  const comOutroTecnico = perfil === 'tecnico' && chamado.tecnico && chamado.tecnico.id !== user.id
  const fechado = chamado.status === 'fechado'
  const podeParticipar = !fechado && !comOutroTecnico // comentar e anexar
  const podeMudarPrioridade = ehSuporte && podeParticipar

  const handleAlterarStatus = (novoStatus) =>
    executar(async () => setChamado(await changeStatus(chamado.id, novoStatus)))

  const handleAlterarPrioridade = (e) =>
    executar(async () => setChamado(await changePriority(chamado.id, e.target.value)))

  const handleUploadAnexo = (e) => {
    const arquivo = e.target.files[0]
    e.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!arquivo) return
    // Depois do envio, recarrega para o anexo e o registro no histórico aparecerem
    executar(async () => {
      await uploadAttachment(chamado.id, arquivo)
      setChamado(await getTicket(chamado.id))
    })
  }

  const handleEnviarComentario = (e) => {
    e.preventDefault()
    if (!novoComentario.trim()) return
    executar(async () => {
      const comentario = await addComment(chamado.id, novoComentario)
      setChamado((prev) => ({ ...prev, comentarios: [...prev.comentarios, comentario] }))
      setNovoComentario('')
    })
  }

  const handleAbrirAnexo = (anexo, baixar) =>
    (baixar ? downloadAttachment(anexo) : openAttachment(anexo)).catch((err) =>
      setErro(getErrorMessage(err, 'Não foi possível abrir o anexo.')),
    )

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">
          Chamado #{chamado.id}: {chamado.titulo}
        </h1>
        <Button variant="secondary" onClick={() => navigate(-1)}>
          Voltar
        </Button>
      </div>

      {erro && (
        <div className="alert alert-error" role="alert">
          {erro}
        </div>
      )}

      <div className="detail-grid">
        {/* Coluna principal: descrição e conversa */}
        <div>
          <section className="card" aria-labelledby="titulo-descricao">
            <h2 id="titulo-descricao">Descrição</h2>
            <p className="text-block">{chamado.descricao}</p>
          </section>

          <section className="card" aria-labelledby="titulo-comentarios">
            <h2 id="titulo-comentarios">Comentários ({chamado.comentarios.length})</h2>

            {chamado.comentarios.length === 0 ? (
              <p className="muted">Nenhum comentário ainda.</p>
            ) : (
              <ul className="comment-list">
                {chamado.comentarios.map((c) => (
                  <li key={c.id} className={c.autor.perfil !== 'cliente' ? 'suporte' : ''}>
                    <div className="comment-header">
                      <span>
                        <strong>{c.autor.nome}</strong> <RoleBadge perfil={c.autor.perfil} />
                      </span>
                      <time dateTime={c.criadoEm}>{formatarData(c.criadoEm)}</time>
                    </div>
                    <p>{c.mensagem}</p>
                  </li>
                ))}
              </ul>
            )}

            {podeParticipar && (
              <form onSubmit={handleEnviarComentario}>
                <Textarea
                  label="Novo comentário"
                  name="comentario"
                  rows={3}
                  value={novoComentario}
                  onChange={(e) => setNovoComentario(e.target.value)}
                />
                <div className="form-actions">
                  <Button type="submit" disabled={salvando || !novoComentario.trim()}>
                    Enviar comentário
                  </Button>
                </div>
              </form>
            )}
          </section>
        </div>

        {/* Coluna lateral: dados, ações, anexos e histórico */}
        <div>
          <section className="card" aria-labelledby="titulo-informacoes">
            <h2 id="titulo-informacoes">Informações</h2>
            <dl className="info-list">
              <dt>Status</dt>
              <dd>
                <StatusBadge status={chamado.status} />
              </dd>
              {!podeMudarPrioridade && (
                <>
                  <dt>Prioridade</dt>
                  <dd>
                    <PriorityBadge prioridade={chamado.prioridade} />
                  </dd>
                </>
              )}
              <dt>Categoria</dt>
              <dd>{chamado.categoria?.nome || '-'}</dd>
              <dt>Cliente</dt>
              <dd>{chamado.cliente?.nome || '-'}</dd>
              <dt>Técnico</dt>
              <dd>{chamado.tecnico?.nome || 'Não atribuído'}</dd>
              <dt>Aberto em</dt>
              <dd>{formatarData(chamado.criadoEm)}</dd>
              {chamado.resolvidoEm && (
                <>
                  <dt>Resolvido em</dt>
                  <dd>{formatarData(chamado.resolvidoEm)}</dd>
                </>
              )}
            </dl>

            {podeMudarPrioridade && (
              <Select
                label="Prioridade"
                name="prioridade"
                value={chamado.prioridade}
                onChange={handleAlterarPrioridade}
                options={PRIORIDADE_OPTIONS}
                disabled={salvando}
              />
            )}
          </section>

          {/* Os botões vêm da lista proximosStatus calculada pela API */}
          <section className="card" aria-labelledby="titulo-acoes">
            <h2 id="titulo-acoes">Ações</h2>
            {chamado.proximosStatus.length > 0 ? (
              <div className="actions">
                {chamado.proximosStatus.map((destino) => (
                  <Button
                    key={destino}
                    variant={varianteAcao(destino)}
                    onClick={() => handleAlterarStatus(destino)}
                    disabled={salvando}
                  >
                    {rotuloAcao(destino, chamado, perfil)}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="muted">
                {fechado
                  ? 'Este chamado já foi finalizado.'
                  : comOutroTecnico
                    ? `Este chamado está sendo atendido por ${chamado.tecnico.nome}.`
                    : 'Aguardando atendimento do suporte.'}
              </p>
            )}
          </section>

          <section className="card" aria-labelledby="titulo-anexos">
            <h2 id="titulo-anexos">Anexos ({chamado.anexos.length})</h2>

            {chamado.anexos.length === 0 ? (
              <p className="muted">Nenhum anexo enviado.</p>
            ) : (
              <ul className="file-list">
                {chamado.anexos.map((anexo) => (
                  <li key={anexo.id}>
                    <div>
                      <strong>{anexo.nome}</strong>
                      <div className="muted">
                        {formatarTamanho(anexo.tamanho)} · {anexo.enviadoPor.nome}
                      </div>
                    </div>
                    <div className="row-actions">
                      <Button
                        variant="secondary"
                        onClick={() => handleAbrirAnexo(anexo, false)}
                        aria-label={`Visualizar ${anexo.nome}`}
                      >
                        Visualizar
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => handleAbrirAnexo(anexo, true)}
                        aria-label={`Baixar ${anexo.nome}`}
                      >
                        Baixar
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {podeParticipar && (
              <>
                {/* O input fica escondido; o botão (alcançável pelo teclado) abre a janela de arquivos */}
                <input
                  ref={inputArquivo}
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp,application/pdf"
                  onChange={handleUploadAnexo}
                  hidden
                />
                <Button variant="secondary" onClick={() => inputArquivo.current.click()} loading={salvando}>
                  Anexar arquivo
                </Button>
                <p className="muted hint">Imagem (PNG, JPG, GIF, WEBP) ou PDF, até 5 MB.</p>
              </>
            )}
          </section>

          <section className="card" aria-labelledby="titulo-historico">
            <h2 id="titulo-historico">Histórico</h2>
            <ol className="timeline">
              {chamado.historico.map((item) => (
                <li key={item.id}>
                  <strong>{item.descricao}</strong>
                  <div className="muted">
                    {item.usuario.nome} · <time dateTime={item.criadoEm}>{formatarData(item.criadoEm)}</time>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </>
  )
}
