import express from 'express';
import {
  listarMoradores,
  buscarMorador,
  criarMorador,
  atualizarMorador,
  deletarMorador
} from '../controllers/moradorController';
import { authenticateToken, checkRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken); // Todas as rotas precisam de autenticação

router.get('/', listarMoradores);
router.get('/:id', buscarMorador);
router.post('/', checkRole('administrador', 'sindico'), criarMorador);
router.put('/:id', checkRole('administrador', 'sindico'), atualizarMorador);
router.delete('/:id', checkRole('administrador'), deletarMorador);

export default router;