import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { pool } from '../config/database';
import { operacao, authenticateToken, checkRole } from '../middleware/authMiddleware';
import { validateBody, validatePagination } from '../middleware/validate';

const router = Router();
router.use(authenticateToken, operacao);

router.get('/', validatePagination, async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const [encomendas] = await pool.execute<RowDataPacket[]>(
    `SELECT id, destinatario, apartamento, bloco, loja,
            UNIX_TIMESTAMP(recebido_em) * 1000 AS recebido_em, recebido_por_nome
     FROM encomendas ORDER BY id DESC LIMIT ? OFFSET ?`,
    [limit, (page - 1) * limit]
  );
  const [[{ total }]] = await pool.execute<RowDataPacket[]>('SELECT COUNT(*) AS total FROM encomendas');
  res.json({ encomendas, total });
});

router.post('/', checkRole('porteiro', 'sindico'), validateBody(z.object({
  morador_id: z.number().int().positive().max(4294967295),
  loja: z.string().trim().min(1).max(150),
})), async (req, res) => {
  const { morador_id, loja } = req.body;
  const operador = req.user!;
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO encomendas
      (morador_id, destinatario, apartamento, bloco, loja, recebido_por_id, recebido_por_nome)
     SELECT m.id, m.nome, a.numero, b.nome, ?, ?, ?
     FROM moradores m
     LEFT JOIN apartamentos a ON a.id = m.apartamento_id
     LEFT JOIN blocos b ON b.id = a.bloco_id
     WHERE m.id = ? AND m.status = 'ativo'`,
    [loja, operador.id, operador.nome, morador_id]
  );
  if (!result.affectedRows) {
    res.status(409).json({ error: 'Selecione um morador ativo.' });
    return;
  }
  res.status(201).json({ id: result.insertId });
});

export default router;
