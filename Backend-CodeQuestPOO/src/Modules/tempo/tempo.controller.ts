import { Response, Request } from "express";
import { TempoService } from "./tempo.service.js"
import { AuthRequest } from '../../Middlewares/auth.middleware.js';
import { ErroHttp } from "../../Utils/error.js";

export const registarTempo = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const alunoId = Number(req.alunoId)
        const tempo = Number(req.body.tempo);
        const nivelId = Number(req.body.nivelId);

        if (!Number.isInteger(alunoId) || !Number.isFinite(tempo) || !Number.isInteger(nivelId)) {
            res.status(400).json({ message: "Campos inválido" });
            return;
        }

        // A ordem estava trocada: o controller passava (tempo, nivelId).
        await TempoService.registarTempo(alunoId, nivelId, tempo);

        res.json({ sucesso: true });
    } catch (error) {
        if (error instanceof ErroHttp) {
            res.status(error.status).json({ message: error.message });
            return;
        }
        console.error("[TempoController] RegistarTempo:", error);
        res.status(500).json({ message: "Erro ao obter tempo" });
    }
}

export const mostrarTempo = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const alunoId = req.alunoId!

        if (isNaN(alunoId)) {
            res.status(400).json({ message: "Campos inválido" });
            return;
        }

        const listar = await TempoService.listarTempoTotalNiveis(alunoId)
        res.json(listar)
    } catch (error) {
        console.error("[TempoController] RegistarTempo:", error);
        res.status(500).json({ message: "Erro ao obter tempo" });
    }
}
