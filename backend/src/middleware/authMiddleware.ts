import { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';
import { Usuario } from '../types/express';

export const authenticateToken: RequestHandler = async (req, res, next) => {
  const token = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization || '')?.[1];
  if (!token) {
    res.status(401).json({ error: 'Autenticação obrigatória' });
    return;
  }

  let id: number;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || !Number.isSafeInteger(payload.id) || payload.id < 1) {
      throw new Error('Identificador inválido');
    }
    id = payload.id;
  } catch {
    res.status(401).json({ error: 'Sessão inválida ou expirada' });
    return;
  }

  const [[user]] = await pool.execute<Usuario[]>(
    `SELECT u.id, u.nome, u.email, u.papel, u.status, m.id AS morador_id
     FROM usuarios u LEFT JOIN morador_acessos ma ON ma.usuario_id = u.id
     LEFT JOIN moradores m ON m.id = ma.morador_id AND m.status = 'ativo'
     WHERE u.id = ? AND u.status = 'ativo' AND (u.papel <> 'morador' OR m.id IS NOT NULL)`,
    [id]
  );
  if (!user) {
    res.status(401).json({ error: 'Sessão encerrada' });
    return;
  }

  req.user = user;
  next();
};

export const checkRole = (...roles: string[]): RequestHandler => (req, res, next) => {
  if (!req.user) {
    res.status(401).json({ error: 'Não autenticado' });
    return;
  }
  if (!roles.includes(req.user.papel)) {
    res.status(403).json({ error: 'Sem permissão para esta ação' });
    return;
  }
  next();
};

export const operacao = checkRole('administrador', 'sindico', 'porteiro');
