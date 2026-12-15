import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flame,
  Gauge,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Target,
  Trophy,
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
const ALUNOS_POR_PAGINA = 24;
const CHAVE_ERROS = "erros_" + "registrados";

function obterPaginas(atual, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, indice) => indice + 1);
  }

  const paginas = new Set([1, total, atual, atual - 1, atual + 1]);

  if (atual <= 3) {
    paginas.add(2);
    paginas.add(3);
    paginas.add(4);
  }

  if (atual >= total - 2) {
    paginas.add(total - 1);
    paginas.add(total - 2);
    paginas.add(total - 3);
  }

  return [...paginas]
    .filter((numero) => numero >= 1 && numero <= total)
    .sort((a, b) => a - b);
}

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

function formatarDiaSemana(valor) {
  if (!valor) return "";

  const data = new Date(valor.length <= 10 ? `${valor}T00:00:00` : valor);

  if (Number.isNaN(data.getTime())) return "";

  return data
    .toLocaleDateString("pt-PT", { weekday: "short" })
    .replace(".", "");
}

function formatarRelativo(valor) {
  if (!valor) return "Sem acesso";

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) return "—";

  const dias = Math.floor((Date.now() - data.getTime()) / 86400000);

  if (dias <= 0) return "Hoje";
  if (dias === 1) return "Ontem";
  if (dias < 30) return `Há ${dias} dias`;

  return formatarData(valor);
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

