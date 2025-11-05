import { Request, Response } from 'express';
import { pool } from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export const listarMoradores = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 10, status, busca } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT m.*, 
             a.numero as apartamento_numero, 
             b.nome as bloco_nome 
      FROM moradores m
      LEFT JOIN apartamentos a ON m.apartamento_id = a.id
      LEFT JOIN blocos b ON a.bloco_id = b.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status) {
      query += ' AND m.status = ?';
      params.push(status);
    }

    if (busca) {
      query += ' AND (m.nome LIKE ? OR m.cpf LIKE ? OR m.email LIKE ?)';
      const searchTerm = `%${busca}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY m.nome LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);

    const [moradores] = await pool.execute<RowDataPacket[]>(query, params);

    // Contar total
    let countQuery = 'SELECT COUNT(*) as total FROM moradores m WHERE 1=1';
    const countParams: any[] = [];

    if (status) {
      countQuery += ' AND m.status = ?';
      countParams.push(status);
    }

    if (busca) {
      countQuery += ' AND (m.nome LIKE ? OR m.cpf LIKE ? OR m.email LIKE ?)';
      const searchTerm = `%${busca}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    const [countResult] = await pool.execute<RowDataPacket[]>(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      moradores,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Erro ao listar moradores:', error);
    res.status(500).json({ error: 'Erro ao listar moradores' });
  }
};

export const buscarMorador = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const [moradores] = await pool.execute<RowDataPacket[]>(
      `SELECT m.*, 
              a.numero as apartamento_numero, 
              b.nome as bloco_nome,
              b.id as bloco_id
       FROM moradores m
       LEFT JOIN apartamentos a ON m.apartamento_id = a.id
       LEFT JOIN blocos b ON a.bloco_id = b.id
       WHERE m.id = ?`,
      [id]
    );

    if (moradores.length === 0) {
      return res.status(404).json({ error: 'Morador não encontrado' });
    }

    res.json(moradores[0]);
  } catch (error) {
    console.error('Erro ao buscar morador:', error);
    res.status(500).json({ error: 'Erro ao buscar morador' });
  }
};

export const criarMorador = async (req: Request, res: Response) => {
  try {
    const { nome, cpf, telefone, email, apartamento_id, status, data_entrada } = req.body;

    if (!nome || !cpf) {
      return res.status(400).json({ error: 'Nome e CPF são obrigatórios' });
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO moradores (nome, cpf, telefone, email, apartamento_id, status, data_entrada)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [nome, cpf, telefone, email, apartamento_id || null, status || 'ativo', data_entrada || new Date()]
    );

    // Se tem apartamento, atualizar status para ocupado
    if (apartamento_id) {
      await pool.execute(
        'UPDATE apartamentos SET status = "ocupado" WHERE id = ?',
        [apartamento_id]
      );
    }

    res.status(201).json({ id: result.insertId, message: 'Morador criado com sucesso' });
  } catch (error: any) {
    console.error('Erro ao criar morador:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'CPF ou email já cadastrado' });
    }
    res.status(500).json({ error: 'Erro ao criar morador' });
  }
};

export const atualizarMorador = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { nome, cpf, telefone, email, apartamento_id, status, data_saida } = req.body;

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE moradores 
       SET nome = ?, cpf = ?, telefone = ?, email = ?, 
           apartamento_id = ?, status = ?, data_saida = ?
       WHERE id = ?`,
      [nome, cpf, telefone, email, apartamento_id || null, status, data_saida || null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Morador não encontrado' });
    }

    res.json({ message: 'Morador atualizado com sucesso' });
  } catch (error: any) {
    console.error('Erro ao atualizar morador:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'CPF ou email já cadastrado' });
    }
    res.status(500).json({ error: 'Erro ao atualizar morador' });
  }
};

export const deletarMorador = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM moradores WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Morador não encontrado' });
    }

    res.json({ message: 'Morador deletado com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar morador:', error);
    res.status(500).json({ error: 'Erro ao deletar morador' });
  }
};