import { JogadorTempo, Aluno, HistoricoTempoSemanal, DesempenhoDesafio } from "../../Models/index.js"
import { Op, QueryTypes, Transaction } from "sequelize";
import sequelize from "../../Config/sequelize.js";
import { ErroHttp, handleError } from "../../Utils/error.js"

export class JogadorTempoService {

    static diasAteReset(ultimoReset: Date): number {
        const hoje = new Date();
        const diasDecorridos = Math.floor(
            (hoje.getTime() - new Date(ultimoReset).getTime()) / (1000 * 60 * 60 * 24)
        );
        return Math.max(0, 7 - diasDecorridos);
    }

    static async getUserTempo(alunoId: number) {
        try {
            const getUser = await Aluno.findByPk(alunoId, {
                attributes: ["id", "nome", "email"]
            })

            if (!getUser) {
                throw new Error("Jogador não encontrado")
            }
            await this.resetarSemanal(alunoId)

            const getTempo = await JogadorTempo.findOne({
                where: {
                    aluno_id: alunoId
                },
                attributes: [
                    "horas_semana",
                    "max_tempo_dia",
                    "tempo_total",
                    "ultima_semana_reset"
                ],
            })

            const atividade_semana = await this.calcularAtividadeSemanal(alunoId);
            const diasAte = this.diasAteReset(getTempo?.ultima_semana_reset || new Date());
            const minutosAtividade = this.minutosDeAtividade(atividade_semana);

            return {
                getTempo: {
                    horas_semana: getTempo?.horas_semana || 0,
                    tempo_semana_minutos: Math.max(getTempo?.horas_semana || 0, minutosAtividade),
                    max_tempo_dia: getTempo?.max_tempo_dia || 0,
                    tempo_total: getTempo?.tempo_total || 0,
                    ultimoAtualizado: getTempo?.ultima_semana_reset || null,
                    diasAteReset: diasAte, 
                    atividade_semana
                },
                getUser
            }

        } catch (error) {
            throw handleError("Erro ao buscar tempo do jogador", error)
        }
    }

    private static inicioSemanaAtual(): Date {
        const agora = new Date();
        const diasDesdeSegunda = (agora.getDay() + 6) % 7;
        const inicio = new Date(agora);
        inicio.setDate(agora.getDate() - diasDesdeSegunda);
        inicio.setHours(0, 0, 0, 0);
        return inicio;
    }

    private static minutosDeAtividade(atividade: number[]): number {
        const segundos = atividade.reduce(
            (total, valor) => total + Math.max(0, Number(valor) || 0),
            0
        );
        return Math.ceil(segundos / 60);
    }

    private static async calcularMinutosPeriodo(
        alunoId: number,
        inicio: Date,
        fim: Date
    ): Promise<number> {
        const segundos = await DesempenhoDesafio.sum("tempo_desafio", {
            where: {
                aluno_id: alunoId,
                data_execucao: {
                    [Op.gte]: inicio,
                    [Op.lte]: fim
                }
            }
        });

        return Math.ceil(Math.max(0, Number(segundos) || 0) / 60);
    }

    private static async calcularAtividadeSemanal(alunoId: number) {
        try {
            const inicioSemana = this.inicioSemanaAtual();

            // O tempo dos desafios fica registado em desempenho_desafio assim que
            // o exercício termina. É a fonte fiável para a atividade da semana,
            // em vez das sessões de login (que ficam abertas até ao logout).
            const desempenhos = await DesempenhoDesafio.findAll({
                where: {
                    aluno_id: alunoId,
                    data_execucao: {
                        [Op.gte]: inicioSemana
                    }
                },
                attributes: ["tempo_desafio", "data_execucao"],
                raw: true
            });

            const atividade = [0, 0, 0, 0, 0, 0, 0];

            desempenhos.forEach(desempenho => {
                const data = new Date((desempenho as any).data_execucao);
                const dayOfWeek = data.getDay(); // 0=dom, 1=seg, etc
                const duracao = Math.max(0, Number((desempenho as any).tempo_desafio) || 0);

                atividade[dayOfWeek] += duracao;
            });

            return atividade;

        } catch (error) {
            console.error("Erro ao calcular atividade semanal:", error);
            return [0, 0, 0, 0, 0, 0, 0];
        }
    }

    static passouSemana(ultimoReset: Date): boolean {
        const hoje = new Date();
        const diasDecorridos = Math.floor(
            (hoje.getTime() - new Date(ultimoReset).getTime()) / (1000 * 60 * 60 * 24)
        );
        return diasDecorridos >= 7;
    }

