import { QueryTypes, Transaction } from 'sequelize';
import sequelize from '../../Config/sequelize.js';
import MissaoDiaria from '../../Models/MissaoDiaria/missaoDiaria.js';
import ProgressoAluno from '../../Models/ProgressoAluno/progressoAluno.js';
import { handleError } from '../../Utils/error.js';

type MetricasHoje = {
    desafios_hoje: number;
    desafios_sem_dicas: number;
    minutos_hoje: number;
    desafios_perfeitos: number;
    desafios_score_80: number;
    desafios_score_50: number;
    desafios_sem_erros: number;
    desafios_primeira: number;
    desafios_rapidos: number;
    tentativas_hoje: number;
    respostas_certas_hoje: number;
    niveis_distintos_hoje: number;
    mapas_distintos_hoje: number;
    sessoes_hoje: number;
    streak_dias: number;
};

type MetricaMissao = keyof MetricasHoje;

const META_STREAK = 10;

const METRICAS_VALIDAS = new Set<MetricaMissao>([
    'desafios_hoje',
    'desafios_sem_dicas',
    'minutos_hoje',
    'desafios_perfeitos',
    'desafios_score_80',
    'desafios_score_50',
    'desafios_sem_erros',
    'desafios_primeira',
    'desafios_rapidos',
    'tentativas_hoje',
    'respostas_certas_hoje',
    'niveis_distintos_hoje',
    'mapas_distintos_hoje',
    'sessoes_hoje',
    'streak_dias',
]);

const SQL_METRICAS_HOJE = `
    SELECT
        COUNT(*)::int AS desafios_hoje,
        COUNT(*) FILTER (
            WHERE COALESCE(ajudas_usadas, 0) = 0
        )::int AS desafios_sem_dicas,
        COUNT(*) FILTER (
            WHERE score = 100
        )::int AS desafios_perfeitos,
        COUNT(*) FILTER (
            WHERE score >= 80
        )::int AS desafios_score_80,
        COUNT(*) FILTER (
            WHERE score >= 50
        )::int AS desafios_score_50,
        COUNT(*) FILTER (
            WHERE COALESCE(respostas_erradas, 0) = 0
        )::int AS desafios_sem_erros,
        COUNT(*) FILTER (
            WHERE tentativas = 1
        )::int AS desafios_primeira,
        COUNT(*) FILTER (
            WHERE tempo_desafio IS NOT NULL
              AND tempo_desafio > 0
              AND tempo_desafio <= 180
        )::int AS desafios_rapidos,
        COALESCE(SUM(tentativas), 0)::int AS tentativas_hoje,
        COALESCE(SUM(respostas_certas), 0)::int AS respostas_certas_hoje,
        COALESCE(
            ROUND(SUM(COALESCE(tempo_desafio, 0)) / 60.0),
            0
        )::int AS minutos_hoje,
        (
            SELECT COUNT(DISTINCT d.nivel_id)::int
              FROM public.desempenho_desafio dd
              JOIN public.desafios d ON d.id = dd.desafio_id
             WHERE dd.aluno_id = :alunoId
               AND dd.data_execucao::date = CURRENT_DATE
        ) AS niveis_distintos_hoje,
        (
            SELECT COUNT(DISTINCT n.mapa_id)::int
              FROM public.desempenho_desafio dd
              JOIN public.desafios d ON d.id = dd.desafio_id
              JOIN public.niveis n ON n.id = d.nivel_id
             WHERE dd.aluno_id = :alunoId
               AND dd.data_execucao::date = CURRENT_DATE
        ) AS mapas_distintos_hoje,
        (
            SELECT COUNT(*)::int
              FROM public.jogador_sessoes s
             WHERE s.aluno_id = :alunoId
               AND s.inicio::date = CURRENT_DATE
        ) AS sessoes_hoje,
        COALESCE((
            SELECT streak_dias
              FROM public.progresso_aluno
             WHERE aluno_id = :alunoId
        ), 0)::int AS streak_dias
      FROM public.desempenho_desafio
     WHERE aluno_id = :alunoId
       AND data_execucao::date = CURRENT_DATE
`;

