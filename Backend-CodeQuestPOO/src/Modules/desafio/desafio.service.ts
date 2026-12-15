import { QueryTypes, Transaction } from 'sequelize';
import sequelize from '../../Config/sequelize.js';
import { ErroHttp, handleError } from '../../Utils/error.js';
import { calcularXpGanho, calcularNivel } from '../../Utils/xpSystem.js';
import { calcularCoinsGanho } from '../../Utils/coinsSystem.js';
import { ConcluirDesafioDTO, ConcluirDesafioResponse, DesempenhoXP } from '../../Utils/types.js';
import ProgressoAluno from '../../Models/ProgressoAluno/progressoAluno.js';
import Desafio from '../../Models/Desafio/desafio.js';
import Nivel from '../../Models/Nivel/nivel.js';
import DesempenhoDesafio from '../../Models/DesempenhoDesafio/desempenhoDesafio.js';
import { TempoService } from '../tempo/tempo.service.js';
import { ConquistasService } from '../conquistas/conquistas.service.js';
import { MissoesService } from '../missoes/missoes.service.js';

function inteiroNaoNegativo(valor: unknown, fallback = 0): number {
    const numero = Number(valor);
    if (!Number.isFinite(numero) || numero < 0) return fallback;
    return Math.trunc(numero);
}

function inteiroOuNull(valor: unknown): number | null {
    if (valor === null || valor === undefined || valor === '') return null;
    const numero = Number(valor);
    return Number.isInteger(numero) ? numero : null;
}

export class DesafiosService {

    static async getDesempenho(alunoId: number): Promise<DesempenhoXP> {
        try {
            const progresso = await ProgressoAluno.findOne({
                where: { aluno_id: alunoId }
            });

            if (!progresso) return { xp: 0, progressao: calcularNivel(0) };

            const xp = progresso.xp;
            const progressao = calcularNivel(xp);

            return { xp, progressao };
        } catch (error) {
            throw handleError('Erro ao buscar desempenho', error);
        }
    }

