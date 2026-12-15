import { QueryTypes } from "sequelize";

import sequelize from "../../Config/sequelize.js";
import { OBJETIVOS_CONQUISTAS } from "../conquistas/conquistas.service.js";
import {
  Achievement,
  Aluno,
  Desafio,
  Mapa,
  MissaoDiaria,
  Nivel,
  Trofeu,
} from "../../Models/index.js";

function plain(model: any) {
  if (!model) return null;
  return typeof model.get === "function" ? model.get({ plain: true }) : model;
}

function normalizarTurma(turma?: unknown): string | null {
  if (typeof turma !== "string") return null;

  const valor = turma.trim();

  if (!valor || valor.toLowerCase() === "todas") return null;

  return valor;
}

function normalizarPesquisa(pesquisa?: unknown): string | null {
  if (typeof pesquisa !== "string") return null;

  const valor = pesquisa.trim();

  return valor ? `%${valor}%` : null;
}

async function select<T = Record<string, any>>(
  sql: string,
  bind: any[] = []
): Promise<T[]> {
  const resultado = await sequelize.query(sql, {
    bind,
    type: QueryTypes.SELECT,
  });

  return resultado as T[];
}

export async function getDashboard(turmaParam?: unknown) {
  const turma = normalizarTurma(turmaParam);
  const filtro = [turma];

  const turmas = await select<{ turma: string; total: number }>(
    `SELECT a.turma, COUNT(*)::int AS total
       FROM alunos a
      WHERE a.turma IS NOT NULL AND btrim(a.turma) <> ''
      GROUP BY a.turma
      ORDER BY a.turma`
  );

  const [base] = await select<{
    total_alunos: number;
    alunos_ativos: number;
    xp_total: number;
    tempo_total: number;
  }>(
    `SELECT COUNT(*)::int AS total_alunos,
            COUNT(*) FILTER (WHERE a.ativo)::int AS alunos_ativos,
            COALESCE(SUM(p.xp), 0)::int AS xp_total,
            COALESCE(
              SUM(COALESCE(NULLIF(p.tempo_total_jogo, 0), jt.tempo_total * 60, 0)),
              0
            )::int AS tempo_total
       FROM alunos a
       LEFT JOIN progresso_aluno p ON p.aluno_id = a.id
       LEFT JOIN jogador_tempo jt ON jt.aluno_id = a.id
      WHERE ($1::text IS NULL OR a.turma = $1)`,
    filtro
  );

  const [desempenho] = await select<{
    desafios_concluidos: number;
    total_registos: number;
    media_score: number;
    respostas_certas: number;
    respostas_erradas: number;
    tentativas: number;
  }>(
    `SELECT COUNT(DISTINCT (dd.aluno_id, dd.desafio_id))
              FILTER (WHERE dd.tempo_desafio IS NOT NULL)::int AS desafios_concluidos,
            COUNT(*)::int AS total_registos,
            COALESCE(ROUND(AVG(dd.score) FILTER (WHERE dd.score IS NOT NULL)), 0)::int AS media_score,
            COALESCE(SUM(dd.respostas_certas), 0)::int AS respostas_certas,
            COALESCE(SUM(dd.respostas_erradas), 0)::int AS respostas_erradas,
            COALESCE(SUM(dd.tentativas), 0)::int AS tentativas
       FROM desempenho_desafio dd
       JOIN alunos a ON a.id = dd.aluno_id
      WHERE ($1::text IS NULL OR a.turma = $1)`,
    filtro
  );

  const [erros] = await select<{ total: number }>(
    `SELECT COALESCE(SUM(e.quantidade), 0)::int AS total
       FROM erros_jogador e
       JOIN alunos a ON a.id = e.aluno_id
      WHERE ($1::text IS NULL OR a.turma = $1)`,
    filtro
  );

  const errosPorTipo = await select<{
    id: number;
    nome: string;
    codigo: string;
    quantidade: number;
  }>(
    `SELECT te.id, te.nome, te.codigo, COALESCE(x.quantidade, 0)::int AS quantidade
       FROM tipos_erro te
       LEFT JOIN (
         SELECT e.tipo_erro_id, SUM(e.quantidade)::int AS quantidade
           FROM erros_jogador e
           JOIN alunos a ON a.id = e.aluno_id
          WHERE ($1::text IS NULL OR a.turma = $1)
          GROUP BY e.tipo_erro_id
       ) x ON x.tipo_erro_id = te.id
      ORDER BY quantidade DESC, te.id ASC`,
    filtro
  );

  const alunosPorMapa = await select<{
    mapa_id: number;
    nome: string;
    total: number;
  }>(
    `SELECT m.id AS mapa_id, m.nome, COUNT(a.id)::int AS total
       FROM mapas m
       LEFT JOIN progresso_aluno p ON p.mapa_atual = m.id
       LEFT JOIN alunos a ON a.id = p.aluno_id AND ($1::text IS NULL OR a.turma = $1)
      GROUP BY m.id, m.nome, m.ordem
      ORDER BY m.ordem ASC, m.id ASC`,
    filtro
  );

  const topAlunos = await select<{
    id: number;
    nome: string;
    turma: string | null;
    xp: number;
    mapa_nome: string | null;
    nivel_nome: string | null;
  }>(
    `SELECT a.id, a.nome, a.turma,
            COALESCE(p.xp, 0)::int AS xp,
            m.nome AS mapa_nome,
            n.nome AS nivel_nome
       FROM alunos a
       LEFT JOIN progresso_aluno p ON p.aluno_id = a.id
       LEFT JOIN mapas m ON m.id = p.mapa_atual
       LEFT JOIN niveis n ON n.id = p.nivel_atual
      WHERE ($1::text IS NULL OR a.turma = $1)
      ORDER BY COALESCE(p.xp, 0) DESC, a.nome ASC
      LIMIT 5`,
    filtro
  );

  const [semAtividade] = await select<{ total: number }>(
    `SELECT COUNT(*)::int AS total
       FROM alunos a
      WHERE ($1::text IS NULL OR a.turma = $1)
        AND (a.ultimo_acesso IS NULL OR a.ultimo_acesso < NOW() - INTERVAL '14 days')`,
    filtro
  );

  const atividadeSemana = await select<{ dia: string; total: number }>(
    `SELECT d.dia::date::text AS dia, COUNT(dd.id)::int AS total
       FROM generate_series(
         CURRENT_DATE - INTERVAL '6 days',
         CURRENT_DATE,
         INTERVAL '1 day'
       ) AS d(dia)
       LEFT JOIN (
         SELECT dd.id, dd.data_execucao
           FROM desempenho_desafio dd
           JOIN alunos a ON a.id = dd.aluno_id
          WHERE ($1::text IS NULL OR a.turma = $1)
       ) dd ON dd.data_execucao::date = d.dia::date
      GROUP BY d.dia
      ORDER BY d.dia ASC`,
    filtro
  );

  const certas = Number(desempenho?.respostas_certas || 0);
  const erradas = Number(desempenho?.respostas_erradas || 0);
  const totalRespostas = certas + erradas;
  const totalAlunos = Number(base?.total_alunos || 0);

  const totalErrosTipos = errosPorTipo.reduce(
    (soma, item) => soma + Number(item.quantidade || 0),
    0
  );

  return {
    turmas,
    filtro: { turma },
    resumo: {
      totalAlunos,
      alunosAtivos: Number(base?.alunos_ativos || 0),
      alunosInativos: totalAlunos - Number(base?.alunos_ativos || 0),
      desafiosConcluidos: Number(desempenho?.desafios_concluidos || 0),
      totalRegistos: Number(desempenho?.total_registos || 0),
      totalErros: Number(erros?.total || 0),
      tempoTotal: Number(base?.tempo_total || 0),
      mediaXp: totalAlunos
        ? Math.round(Number(base?.xp_total || 0) / totalAlunos)
        : 0,
      mediaScore: Number(desempenho?.media_score || 0),
      taxaAcerto: totalRespostas
        ? Math.round((certas / totalRespostas) * 100)
        : 0,
      semAtividade: Number(semAtividade?.total || 0),
    },
    errosPorTipo: errosPorTipo.map((item) => ({
      ...item,
      quantidade: Number(item.quantidade || 0),
      percentagem: totalErrosTipos
        ? Math.round((Number(item.quantidade || 0) / totalErrosTipos) * 100)
        : 0,
    })),
    alunosPorMapa: alunosPorMapa.map((item) => ({
      ...item,
      total: Number(item.total || 0),
    })),
    atividadeSemana: atividadeSemana.map((item) => ({
      dia: item.dia,
      total: Number(item.total || 0),
    })),
    topAlunos,
  };
}

