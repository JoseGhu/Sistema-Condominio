import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export const listarUsuarios = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 10, status, papel } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT id, nome, email, papel, status, ultimo_acesso, created_at
      FROM usuarios
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (papel) {
      query += ' AND papel = ?';
      params.push(papel);
    }

    query += ' ORDER BY nome, id LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);

    const [usuarios] = await pool.execute<RowDataPacket[]>(query, params);

    // Contar total
    let countQuery = 'SELECT COUNT(*) as total FROM usuarios WHERE 1=1';
    const countParams: any[] = [];

    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }

    if (papel) {
      countQuery += ' AND papel = ?';
      countParams.push(papel);
    }

    const [countResult] = await pool.execute<RowDataPacket[]>(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      usuarios,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Erro ao listar usuários:', error);
    res.status(500).json({ error: 'Erro ao listar usuários' });
  }
};

export const buscarUsuario = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const [usuarios] = await pool.execute<RowDataPacket[]>(
      'SELECT id, nome, email, papel, status, ultimo_acesso, created_at FROM usuarios WHERE id = ?',
      [id]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json(usuarios[0]);
  } catch (error) {
    console.error('Erro ao buscar usuário:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao buscar usuário' });
  }
};

export const criarUsuario = async (req: Request, res: Response) => {
  try {
    const { nome, email, senha, papel, status } = req.body;

    const senhaHash = await bcrypt.hash(senha, 12);

    // Inserir no banco
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO usuarios (nome, email, senha, papel, status)
       VALUES (?, ?, ?, ?, ?)`,
      [nome, email, senhaHash, papel, status || 'ativo']
    );

    res.status(201).json({ 
      id: result.insertId, 
      message: 'Usuário criado com sucesso' 
    });
  } catch (error: any) {
    console.error('Erro ao criar usuário:', (error as { code?: string }).code);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Este email já está cadastrado' });
    }
    res.status(500).json({ error: 'Erro ao criar usuário' });
  }
};

export const atualizarUsuario = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { nome, email, senha, papel, status } = req.body;

    if (req.user?.id === Number(id) && (papel !== 'administrador' || status !== 'ativo')) {
      return res.status(400).json({ error: 'Seu próprio perfil deve permanecer como administrador ativo' });
    }
    const senhaHash = senha ? await bcrypt.hash(senha, 12) : undefined;

    // Construir query dinamicamente
    let query = 'UPDATE usuarios SET nome = ?, email = ?, papel = ?, status = ?';
    const params: any[] = [nome, email, papel, status];

    if (senhaHash) {
      query += ', senha = ?';
      params.push(senhaHash);
    }

    query += " WHERE id = ? AND (papel = 'morador') = (? = 'morador')";
    params.push(id, papel);

    const [result] = await pool.execute<ResultSetHeader>(query, params);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json({ message: 'Usuário atualizado com sucesso' });
  } catch (error: any) {
    console.error('Erro ao atualizar usuário:', (error as { code?: string }).code);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Este email já está cadastrado' });
    }
    res.status(500).json({ error: 'Erro ao atualizar usuário' });
  }
};

export const deletarUsuario = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Não permitir deletar o próprio usuário
    if (req.user?.id === Number(id)) {
      return res.status(400).json({ 
        error: 'Você não pode deletar seu próprio usuário' 
      });
    }

    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM usuarios WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json({ message: 'Usuário deletado com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar usuário:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao deletar usuário' });
  }
};

export const alterarSenha = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { senhaAtual, novaSenha } = req.body;

    if (req.user?.id !== Number(id)) {
      return res.status(403).json({ error: 'Você só pode alterar sua própria senha' });
    }

    // Buscar usuário
    const [usuarios] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM usuarios WHERE id = ?',
      [id]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    const usuario = usuarios[0];

    // Verificar senha atual
    const senhaValida = await bcrypt.compare(senhaAtual, usuario.senha);
    if (!senhaValida) {
      return res.status(400).json({ error: 'Senha atual incorreta' });
    }

    // Criptografar nova senha
    const novaSenhaHash = await bcrypt.hash(novaSenha, 12);

    // Atualizar
    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE usuarios SET senha = ? WHERE id = ? AND senha = ?',
      [novaSenhaHash, id, usuario.senha]
    );
    if (!result.affectedRows) {
      return res.status(409).json({ error: 'A senha mudou. Informe a senha atual e tente novamente.' });
    }

    res.json({ message: 'Senha alterada com sucesso' });
  } catch (error) {
    console.error('Erro ao alterar senha:', error);
    res.status(500).json({ error: 'Erro ao alterar senha' });
  }
};