import { Request, Response } from "express";
import { DesafiosService } from "./desafio.service.js"
import { AuthRequest } from '../../Middlewares/auth.middleware.js';
import { ErroHttp } from "../../Utils/error.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getDesempenho = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const alunoId = req.alunoId!

    if (isNaN(alunoId)) {
      res.status(400).json({ message: "alunoId inválido" })
      return
    }

    const desempenho = await DesafiosService.getDesempenho(alunoId)

    res.json(desempenho)
  } catch (error) {
    console.error("[DesafiosController] getDesempenho:", error);
    res.status(500).json({ message: "Erro ao obter desempenho" });
  }
}

export const concluirDesafio = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const alunoId = req.alunoId!
    const desafioId = Number(req.params.desafioId);

    if (!Number.isInteger(alunoId) || !Number.isInteger(desafioId)) {
      res.status(400).json({ message: "IDs inválidos" });
      return;
    }

    const headerKey = req.headers["idempotency-key"];
    const chaveHeader = Array.isArray(headerKey) ? headerKey[0] : headerKey;
    const chaveCorpo = typeof req.body?.tentativa_id === "string" ? req.body.tentativa_id : null;
    const chaveIdempotencia = (chaveHeader ?? chaveCorpo)?.toString().trim() || null;

    if (chaveIdempotencia && !UUID_REGEX.test(chaveIdempotencia)) {
      res.status(400).json({ message: "Chave de idempotência inválida" });
      return;
    }

    const {
      respostas_certas,
      respostas_erradas,
      tentativas,
      ajudas_usadas,
      tempo_desafio,
      score,
      tipo_erro_id,
      tipo_feedback_id,
      feedback_ia,
      novo_streak,
    } = req.body ?? {};

    const resultado = await DesafiosService.concluirDesafio(
      alunoId,
      desafioId,
      {
        respostas_certas,
        respostas_erradas,
        tentativas,
        ajudas_usadas,
        tempo_desafio,
        score,
        tipo_erro_id,
        tipo_feedback_id,
        feedback_ia,
        novo_streak,
      },
      chaveIdempotencia
    );

    res.status(200).json(resultado);

  } catch (error) {
    if (error instanceof ErroHttp) {
      res.status(error.status).json({ message: error.message });
      return;
    }

    console.error("[DesafiosController] concluirDesafio:", error);
    res.status(500).json({ message: "Erro ao concluir desafio" });
  }
};
