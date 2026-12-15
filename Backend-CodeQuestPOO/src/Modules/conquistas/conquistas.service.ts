import { QueryTypes, Transaction } from 'sequelize';
import sequelize from '../../Config/sequelize.js';
import Achievement from '../../Models/Achievement/achievement.js';
import Trofeu from '../../Models/Trofeu/trofeu.js';
import ProgressoAluno from '../../Models/ProgressoAluno/progressoAluno.js';
import { handleError } from '../../Utils/error.js';

type Metrica = {
    desafios: number;
    niveis_3: number;
    desafios_perfeitos: number;
    sem_sintaxe: number;
    sessoes: number;
    mapa_1: number;
    mapa_2: number;
    mapa_3: number;
    total_mapa_1: number;
    total_mapa_2: number;
    total_mapa_3: number;
    streak: number;
};

// A tabela achievements não tem coluna de objetivo. Cada conquista usa uma
// métrica e um alvo definidos aqui, pela ordem fixa dos ids do mapa visual.
const REGRAS_CONQUISTAS: Record<number, { metrica: keyof Metrica; objetivo: number }> = {
    1: { metrica: 'desafios', objetivo: 1 },
    2: { metrica: 'desafios', objetivo: 10 },
    3: { metrica: 'niveis_3', objetivo: 3 },
    4: { metrica: 'desafios', objetivo: 15 },
    5: { metrica: 'desafios', objetivo: 23 },
    6: { metrica: 'streak', objetivo: 3 },
    7: { metrica: 'desafios_perfeitos', objetivo: 10 },
    8: { metrica: 'sem_sintaxe', objetivo: 10 },
    9: { metrica: 'streak', objetivo: 7 },
    10: { metrica: 'sessoes', objetivo: 10 },
    11: { metrica: 'streak', objetivo: 30 },
    12: { metrica: 'desafios', objetivo: 20 },
    13: { metrica: 'niveis_3', objetivo: 6 },
    14: { metrica: 'mapa_1', objetivo: 8 },
};

const TROFEUS: Record<number, (m: Metrica) => boolean> = {
    1: (m) => m.total_mapa_1 > 0 && m.mapa_1 >= m.total_mapa_1,
    2: (m) => m.total_mapa_2 > 0 && m.mapa_2 >= m.total_mapa_2,
    3: (m) => m.total_mapa_3 > 0 && m.mapa_3 >= m.total_mapa_3,
    4: (m) =>
        m.total_mapa_1 + m.total_mapa_2 + m.total_mapa_3 > 0 &&
        m.mapa_1 >= m.total_mapa_1 &&
        m.mapa_2 >= m.total_mapa_2 &&
        m.mapa_3 >= m.total_mapa_3,
};

const SQL_METRICAS = `
    SELECT
        (SELECT COUNT(*) FROM public.desempenho_desafio
          WHERE aluno_id = :alunoId)::int AS desafios,
        (SELECT COUNT(*)
           FROM public.desempenho_desafio dd
           JOIN public.desafios d ON d.id = dd.desafio_id
           JOIN public.niveis n ON n.id = d.nivel_id
          WHERE dd.aluno_id = :alunoId AND n.nivel = 3)::int AS niveis_3,
        (SELECT COUNT(*) FROM public.desempenho_desafio
          WHERE aluno_id = :alunoId AND score = 100)::int AS desafios_perfeitos,
        (SELECT COUNT(*)
           FROM public.desempenho_desafio dd
           LEFT JOIN public.tipos_erro te ON te.id = dd.tipo_erro_id
          WHERE dd.aluno_id = :alunoId
            AND (dd.tipo_erro_id IS NULL OR COALESCE(te.codigo, '') <> 'sintaxe'))::int AS sem_sintaxe,
        (SELECT COUNT(*) FROM public.jogador_sessoes
          WHERE aluno_id = :alunoId AND origem = 'login' AND fim IS NOT NULL)::int AS sessoes,
        (SELECT COUNT(*)
           FROM public.desempenho_desafio dd
           JOIN public.desafios d ON d.id = dd.desafio_id
           JOIN public.niveis n ON n.id = d.nivel_id
          WHERE dd.aluno_id = :alunoId AND n.mapa_id = 1)::int AS mapa_1,
        (SELECT COUNT(*)
           FROM public.desempenho_desafio dd
           JOIN public.desafios d ON d.id = dd.desafio_id
           JOIN public.niveis n ON n.id = d.nivel_id
          WHERE dd.aluno_id = :alunoId AND n.mapa_id = 2)::int AS mapa_2,
        (SELECT COUNT(*)
           FROM public.desempenho_desafio dd
           JOIN public.desafios d ON d.id = dd.desafio_id
           JOIN public.niveis n ON n.id = d.nivel_id
          WHERE dd.aluno_id = :alunoId AND n.mapa_id = 3)::int AS mapa_3,
        (SELECT COUNT(*)
           FROM public.desafios d
           JOIN public.niveis n ON n.id = d.nivel_id
          WHERE n.mapa_id = 1)::int AS total_mapa_1,
        (SELECT COUNT(*)
           FROM public.desafios d
           JOIN public.niveis n ON n.id = d.nivel_id
          WHERE n.mapa_id = 2)::int AS total_mapa_2,
        (SELECT COUNT(*)
           FROM public.desafios d
           JOIN public.niveis n ON n.id = d.nivel_id
          WHERE n.mapa_id = 3)::int AS total_mapa_3,
        COALESCE((SELECT streak FROM public.progresso_aluno
                   WHERE aluno_id = :alunoId), 0)::int AS streak
`;

