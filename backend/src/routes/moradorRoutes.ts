import { morador, validateBody, validateId, validatePagination } from '../middleware/validate';
import express from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/database';
import {
  listarMoradores,
  buscarMorador,
  criarMorador,
  atualizarMorador,
  deletarMorador
} from '../controllers/moradorController';
import { operacao, authenticateToken, checkRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken, operacao); // Todas as rotas precisam de autenticação

router.get('/', validatePagination, listarMoradores);
router.get('/:id', validateId, buscarMorador);
router.get('/:id/foto', validateId, async (req, res) => {
  const [[foto]] = await pool.execute<RowDataPacket[]>(
    'SELECT imagem FROM morador_fotos WHERE morador_id = ?', [req.params.id]
  );
  if (!foto) { res.sendStatus(404); return; }
  res.type('jpeg').send(foto.imagem);
});
const parseMorador = express.json({ limit: '1400kb' });
router.post('/', checkRole('administrador'), parseMorador, validateBody(morador), criarMorador);
router.put('/:id', validateId, checkRole('administrador'), parseMorador, validateBody(morador), atualizarMorador);
router.delete('/:id', validateId, checkRole('administrador'), deletarMorador);

export default router;