export class MissoesService {
    /**
     * Atualiza o progresso diário do aluno e paga a recompensa de cada missão
     * uma única vez por dia, quando fica concluída.
     */
    static async atualizarAluno(alunoId: number, transaction?: Transaction) {
        const executar = async (t: Transaction) => {
            const metricas = (
                await sequelize.query(SQL_METRICAS_HOJE, {
                    replacements: { alunoId },
                    type: QueryTypes.SELECT,
                    transaction: t,
                })
            )[0] as MetricasHoje;

            const missoes = await MissaoDiaria.findAll({
                order: [['id', 'ASC']],
                transaction: t,
            });

            const existentes = (await sequelize.query(
                `SELECT missao_id, concluida
                   FROM public.aluno_missao_diaria
                  WHERE aluno_id = :alunoId
                    AND data = CURRENT_DATE`,
                {
                    replacements: { alunoId },
                    type: QueryTypes.SELECT,
                    transaction: t,
                }
            )) as Array<{ missao_id: number; concluida: boolean }>;

            const concluidas = new Map(
                existentes.map((linha) => [Number(linha.missao_id), linha.concluida === true])
            );

            const streak = Math.max(0, Number(metricas.streak_dias ?? 0));
            const missoesConcluidas: Array<{
                id: number;
                descricao: string;
                recompensa_xp: number;
            }> = [];
            let xpGanho = 0;

            for (const missao of missoes) {
                const metrica = missao.metrica as MetricaMissao;
                if (!METRICAS_VALIDAS.has(metrica)) continue;

                const objetivo = Math.max(1, Number(missao.objetivo ?? 1));
                const valor = Math.max(0, Number(metricas[metrica] ?? 0));
                const progresso = Math.min(objetivo, valor);
                const jaConcluida = concluidas.get(missao.id) === true;
                const concluida = jaConcluida || valor >= objetivo;
                const novaConclusao = concluida && !jaConcluida;

                if (novaConclusao) {
                    const recompensa = Number(missao.recompensa_xp ?? 0);
                    xpGanho += recompensa;
                    missoesConcluidas.push({
                        id: missao.id,
                        descricao: missao.descricao ?? '',
                        recompensa_xp: recompensa,
                    });
                }

                await sequelize.query(
                    `INSERT INTO public.aluno_missao_diaria
                        (aluno_id, missao_id, progresso, concluida, streak_ativa, dias_restantes, data)
                     VALUES
                        (:alunoId, :missaoId, :progresso, :concluida, :streakAtiva, :diasRestantes, CURRENT_DATE)
                     ON CONFLICT (aluno_id, missao_id, data) DO UPDATE SET
                        progresso = EXCLUDED.progresso,
                        concluida = public.aluno_missao_diaria.concluida OR EXCLUDED.concluida,
                        streak_ativa = EXCLUDED.streak_ativa,
                        dias_restantes = EXCLUDED.dias_restantes`,
                    {
                        replacements: {
                            alunoId,
                            missaoId: missao.id,
                            progresso: concluida ? objetivo : progresso,
                            concluida,
                            streakAtiva: streak > 0,
                            diasRestantes: Math.max(0, META_STREAK - streak),
                        },
                        transaction: t,
                    }
                );
            }

            if (xpGanho > 0) {
                await ProgressoAluno.increment(
                    { xp: xpGanho },
                    { where: { aluno_id: alunoId }, transaction: t }
                );
            }

            return { xpGanho, missoesConcluidas };
        };

        try {
            if (transaction) return await executar(transaction);
            return await sequelize.transaction(executar);
        } catch (error) {
            throw handleError('Erro ao atualizar missões diárias', error);
        }
    }

    static async obterHoje(alunoId: number) {
        try {
            return await sequelize.transaction(async (transaction) => {
                const { xpGanho, missoesConcluidas: missoesConcluidasAgora } =
                    await MissoesService.atualizarAluno(alunoId, transaction);

                const linhas = (await sequelize.query(
                    `SELECT m.id, m.descricao, m.objetivo, m.recompensa_xp,
                            COALESCE(a.progresso, 0)::int AS progresso,
                            COALESCE(a.concluida, false) AS concluida,
                            COALESCE((SELECT streak_dias FROM public.progresso_aluno
                                       WHERE aluno_id = :alunoId), 0)::int AS streak
                       FROM public.missoes_diarias m
                       LEFT JOIN public.aluno_missao_diaria a
                         ON a.missao_id = m.id
                        AND a.aluno_id = :alunoId
                        AND a.data = CURRENT_DATE
                      ORDER BY m.id ASC`,
                    {
                        replacements: { alunoId },
                        type: QueryTypes.SELECT,
                        transaction,
                    }
                )) as any[];

                const missoes = linhas.map((linha) => {
                    const total = Math.max(1, Number(linha.objetivo ?? 1));
                    const current = Math.min(total, Math.max(0, Number(linha.progresso ?? 0)));
                    const xp = Math.max(0, Number(linha.recompensa_xp ?? 0));

                    return {
                        id: Number(linha.id),
                        text: linha.descricao ?? '',
                        current,
                        total,
                        xp,
                        reward: `+${xp}`,
                        concluida: linha.concluida === true,
                    };
                });

                const atual = missoes.find((missao) => !missao.concluida) ?? null;
                const concluidas = missoes.filter((missao) => missao.concluida).length;
                const todasConcluidas = missoes.length > 0 && !atual;
                const missaoAtual =
                    atual ?? (todasConcluidas ? { ...missoes[0], concluida: true } : null);
                const streak = Math.max(0, Number(linhas[0]?.streak ?? 0));

                return {
                    xpGanho,
                    missoesConcluidasAgora,
                    missao: missaoAtual
                        ? {
                            id: missaoAtual.id,
                            text: missaoAtual.text,
                            current: missaoAtual.current,
                            total: missaoAtual.total,
                            reward: missaoAtual.reward,
                            concluida: missaoAtual.concluida,
                        }
                        : null,
                    todasConcluidas,
                    concluidas,
                    totalMissoes: missoes.length,
                    missoes,
                    proximas: missoes
                        .filter((missao) => !missao.concluida && missao.id !== atual?.id)
                        .slice(0, 3)
                        .map((missao) => ({ text: missao.text, xp: `+${missao.xp}` })),
                    streak: {
                        active: streak > 0,
                        daysLeft: Math.max(0, META_STREAK - streak),
                        goal: `Streak ${META_STREAK} dias`,
                    },
                };
            });
        } catch (error) {
            throw handleError('Erro ao obter missões diárias', error);
        }
    }
}
