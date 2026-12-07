import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ChevronRight,
  Clock3,
  Gauge,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Target,
  UserCheck,
  Users,
  X,
  Zap,
} from "lucide-react";

import DashBoardHeader from "/src/Components/Header/HeaderDashBoard";
import adminBackground from "../../Assets/AdminBackground.png";

import {
  getAdminAlunoDetalhes,
  getAdminAlunos,
  getAdminDashboard,
  updateAdminAlunoAtivo,
} from "/src/Services/admin/adminService.js";

import "/src/Pages/Admin/AdminDashboard.css";

const TODAS_AS_TURMAS = "todas";

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function formatarTempo(valor) {
  const total = Math.round(Number(valor || 0));

  if (!Number.isFinite(total) || total <= 0) {
    return "0 min";
  }

  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);

  if (horas > 0) {
    return `${horas}h ${String(minutos).padStart(2, "0")}m`;
  }

  if (minutos > 0) {
    return `${minutos} min`;
  }

  return `${total} s`;
}

function formatarData(valor) {
  if (!valor) return "—";

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) return "—";

  return data.toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "short",
  });
}

function formatarDataHora(valor) {
  if (!valor) return "—";

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) return "—";

  return data.toLocaleString("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function iniciais(nome) {
  const partes = String(nome || "?")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!partes.length) return "?";

  return partes
    .slice(0, 2)
    .map((parte) => parte.charAt(0))
    .join("")
    .toUpperCase();
}

function nivelDoScore(valor) {
  const score = Number(valor || 0);

  if (score >= 70) return "good";
  if (score >= 50) return "mid";
  return "low";
}

function AdminShell({ user, children }) {
  return (
    <div
      className="admin-shell"
      style={{ "--admin-bg-image": `url(${adminBackground})` }}
    >
      <DashBoardHeader user={user} layout="sidebar" />
      {children}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint, tone = "cyan" }) {
  return (
    <article className={cx("admin-kpi", tone)}>
      <span className="admin-kpi-icon">
        <Icon size={18} />
      </span>

      <div className="admin-kpi-body">
        <span className="admin-kpi-label">{label}</span>
        <strong className="admin-kpi-value">{value}</strong>
        {hint ? <span className="admin-kpi-hint">{hint}</span> : null}
      </div>
    </article>
  );
}

