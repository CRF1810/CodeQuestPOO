import { QueryTypes, Transaction } from 'sequelize';
import sequelize from '../../Config/sequelize.js';
import { ErroHttp, handleError } from '../../Utils/error.js';
import { TempoNivel, Nivel, Mapa } from '../../Models/index.js';

export class TempoService {

    /**
     * Regista o tempo de um nível com um único UPSERT.
     * Antes fazia findOne + create/update, o que falhava com erro de chave
     * duplicada quando dois envios chegavam ao mesmo tempo.
     */
    static async registarTempo(
        alunoId: number,
        nivelId: number,
        tempoNivel: number,
        options: { transaction?: Transaction } = {}
    ): Promise<void> {

        const tempo = Math.round(Number(tempoNivel));

        if (
            !Number.isInteger(alunoId) ||
            !Number.isInteger(nivelId) ||
            !Number.isFinite(tempo) ||
            tempo <= 0 ||
            tempo > 86400
        ) {
            throw new ErroHttp(400, 'Tempo inválido');
        }

        try {

            await sequelize.query(
                `INSERT INTO public.tempo_nivel
                    (aluno_id, nivel_id, tempo_total, tempo_primeira_conclusao, melhor_tempo, tentativas)
                 VALUES (:alunoId, :nivelId, :tempo, :tempo, :tempo, 1)
                 ON CONFLICT (aluno_id, nivel_id) DO UPDATE SET
                    tempo_total = COALESCE(public.tempo_nivel.tempo_total, 0) + EXCLUDED.tempo_total,
                    melhor_tempo = LEAST(
                        COALESCE(public.tempo_nivel.melhor_tempo, EXCLUDED.melhor_tempo),
                        EXCLUDED.melhor_tempo
                    ),
                    tentativas = COALESCE(public.tempo_nivel.tentativas, 0) + 1`,
                {
                    replacements: { alunoId, nivelId, tempo },
                    type: QueryTypes.INSERT,
                    transaction: options.transaction,
                }
            );

        } catch (error) {
            if (error instanceof ErroHttp) throw error;

            if ((error as any)?.name === 'SequelizeForeignKeyConstraintError') {
                throw new ErroHttp(400, 'Aluno ou nível inexistente');
            }

            throw handleError('Erro ao registar tempo', error);
        }
    }

    static async listarTempoTotalNiveis(alunoId: number) {
        try {
            const niveis = await TempoNivel.findAll({
                where: {
                    aluno_id: alunoId
                },
                attributes: [
                    "tempo_total",
                    "tempo_primeira_conclusao",
                    "melhor_tempo",
                    "tentativas"
                ],
                include: [{
                    model: Nivel,
                    as: 'nivel',
                    attributes: ["nivel", "nome", "descricao"],
                    include: [{
                        model: Mapa,
                        as: 'mapa',
                        attributes: ["nome"]
                    }]
                }]
            })
            return niveis
        } catch (error) {
            throw handleError('Erro ao listar tempo total', error);
        }
    }
}