export async function getAlunos(turmaParam?: unknown, pesquisaParam?: unknown) {
  const turma = normalizarTurma(turmaParam);
  const pesquisa = normalizarPesquisa(pesquisaParam);

  const alunos = await select(
    `SELECT a.id, a.nome, a.email, a.numero, a.turma, a.ano, a.escola,
            a.ativo, a.is_admin, a.ultimo_acesso,
            COALESCE(p.xp, 0)::int AS xp,
            COALESCE(p.coins, 0)::int AS coins,
            COALESCE(p.streak_dias, 0)::int AS streak,
            COALESCE(p.mapa_atual, 1)::int AS mapa_atual,
            COALESCE(p.nivel_atual, 1)::int AS nivel_atual,
            m.nome AS mapa_nome,
            n.nome AS nivel_nome,
            n.nivel AS nivel_numero,
            COALESCE(NULLIF(p.tempo_total_jogo, 0), jt.tempo_total * 60, 0)::int AS tempo_total,
            COALESCE(dd.desafios, 0)::int AS desafios_concluidos,
            COALESCE(dd.media_score, 0)::int AS media_score,
            COALESCE(cn.concluidas, 0)::int AS conquistas,
            COALESCE(tf.desbloqueados, 0)::int AS trofeus,
            (SELECT COUNT(*)::int FROM desafios) AS total_desafios,
            COALESCE(er.total, 0)::int AS erros_registrados
       FROM alunos a
       LEFT JOIN progresso_aluno p ON p.aluno_id = a.id
       LEFT JOIN jogador_tempo jt ON jt.aluno_id = a.id
       LEFT JOIN mapas m ON m.id = p.mapa_atual
       LEFT JOIN niveis n ON n.id = p.nivel_atual
       LEFT JOIN (
         SELECT aluno_id,
                COUNT(DISTINCT desafio_id)::int AS desafios,
                ROUND(AVG(score))::int AS media_score
           FROM desempenho_desafio
          WHERE tempo_desafio IS NOT NULL
          GROUP BY aluno_id
       ) dd ON dd.aluno_id = a.id
       LEFT JOIN (
         SELECT aluno_id, COUNT(*)::int AS concluidas
           FROM aluno_achievements
          WHERE concluido
          GROUP BY aluno_id
       ) cn ON cn.aluno_id = a.id
       LEFT JOIN (
         SELECT aluno_id, COUNT(*)::int AS desbloqueados
           FROM aluno_trofeus
          WHERE desbloqueado
          GROUP BY aluno_id
       ) tf ON tf.aluno_id = a.id
       LEFT JOIN (
         SELECT aluno_id, SUM(quantidade)::int AS total
           FROM erros_jogador
          GROUP BY aluno_id
       ) er ON er.aluno_id = a.id
      WHERE ($1::text IS NULL OR a.turma = $1)
        AND (
          $2::text IS NULL
          OR a.nome ILIKE $2
          OR a.email ILIKE $2
          OR a.turma ILIKE $2
          OR a.escola ILIKE $2
        )
      ORDER BY a.is_admin DESC, a.nome ASC`,
    [turma, pesquisa]
  );

  return alunos;
}

