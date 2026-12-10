import { usuario, validateBody, validateId, validatePagination, editarUsuario, trocarSenha } from '../middleware/validate';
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
router.get('/', checkRole('administrador'), validatePagination, listarUsuarios);
router.get('/:id', validateId, checkRole('administrador'), buscarUsuario);
router.post('/', checkRole('administrador'), validateBody(usuario), criarUsuario);
router.put('/:id', validateId, checkRole('administrador'), validateBody(editarUsuario), atualizarUsuario);
router.delete('/:id', validateId, checkRole('administrador'), deletarUsuario);

// Qualquer usuário pode alterar sua própria senha
router.put('/:id/senha', validateId, validateBody(trocarSenha), alterarSenha);

export default router;