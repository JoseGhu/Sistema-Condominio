import express from 'express';
import {
  listarApartamentos,
  buscarApartamento,
  criarApartamento,
  atualizarApartamento,
  deletarApartamento
} from '../controllers/apartamentoController';
import { authenticateToken, checkRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken);

router.get('/', listarApartamentos);
router.get('/:id', buscarApartamento);
router.post('/', checkRole('administrador', 'sindico'), criarApartamento);
router.put('/:id', checkRole('administrador', 'sindico'), atualizarApartamento);
router.delete('/:id', checkRole('administrador'), deletarApartamento);

export default router;