    /**
     * Grava a conclusão de um desafio numa única transação.
     *
     * Antes: 10 a 12 queries em série sem transação, findOrCreate sujeito a
     * corridas e erros 500 quando o mesmo POST chegava duas vezes.
     *
     * Agora:
     *  - a linha de progresso do aluno é bloqueada (SELECT ... FOR UPDATE),
     *    o que serializa envios simultâneos do mesmo aluno;
     *  - se vier uma chave de idempotência, o pedido repetido recebe a
     *    resposta original sem voltar a somar XP, moedas ou tentativas;
     *  - tudo o que escreve (desempenho, tempo, progresso, nível) fica na
     *    mesma transação: ou grava tudo, ou não grava nada.
     */
    static async concluirDesafio(
        alunoId: number,
        desafioId: number,
        dados: ConcluirDesafioDTO,
        chaveIdempotencia?: string | null
    ): Promise<ConcluirDesafioResponse> {
        const chave = chaveIdempotencia?.trim() || null;

        try {
            const respostas_certas = inteiroNaoNegativo(dados.respostas_certas);
            const respostas_erradas = inteiroNaoNegativo(dados.respostas_erradas);
            const tentativasRegistadas = Math.max(1, inteiroNaoNegativo(dados.tentativas, 1));
            const ajudas_usadas = inteiroNaoNegativo(dados.ajudas_usadas);
            const tempo_desafio = inteiroNaoNegativo(dados.tempo_desafio);
            const score = Math.min(100, inteiroNaoNegativo(dados.score));
            const tipo_erro_id = inteiroOuNull(dados.tipo_erro_id);
            const tipo_feedback_id = inteiroOuNull(dados.tipo_feedback_id);
            const feedback_ia = typeof dados.feedback_ia === 'string' ? dados.feedback_ia : null;
            const novoStreak = inteiroOuNull(dados.novo_streak);

            return await sequelize.transaction(async (transaction: Transaction) => {
                // ─── Idempotência (tabela na BD, sem Redis) ─────────────────
                if (chave) {
                    const inserida = (await sequelize.query(
                        `INSERT INTO public.idempotencia_requisicoes (chave, aluno_id, rota)
                         VALUES (:chave, :alunoId, :rota)
                         ON CONFLICT (chave) DO NOTHING
                         RETURNING chave`,
                        {
                            replacements: {
                                chave,
                                alunoId,
                                rota: `POST /api/desafios/concluir/${desafioId}`,
                            },
                            type: QueryTypes.SELECT,
                            transaction,
                        }
                    )) as Array<{ chave: string }>;

                    if (inserida.length === 0) {
                        const anterior = (await sequelize.query(
                            `SELECT aluno_id, resposta
                               FROM public.idempotencia_requisicoes
                              WHERE chave = :chave`,
                            {
                                replacements: { chave },
                                type: QueryTypes.SELECT,
                                transaction,
                            }
                        )) as Array<{ aluno_id: number; resposta: ConcluirDesafioResponse | null }>;

                        if (!anterior[0] || Number(anterior[0].aluno_id) !== alunoId) {
                            throw new ErroHttp(409, 'Chave de idempotência inválida.');
                        }

                        if (!anterior[0].resposta) {
                            throw new ErroHttp(409, 'Este pedido já está a ser processado. Tenta novamente.');
                        }

                        return anterior[0].resposta;
                    }
                }

                // ─── Bloqueia o progresso do aluno ─────────────────────────
                // Garante que dois envios do mesmo aluno não se cruzam.
                await sequelize.query(
                    `INSERT INTO public.progresso_aluno (aluno_id)
                     VALUES (:alunoId)
                     ON CONFLICT (aluno_id) DO NOTHING`,
                    { replacements: { alunoId }, transaction }
                );

                const progresso = await ProgressoAluno.findByPk(alunoId, {
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                if (!progresso) {
                    throw new ErroHttp(404, 'Progresso do aluno não encontrado.');
                }

                const desafio = await Desafio.findByPk(desafioId, {
                    include: [{
                        model: Nivel,
                        as: 'nivel'
                    }],
                    transaction,
                });

                if (!desafio || !desafio.nivel) {
                    throw new ErroHttp(404, 'Desafio não encontrado.');
                }

                // ─── Desempenho do desafio ─────────────────────────────────
                const desempenhoExistente = await DesempenhoDesafio.findOne({
                    where: { aluno_id: alunoId, desafio_id: desafioId },
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                const primeiraVez = !desempenhoExistente;

                if (!desempenhoExistente) {
                    await DesempenhoDesafio.create({
                        aluno_id: alunoId,
                        desafio_id: desafioId,
                        respostas_certas,
                        respostas_erradas,
                        tentativas: tentativasRegistadas,
                        ajudas_usadas,
                        tempo_desafio,
                        score,
                        tipo_erro_id,
                        tipo_feedback_id,
                        feedback_ia
                    }, { transaction });
                } else {
                    await desempenhoExistente.update({
                        tentativas: (desempenhoExistente.tentativas ?? 0) + tentativasRegistadas,
                        respostas_certas,
                        respostas_erradas,
                        ajudas_usadas,
                        tempo_desafio,
                        score,
                        tipo_erro_id,
                        tipo_feedback_id,
                        feedback_ia,
                        data_execucao: new Date()
                    }, { transaction });
                }

                const xpDesafio = calcularXpGanho(desafio.xp_recompensa, primeiraVez);
                const coinsDesafio = calcularCoinsGanho(desafio.coins_recompensa, primeiraVez);

                let xpNivel = 0;
                let coinsNivel = 0;
                let nivelCompleto = false;

                const totalConcluidos = await DesempenhoDesafio.count({
                    include: [{
                        model: Desafio,
                        where: { nivel_id: desafio.nivel_id }
                    }],
                    where: { aluno_id: alunoId },
                    transaction,
                });

                if (totalConcluidos >= desafio.nivel.total_desafios) {
                    nivelCompleto = true;

                    if (primeiraVez) {
                        xpNivel = desafio.nivel.xp_recompensa;
                        coinsNivel = desafio.nivel.coins_recompensa;
                    }
                }

                if (nivelCompleto) {
                    const desempenhosNivel = await DesempenhoDesafio.findAll({
                        include: [{
                            model: Desafio,
                            where: { nivel_id: desafio.nivel_id }
                        }],
                        where: { aluno_id: alunoId },
                        transaction,
                    });

                    const tempoTotalNivel = desempenhosNivel.reduce(
                        (total, desempenho) => total + (desempenho.tempo_desafio ?? 0),
                        0
                    );

                    // Só regista tempo quando existe um valor válido. Um nível
                    // concluído com tempos a zero não pode fazer falhar o envio.
                    if (tempoTotalNivel > 0 && tempoTotalNivel <= 86400) {
                        await TempoService.registarTempo(
                            alunoId,
                            desafio.nivel_id,
                            tempoTotalNivel,
                            { transaction }
                        );
                    }
                }

                const xpTotal = xpDesafio + xpNivel;
                const coinsTotal = coinsDesafio + coinsNivel;

                await ProgressoAluno.increment(
                    {
                        xp: xpTotal,
                        coins: coinsTotal,
                        tempo_total_jogo: tempo_desafio
                    },
                    { where: { aluno_id: alunoId }, transaction }
                );

                // Conquistas, troféus e missões diárias usam os dados já
                // gravados nesta transação e podem pagar XP extra.
                const { xpGanho: xpConquistas } = await ConquistasService.atualizarAluno(alunoId, transaction);
                const { xpGanho: xpMissoes, missoesConcluidas } =
                    await MissoesService.atualizarAluno(alunoId, transaction);
                const xpExtra = xpConquistas + xpMissoes;

                await progresso.reload({ transaction });
                const progressao = calcularNivel(progresso.xp || 0);

                let proximoNivel = null;

                if (nivelCompleto) {
                    proximoNivel = await Nivel.findOne({
                        where: {
                            mapa_id: desafio.nivel.mapa_id,
                            nivel: desafio.nivel.nivel + 1
                        },
                        include: [{
                            model: Desafio,
                            as: 'desafios'
                        }],
                        transaction,
                    });
                }

                const nivelMaximo = nivelCompleto && !proximoNivel;

                let streak = 0;

                if (novoStreak !== null) {
                    await progresso.update(
                        { streak: novoStreak },
                        { transaction }
                    );
                    streak = novoStreak;
                }

                if (nivelCompleto) {
                    const mapaAtualAluno = desafio.nivel.mapa_id;
                    const numeroNivelAtual = desafio.nivel.nivel;

                    const proximoNivelMesmoMapa = await Nivel.findOne({
                        where: {
                            mapa_id: mapaAtualAluno,
                            nivel: numeroNivelAtual + 1
                        },
                        transaction,
                    });

                    if (proximoNivelMesmoMapa) {
                        await progresso.update(
                            {
                                mapa_atual: mapaAtualAluno,
                                nivel_atual: proximoNivelMesmoMapa.id
                            },
                            { transaction }
                        );
                    } else {
                        const primeiroNivelProximoMapa = await Nivel.findOne({
                            where: {
                                mapa_id: mapaAtualAluno + 1,
                                nivel: 1
                            },
                            transaction,
                        });

                        if (primeiroNivelProximoMapa) {
                            await progresso.update(
                                {
                                    mapa_atual: primeiroNivelProximoMapa.mapa_id,
                                    nivel_atual: primeiroNivelProximoMapa.id
                                },
                                { transaction }
                            );
                        }
                    }
                }

                const resposta: ConcluirDesafioResponse = {
                    sucesso: true,
                    primeiraVez,

                    xpGanho: {
                        desafio: xpDesafio,
                        nivelBonus: xpNivel,
                        conquistas: xpConquistas,
                        missoes: xpMissoes,
                        total: xpTotal + xpExtra
                    },

                    missoesConcluidas,

                    coinsGanho: {
                        desafio: coinsDesafio,
                        nivelBonus: coinsNivel,
                        total: coinsTotal
                    },

                    nivelCompleto,
                    nivelMaximo,

                    proximoNivel: proximoNivel ? proximoNivel.get({ plain: true }) : null,
                    progressao,
                    novoStreak: streak,
                };

                if (chave) {
                    await sequelize.query(
                        `UPDATE public.idempotencia_requisicoes
                            SET resposta = CAST(:resposta AS jsonb)
                          WHERE chave = :chave`,
                        {
                            replacements: { resposta: JSON.stringify(resposta), chave },
                            transaction,
                        }
                    );
                }

                return resposta;
            });

        } catch (error) {
            if (error instanceof ErroHttp) throw error;

            const nome = (error as any)?.name;

            if (nome === 'SequelizeUniqueConstraintError') {
                throw new ErroHttp(409, 'Já existe um registo igual para este desafio.');
            }

            if (nome === 'SequelizeForeignKeyConstraintError') {
                throw new ErroHttp(400, 'Tipo de erro ou de feedback inválido.');
            }

            throw handleError('Erro ao concluir desafio', error);
        }
    }
}
