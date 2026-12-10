import { apartamento, validateBody, validateId, validatePagination } from '../middleware/validate';
import express from 'express';
import {
  listarApartamentos,
  buscarApartamento,
  criarApartamento,
  atualizarApartamento,
  deletarApartamento
} from '../controllers/apartamentoController';
import { operacao, authenticateToken, checkRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken, operacao);

router.get('/', validatePagination, listarApartamentos);
router.get('/:id', validateId, buscarApartamento);
router.post('/', checkRole('administrador', 'sindico'), validateBody(apartamento), criarApartamento);
router.put('/:id', validateId, checkRole('administrador', 'sindico'), validateBody(apartamento), atualizarApartamento);
router.delete('/:id', validateId, checkRole('administrador'), deletarApartamento);

export default router;