export async function getAlunoDetalhes(id: number) {
  const [aluno] = await select(
    `SELECT a.id, a.nome, a.email, a.numero, a.turma, a.ano, a.escola,
            a.ano_letivo, a.ativo, a.is_admin, a.data_registo, a.ultimo_acesso,
            COALESCE(p.mapa_atual, 1)::int AS mapa_atual,
            COALESCE(p.nivel_atual, 1)::int AS nivel_atual,
            COALESCE(p.xp, 0)::int AS xp,
            COALESCE(p.coins, 0)::int AS coins,
            COALESCE(p.streak, 0)::int AS streak,
            COALESCE(p.streak_dias, 0)::int AS streak_dias,
            COALESCE(NULLIF(p.tempo_total_jogo, 0), jt.tempo_total * 60, 0)::int AS tempo_total,
            jt.horas_semana,
            jt.max_tempo_dia,
            m.nome AS mapa_nome,
            n.nome AS nivel_nome,
            n.nivel AS nivel_numero
       FROM alunos a
       LEFT JOIN progresso_aluno p ON p.aluno_id = a.id
       LEFT JOIN jogador_tempo jt ON jt.aluno_id = a.id
       LEFT JOIN mapas m ON m.id = p.mapa_atual
       LEFT JOIN niveis n ON n.id = p.nivel_atual
      WHERE a.id = $1`,
    [id]
  );

  if (!aluno) {
    throw new Error("Aluno não encontrado.");
  }

  const [resumoDesempenho] = await select<{
    desafios: number;
    desafios_distintos: number;
    media_score: number;
    melhor_score: number;
    certas: number;
    erradas: number;
    tentativas: number;
    ajudas: number;
    ultima_atividade: string | null;
  }>(
    `SELECT COUNT(*) FILTER (WHERE tempo_desafio IS NOT NULL)::int AS desafios,
            COUNT(DISTINCT desafio_id) FILTER (WHERE tempo_desafio IS NOT NULL)::int AS desafios_distintos,
            COALESCE(ROUND(AVG(score)), 0)::int AS media_score,
            COALESCE(MAX(score), 0)::int AS melhor_score,
            COALESCE(SUM(respostas_certas), 0)::int AS certas,
            COALESCE(SUM(respostas_erradas), 0)::int AS erradas,
            COALESCE(SUM(tentativas), 0)::int AS tentativas,
            COALESCE(SUM(ajudas_usadas), 0)::int AS ajudas,
            MAX(data_execucao) AS ultima_atividade
       FROM desempenho_desafio
      WHERE aluno_id = $1`,
    [id]
  );

  const [errosTotal] = await select<{ total: number }>(
    `SELECT COALESCE(SUM(quantidade), 0)::int AS total
       FROM erros_jogador
      WHERE aluno_id = $1`,
    [id]
  );

  const [sessoes] = await select<{
    total: number;
    concluidas: number;
    ultima: string | null;
  }>(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE fim IS NOT NULL)::int AS concluidas,
            MAX(inicio) AS ultima
       FROM jogador_sessoes
      WHERE aluno_id = $1`,
    [id]
  );

  const errosPorTipo = await select<{
    id: number;
    nome: string;
    codigo: string;
    quantidade: number;
  }>(
    `SELECT te.id, te.nome, te.codigo, COALESCE(x.quantidade, 0)::int AS quantidade
       FROM tipos_erro te
       LEFT JOIN (
         SELECT tipo_erro_id, SUM(quantidade)::int AS quantidade
           FROM erros_jogador
          WHERE aluno_id = $1
          GROUP BY tipo_erro_id
       ) x ON x.tipo_erro_id = te.id
      ORDER BY quantidade DESC, te.id ASC`,
    [id]
  );

  const progressoPorMapa = await select<{
    mapa_id: number;
    nome: string;
    total_desafios: number;
    concluidos: number;
    tempo_total: number;
    media_score: number;
  }>(
    `SELECT m.id AS mapa_id, m.nome,
            COUNT(DISTINCT d.id)::int AS total_desafios,
            COUNT(DISTINCT dd.desafio_id)
              FILTER (WHERE dd.tempo_desafio IS NOT NULL)::int AS concluidos,
            COALESCE(SUM(dd.tempo_desafio), 0)::int AS tempo_total,
            COALESCE(ROUND(AVG(dd.score)), 0)::int AS media_score
       FROM mapas m
       LEFT JOIN niveis n ON n.mapa_id = m.id
       LEFT JOIN desafios d ON d.nivel_id = n.id
       LEFT JOIN desempenho_desafio dd
              ON dd.desafio_id = d.id AND dd.aluno_id = $1
      GROUP BY m.id, m.nome, m.ordem
      ORDER BY m.ordem ASC, m.id ASC`,
    [id]
  );

  const desempenhos = await select(
    `SELECT dd.id, dd.desafio_id, dd.respostas_certas, dd.respostas_erradas,
            dd.tentativas, dd.ajudas_usadas, dd.tempo_desafio, dd.score,
            dd.feedback_ia, dd.data_execucao,
            d.nome AS desafio_nome,
            n.id AS nivel_id,
            n.nivel AS nivel_numero,
            n.nome AS nivel_nome,
            m.id AS mapa_id,
            m.nome AS mapa_nome,
            te.nome AS tipo_erro_nome,
            te.codigo AS tipo_erro_codigo
       FROM desempenho_desafio dd
       LEFT JOIN desafios d ON d.id = dd.desafio_id
       LEFT JOIN niveis n ON n.id = d.nivel_id
       LEFT JOIN mapas m ON m.id = n.mapa_id
       LEFT JOIN tipos_erro te ON te.id = dd.tipo_erro_id
      WHERE dd.aluno_id = $1
      ORDER BY dd.data_execucao DESC NULLS LAST, dd.id DESC
      LIMIT 100`,
    [id]
  );

  const tempoPorNivel = await select(
    `SELECT tn.nivel_id, tn.tempo_total, tn.melhor_tempo, tn.tentativas,
            tn.tempo_primeira_conclusao,
            n.nivel AS nivel_numero,
            n.nome AS nivel_nome,
            m.nome AS mapa_nome
       FROM tempo_nivel tn
       JOIN niveis n ON n.id = tn.nivel_id
       JOIN mapas m ON m.id = n.mapa_id
      WHERE tn.aluno_id = $1
      ORDER BY tn.tempo_total DESC`,
    [id]
  );

  const [totais] = await select<{ total_desafios: number }>(
    `SELECT COUNT(*)::int AS total_desafios FROM desafios`
  );

  const conquistas = (
    await select(
      `SELECT a.id, a.titulo, a.descricao, a.icone, a.cor, a.xp_recompensa,
              COALESCE(aa.progresso, 0)::int AS progresso,
              aa.total,
              COALESCE(aa.concluido, false) AS concluido,
              aa.data_conclusao
         FROM achievements a
         LEFT JOIN aluno_achievements aa
                ON aa.achievement_id = a.id AND aa.aluno_id = $1
        ORDER BY a.id ASC`,
      [id]
    )
  ).map((item) => {
    const total = Number(
      item.total ?? OBJETIVOS_CONQUISTAS[Number(item.id)] ?? 0
    );
    const progresso = Math.min(
      Math.max(Number(item.progresso || 0), 0),
      total || Number(item.progresso || 0)
    );

    return {
      ...item,
      progresso,
      total,
      concluido: item.concluido === true,
      pct: total > 0 ? Math.min(100, Math.round((progresso / total) * 100)) : 0,
    };
  });

  const trofeus = await select(
    `SELECT t.id, t.nome, t.icone,
            COALESCE(at.desbloqueado, false) AS desbloqueado,
            at.data_desbloqueio
       FROM trofeus t
       LEFT JOIN aluno_trofeus at
              ON at.trofeu_id = t.id AND at.aluno_id = $1
      ORDER BY t.id ASC`,
    [id]
  );

  const certas = Number(resumoDesempenho?.certas || 0);
  const erradas = Number(resumoDesempenho?.erradas || 0);

  return {
    aluno,
    resumo: {
      desafios: Number(resumoDesempenho?.desafios || 0),
      desafiosDistintos: Number(resumoDesempenho?.desafios_distintos || 0),
      totalDesafios: Number(totais?.total_desafios || 0),
      taxaAcerto:
        certas + erradas > 0
          ? Math.round((certas / (certas + erradas)) * 100)
          : 0,
      mediaScore: Number(resumoDesempenho?.media_score || 0),
      melhorScore: Number(resumoDesempenho?.melhor_score || 0),
      respostasCertas: Number(resumoDesempenho?.certas || 0),
      respostasErradas: Number(resumoDesempenho?.erradas || 0),
      tentativas: Number(resumoDesempenho?.tentativas || 0),
      ajudas: Number(resumoDesempenho?.ajudas || 0),
      totalErros: Number(errosTotal?.total || 0),
      ultimaAtividade: resumoDesempenho?.ultima_atividade || null,
      sessoes: Number(sessoes?.total || 0),
      sessoesConcluidas: Number(sessoes?.concluidas || 0),
      ultimaSessao: sessoes?.ultima || null,
    },
    errosPorTipo,
    progressoPorMapa,
    desempenhos,
    tempoPorNivel,
    conquistas,
    trofeus,
  };
}

export async function updateAlunoAtivo(id: number, ativo?: boolean) {
  const aluno = await Aluno.findByPk(id);

  if (!aluno) {
    throw new Error("Aluno não encontrado.");
  }

  const alunoPlain = plain(aluno) as any;
  const novoEstado =
    typeof ativo === "boolean" ? ativo : !Boolean(alunoPlain.ativo);

  await aluno.update({ ativo: novoEstado } as any);

  return {
    message: novoEstado
      ? "Aluno ativado com sucesso."
      : "Aluno desativado com sucesso.",
    aluno: {
      ...plain(aluno),
      password: undefined,
    },
  };
}

export async function getAlunoEstatisticas(id: number) {
  const detalhes = await getAlunoDetalhes(id);

  return {
    aluno: detalhes.aluno,
    resumo: detalhes.resumo,
    errosPorTipo: detalhes.errosPorTipo,
    progressoPorMapa: detalhes.progressoPorMapa,
    tempoPorNivel: detalhes.tempoPorNivel,
    conquistas: detalhes.conquistas,
    trofeus: detalhes.trofeus,
  };
}

export async function getConteudo() {
  const [mapas, niveis, desafios, trofeus, achievements, missoesDiarias] =
    await Promise.all([
      Mapa.findAll({ order: [[ "id", "ASC" ]] } as any),
      Nivel.findAll({ order: [[ "id", "ASC" ]] } as any),
      Desafio.findAll({ order: [[ "id", "ASC" ]] } as any),
      Trofeu.findAll({ order: [[ "id", "ASC" ]] } as any),
      Achievement.findAll({ order: [[ "id", "ASC" ]] } as any),
      MissaoDiaria.findAll({ order: [[ "id", "ASC" ]] } as any),
    ]);

  return {
    mapas: mapas.map(plain),
    niveis: niveis.map(plain),
    desafios: desafios.map(plain),
    trofeus: trofeus.map(plain),
    achievements: achievements.map(plain),
    missoesDiarias: missoesDiarias.map(plain),
  };
}
