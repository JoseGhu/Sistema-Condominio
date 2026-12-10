import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';
import { Usuario } from '../types/express';

export const login = async (req: Request, res: Response) => {
  try {
    const { email, senha } = req.body ?? {};

    if (typeof email !== 'string' || !email.trim() || email.length > 254 ||
        typeof senha !== 'string' || !senha || senha.length > 1024) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    const [users] = await pool.execute<Usuario[]>(
      `SELECT u.* FROM usuarios u
       LEFT JOIN morador_acessos ma ON ma.usuario_id = u.id
       LEFT JOIN moradores m ON m.id = ma.morador_id AND m.status = 'ativo'
       WHERE u.email = ? AND u.status = 'ativo' AND (u.papel <> 'morador' OR m.id IS NOT NULL)`,
      [email.trim().toLowerCase()]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const user = users[0];
    
    // Verificar senha
    const senhaValida = await bcrypt.compare(senha, user.senha);
    
    if (!senhaValida) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    // Atualizar último acesso
    await pool.execute(
      'UPDATE usuarios SET ultimo_acesso = NOW() WHERE id = ?',
      [user.id]
    );

    // Gerar token JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, papel: user.papel },
      process.env.JWT_SECRET!,
      { algorithm: 'HS256', expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        papel: user.papel
      }
    });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Erro ao fazer login' });
  }
};

export const getProfile = async (req: Request, res: Response) => {
  try {
    const user = req.user;
    res.json({
      id: user?.id,
      nome: user?.nome,
      email: user?.email,
      papel: user?.papel
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar perfil' });
  }
};
