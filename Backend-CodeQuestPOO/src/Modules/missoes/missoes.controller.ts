import { Response } from 'express';
import { AuthRequest } from '../../Middlewares/auth.middleware.js';
import { ErroHttp } from '../../Utils/error.js';
import { MissoesService } from './missoes.service.js';

export const getMissoesHoje = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const alunoId = Number(req.alunoId);

        if (!Number.isInteger(alunoId) || alunoId <= 0) {
            res.status(400).json({ message: 'alunoId inválido' });
            return;
        }

        const dados = await MissoesService.obterHoje(alunoId);
        res.json(dados);
    } catch (error) {
        if (error instanceof ErroHttp) {
            res.status(error.status).json({ message: error.message });
            return;
        }
        console.error('[MissoesController] getMissoesHoje:', error);
        res.status(500).json({ message: 'Erro ao obter missões diárias' });
    }
};
