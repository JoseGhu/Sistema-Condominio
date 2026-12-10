import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/database';
import { operacao, authenticateToken } from '../middleware/authMiddleware';
import { statusApartamento } from '../services/ocupacao';

const router = Router();
router.get('/', authenticateToken, operacao, async (_req, res) => {
  const [[stats]] = await pool.query<RowDataPacket[]>(`
    SELECT
      (SELECT COUNT(*) FROM moradores) AS totalMoradores,
      (SELECT COUNT(*) FROM moradores WHERE status = 'ativo') AS moradoresAtivos,
      (SELECT COUNT(*) FROM blocos) AS totalBlocos,
      COUNT(*) AS totalApartamentos,
      COUNT(CASE WHEN situacao = 'ocupado' THEN 1 END) AS apartamentosOcupados,
      COUNT(CASE WHEN situacao = 'livre' THEN 1 END) AS apartamentosLivres,
      COUNT(CASE WHEN situacao = 'em_reforma' THEN 1 END) AS apartamentosEmReforma
    FROM (SELECT ${statusApartamento} AS situacao FROM apartamentos a) unidades
  `);
  res.json(stats);
});

export default router;
