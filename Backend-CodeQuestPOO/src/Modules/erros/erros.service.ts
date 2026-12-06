import { handleError } from '../../Utils/error.js';
import {
    Aluno,
    TipoErro,
    ErroJogador,
} from "../../Models/index.js"
import ResearchEvent from "../../Models/ResearchEvent/researchEvent.js";
import { col, fn, Op } from "sequelize";

export interface CategoriaErro {
    id: number;
    codigo: string;
    nome: string;
    descricao: string | null;
    quantidade: number;
    percentagem: number;
}

export interface ResumoErros {
    total: number;
    sem_classificacao: number;
    fonte: "eventos" | "agregado";
    categorias: CategoriaErro[];
}

/**
 * Distribui 100% pelas categorias sem perder nem ganhar pontos percentuais
 * (método do maior resto). Sem isto, três arredondamentos independentes
 * podiam somar 99% ou 101%.
 */
function distribuirPercentagens(valores: number[], total: number): number[] {
    if (total <= 0) return valores.map(() => 0);

    const exatos = valores.map(valor => (valor / total) * 100);
    const percentagens = exatos.map(valor => Math.floor(valor));
    let resto = 100 - percentagens.reduce((soma, valor) => soma + valor, 0);

    const porResto = exatos
        .map((valor, indice) => ({ indice, resto: valor - Math.floor(valor) }))
        .sort((a, b) => b.resto - a.resto);

    for (let i = 0; i < porResto.length && resto > 0; i += 1) {
        percentagens[porResto[i].indice] += 1;
        resto -= 1;
    }

    return percentagens;
}

export class ErrosService {

    /**
     * Fonte canónica: research_events (uma linha por execução falhada).
     * Para alunos que ainda não têm eventos, recorre-se ao agregado
     * histórico erros_jogador, para não perder as contagens antigas.
     */
    static async getContagensPorCategoria(alunoId: number) {
        const porEventos = await ResearchEvent.findAll({
            where: {
                aluno_id: alunoId,
                event_type: "execution",
                correct_solution: false,
                tipo_erro_id: { [Op.ne]: null },
            },
            attributes: [
                "tipo_erro_id",
                [fn("COUNT", col("id")), "quantidade"],
            ],
            group: ["tipo_erro_id"],
            raw: true,
        });

        if (porEventos.length > 0) {
            return {
                fonte: "eventos" as const,
                contagens: porEventos.map((linha: any) => ({
                    tipo_erro_id: Number(linha.tipo_erro_id),
                    quantidade: Number(linha.quantidade),
                })),
            };
        }

        const agregado = await ErroJogador.findAll({
            where: { aluno_id: alunoId },
            attributes: ["tipo_erro_id", "quantidade"],
            raw: true,
        });

        return {
            fonte: "agregado" as const,
            contagens: agregado.map((linha: any) => ({
                tipo_erro_id: Number(linha.tipo_erro_id),
                quantidade: Number(linha.quantidade),
            })),
        };
    }

    /**
     * Devolve sempre as três categorias, incluindo as que estão a zero,
     * porque o gráfico de semicírculo precisa das três fatias fixas.
     */
    static async getResumoCategorias(alunoId: number): Promise<ResumoErros> {
        try {
            const aluno = await Aluno.findByPk(alunoId);
            if (!aluno) throw new Error('Aluno não encontrado');

            const { fonte, contagens } = await this.getContagensPorCategoria(alunoId);

            const semClassificacao = await ResearchEvent.count({
                where: {
                    aluno_id: alunoId,
                    event_type: "execution",
                    correct_solution: false,
                    tipo_erro_id: null,
                },
            });

            const tipos = await TipoErro.findAll({
                attributes: ['id', 'codigo', 'nome', 'descricao'],
                order: [['id', 'ASC']],
            });

            const quantidades = tipos.map(tipo =>
                contagens.find(contagem => contagem.tipo_erro_id === Number(tipo.id))?.quantidade ?? 0
            );

            const total = quantidades.reduce((soma, valor) => soma + valor, 0);
            const percentagens = distribuirPercentagens(quantidades, total);

            const categorias: CategoriaErro[] = tipos.map((tipo, indice) => ({
                id: Number(tipo.id),
                codigo: tipo.codigo,
                nome: tipo.nome,
                descricao: tipo.descricao ?? null,
                quantidade: quantidades[indice],
                percentagem: percentagens[indice],
            }));

            return {
                total,
                sem_classificacao: semClassificacao,
                fonte,
                categorias,
            };
        } catch (error) {
            throw handleError('Erro ao calcular o resumo de erros do aluno.', error);
        }
    }

    /**
     * Mantém a forma antiga de /erros para não quebrar consumidores, mas
     * passa a devolver exatamente as mesmas contagens do /erros/resumo.
     */
    static async getTipoDeErrosPorAluno(alunoId: number) {
        try {
            const resumo = await this.getResumoCategorias(alunoId);

            return {
                quantidadeDeErros: resumo.categorias.map(categoria => ({
                    tipo_erro_id: categoria.id,
                    quantidade: categoria.quantidade,
                })),
                TipoDeErros: resumo.categorias.map(categoria => ({
                    id: categoria.id,
                    codigo: categoria.codigo,
                    nome: categoria.nome,
                })),
                resumo,
            };
        } catch (error) {
            throw handleError('Erro ao buscar erros do aluno.', error);
        }
    }
}
