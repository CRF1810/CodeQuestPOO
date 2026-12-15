import { QueryTypes, Transaction } from 'sequelize';
import sequelize from '../../Config/sequelize.js';
import MissaoDiaria from '../../Models/MissaoDiaria/missaoDiaria.js';
import ProgressoAluno from '../../Models/ProgressoAluno/progressoAluno.js';
import { handleError } from '../../Utils/error.js';

type MetricasHoje = {
    desafios_sem_dicas: number;
    desafios_codigo: number;
    minutos_hoje: number;
    desafios_perfeitos: number;
    streak: number;
};

const META_STREAK = 10;

// A tabela missoes_diarias só guarda descrição, objetivo e recompensa.
// A métrica de cada missão é ligada aqui pelo id semeado na migração.
const REGRAS_MISSOES: Record<number, keyof Omit<MetricasHoje, 'streak'>> = {
    1: 'desafios_sem_dicas',
    2: 'desafios_codigo',
    3: 'minutos_hoje',
    4: 'desafios_perfeitos',
};

const SQL_METRICAS_HOJE = `
    SELECT
        (SELECT COUNT(*) FROM public.desempenho_desafio
          WHERE aluno_id = :alunoId
            AND data_execucao::date = CURRENT_DATE
            AND ajudas_usadas = 0)::int AS desafios_sem_dicas,
        (SELECT COUNT(DISTINCT desafio_id) FROM public.research_events
          WHERE aluno_id = :alunoId
            AND event_type = 'challenge_complete'
            AND occurred_at::date = CURRENT_DATE)::int AS desafios_codigo,
        (SELECT COALESCE(ROUND(SUM(tempo_desafio) / 60.0), 0)
           FROM public.desempenho_desafio
          WHERE aluno_id = :alunoId
            AND data_execucao::date = CURRENT_DATE)::int AS minutos_hoje,
        (SELECT COUNT(*) FROM public.desempenho_desafio
          WHERE aluno_id = :alunoId
            AND data_execucao::date = CURRENT_DATE
            AND score = 100)::int AS desafios_perfeitos,
        COALESCE((SELECT streak FROM public.progresso_aluno
                   WHERE aluno_id = :alunoId), 0)::int AS streak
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

            const streak = Math.max(0, Number(metricas.streak ?? 0));
            let xpGanho = 0;

            for (const missao of missoes) {
                const metrica = REGRAS_MISSOES[missao.id];
                if (!metrica) continue;

                const objetivo = Math.max(1, Number(missao.objetivo ?? 1));
                const valor = Math.max(0, Number(metricas[metrica] ?? 0));
                const progresso = Math.min(objetivo, valor);
                const jaConcluida = concluidas.get(missao.id) === true;
                const concluida = jaConcluida || valor >= objetivo;
                const novaConclusao = concluida && !jaConcluida;

                if (novaConclusao) {
                    xpGanho += Number(missao.recompensa_xp ?? 0);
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

            return { xpGanho };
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
                const { xpGanho } = await MissoesService.atualizarAluno(alunoId, transaction);

                const linhas = (await sequelize.query(
                    `SELECT m.id, m.descricao, m.objetivo, m.recompensa_xp,
                            COALESCE(a.progresso, 0)::int AS progresso,
                            COALESCE(a.concluida, false) AS concluida,
                            COALESCE((SELECT streak FROM public.progresso_aluno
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

                const atual = missoes.find((missao) => !missao.concluida) ?? missoes[0] ?? null;
                const streak = Math.max(0, Number(linhas[0]?.streak ?? 0));

                return {
                    xpGanho,
                    missao: atual
                        ? {
                            id: atual.id,
                            text: atual.text,
                            current: atual.current,
                            total: atual.total,
                            reward: atual.reward,
                            concluida: atual.concluida,
                        }
                        : null,
                    proximas: missoes
                        .filter((missao) => missao.id !== atual?.id)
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