function StatCard({ icon: Icon, label, value, hint, tone = "cyan", progress }) {
  return (
    <article className={cx("admin-kpi", tone)}>
      <span className="admin-kpi-icon">
        <Icon size={18} />
      </span>

      <div className="admin-kpi-body">
        <span className="admin-kpi-label">{label}</span>
        <strong className="admin-kpi-value">{value}</strong>
        {hint ? <span className="admin-kpi-hint">{hint}</span> : null}
        {typeof progress === "number" ? (
          <span className="admin-kpi-track" aria-hidden="true">
            <span
              style={{
                width: `${Math.min(100, Math.max(0, progress))}%`,
              }}
            />
          </span>
        ) : null}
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

const CORES_GRAFICO = [
  "#22d3ee",
  "#fbbf24",
  "#4ade80",
  "#a78bfa",
  "#fb7185",
  "#60a5fa",
  "#fb923c",
];

function ProgressRing({ valor, cor = "#22d3ee", tamanho = 86 }) {
  const pct = Math.min(100, Math.max(0, Math.round(Number(valor) || 0)));
  const raio = 40;
  const circunferencia = 2 * Math.PI * raio;

  return (
    <div
      className="admin-ring"
      style={{ width: tamanho, height: tamanho }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={raio}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="9"
        />
        <circle
          cx="50"
          cy="50"
          r={raio}
          fill="none"
          stroke={cor}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={circunferencia - (pct / 100) * circunferencia}
          transform="rotate(-90 50 50)"
        />
      </svg>

      <strong>{pct}%</strong>
    </div>
  );
}

function IndicadorAnel({ titulo, valor, detalhe, cor }) {
  return (
    <article className="admin-ring-card">
      <ProgressRing valor={valor} cor={cor} />

      <div>
        <span>{titulo}</span>
        <strong>{detalhe}</strong>
      </div>
    </article>
  );
}

function DonutChart({ items }) {
  const lista = (Array.isArray(items) ? items : []).filter(
    (item) => Number(item.total || 0) > 0
  );
  const soma = lista.reduce((total, item) => total + Number(item.total || 0), 0);

  if (!lista.length || soma <= 0) {
    return <p className="admin-muted">Sem progresso registado.</p>;
  }

  const raio = 54;
  const circunferencia = 2 * Math.PI * raio;
  let acumulado = 0;

  return (
    <div className="admin-donut-wrap">
      <div className="admin-donut">
        <svg viewBox="0 0 140 140" aria-hidden="true">
          <circle
            cx="70"
            cy="70"
            r={raio}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="18"
          />

          {lista.map((item, indice) => {
            const valor = Number(item.total || 0);
            const arco = (valor / soma) * circunferencia;
            const desvio = -acumulado;
            acumulado += arco;

            return (
              <circle
                key={item.mapa_id ?? item.id ?? item.nome}
                cx="70"
                cy="70"
                r={raio}
                fill="none"
                stroke={CORES_GRAFICO[indice % CORES_GRAFICO.length]}
                strokeWidth="18"
                strokeDasharray={`${arco} ${circunferencia - arco}`}
                strokeDashoffset={desvio}
                transform="rotate(-90 70 70)"
              >
                <title>{`${item.nome}: ${valor}`}</title>
              </circle>
            );
          })}
        </svg>

        <div className="admin-donut-center">
          <strong>{soma}</strong>
          <span>com mapa</span>
        </div>
      </div>

      <ul className="admin-donut-legend">
        {lista.map((item, indice) => {
          const valor = Number(item.total || 0);
          const pct = Math.round((valor / soma) * 100);

          return (
            <li key={item.mapa_id ?? item.id ?? item.nome}>
              <span
                className="admin-dot"
                style={{
                  background: CORES_GRAFICO[indice % CORES_GRAFICO.length],
                }}
              />
              <span className="admin-legend-name">{item.nome}</span>
              <strong>{valor}</strong>
              <small>{pct}%</small>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AtividadeSemana({ dias }) {
  const lista = Array.isArray(dias) ? dias : [];

  if (!lista.length) {
    return <p className="admin-muted">Sem atividade registada.</p>;
  }

  const maximo = Math.max(...lista.map((dia) => Number(dia.total || 0)), 1);

  return (
    <div className="admin-week-chart">
      {lista.map((dia) => {
        const total = Number(dia.total || 0);
        const altura =
          total > 0 ? Math.max(8, Math.round((total / maximo) * 100)) : 2;

        return (
          <div
            className="admin-week-col"
            key={dia.dia}
            title={`${formatarData(dia.dia)}: ${total} ${
              total === 1 ? "exercício" : "exercícios"
            }`}
          >
            <span className="admin-week-value">{total}</span>

            <div className="admin-week-track">
              <span
                className={total > 0 ? "has" : undefined}
                style={{ height: `${altura}%` }}
              />
            </div>

            <span className="admin-week-day">
              {formatarDiaSemana(dia.dia)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function DetalheAluno({ detalhe, salvando, onToggleAtivo }) {
  const {
    aluno,
    resumo,
    errosPorTipo = [],
    progressoPorMapa = [],
    desempenhos = [],
    tempoPorNivel = [],
    conquistas = [],
    trofeus = [],
  } = detalhe;

  const totalErros = errosPorTipo.reduce(
    (soma, item) => soma + Number(item.quantidade || 0),
    0
  );

  const totalDesafios = Number(resumo.totalDesafios || 0);
  const progressoJogo =
    totalDesafios > 0
      ? Math.min(
          100,
          Math.round(
            (Number(resumo.desafiosDistintos || 0) / totalDesafios) * 100
          )
        )
      : 0;
  const conquistasConcluidas = conquistas.filter(
    (item) => item.concluido
  ).length;
  const totalRegistos = Number(resumo.totalRegistos ?? desempenhos.length);
  const sequencia = Number(aluno.streak_dias ?? aluno.streak ?? 0);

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
                <ShieldCheck size={11} aria-hidden="true" /> Admin
              </span>
            ) : null}
          </div>

          <p>{aluno.email || "Sem email"}</p>

          <div className="admin-detail-meta">
            <span>Turma {aluno.turma || "—"}</span>
            <span>{aluno.ano ? `${aluno.ano}º ano` : "Ano —"}</span>
            <span>{aluno.escola || "Sem escola"}</span>
            <span>Último acesso: {formatarRelativo(aluno.ultimo_acesso)}</span>
            <span>Registo: {formatarData(aluno.data_registo)}</span>
          </div>
        </div>

        <button
          type="button"
          className={cx("admin-btn", aluno.ativo ? "danger" : "primary")}
          onClick={() => onToggleAtivo(aluno)}
          disabled={salvando}
        >
          {salvando
            ? "A guardar…"
            : aluno.ativo
            ? "Desativar conta"
            : "Reativar conta"}
        </button>
      </header>

      <section
        className="admin-detail-highlights"
        aria-label="Indicadores do aluno"
      >
        <IndicadorAnel
          titulo="Progresso do jogo"
          valor={progressoJogo}
          detalhe={`${resumo.desafiosDistintos} de ${
            totalDesafios || "—"
          } desafios`}
          cor="#22d3ee"
        />

        <IndicadorAnel
          titulo="Score médio"
          valor={resumo.mediaScore}
          detalhe={`Melhor score: ${resumo.melhorScore ?? 0}%`}
          cor="#fbbf24"
        />

        <IndicadorAnel
          titulo="Aproveitamento"
          valor={resumo.taxaAcerto}
          detalhe={`${resumo.respostasCertas ?? 0} certas · ${
            resumo.respostasErradas ?? 0
          } erradas`}
          cor="#4ade80"
        />

        <div className="admin-ring-extra">
          <span>
            <Flame size={14} aria-hidden="true" /> Sequência
          </span>
          <strong>
            {sequencia} {sequencia === 1 ? "dia" : "dias"}
          </strong>
        </div>
      </section>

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
          <span>Tempo total</span>
          <strong>{formatarTempo(aluno.tempo_total)}</strong>
        </div>
      </section>

      <div className="admin-detail-columns">
        <div className="admin-detail-main">
          <section className="admin-block">
            <div className="admin-block-head">
              <h3>Progresso por mapa</h3>
              {progressoPorMapa.length ? (
                <span>
                  {progressoPorMapa.length}{" "}
                  {progressoPorMapa.length === 1 ? "mapa" : "mapas"}
                </span>
              ) : null}
            </div>

            {progressoPorMapa.length ? (
              <div className="admin-maps-grid">
                {progressoPorMapa.map((mapa) => {
                  const parte = mapa.total_desafios
                    ? Math.round(
                        (Number(mapa.concluidos) /
                          Number(mapa.total_desafios)) *
                          100
                      )
                    : 0;
                  const atual =
                    Number(mapa.mapa_id) === Number(aluno.mapa_atual);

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
            ) : (
              <p className="admin-muted">Sem mapas registados.</p>
            )}
          </section>

          <section className="admin-block">
            <div className="admin-block-head">
              <h3>Tipos de erro</h3>
              {totalErros ? (
                <span>
                  {totalErros}{" "}
                  {totalErros === 1 ? "erro registado" : "erros registados"}
                </span>
              ) : null}
            </div>

            {totalErros ? (
              <BarList
                items={errosPorTipo}
                total={totalErros}
                tone="danger"
                emptyLabel="Sem erros registados."
              />
            ) : (
              <p className="admin-muted">Sem erros registados.</p>
            )}
          </section>

          <section className="admin-block">
            <div className="admin-block-head">
              <h3>Conquistas e troféus</h3>
              {conquistas.length ? (
                <span>
                  {conquistasConcluidas} de {conquistas.length}{" "}
                  {conquistas.length === 1 ? "conquista" : "conquistas"}
                </span>
              ) : null}
            </div>

            {trofeus.length ? (
              <div className="admin-trophies">
                {trofeus.map((trofeu) => (
                  <span
                    key={trofeu.id}
                    className={cx(
                      "admin-trophy",
                      trofeu.desbloqueado && "unlocked"
                    )}
                    title={
                      trofeu.desbloqueado
                        ? `Desbloqueado${
                            trofeu.data_desbloqueio
                              ? ` em ${formatarData(trofeu.data_desbloqueio)}`
                              : ""
                          }`
                        : "Ainda bloqueado"
                    }
                  >
                    <Trophy size={13} aria-hidden="true" />
                    {trofeu.nome}
                  </span>
                ))}
              </div>
            ) : null}

            {conquistas.length ? (
              <div className="admin-achievements">
                {conquistas.map((conquista) => (
                  <article
                    key={conquista.id}
                    className={cx(
                      "admin-achievement",
                      conquista.concluido && "done"
                    )}
                    title={conquista.descricao || conquista.titulo}
                  >
                    <div className="admin-achievement-top">
                      <strong>{conquista.titulo}</strong>
                      <span>
                        {conquista.progresso}/{conquista.total || "—"}
                      </span>
                    </div>

                    <div className="admin-achievement-track">
                      <span style={{ width: `${conquista.pct || 0}%` }} />
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="admin-muted">Sem conquistas registadas.</p>
            )}
          </section>

          <section className="admin-block">
            <div className="admin-block-head">
              <h3>Exercícios realizados</h3>
              {desempenhos.length ? (
                <span>
                  {desempenhos.length < totalRegistos
                    ? `Últimos ${desempenhos.length} de ${totalRegistos} ${
                        totalRegistos === 1 ? "registo" : "registos"
                      }`
                    : `${desempenhos.length} ${
                        desempenhos.length === 1 ? "registo" : "registos"
                      }`}
                </span>
              ) : null}
            </div>

            {desempenhos.length ? (
              <div className="admin-table-wrap admin-table-compact">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Desafio</th>
                      <th scope="col">Mapa / Nível</th>
                      <th scope="col">Data / hora</th>
                      <th scope="col">Tempo</th>
                      <th scope="col">Tent.</th>
                      <th scope="col">Certas</th>
                      <th scope="col">Erradas</th>
                      <th scope="col">Score</th>
                      <th scope="col">Erro</th>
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

                        <td>{formatarDataHora(item.data_execucao)}</td>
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
              {tempoPorNivel.length ? (
                <span>
                  {tempoPorNivel.length}{" "}
                  {tempoPorNivel.length === 1 ? "nível" : "níveis"}
                </span>
              ) : null}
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
                      <span>
                        {item.tentativas}{" "}
                        {item.tentativas === 1 ? "tentativa" : "tentativas"}
                      </span>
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
                <span>Tentativas</span>
                <strong>{resumo.tentativas}</strong>
              </li>
              <li>
                <span>Ajudas usadas</span>
                <strong>{resumo.ajudas}</strong>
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
  const [ordenacao, setOrdenacao] = useState("nome");
  const [pagina, setPagina] = useState(1);

  const [painel, setPainel] = useState(null);
  const [alunos, setAlunos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [alunoAbertoId, setAlunoAbertoId] = useState(null);
  const [detalhe, setDetalhe] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [erroDetalhe, setErroDetalhe] = useState("");
  const [salvandoDetalhe, setSalvandoDetalhe] = useState(false);

  const modalRef = useRef(null);
  const modalCloseRef = useRef(null);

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

  const alunosOrdenados = useMemo(() => {
    const lista = [...alunosFiltrados];

    switch (ordenacao) {
      case "xp":
        return lista.sort((a, b) => Number(b.xp || 0) - Number(a.xp || 0));

      case "erros":
        return lista.sort(
          (a, b) =>
            Number(b[CHAVE_ERROS] || 0) - Number(a[CHAVE_ERROS] || 0)
        );

      case "nivel":
        return lista.sort(
          (a, b) =>
            Number(b.mapa_atual || 0) - Number(a.mapa_atual || 0) ||
            Number(b.nivel_atual || 0) - Number(a.nivel_atual || 0)
        );

      case "score":
        return lista.sort(
          (a, b) => Number(b.media_score || 0) - Number(a.media_score || 0)
        );

      case "conquistas":
        return lista.sort(
          (a, b) => Number(b.conquistas || 0) - Number(a.conquistas || 0)
        );

      default:
        return lista.sort((a, b) =>
          String(a.nome || "").localeCompare(String(b.nome || ""), "pt", {
            sensitivity: "base",
          })
        );
    }
  }, [alunosFiltrados, ordenacao]);

  const totalPaginas = Math.max(
    1,
    Math.ceil(alunosOrdenados.length / ALUNOS_POR_PAGINA)
  );
  const paginaAtual = Math.min(pagina, totalPaginas);
  const inicioPagina = (paginaAtual - 1) * ALUNOS_POR_PAGINA;
  const alunosPagina = alunosOrdenados.slice(
    inicioPagina,
    inicioPagina + ALUNOS_POR_PAGINA
  );
  const primeiroEmVista = alunosOrdenados.length ? inicioPagina + 1 : 0;
  const ultimoEmVista = Math.min(
    inicioPagina + ALUNOS_POR_PAGINA,
    alunosOrdenados.length
  );
  const paginas = obterPaginas(paginaAtual, totalPaginas);

  useEffect(() => {
    setPagina(1);
  }, [turma, pesquisa, ordenacao]);

  const resumo = painel?.resumo || {};

  const alunosComMapa = (painel?.alunosPorMapa || []).reduce(
    (soma, item) => soma + Number(item.total || 0),
    0
  );

  const atividadeSemana = painel?.atividadeSemana || [];
  const totalAtividadeSemana = atividadeSemana.reduce(
    (soma, dia) => soma + Number(dia.total || 0),
    0
  );

  const errosPorTipo = painel?.errosPorTipo || [];
  const tiposComErro = errosPorTipo.filter(
    (item) => Number(item.quantidade || 0) > 0
  ).length;
  const alunosSemMapa = Math.max(
    0,
    Number(resumo.totalAlunos || 0) - alunosComMapa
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

  const fecharAluno = useCallback(() => {
    setAlunoAbertoId(null);
    setDetalhe(null);
    setErroDetalhe("");
    setCarregandoDetalhe(false);
  }, []);

  useEffect(() => {
    if (!alunoAbertoId) return undefined;

    const focoAnterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focoTimer = window.setTimeout(() => modalCloseRef.current?.focus(), 0);

    function aoTeclar(evento) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        fecharAluno();
        return;
      }

      if (evento.key !== "Tab" || !modalRef.current) return;

      const focaveis = modalRef.current.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );

      if (!focaveis.length) return;

      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];

      if (!modalRef.current.contains(document.activeElement)) {
        evento.preventDefault();
        (evento.shiftKey ? ultimo : primeiro).focus();
        return;
      }

      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    }

    window.addEventListener("keydown", aoTeclar);

    return () => {
      window.clearTimeout(focoTimer);
      window.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAnterior;

      if (focoAnterior instanceof HTMLElement && focoAnterior.isConnected) {
        focoAnterior.focus();
      }
    };
  }, [alunoAbertoId, fecharAluno]);

  async function alternarAtivo(aluno) {
    if (!aluno?.id) return;

    const acao = aluno.ativo ? "desativar" : "reativar";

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
            <h1>A carregar…</h1>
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
                {carregando ? "A atualizar…" : "Atualizar"}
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
                name="turma"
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
                  name="pesquisa-alunos"
                  autoComplete="off"
                  spellCheck={false}
                  value={pesquisa}
                  onChange={(event) => setPesquisa(event.target.value)}
                  placeholder="Nome, email, escola ou nível…"
                />
              </div>
            </label>

            {pesquisa.trim() ? (
              <div className="admin-filter-count" role="status" aria-live="polite">
                <strong>{alunosFiltrados.length}</strong>
                <span>
                  {alunosFiltrados.length === 1
                    ? "aluno encontrado"
                    : "alunos encontrados"}
                </span>
              </div>
            ) : null}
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
              <h2>A carregar os dados da turma…</h2>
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
                  tone="success"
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
                  hint={
                    turma === TODAS_AS_TURMAS
                      ? "Somatório de todas as turmas"
                      : `Somatório da turma ${turma}`
                  }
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
                  progress={Number(resumo.mediaScore || 0)}
                />
              </section>

              <div className="admin-charts-grid">
                <section className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Atividade da turma</h2>
                      <p>Exercícios realizados nos últimos 7 dias.</p>
                    </div>

                    <span className="admin-panel-badge">
                      {totalAtividadeSemana}{" "}
                      {totalAtividadeSemana === 1
                        ? "exercício"
                        : "exercícios"}
                    </span>
                  </div>

                  <AtividadeSemana dias={atividadeSemana} />
                </section>

                <section className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Alunos por mapa</h2>
                      <p>Em que mapa cada aluno está agora.</p>
                    </div>
                  </div>

                  <DonutChart items={painel.alunosPorMapa} />

                  {alunosSemMapa > 0 ? (
                    <p className="admin-note">
                      {alunosSemMapa === 1
                        ? "1 aluno ainda sem progresso registado."
                        : `${alunosSemMapa} alunos ainda sem progresso registado.`}
                    </p>
                  ) : null}
                </section>

                <section className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Erros por tipo</h2>
                      <p>Onde a turma está a falhar mais.</p>
                    </div>

                    <span className="admin-panel-badge">
                      {tiposComErro} {tiposComErro === 1 ? "tipo" : "tipos"}
                    </span>
                  </div>

                  <BarList
                    items={errosPorTipo}
                    total={resumo.totalErros}
                    tone="danger"
                    emptyLabel="Ainda não há erros registados nesta turma."
                  />
                </section>
              </div>

              <section className="admin-panel admin-directory">
                <div className="admin-panel-head admin-directory-head">
                  <div>
                    <h2>Diretório de alunos</h2>
                  </div>

                  <label className="admin-sort">
                    <span>Ordenar por</span>

                    <select
                      value={ordenacao}
                      onChange={(event) => setOrdenacao(event.target.value)}
                    >
                      <option value="nome">Nome (A–Z)</option>
                      <option value="xp">XP (mais alto)</option>
                      <option value="score">Score médio (mais alto)</option>
                      <option value="conquistas">Conquistas (mais)</option>
                      <option value="erros">Erros (mais altos)</option>
                      <option value="nivel">Nível (mais avançado)</option>
                    </select>
                  </label>
                </div>

                {alunosOrdenados.length ? (
                  <>
                    <div className="admin-card-grid">
                      {alunosPagina.map((aluno) => {
                        const totalDesafios = Number(aluno.total_desafios || 0);
                        const desafiosConcluidos = Number(
                          aluno.desafios_concluidos || 0
                        );
                        const progressoDesafios = totalDesafios
                          ? Math.min(
                              100,
                              Math.round(
                                (desafiosConcluidos / totalDesafios) * 100
                              )
                            )
                          : 0;

                        return (
                          <article
                            key={aluno.id}
                            className={cx(
                              "admin-student-card",
                              aluno.is_admin && "is-admin"
                            )}
                          >
                            <button
                              type="button"
                              className="admin-card-main"
                              onClick={() => abrirAluno(aluno.id)}
                              aria-label={`Abrir ficha de ${aluno.nome}`}
                              aria-haspopup="dialog"
                            >
                              <span className="admin-card-top">
                                <span
                                  className={cx(
                                    "admin-avatar",
                                    "large",
                                    aluno.is_admin && "admin"
                                  )}
                                >
                                  {iniciais(aluno.nome)}
                                </span>

                                <span className="admin-card-id">
                                  <strong>
                                    {aluno.nome || "Aluno sem nome"}
                                    {aluno.is_admin ? (
                                      <span className="admin-tag">
                                        <ShieldCheck size={11} /> Admin
                                      </span>
                                    ) : null}
                                  </strong>

                                  <span>{aluno.email || "Sem email"}</span>
                                  {aluno.escola ? (
                                    <span className="admin-card-school">
                                      {aluno.escola}
                                    </span>
                                  ) : null}
                                </span>
                              </span>

                              <span className="admin-card-meta">
                                <span className="admin-pill">
                                  Turma {aluno.turma || "—"}
                                </span>
                                <span className="admin-pill">
                                  {aluno.ano || "—"}º ano
                                </span>
                              </span>

                              <span className="admin-card-level">
                                <span>{aluno.mapa_nome || "Sem mapa"}</span>
                                <strong>
                                  {aluno.nivel_nome || "Sem nível"}
                                </strong>

                                <span className="admin-card-progress-row">
                                  <span className="admin-card-progress-track">
                                    <span
                                      style={{ width: `${progressoDesafios}%` }}
                                    />
                                  </span>
                                  <em>
                                    {desafiosConcluidos}/
                                    {totalDesafios || "—"}
                                  </em>
                                </span>
                              </span>

                              <span className="admin-card-stats">
                                <span>
                                  <span>XP</span>
                                  <strong>{aluno.xp}</strong>
                                </span>
                                <span>
                                  <span>Score médio</span>
                                  <strong>{aluno.media_score ?? 0}%</strong>
                                </span>
                                <span>
                                  <span>Moedas</span>
                                  <strong>{aluno.coins ?? 0}</strong>
                                </span>
                                <span>
                                  <span>Tempo</span>
                                  <strong>
                                    {formatarTempo(aluno.tempo_total)}
                                  </strong>
                                </span>
                                <span>
                                  <span>Erros</span>
                                  <strong
                                    className={
                                      aluno[CHAVE_ERROS]
                                        ? "admin-neg"
                                        : undefined
                                    }
                                  >
                                    {aluno[CHAVE_ERROS]}
                                  </strong>
                                </span>
                                <span>
                                  <span>Conquistas</span>
                                  <strong>{aluno.conquistas ?? 0}</strong>
                                </span>
                              </span>

                              <span className="admin-card-activity">
                                <span>
                                  <Flame size={12} aria-hidden="true" />
                                  {aluno.streak ?? 0}{" "}
                                  {(aluno.streak ?? 0) === 1 ? "dia" : "dias"}
                                </span>
                                <span>
                                  <Clock3 size={12} aria-hidden="true" />
                                  {formatarRelativo(aluno.ultimo_acesso)}
                                </span>
                              </span>

                              <span
                                className="admin-card-action"
                                aria-hidden="true"
                              >
                                Abrir ficha
                                <ChevronRight size={14} />
                              </span>
                            </button>
                          </article>
                        );
                      })}
                    </div>

                    <div className="admin-pagination">
                      <span className="admin-pagination-info">
                        A mostrar {primeiroEmVista}–{ultimoEmVista} de{" "}
                        {alunosOrdenados.length}{" "}
                        {alunosOrdenados.length === 1 ? "aluno" : "alunos"}
                      </span>

                      <div className="admin-pagination-actions">
                        <button
                          type="button"
                          className="admin-page-btn"
                          onClick={() => setPagina(paginaAtual - 1)}
                          disabled={paginaAtual <= 1}
                          aria-label="Página anterior"
                        >
                          <ChevronLeft size={15} />
                        </button>

                        {paginas.map((numero, indice) => (
                          <Fragment key={numero}>
                            {indice > 0 &&
                            numero - paginas[indice - 1] > 1 ? (
                              <span className="admin-page-gap">…</span>
                            ) : null}

                            <button
                              type="button"
                              className={cx(
                                "admin-page-btn",
                                numero === paginaAtual && "active"
                              )}
                              onClick={() => setPagina(numero)}
                              aria-label={`Página ${numero}`}
                              aria-current={
                                numero === paginaAtual ? "page" : undefined
                              }
                            >
                              {numero}
                            </button>
                          </Fragment>
                        ))}

                        <button
                          type="button"
                          className="admin-page-btn"
                          onClick={() => setPagina(paginaAtual + 1)}
                          disabled={paginaAtual >= totalPaginas}
                          aria-label="Página seguinte"
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="admin-empty">
                    <MapPin size={22} />
                    <h3>Nenhum aluno encontrado</h3>
                    <p>Experimenta outra turma ou limpa a pesquisa.</p>
                  </div>
                )}
              </section>

            </>
          ) : null}
        </div>

        {alunoAbertoId
          ? createPortal(
              <div className="admin-modal-backdrop">
                <section
              className="admin-student-modal"
              role="dialog"
              aria-modal="true"
              aria-label="Ficha do aluno"
              ref={modalRef}
            >
              <div className="admin-modal-bar">
                <span className="admin-modal-bar-title">Ficha do aluno</span>

                <button
                  type="button"
                  className="admin-modal-close"
                  onClick={fecharAluno}
                  aria-label="Fechar ficha do aluno"
                  ref={modalCloseRef}
                >
                  <X size={16} aria-hidden="true" />
                  Fechar
                </button>
              </div>

              <div className="admin-modal-scroll">
                {carregandoDetalhe ? (
                  <div
                    className="admin-modal-state"
                    role="status"
                    aria-live="polite"
                  >
                    <h2>A carregar o aluno…</h2>
                    <p>A carregar exercícios, erros e progresso.</p>
                  </div>
                ) : erroDetalhe ? (
                  <div
                    className="admin-modal-state admin-modal-state-error"
                    role="alert"
                  >
                    <AlertTriangle size={26} aria-hidden="true" />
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
              </div>
                </section>
              </div>,
              document.body
            )
          : null}
      </main>
    </AdminShell>
  );
}
