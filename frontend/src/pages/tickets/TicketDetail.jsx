import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  getTicket,
  changeStatus,
  changePriority,
  addComment,
  uploadAttachment,
  openAttachment,
  downloadAttachment,
} from '../../services/ticketService';
import { getErrorMessage } from '../../services/api';
import { STATUS, PRIORIDADES, ROLE_LABELS } from '../../constants';
import '../../styles/TicketDetail.css';

const formatarData = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

const formatarTamanho = (bytes) =>
  bytes < 1024 * 1024 ? (bytes / 1024).toFixed(1) + ' KB' : (bytes / 1024 / 1024).toFixed(1) + ' MB';

const corPrioridade = {
  baixa: '#28a745',
  media: '#ffc107',
  alta: '#fd7e14',
  critica: 'red',
};

const classeBotao = {
  aberto: 'btn-aberto',
  em_andamento: 'btn-andamento',
  aguardando: 'btn-aguardando',
  resolvido: 'btn-resolvido',
  fechado: 'btn-fechado',
};

function rotuloAcao(destino, chamado, perfil) {
  switch (destino) {
    case 'em_andamento':
      return chamado.status === 'aberto' ? 'Iniciar Atendimento (Em Andamento)' : 'Retomar Atendimento';
    case 'aguardando':
      return 'Aguardar Retorno';
    case 'resolvido':
      return 'Marcar como Resolvido';
    case 'fechado':
      return perfil === 'cliente' ? 'Confirmar Solução e Fechar' : 'Encerrar Chamado (Fechado)';
    case 'aberto':
      return perfil === 'cliente' ? 'Problema Persiste (Reabrir)' : 'Reabrir Chamado';
    default:
      return STATUS[destino]?.label || destino;
  }
}

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [chamado, setChamado] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const [novoComentario, setNovoComentario] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      setChamado(await getTicket(id));
    } catch (err) {
      setErro(getErrorMessage(err, 'Não foi possível carregar o chamado.'));
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const executar = async (acao) => {
    setSalvando(true);
    setErro('');
    try {
      await acao();
    } catch (err) {
      setErro(getErrorMessage(err, 'Não foi possível concluir a ação.'));
    } finally {
      setSalvando(false);
    }
  };

  if (carregando && !chamado) return <p className="muted">Carregando...</p>;
  if (!chamado) {
    return (
      <div className="ticket-detail-wrapper">
        <div className="alert alert-error">{erro}</div>
        <button className="voltar" onClick={() => navigate(-1)}>
          ← Voltar
        </button>
      </div>
    );
  }

  const perfil = user.perfil;
  const ehSuporte = perfil === 'tecnico' || perfil === 'admin';
  const comOutroTecnico = perfil === 'tecnico' && chamado.tecnico && chamado.tecnico.id !== user.id;
  const fechado = chamado.status === 'fechado';
  const podeParticipar = !fechado && !comOutroTecnico; 
  const podeMudarPrioridade = ehSuporte && podeParticipar;

  const handleAlterarStatus = (novoStatus) =>
    executar(async () => setChamado(await changeStatus(chamado.id, novoStatus)));

  const handleAlterarPrioridade = (novaPrioridade) =>
    executar(async () => setChamado(await changePriority(chamado.id, novaPrioridade)));

  const handleUploadAnexo = (e) => {
    const arquivo = e.target.files[0];
    e.target.value = '';
    if (!arquivo) return;
    executar(async () => {
      await uploadAttachment(chamado.id, arquivo);
      setChamado(await getTicket(chamado.id));
    });
  };

  const handleEnviarComentario = (e) => {
    e.preventDefault();
    if (!novoComentario.trim()) return;
    executar(async () => {
      const comentario = await addComment(chamado.id, novoComentario);
      setChamado((prev) => ({ ...prev, comentarios: [...prev.comentarios, comentario] }));
      setNovoComentario('');
    });
  };

  const handleAbrirAnexo = (anexo, baixar) =>
    (baixar ? downloadAttachment(anexo) : openAttachment(anexo)).catch((err) =>
      setErro(getErrorMessage(err, 'Não foi possível abrir o anexo.')),
    );

  return (
    <div className="ticket-detail-wrapper">
      <div className="container">
        <button className="voltar" onClick={() => navigate(-1)}>
          ← Voltar
        </button>

        {erro && <div className="alert alert-error">{erro}</div>}

        <h2>
          Chamado #{chamado.id}: {chamado.titulo}
        </h2>

        <div className="info-grupo">
          <label>Descrição:</label>
          <p>{chamado.descricao}</p>
        </div>

        <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
          <div className="info-grupo">
            <label>Status Atual:</label>
            <span style={{ fontWeight: 'bold', color: '#007bff' }}>{STATUS[chamado.status]?.label}</span>
          </div>

          <div className="info-grupo">
            <label>Prioridade Atual:</label>
            {podeMudarPrioridade ? (
              <select
                value={chamado.prioridade}
                onChange={(e) => handleAlterarPrioridade(e.target.value)}
                disabled={salvando}
                style={{ padding: '4px 8px', fontWeight: 'bold', color: corPrioridade[chamado.prioridade] }}
              >
                {Object.entries(PRIORIDADES).map(([valor, p]) => (
                  <option key={valor} value={valor}>
                    {p.label}
                  </option>
                ))}
              </select>
            ) : (
              <span style={{ color: corPrioridade[chamado.prioridade], fontWeight: 'bold' }}>
                {PRIORIDADES[chamado.prioridade]?.label}
              </span>
            )}
          </div>

          <div className="info-grupo">
            <label>Categoria:</label>
            <span>{chamado.categoria?.nome || '-'}</span>
          </div>

          <div className="info-grupo">
            <label>Cliente:</label>
            <span>{chamado.cliente?.nome || '-'}</span>
          </div>

          <div className="info-grupo">
            <label>Técnico:</label>
            <span>{chamado.tecnico?.nome || 'Não atribuído'}</span>
          </div>
        </div>

        <div className="acoes">
          <label style={{ marginBottom: '8px', display: 'block', fontWeight: 'bold' }}>
            Ações Disponíveis ({ROLE_LABELS[perfil]}):
          </label>

          {chamado.proximosStatus.map((destino) => (
            <button
              key={destino}
              className={`btn ${classeBotao[destino]}`}
              onClick={() => handleAlterarStatus(destino)}
              disabled={salvando}
            >
              {rotuloAcao(destino, chamado, perfil)}
            </button>
          ))}

          {chamado.proximosStatus.length === 0 && (
            <span style={{ fontSize: '13px', color: '#666' }}>
              {fechado
                ? 'Este chamado já foi finalizado.'
                : comOutroTecnico
                  ? `Este chamado está sendo atendido por ${chamado.tecnico.nome}.`
                  : 'Aguardando atendimento do suporte para liberar ações de encerramento.'}
            </span>
          )}
        </div>

        <h3>Anexos ({chamado.anexos.length})</h3>
        <div className="anexos-box">
          {podeParticipar && (
            <label className="upload-label">
              {salvando ? 'Enviando...' : '+ Anexar Arquivo (Imagem / PDF)'}
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleUploadAnexo}
                disabled={salvando}
                style={{ display: 'none' }}
              />
            </label>
          )}

          {chamado.anexos.length === 0 ? (
            <p style={{ fontSize: '14px', color: '#666', margin: 0 }}>Nenhum anexo enviado.</p>
          ) : (
            chamado.anexos.map((anexo) => (
              <div key={anexo.id} className="anexo-item">
                <div>
                  <strong style={{ fontSize: '14px' }}>{anexo.nome}</strong>
                  <div style={{ fontSize: '12px', color: '#777' }}>
                    {formatarTamanho(anexo.tamanho)} • Enviado por {anexo.enviadoPor.nome}
                  </div>
                </div>
                <div className="anexo-links">
                  <button type="button" onClick={() => handleAbrirAnexo(anexo, false)}>
                    Visualizar
                  </button>
                  <button type="button" onClick={() => handleAbrirAnexo(anexo, true)}>
                    Download
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <h3>Comentários ({chamado.comentarios.length})</h3>
        <div className="comentarios-lista">
          {chamado.comentarios.length === 0 && (
            <p style={{ fontSize: '14px', color: '#666', margin: 0 }}>Nenhum comentário ainda.</p>
          )}
          {chamado.comentarios.map((c) => (
            <div key={c.id} className={`comentario-card ${c.autor.perfil !== 'cliente' ? 'analista' : ''}`}>
              <div className="comentario-header">
                <span>
                  <strong>{c.autor.nome}</strong>
                  <span className="badge-perfil">{ROLE_LABELS[c.autor.perfil]}</span>
                </span>
                <span>{formatarData(c.criadoEm)}</span>
              </div>
              <p style={{ margin: 0, fontSize: '14px' }}>{c.mensagem}</p>
            </div>
          ))}
        </div>

        {podeParticipar && (
          <form className="comentario-form" onSubmit={handleEnviarComentario}>
            <textarea
              rows="3"
              placeholder="Escreva um comentário..."
              value={novoComentario}
              onChange={(e) => setNovoComentario(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={salvando || !novoComentario.trim()}>
              Enviar Comentário
            </button>
          </form>
        )}

        <h3>Histórico de Alterações (Timeline)</h3>
        <div className="timeline">
          {chamado.historico.map((item) => (
            <div key={item.id} className="timeline-item">
              <strong>{item.descricao}</strong> por {item.usuario.nome}
              <div className="timeline-data">{formatarData(item.criadoEm)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}