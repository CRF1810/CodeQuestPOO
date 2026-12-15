import { fn, col, where as sqlWhere } from "sequelize";
import sequelize from "../../Config/sequelize.js";
import { generateToken } from "../../Utils/jwt.js";
import { ErroHttp, handleError } from "../../Utils/error.js";
import { LoginResponse } from "../../Utils/types.js";
import bcrypt from "bcryptjs";
import { Sessoes, Aluno, ProgressoAluno } from "../../Models/index.js";
import { JogadorTempoService } from "../jogadorTempo/jogTem.service.js";

export class AuthService {

    static async login(email: string, password: string): Promise<LoginResponse> {

        try {
            const emailNormalizado = String(email || "").trim().toLowerCase();

            const user = await Aluno.findOne({
                where: sqlWhere(fn("lower", col("email")), emailNormalizado)
            });

            if (!user) {
                throw new ErroHttp(401, "Credenciais inválidas");
            }

            const isPasswordValid = await bcrypt.compare(password, user.password);

            if (!isPasswordValid) {
                throw new ErroHttp(401, "Credenciais inválidas");
            }

            // Toda a escrita do login numa transação: fechar sessões de login
            // antigas, garantir o progresso, atualizar o streak e abrir sessão.
            await sequelize.transaction(async (transaction) => {
                // Fecha sessões de login que tenham ficado abertas (F5, fecho
                // do browser, etc.). As sessões de investigação não são tocadas.
                await sequelize.query(
                    `UPDATE public.jogador_sessoes
                        SET fim = GREATEST(inicio, COALESCE(updated_at, inicio)), duracao = 0
                      WHERE aluno_id = :alunoId
                        AND origem = 'login'
                        AND fim IS NULL`,
                    { replacements: { alunoId: user.id }, transaction }
                );

                // Cria o progresso se não existir, sem falhar em pedidos
                // simultâneos (o antigo findOrCreate dava erro de chave duplicada).
                await sequelize.query(
                    `INSERT INTO public.progresso_aluno
                        (aluno_id, mapa_atual, nivel_atual, xp, coins, streak, streak_dias, tempo_total_jogo, ultimo_login)
                     VALUES (:alunoId, 1, 1, 0, 0, 0, 0, 0, NOW())
                     ON CONFLICT (aluno_id) DO NOTHING`,
                    { replacements: { alunoId: user.id }, transaction }
                );

                const progresso = await ProgressoAluno.findByPk(user.id, {
                    attributes: ["ultimo_dia_streak", "streak_dias"],
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                const hoje = new Date();
                const hojeString = hoje.toISOString().split("T")[0];
                let novoStreak = Number(progresso?.streak_dias || 0);

                const ultimoDia = progresso?.ultimo_dia_streak
                    ? new Date(progresso.ultimo_dia_streak)
                    : null;

                if (ultimoDia) {
                    const ontem = new Date(ultimoDia);
                    ontem.setDate(ontem.getDate() - 1);

                    const ultimoDiaString = ultimoDia.toISOString().split("T")[0];
                    const ontemString = ontem.toISOString().split("T")[0];

                    if (ultimoDiaString === hojeString) {
                        // mantém o streak
                    } else if (ultimoDiaString === ontemString) {
                        novoStreak += 1;
                    } else {
                        novoStreak = 1;
                    }
                } else {
                    novoStreak = 1;
                }

                await ProgressoAluno.update(
                    {
                        ultimo_login: hoje,
                        ultimo_dia_streak: hoje,
                        streak_dias: novoStreak
                    },
                    { where: { aluno_id: user.id }, transaction }
                );

                await Sessoes.create({
                    aluno_id: user.id,
                    inicio: new Date(),
                    fim: null,
                    duracao: 0,
                    origem: "login",
                }, { transaction });
            });

            const token = generateToken({
                id: user.id,
                email: user.email
            });

            const userJson = user.toJSON();

            const { password: _p, ...userSemPassword } = userJson;

            return { token, user: userSemPassword as any };
        } catch (error) {
            if (error instanceof ErroHttp) throw error;
            throw handleError("Erro ao fazer login", error);
        }
    }

    static async logout(alunoId: number) {

        try {
            return await sequelize.transaction(async (transaction) => {
                // Só sessões de login. As de investigação são fechadas pela
                // rota /research, não pelo logout.
                const sessao = await Sessoes.findOne({
                    where: {
                        aluno_id: alunoId,
                        fim: null,
                        origem: "login"
                    },
                    order: [["inicio", "DESC"]],
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                if (!sessao) {
                    throw new ErroHttp(404, "Sessão não encontrada");
                }

                const agora = new Date();

                const duracao = Math.max(0, Math.floor(
                    (agora.getTime() - new Date(sessao.inicio).getTime())
                    / 1000
                    / 60
                ));

                await sessao.update({
                    fim: agora,
                    duracao
                }, { transaction });

                // Fecha outras sessões de login abertas que tenham sobrado.
                await sequelize.query(
                    `UPDATE public.jogador_sessoes
                        SET fim = GREATEST(inicio, COALESCE(updated_at, inicio)), duracao = 0
                      WHERE aluno_id = :alunoId
                        AND origem = 'login'
                        AND fim IS NULL`,
                    { replacements: { alunoId }, transaction }
                );

                if (duracao > 0) {
                    await JogadorTempoService.updateUserTempo(alunoId, duracao, { transaction });
                }

                return {
                    message: "Logout realizado com sucesso",
                    duracao
                };
            });

        } catch (error) {
            if (error instanceof ErroHttp) throw error;
            throw handleError(
                "Erro ao fazer logout",
                error
            );
        }
    }
}
