import { Router } from "express";
import { getErrosPorAluno, getResumoErros } from "./erros.controller.js"
import verificarToken from '../../Middlewares/auth.middleware.js';

const router = Router()

router.get(
    "/resumo",
    verificarToken,
    getResumoErros
);

router.get(
    "/",
    verificarToken,
    getErrosPorAluno
);

export default router
