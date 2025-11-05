import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';
import { Usuario } from '../types/express';

export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Token não fornecido' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: number };
    
    const [users] = await pool.execute<Usuario[]>(
      'SELECT id, nome, email, papel, status FROM usuarios WHERE id = ? AND status = "ativo"',
      [decoded.id]
    );

    if (users.length === 0) {
      return res.status(403).json({ error: 'Usuário não autorizado' });
    }

    req.user = users[0];
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Token inválido' });
  }
};

export const checkRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Não autenticado' });
    }

    if (!roles.includes(req.user.papel)) {
      return res.status(403).json({ error: 'Sem permissão para esta ação' });
    }

    next();
  };
};