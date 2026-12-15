import { Response } from 'express';
import { AuthRequest } from '../../Middlewares/auth.middleware.js';
import { ErroHttp } from '../../Utils/error.js';
import { ConquistasService } from './conquistas.service.js';

export const getConquistas = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const alunoId = Number(req.alunoId);

        if (!Number.isInteger(alunoId) || alunoId <= 0) {
            res.status(400).json({ message: 'alunoId inválido' });
            return;
        }

        const dados = await ConquistasService.listar(alunoId);
        res.json(dados);
    } catch (error) {
        if (error instanceof ErroHttp) {
            res.status(error.status).json({ message: error.message });
            return;
        }
        console.error('[ConquistasController] getConquistas:', error);
        res.status(500).json({ message: 'Erro ao obter conquistas' });
    }
};
