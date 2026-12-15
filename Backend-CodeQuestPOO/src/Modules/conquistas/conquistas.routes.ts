import { Router } from 'express';
import verificarToken from '../../Middlewares/auth.middleware.js';
import { getConquistas } from './conquistas.controller.js';

const router = Router();

router.get('/', verificarToken, getConquistas);

export default router;