    static async resetarSemanal(alunoId: number) {
        try {
            return await sequelize.transaction(async (transaction) => {
                // Garante que o registo existe. Antes, alunos sem linha em
                // jogador_tempo (a maioria) recebiam 500 ao abrir o perfil.
                await sequelize.query(
                    `INSERT INTO public.jogador_tempo
                        (aluno_id, horas_semana, max_tempo_dia, tempo_total, ultima_semana_reset)
                     VALUES (:alunoId, 0, 0, 0, NOW())
                     ON CONFLICT (aluno_id) DO NOTHING`,
                    { replacements: { alunoId }, transaction }
                );

                const tempo = await JogadorTempo.findOne({
                    where: { aluno_id: alunoId },
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                if (!tempo) {
                    throw new Error("Jogador não encontrado");
                }

                // Se passou 7 dias, reseta e guarda historico na tabela HistoricoTempoSemanal
                if (this.passouSemana(tempo.ultima_semana_reset)) {
                    const agora = new Date();
                    const inicioSemanaFechada = new Date(tempo.ultima_semana_reset);

                    // O tempo dos desafios é a fonte fiável: mesmo sem logout, a
                    // semana fechada fica com os minutos realmente jogados.
                    const minutosDesafios = await this.calcularMinutosPeriodo(
                        alunoId,
                        inicioSemanaFechada,
                        agora
                    );
                    const tempoSemana = Math.max(
                        Number(tempo.horas_semana || 0),
                        minutosDesafios
                    );

                    await HistoricoTempoSemanal.create({
                        aluno_id: alunoId,
                        tempo_semana: tempoSemana,
                        semana_inicio: inicioSemanaFechada,
                        semana_fim: agora
                    }, { transaction });

                    await tempo.update({
                        horas_semana: 0,
                        ultima_semana_reset: agora
                    }, { transaction });

                    return {
                        resetado: true,
                        message: "Semana resetada",
                        historico_guardado: {
                            tempo: tempoSemana,
                            inicio: inicioSemanaFechada,
                            fim: agora
                        }
                    };
                }

                return {
                    resetado: false,
                    message: "Ainda não passou uma semana",
                    diasAteReset: this.diasAteReset(tempo.ultima_semana_reset)
                };
            });

        } catch (error) {
            if (error instanceof ErroHttp) throw error;
            throw handleError("Erro ao resetar semana", error);
        }
    }

    static async updateUserTempo(
        alunoId: number,
        duracaoMinutos: number,
        options: { transaction?: Transaction } = {} 
    ) {
        try {
            const minutos = Number(duracaoMinutos);

            if (!Number.isFinite(minutos) || minutos <= 0) {
                throw new ErroHttp(400, "Duração inválida");
            }

            // UPSERT atómico. O código anterior lia, somava e escrevia em
            // separado (perdia valores em envios simultâneos) e tentava
            // gravar uma coluna updated_at que não existe em jogador_tempo.
            const registo = (await sequelize.query(
                `INSERT INTO public.jogador_tempo
                    (aluno_id, horas_semana, max_tempo_dia, tempo_total, ultima_semana_reset)
                 VALUES (:alunoId, :minutos, 0, :minutos, NOW())
                 ON CONFLICT (aluno_id) DO UPDATE SET
                    tempo_total = COALESCE(public.jogador_tempo.tempo_total, 0) + EXCLUDED.tempo_total,
                    horas_semana = COALESCE(public.jogador_tempo.horas_semana, 0) + EXCLUDED.horas_semana
                 RETURNING tempo_total, horas_semana, (xmax = 0) AS created`,
                {
                    replacements: { alunoId, minutos },
                    type: QueryTypes.SELECT,
                    transaction: options.transaction,
                }
            )) as Array<{ tempo_total: number; horas_semana: number; created: boolean }>;

            return {
                tempo_total: Number(registo[0]?.tempo_total || 0),
                horas_semana: Number(registo[0]?.horas_semana || 0),
                created: Boolean(registo[0]?.created)
            };

        } catch (error) {
            if (error instanceof ErroHttp) throw error;
            throw handleError("Erro ao atualizar tempo do jogador", error)
        }
    }

    static async getHistoricoSemanal(alunoId: number) {
        try {
            const historico = await HistoricoTempoSemanal.findAll({
                where: {
                    aluno_id: alunoId
                },
                attributes: [
                    "tempo_semana",
                    "semana_inicio",
                    "semana_fim"
                ],
                order: [
                    ['semana_inicio', 'DESC']
                ],
                raw: true,
            }) as any[]

            // A semana atual ainda não foi fechada, por isso não existe na tabela.
            // É calculada em tempo real para a página e o dashboard mostrarem
            // sempre a semana em curso.
            const inicioSemana = this.inicioSemanaAtual();
            const inicioMs = inicioSemana.getTime();
            const fimMs = inicioMs + 7 * 24 * 60 * 60 * 1000;

            const jaTemSemanaAtual = historico.some(entrada => {
                const inicio = new Date(entrada.semana_inicio).getTime();
                return inicio >= inicioMs && inicio < fimMs;
            });

            if (!jaTemSemanaAtual) {
                const atividade = await this.calcularAtividadeSemanal(alunoId);
                const tempo = await JogadorTempo.findOne({
                    where: { aluno_id: alunoId },
                    attributes: ["horas_semana"]
                });

                const minutosAtuais = Math.max(
                    Number(tempo?.horas_semana || 0),
                    this.minutosDeAtividade(atividade)
                );

                if (historico.length > 0 || minutosAtuais > 0) {
                    historico.unshift({
                        tempo_semana: minutosAtuais,
                        semana_inicio: inicioSemana,
                        semana_fim: new Date(),
                        atual: true
                    });
                }
            }

            return historico
        } catch (error) {
            throw handleError("Erro ao buscar histórico semanal", error)
        }
    }
}