import { Router } from 'express';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { pool } from '../config/database';
import { authenticateToken, checkRole, operacao } from '../middleware/authMiddleware';
import { validateBody, validateId, validatePagination } from '../middleware/validate';

const router = Router();
router.use(authenticateToken);

router.post('/acessos/:id', checkRole('administrador'), validateId, validateBody(z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  senha: z.string().min(12).refine(value => Buffer.byteLength(value) <= 72),
})), async (req, res) => {
  const id = String(req.params.id);
  const { email, senha } = req.body;
  const hash = await bcrypt.hash(senha, 12);
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const [usuario] = await db.execute<ResultSetHeader>(
      `INSERT INTO usuarios (nome, email, senha, papel)
       SELECT nome, ?, ?, 'morador' FROM moradores WHERE id = ? AND status = 'ativo'`,
      [email, hash, id]
    );
    if (!usuario.affectedRows) {
      await db.rollback();
      res.status(409).json({ error: 'O morador precisa estar ativo para receber acesso.' });
      return;
    }
    await db.execute('INSERT INTO morador_acessos (morador_id, usuario_id) VALUES (?, ?)', [id, usuario.insertId]);
    await db.commit();
    res.status(201).json({ id: usuario.insertId });
  } catch (error) {
    await db.rollback();
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: 'Este morador já tem acesso ou este e-mail já está em uso.' });
      return;
    }
    throw error;
  } finally {
    db.release();
  }
});

router.get('/encomendas', checkRole('morador'), validatePagination, async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = 20;
  const [encomendas] = await pool.execute<RowDataPacket[]>(
    `SELECT id, loja, UNIX_TIMESTAMP(recebido_em) * 1000 AS recebido_em, recebido_por_nome
     FROM encomendas WHERE morador_id = ? ORDER BY id DESC LIMIT ? OFFSET ?`,
    [req.user!.morador_id!, limit + 1, (page - 1) * limit]
  );
  res.json({ encomendas: encomendas.slice(0, limit), temMais: encomendas.length > limit });
});

const visita = z.object({
  visitante: z.string().trim().min(1).max(150),
  inicio: z.iso.datetime(),
  fim: z.iso.datetime(),
});
const sqlDate = (iso: string) => new Date(iso).toISOString().slice(0, 19).replace('T', ' ');

router.get('/visitas', checkRole('morador'), validatePagination, async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = 20;
  const [visitas] = await pool.execute<RowDataPacket[]>(
    `SELECT id, visitante, codigo, cancelada,
       CONCAT(DATE_FORMAT(inicio, '%Y-%m-%dT%H:%i:%s'), 'Z') AS inicio,
       CONCAT(DATE_FORMAT(fim, '%Y-%m-%dT%H:%i:%s'), 'Z') AS fim
     FROM visitas WHERE morador_id = ? ORDER BY id DESC LIMIT ? OFFSET ?`,
    [req.user!.morador_id!, limit + 1, (page - 1) * limit]
  );
  res.json({ visitas: visitas.slice(0, limit), temMais: visitas.length > limit });
});

router.post('/visitas', checkRole('morador'), validateBody(visita), async (req, res) => {
  const { visitante, inicio, fim } = req.body;
  if (Date.parse(fim) <= Math.max(Date.now(), Date.parse(inicio))) {
    res.status(400).json({ error: 'O término precisa estar no futuro e depois do início.' });
    return;
  }
  const codigo = randomBytes(6).toString('hex').toUpperCase();
  const [result] = await pool.execute<ResultSetHeader>(
    'INSERT INTO visitas (morador_id, visitante, codigo, inicio, fim) VALUES (?, ?, ?, ?, ?)',
    [req.user!.morador_id!, visitante, codigo, sqlDate(inicio), sqlDate(fim)]
  );
  res.status(201).json({ id: result.insertId, codigo });
});

router.put('/visitas/:id/cancelar', checkRole('morador'), validateId, async (req, res) => {
  const [result] = await pool.execute<ResultSetHeader>(
    'UPDATE visitas SET cancelada = TRUE WHERE id = ? AND morador_id = ?',
    [String(req.params.id), req.user!.morador_id!]
  );
  res.sendStatus(result.affectedRows ? 204 : 404);
});

router.get('/conferencia/:codigo', operacao, async (req, res) => {
  const codigo = String(req.params.codigo).toUpperCase();
  if (!/^[0-9A-F]{12}$/.test(codigo)) {
    res.status(400).json({ error: 'Informe o código de 12 caracteres da visita.' });
    return;
  }
  const [[visita]] = await pool.execute<RowDataPacket[]>(
    `SELECT v.visitante, m.nome AS morador, a.numero AS apartamento, b.nome AS bloco,
       CASE WHEN v.cancelada OR m.status <> 'ativo' THEN 'cancelada'
            WHEN UTC_TIMESTAMP() < v.inicio THEN 'agendada'
            WHEN UTC_TIMESTAMP() >= v.fim THEN 'expirada' ELSE 'autorizada' END AS situacao
     FROM visitas v JOIN moradores m ON m.id = v.morador_id
     LEFT JOIN apartamentos a ON a.id = m.apartamento_id LEFT JOIN blocos b ON b.id = a.bloco_id
     WHERE v.codigo = ?`, [codigo]
  );
  if (!visita) { res.status(404).json({ error: 'Código de visita não encontrado.' }); return; }
  res.json(visita);
});

export default router;
