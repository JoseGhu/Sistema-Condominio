import express from 'express';
import {
  listarUsuarios,
  buscarUsuario,
  criarUsuario,
  atualizarUsuario,
  deletarUsuario,
  alterarSenha
} from '../controllers/usuarioController';
import { authenticateToken, checkRole } from '../middleware/authMiddleware';

const router = express.Router();

// Todas as rotas precisam de autenticação
router.use(authenticateToken);

// Apenas administradores podem gerenciar usuários
router.get('/', checkRole('administrador'), listarUsuarios);
router.get('/:id', checkRole('administrador'), buscarUsuario);
router.post('/', checkRole('administrador'), criarUsuario);
router.put('/:id', checkRole('administrador'), atualizarUsuario);
router.delete('/:id', checkRole('administrador'), deletarUsuario);

// Qualquer usuário pode alterar sua própria senha
router.put('/:id/senha', alterarSenha);

export default router;