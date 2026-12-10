import { bloco, validateBody, validateId } from '../middleware/validate';
import express from 'express';
import {
  listarBlocos,
  buscarBloco,
  criarBloco,
  atualizarBloco,
  deletarBloco
} from '../controllers/blocoController';
import { operacao, authenticateToken, checkRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken, operacao);

router.get('/', listarBlocos);
router.get('/:id', validateId, buscarBloco);
router.post('/', checkRole('administrador', 'sindico'), validateBody(bloco), criarBloco);
router.put('/:id', validateId, checkRole('administrador', 'sindico'), validateBody(bloco), atualizarBloco);
router.delete('/:id', validateId, checkRole('administrador'), deletarBloco);

export default router;