async function atualizarTrofeus(
    alunoId: number,
    metricas: Metrica,
    transaction: Transaction
) {
    const trofeus = await Trofeu.findAll({ order: [['id', 'ASC']], transaction });

    for (const trofeu of trofeus) {
        const regra = TROFEUS[trofeu.id];
        if (!regra || !regra(metricas)) continue;

        await sequelize.query(
            `INSERT INTO public.aluno_trofeus (aluno_id, trofeu_id, desbloqueado, data_desbloqueio)
             VALUES (:alunoId, :trofeuId, true, NOW())
             ON CONFLICT (aluno_id, trofeu_id) DO UPDATE SET
                desbloqueado = true,
                data_desbloqueio = COALESCE(public.aluno_trofeus.data_desbloqueio, EXCLUDED.data_desbloqueio)`,
            {
                replacements: { alunoId, trofeuId: trofeu.id },
                transaction,
            }
        );
    }
}

export class ConquistasService {
    /**
     * Recalcula conquistas e troféus do aluno. Cada conquista paga XP uma
     * única vez, quando passa a concluída.
     */
    static async atualizarAluno(alunoId: number, transaction?: Transaction) {
        const executar = async (t: Transaction) => {
            const metricas = (
                await sequelize.query(SQL_METRICAS, {
                    replacements: { alunoId },
                    type: QueryTypes.SELECT,
                    transaction: t,
                })
            )[0] as Metrica;

            const achievements = await Achievement.findAll({
                order: [['id', 'ASC']],
                transaction: t,
            });

            const existentes = (await sequelize.query(
                `SELECT achievement_id, concluido
                   FROM public.aluno_achievements
                  WHERE aluno_id = :alunoId`,
                {
                    replacements: { alunoId },
                    type: QueryTypes.SELECT,
                    transaction: t,
                }
            )) as Array<{ achievement_id: number; concluido: boolean }>;

            const concluidas = new Map(
                existentes.map((linha) => [Number(linha.achievement_id), linha.concluido === true])
            );

            let xpGanho = 0;

            for (const achievement of achievements) {
                const regra = REGRAS_CONQUISTAS[achievement.id];
                if (!regra) continue;

                const valor = Math.max(0, Number(metricas[regra.metrica] ?? 0));
                const progresso = Math.min(regra.objetivo, valor);
                const concluido = valor >= regra.objetivo;
                const jaConcluida = concluidas.get(achievement.id) === true;
                const novaConclusao = concluido && !jaConcluida;

                if (novaConclusao) {
                    xpGanho += Number(achievement.xp_recompensa ?? 0);
                }

                await sequelize.query(
                    `INSERT INTO public.aluno_achievements
                        (aluno_id, achievement_id, progresso, total, concluido, data_conclusao)
                     VALUES
                        (:alunoId, :achievementId, :progresso, :total, :concluido, :dataConclusao)
                     ON CONFLICT (aluno_id, achievement_id) DO UPDATE SET
                        progresso = EXCLUDED.progresso,
                        total = EXCLUDED.total,
                        concluido = EXCLUDED.concluido,
                        data_conclusao = COALESCE(public.aluno_achievements.data_conclusao, EXCLUDED.data_conclusao)`,
                    {
                        replacements: {
                            alunoId,
                            achievementId: achievement.id,
                            progresso,
                            total: regra.objetivo,
                            concluido,
                            dataConclusao: novaConclusao ? new Date() : null,
                        },
                        transaction: t,
                    }
                );
            }

            await atualizarTrofeus(alunoId, metricas, t);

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
            throw handleError('Erro ao atualizar conquistas', error);
        }
    }

    static async listar(alunoId: number) {
        try {
            return await sequelize.transaction(async (transaction) => {
                const { xpGanho } = await ConquistasService.atualizarAluno(alunoId, transaction);

                const linhas = (await sequelize.query(
                    `SELECT a.id, a.titulo, a.descricao, a.icone, a.xp_recompensa,
                            a.categoria, a.cor,
                            COALESCE(aa.progresso, 0)::int AS progresso,
                            COALESCE(aa.total, 0)::int AS total,
                            COALESCE(aa.concluido, false) AS concluido,
                            aa.data_conclusao
                       FROM public.achievements a
                       LEFT JOIN public.aluno_achievements aa
                         ON aa.achievement_id = a.id AND aa.aluno_id = :alunoId
                      ORDER BY a.id ASC`,
                    {
                        replacements: { alunoId },
                        type: QueryTypes.SELECT,
                        transaction,
                    }
                )) as any[];

                const trofeus = (await sequelize.query(
                    `SELECT t.id, t.nome, t.icone,
                            COALESCE(at.desbloqueado, false) AS desbloqueado,
                            at.data_desbloqueio
                       FROM public.trofeus t
                       LEFT JOIN public.aluno_trofeus at
                         ON at.trofeu_id = t.id AND at.aluno_id = :alunoId
                      ORDER BY t.id ASC`,
                    {
                        replacements: { alunoId },
                        type: QueryTypes.SELECT,
                        transaction,
                    }
                )) as any[];

                const conquistas = linhas.map((linha) => {
                    const progresso = Number(linha.progresso ?? 0);
                    const total = Number(linha.total ?? 0);

                    return {
                        ...linha,
                        progresso,
                        total,
                        concluido: linha.concluido === true,
                        pct: total > 0 ? Math.min(100, Math.round((progresso / total) * 100)) : 0,
                    };
                });

                return { xpGanho, conquistas, trofeus };
            });
        } catch (error) {
            throw handleError('Erro ao listar conquistas', error);
        }
    }
}
