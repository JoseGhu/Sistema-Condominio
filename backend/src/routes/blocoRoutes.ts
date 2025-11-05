import express from 'express';
import {
  listarBlocos,
  buscarBloco,
  criarBloco,
  atualizarBloco,
  deletarBloco
} from '../controllers/blocoController';
import { authenticateToken, checkRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken);

router.get('/', listarBlocos);
router.get('/:id', buscarBloco);
router.post('/', checkRole('administrador', 'sindico'), criarBloco);
router.put('/:id', checkRole('administrador', 'sindico'), atualizarBloco);
router.delete('/:id', checkRole('administrador'), deletarBloco);

export default router;