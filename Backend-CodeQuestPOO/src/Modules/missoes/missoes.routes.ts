import { Router } from 'express';
import verificarToken from '../../Middlewares/auth.middleware.js';
import { getMissoesHoje } from './missoes.controller.js';

const router = Router();

router.get('/hoje', verificarToken, getMissoesHoje);

export default router;