function BarList({ items, total, tone = "cyan", emptyLabel }) {
  const lista = Array.isArray(items) ? items : [];

  if (!lista.length) {
    return <p className="admin-muted">{emptyLabel || "Sem dados."}</p>;
  }

  const maximo = Math.max(
    ...lista.map((item) => Number(item.quantidade ?? item.total ?? 0)),
    1
  );

  return (
    <div className="admin-barlist">
      {lista.map((item) => {
        const valor = Number(item.quantidade ?? item.total ?? 0);
        const parte = total ? Math.round((valor / total) * 100) : 0;
        const largura = Math.max(valor > 0 ? 4 : 0, Math.round((valor / maximo) * 100));

        return (
          <div className="admin-barrow" key={item.id ?? item.mapa_id ?? item.nome}>
            <div className="admin-barrow-head">
              <span>{item.nome}</span>
              <strong>
                {valor}
                {total ? <small> · {parte}%</small> : null}
              </strong>
            </div>

            <div className="admin-bartrack">
              <span
                className={cx("admin-barfill", tone)}
                style={{ width: `${largura}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DetalheAluno({ detalhe, salvando, onToggleAtivo }) {
  const { aluno, resumo, errosPorTipo, progressoPorMapa, desempenhos, tempoPorNivel } =
    detalhe;

  const totalErros = errosPorTipo.reduce(
    (soma, item) => soma + Number(item.quantidade || 0),
    0
  );

  return (
    <div className="admin-detail">
      <header className="admin-detail-head">
        <span className={cx("admin-avatar", "large", aluno.is_admin && "admin")}>
          {iniciais(aluno.nome)}
        </span>

        <div className="admin-detail-identity">
          <div className="admin-detail-name">
            <h2>{aluno.nome || "Aluno sem nome"}</h2>
            {aluno.is_admin ? (
              <span className="admin-tag">
                <ShieldCheck size={11} /> Admin
              </span>
            ) : null}
            <span className={cx("admin-status", aluno.ativo ? "on" : "off")}>
              {aluno.ativo ? "Ativo" : "Inativo"}
            </span>
          </div>

          <p>{aluno.email || "Sem email"}</p>

          <div className="admin-detail-meta">
            <span>Turma {aluno.turma || "—"}</span>
            <span>Ano {aluno.ano || "—"}</span>
            <span>{aluno.escola || "Sem escola"}</span>
          </div>
        </div>

        <button
          type="button"
          className={cx("admin-btn", aluno.ativo ? "danger" : "primary")}
          onClick={() => onToggleAtivo(aluno)}
          disabled={salvando}
        >
          {salvando
            ? "A guardar..."
            : aluno.ativo
            ? "Desativar conta"
            : "Ativar conta"}
        </button>
      </header>

      <section className="admin-detail-stats" aria-label="Resumo do aluno">
        <div>
          <span>XP</span>
          <strong>{aluno.xp}</strong>
        </div>
        <div>
          <span>Moedas</span>
          <strong>{aluno.coins}</strong>
        </div>
        <div>
          <span>Nível atual</span>
          <strong>{aluno.nivel_nome || "—"}</strong>
        </div>
        <div>
          <span>Mapa atual</span>
          <strong>{aluno.mapa_nome || "—"}</strong>
        </div>
        <div>
          <span>Tempo total</span>
          <strong>{formatarTempo(aluno.tempo_total)}</strong>
        </div>
        <div>
          <span>Desafios</span>
          <strong>{resumo.desafiosDistintos}</strong>
        </div>
        <div>
          <span>Erros</span>
          <strong>{resumo.totalErros}</strong>
        </div>
        <div>
          <span>Score médio</span>
          <strong>{resumo.mediaScore}%</strong>
        </div>
      </section>

      <div className="admin-detail-columns">
        <div className="admin-detail-main">
          <section className="admin-block">
            <div className="admin-block-head">
              <h3>Progresso por mapa</h3>
              <span>
                {resumo.desafiosDistintos} desafios distintos concluídos
              </span>
            </div>

            <div className="admin-maps-grid">
              {progressoPorMapa.map((mapa) => {
                const parte = mapa.total_desafios
                  ? Math.round(
                      (Number(mapa.concluidos) / Number(mapa.total_desafios)) * 100
                    )
                  : 0;
                const atual = Number(mapa.mapa_id) === Number(aluno.mapa_atual);

                return (
                  <article
                    className={cx("admin-map-card", atual && "current")}
                    key={mapa.mapa_id}
                  >
                    <div className="admin-map-top">
                      <span>Mapa {mapa.mapa_id}</span>
                      {atual ? <em>Atual</em> : null}
                    </div>

                    <strong className="admin-map-name">{mapa.nome}</strong>

                    <div className="admin-map-track">
                      <span style={{ width: `${parte}%` }} />
                    </div>

                    <div className="admin-map-foot">
                      <span>
                        {mapa.concluidos}/{mapa.total_desafios} desafios
                      </span>
                      <strong>{parte}%</strong>
                    </div>

                    <p>
                      Score médio {mapa.media_score || 0}% ·{" "}
                      {formatarTempo(mapa.tempo_total)}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="admin-block">
            <div className="admin-block-head">
              <h3>Tipos de erro</h3>
              <span>{totalErros} erros registados</span>
            </div>

            <BarList
              items={errosPorTipo}
              total={totalErros}
              tone="danger"
              emptyLabel="Sem erros registados."
            />
          </section>

          <section className="admin-block">
            <div className="admin-block-head">
              <h3>Exercícios realizados</h3>
              <span>{desempenhos.length} registos</span>
            </div>

            {desempenhos.length ? (
              <div className="admin-table-wrap admin-table-compact">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Desafio</th>
                      <th>Mapa / Nível</th>
                      <th>Data</th>
                      <th>Tempo</th>
                      <th>Tent.</th>
                      <th>Certas</th>
                      <th>Erradas</th>
                      <th>Score</th>
                      <th>Erro</th>
                    </tr>
                  </thead>

                  <tbody>
                    {desempenhos.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="admin-desafio-cell">
                            <strong>
                              {item.desafio_nome || `Desafio ${item.desafio_id}`}
                            </strong>
                            {item.feedback_ia ? (
                              <span title={item.feedback_ia}>
                                {item.feedback_ia}
                              </span>
                            ) : null}
                          </div>
                        </td>

                        <td>
                          {item.mapa_nome
                            ? `Mapa ${item.mapa_id} · Nível ${item.nivel_numero}`
                            : "—"}
                        </td>

                        <td>{formatarData(item.data_execucao)}</td>
                        <td>{formatarTempo(item.tempo_desafio)}</td>
                        <td>{item.tentativas}</td>
                        <td className="admin-pos">{item.respostas_certas}</td>
                        <td
                          className={item.respostas_erradas ? "admin-neg" : undefined}
                        >
                          {item.respostas_erradas}
                        </td>
                        <td>
                          <span
                            className={cx(
                              "admin-score",
                              nivelDoScore(item.score)
                            )}
                          >
                            {item.score ?? 0}
                          </span>
                        </td>
                        <td>
                          {item.tipo_erro_nome ? (
                            <span
                              className={cx(
                                "admin-erro-pill",
                                item.tipo_erro_codigo
                              )}
                            >
                              {item.tipo_erro_nome}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="admin-muted">
                Este aluno ainda não realizou exercícios.
              </p>
            )}
          </section>
        </div>

        <aside className="admin-detail-aside">
          <section className="admin-block">
            <div className="admin-block-head">
              <h3>Tempo por nível</h3>
              <span>{tempoPorNivel.length} níveis</span>
            </div>

            {tempoPorNivel.length ? (
              <ul className="admin-list">
                {tempoPorNivel.map((item) => (
                  <li key={item.nivel_id}>
                    <div>
                      <strong>{item.nivel_nome}</strong>
                      <span>
                        {item.mapa_nome} · Nível {item.nivel_numero}
                      </span>
                    </div>

                    <div className="admin-list-value">
                      {formatarTempo(item.tempo_total)}
                      <span>{item.tentativas} tentativas</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="admin-muted">Sem tempos por nível.</p>
            )}
          </section>

          <section className="admin-block">
            <div className="admin-block-head">
              <h3>Sessões e atividade</h3>
            </div>

            <ul className="admin-facts">
              <li>
                <span>Sessões</span>
                <strong>{resumo.sessoes}</strong>
              </li>
              <li>
                <span>Concluídas</span>
                <strong>{resumo.sessoesConcluidas}</strong>
              </li>
              <li>
                <span>Última sessão</span>
                <strong>{formatarDataHora(resumo.ultimaSessao)}</strong>
              </li>
              <li>
                <span>Última atividade</span>
                <strong>{formatarData(resumo.ultimaAtividade)}</strong>
              </li>
              <li>
                <span>Respostas certas</span>
                <strong>{resumo.respostasCertas}</strong>
              </li>
              <li>
                <span>Respostas erradas</span>
                <strong>{resumo.respostasErradas}</strong>
              </li>
              <li>
                <span>Tentativas</span>
                <strong>{resumo.tentativas}</strong>
              </li>
              <li>
                <span>Ajudas usadas</span>
                <strong>{resumo.ajudas}</strong>
              </li>
              <li>
                <span>Melhor score</span>
                <strong>{resumo.melhorScore}%</strong>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [userPronto, setUserPronto] = useState(false);

  const [turma, setTurma] = useState(TODAS_AS_TURMAS);
  const [pesquisa, setPesquisa] = useState("");

  const [painel, setPainel] = useState(null);
  const [alunos, setAlunos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [alunoAbertoId, setAlunoAbertoId] = useState(null);
  const [detalhe, setDetalhe] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [erroDetalhe, setErroDetalhe] = useState("");
  const [salvandoDetalhe, setSalvandoDetalhe] = useState(false);

  useEffect(() => {
    const guardado = localStorage.getItem("cq_user");

    if (guardado) {
      try {
        setUser(JSON.parse(guardado));
      } catch (error) {
        console.error("Erro ao carregar utilizador do localStorage:", error);
      }
    }

    setUserPronto(true);
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const [dadosPainel, listaAlunos] = await Promise.all([
        getAdminDashboard(turma),
        getAdminAlunos({ turma }),
      ]);

      setPainel(dadosPainel || null);
      setAlunos(Array.isArray(listaAlunos) ? listaAlunos : []);
    } catch (error) {
      setErro(
        error?.response?.data?.message ||
          "Não foi possível carregar os dados do painel."
      );
    } finally {
      setCarregando(false);
    }
  }, [turma]);

  useEffect(() => {
    if (!userPronto || !user?.is_admin) return;

    carregar();
  }, [carregar, userPronto, user?.is_admin]);

  const alunosFiltrados = useMemo(() => {
    const termo = pesquisa.trim().toLowerCase();

    if (!termo) return alunos;

    return alunos.filter((aluno) => {
      const texto = [
        aluno.nome,
        aluno.email,
        aluno.turma,
        aluno.escola,
        aluno.nivel_nome,
        aluno.mapa_nome,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return texto.includes(termo);
    });
  }, [alunos, pesquisa]);

  const resumo = painel?.resumo || {};

  const alunosComMapa = (painel?.alunosPorMapa || []).reduce(
    (soma, item) => soma + Number(item.total || 0),
    0
  );

  function mudarTurma(valor) {
    if (valor === turma) return;

    setTurma(valor);
    setPesquisa("");
    setPainel(null);
    setAlunos([]);
  }

  async function abrirAluno(id) {
    setAlunoAbertoId(id);
    setDetalhe(null);
    setErroDetalhe("");
    setCarregandoDetalhe(true);

    try {
      const dados = await getAdminAlunoDetalhes(id);
      setDetalhe(dados);
    } catch (error) {
      setErroDetalhe(
        error?.response?.data?.message ||
          "Não foi possível carregar o aluno."
      );
    } finally {
      setCarregandoDetalhe(false);
    }
  }

  function fecharAluno() {
    setAlunoAbertoId(null);
    setDetalhe(null);
    setErroDetalhe("");
    setCarregandoDetalhe(false);
  }

  async function alternarAtivo(aluno) {
    if (!aluno?.id) return;

    const acao = aluno.ativo ? "desativar" : "ativar";

    if (!window.confirm(`Queres ${acao} a conta de ${aluno.nome}?`)) {
      return;
    }

    setSalvandoDetalhe(true);

    try {
      await updateAdminAlunoAtivo(aluno.id, !aluno.ativo);

      setDetalhe((atual) =>
        atual && atual.aluno?.id === aluno.id
          ? { ...atual, aluno: { ...atual.aluno, ativo: !aluno.ativo } }
          : atual
      );

      setAlunos((lista) =>
        lista.map((item) =>
          item.id === aluno.id ? { ...item, ativo: !aluno.ativo } : item
        )
      );

      setPainel((atual) =>
        atual
          ? {
              ...atual,
              resumo: {
                ...atual.resumo,
                alunosAtivos:
                  atual.resumo.alunosAtivos + (aluno.ativo ? -1 : 1),
                alunosInativos:
                  atual.resumo.alunosInativos + (aluno.ativo ? 1 : -1),
              },
            }
          : atual
      );
    } catch (error) {
      alert(
        error?.response?.data?.message || "Erro ao atualizar o estado do aluno."
      );
    } finally {
      setSalvandoDetalhe(false);
    }
  }

  if (!userPronto) {
    return (
      <AdminShell user={user}>
        <main className="admin-page">
          <section className="admin-state-card">
            <h1>A carregar...</h1>
          </section>
        </main>
      </AdminShell>
    );
  }

  if (!user?.is_admin) {
    return (
      <AdminShell user={user}>
        <main className="admin-page">
          <section className="admin-state-card">
            <ShieldCheck size={30} />
            <h1>Acesso restrito</h1>
            <p>Esta área está reservada a administradores e professores.</p>

            <button
              type="button"
              className="admin-btn primary"
              onClick={() => navigate("/Dashboard")}
            >
              Voltar ao dashboard
            </button>
          </section>
        </main>
      </AdminShell>
    );
  }

  return (
    <AdminShell user={user}>
      <main className="admin-page" aria-busy={carregando}>
        <div className="admin-content">
          <header className="admin-topbar">
            <div>
              <span className="admin-eyebrow">
                <ShieldCheck size={14} /> Área do professor
              </span>

              <h1>Painel de administração</h1>

              <p>
                Acompanha a turma, o progresso de cada aluno e os erros que vão
                aparecendo.
              </p>
            </div>

            <div className="admin-topbar-actions">
              <button
                type="button"
                className="admin-btn ghost"
                onClick={carregar}
                disabled={carregando}
              >
                <RefreshCw size={16} />
                {carregando ? "A atualizar..." : "Atualizar"}
              </button>

              <button
                type="button"
                className="admin-btn ghost"
                onClick={() => navigate("/Dashboard")}
              >
                Voltar ao dashboard
              </button>
            </div>
          </header>

          <section className="admin-filterbar" aria-label="Filtros">
            <label className="admin-field">
              <span>Turma</span>

              <select
                value={turma}
                onChange={(event) => mudarTurma(event.target.value)}
              >
                <option value={TODAS_AS_TURMAS}>Todas as turmas</option>

                {(painel?.turmas || []).map((item) => (
                  <option value={item.turma} key={item.turma}>
                    Turma {item.turma} · {item.total} alunos
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field admin-field-search">
              <span>Pesquisar</span>

              <div className="admin-search">
                <Search size={16} />

                <input
                  type="search"
                  value={pesquisa}
                  onChange={(event) => setPesquisa(event.target.value)}
                  placeholder="Nome, email, escola ou nível..."
                />
              </div>
            </label>

            <div className="admin-filter-count">
              <strong>{alunosFiltrados.length}</strong>
              <span>
                {alunosFiltrados.length === 1 ? "aluno" : "alunos"} em vista
              </span>
            </div>
          </section>

          {erro ? (
            <section className="admin-state-card admin-state-error">
              <AlertTriangle size={28} />
              <h2>Não foi possível carregar o painel</h2>
              <p>{erro}</p>

              <button
                type="button"
                className="admin-btn primary"
                onClick={carregar}
              >
                Tentar novamente
              </button>
            </section>
          ) : null}

          {!erro && carregando && !painel ? (
            <section className="admin-state-card">
              <h2>A carregar os dados da turma...</h2>
              <p>Estamos a juntar alunos, desafios e erros.</p>
            </section>
          ) : null}

          {!erro && painel ? (
            <>
              <section className="admin-kpis" aria-label="Indicadores da turma">
                <StatCard
                  icon={Users}
                  label="Alunos"
                  value={resumo.totalAlunos}
                  hint={`${resumo.alunosAtivos} ativos · ${resumo.alunosInativos} inativos`}
                />

                <StatCard
                  icon={Target}
                  label="Desafios concluídos"
                  value={resumo.desafiosConcluidos}
                  hint={`${resumo.totalRegistos} registos de tentativa`}
                />

                <StatCard
                  icon={AlertTriangle}
                  label="Erros registados"
                  value={resumo.totalErros}
                  hint={`${resumo.taxaAcerto}% de respostas certas`}
                  tone="danger"
                />

                <StatCard
                  icon={Clock3}
                  label="Tempo total"
                  value={formatarTempo(resumo.tempoTotal)}
                  hint="Somatório dos alunos em vista"
                />

                <StatCard
                  icon={Zap}
                  label="XP médio"
                  value={resumo.mediaXp}
                  hint="Média por aluno"
                />

                <StatCard
                  icon={Gauge}
                  label="Score médio"
                  value={`${resumo.mediaScore}%`}
                  hint={`${resumo.semAtividade} sem acesso há 14 dias`}
                  tone="warning"
                />
              </section>

              <div className="admin-grid-2">
                <section className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Erros por tipo</h2>
                      <p>Onde a turma está a falhar mais.</p>
                    </div>

                    <span className="admin-panel-badge">
                      {resumo.totalErros} erros
                    </span>
                  </div>

                  <BarList
                    items={painel.errosPorTipo}
                    total={resumo.totalErros}
                    tone="danger"
                    emptyLabel="Ainda não há erros registados nesta turma."
                  />
                </section>

                <section className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Alunos por mapa</h2>
                      <p>Em que mapa cada aluno está agora.</p>
                    </div>

                    <span className="admin-panel-badge">
                      {resumo.totalAlunos} alunos
                    </span>
                  </div>

                  <BarList
                    items={painel.alunosPorMapa}
                    total={resumo.totalAlunos}
                    tone="cyan"
                    emptyLabel="Sem progresso registado."
                  />

                  {resumo.totalAlunos - alunosComMapa > 0 ? (
                    <p className="admin-note">
                      {resumo.totalAlunos - alunosComMapa} aluno(s) ainda sem
                      progresso registado.
                    </p>
                  ) : null}
                </section>
              </div>

              <section className="admin-panel admin-table-panel">
                <div className="admin-panel-head">
                  <div>
                    <h2>Alunos da turma</h2>
                    <p>
                      {turma === TODAS_AS_TURMAS
                        ? "Todas as turmas"
                        : `Turma ${turma}`}{" "}
                      · abre um aluno para ver exercícios e erros.
                    </p>
                  </div>

                  <span className="admin-panel-badge">
                    {alunosFiltrados.length} alunos
                  </span>
                </div>

                {alunosFiltrados.length ? (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Aluno</th>
                          <th>Turma</th>
                          <th>Progresso</th>
                          <th>XP</th>
                          <th>Desafios</th>
                          <th>Erros</th>
                          <th>Tempo</th>
                          <th>Estado</th>
                          <th aria-label="Abrir" />
                        </tr>
                      </thead>

                      <tbody>
                        {alunosFiltrados.map((aluno) => (
                          <tr
                            key={aluno.id}
                            className={cx(aluno.is_admin && "admin-self")}
                          >
                            <td>
                              <button
                                type="button"
                                className="admin-student"
                                onClick={() => abrirAluno(aluno.id)}
                              >
                                <span
                                  className={cx(
                                    "admin-avatar",
                                    aluno.is_admin && "admin"
                                  )}
                                >
                                  {iniciais(aluno.nome)}
                                </span>

                                <span className="admin-student-info">
                                  <strong>
                                    {aluno.nome || "Aluno sem nome"}
                                    {aluno.is_admin ? (
                                      <span className="admin-tag">
                                        <ShieldCheck size={11} /> Admin
                                      </span>
                                    ) : null}
                                  </strong>

                                  <span>{aluno.email || "Sem email"}</span>
                                </span>
                              </button>
                            </td>

                            <td>
                              <span className="admin-pill">
                                {aluno.turma || "—"}
                              </span>
                            </td>

                            <td>
                              <div className="admin-progress-cell">
                                <strong>{aluno.nivel_nome || "Sem nível"}</strong>
                                <span>
                                  {aluno.mapa_nome
                                    ? `Mapa ${aluno.mapa_atual} · ${aluno.mapa_nome}`
                                    : "Sem progresso"}
                                </span>
                              </div>
                            </td>

                            <td>{aluno.xp}</td>
                            <td>{aluno.desafios_concluidos}</td>
                            <td
                              className={
                                aluno.erros_registados ? "admin-neg" : undefined
                              }
                            >
                              {aluno.erros_registados}
                            </td>
                            <td>{formatarTempo(aluno.tempo_total)}</td>

                            <td>
                              <span
                                className={cx(
                                  "admin-status",
                                  aluno.ativo ? "on" : "off"
                                )}
                              >
                                {aluno.ativo ? "Ativo" : "Inativo"}
                              </span>
                            </td>

                            <td>
                              <button
                                type="button"
                                className="admin-open"
                                onClick={() => abrirAluno(aluno.id)}
                                aria-label={`Abrir ${aluno.nome}`}
                              >
                                Ver
                                <ChevronRight size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="admin-empty">
                    <MapPin size={22} />
                    <h3>Nenhum aluno encontrado</h3>
                    <p>Experimenta outra turma ou limpa a pesquisa.</p>
                  </div>
                )}
              </section>

              {painel.topAlunos?.length ? (
                <section className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Top da turma</h2>
                      <p>Quem está mais avançado em XP.</p>
                    </div>

                    <Activity size={18} className="admin-panel-icon" />
                  </div>

                  <ol className="admin-ranking">
                    {painel.topAlunos.map((aluno, index) => (
                      <li key={aluno.id}>
                        <span className="admin-rank">#{index + 1}</span>

                        <button
                          type="button"
                          className="admin-rank-name"
                          onClick={() => abrirAluno(aluno.id)}
                        >
                          {aluno.nome}
                        </button>

                        <span className="admin-rank-level">
                          {aluno.nivel_nome || "—"}
                        </span>

                        <strong>{aluno.xp} XP</strong>
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}
            </>
          ) : null}
        </div>

        {alunoAbertoId ? (
          <div className="admin-modal-backdrop" onClick={fecharAluno}>
            <section
              className="admin-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Detalhes do aluno"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="admin-drawer-close"
                onClick={fecharAluno}
                aria-label="Fechar detalhes"
              >
                <X size={18} />
              </button>

              {carregandoDetalhe ? (
                <div className="admin-drawer-state">
                  <h2>A carregar o aluno...</h2>
                  <p>Exercícios, erros e progresso.</p>
                </div>
              ) : erroDetalhe ? (
                <div className="admin-drawer-state">
                  <AlertTriangle size={26} />
                  <h2>Não foi possível abrir o aluno</h2>
                  <p>{erroDetalhe}</p>

                  <button
                    type="button"
                    className="admin-btn primary"
                    onClick={() => abrirAluno(alunoAbertoId)}
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : detalhe ? (
                <DetalheAluno
                  detalhe={detalhe}
                  salvando={salvandoDetalhe}
                  onToggleAtivo={alternarAtivo}
                />
              ) : null}
            </section>
          </div>
        ) : null}
      </main>
    </AdminShell>
  );
}
