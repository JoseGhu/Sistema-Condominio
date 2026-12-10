import { Request, Response } from 'express';
import { salvarFoto } from '../services/fotoMorador';
import { pool } from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export const listarMoradores = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 10, status, busca } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT m.*, EXISTS(SELECT 1 FROM morador_fotos f WHERE f.morador_id = m.id) AS tem_foto,
             a.numero as apartamento_numero, 
             b.nome as bloco_nome, b.id as bloco_id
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
      query += ' AND (m.nome LIKE ? OR m.cpf LIKE ? OR m.email LIKE ? OR a.numero LIKE ? OR b.nome LIKE ?)';
      const searchTerm = `%${busca}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY m.nome, m.id LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);

    const [moradores] = await pool.execute<RowDataPacket[]>(query, params);

    // Contar total
    let countQuery = `SELECT COUNT(*) as total FROM moradores m
      LEFT JOIN apartamentos a ON m.apartamento_id = a.id
      LEFT JOIN blocos b ON a.bloco_id = b.id WHERE 1=1`;
    const countParams: any[] = [];

    if (status) {
      countQuery += ' AND m.status = ?';
      countParams.push(status);
    }

    if (busca) {
      countQuery += ' AND (m.nome LIKE ? OR m.cpf LIKE ? OR m.email LIKE ? OR a.numero LIKE ? OR b.nome LIKE ?)';
      const searchTerm = `%${busca}%`;
      countParams.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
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
    console.error('Erro ao listar moradores:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao listar moradores' });
  }
};

export const buscarMorador = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const [moradores] = await pool.execute<RowDataPacket[]>(
      `SELECT m.*, EXISTS(SELECT 1 FROM morador_fotos f WHERE f.morador_id = m.id) AS tem_foto,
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
    console.error('Erro ao buscar morador:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao buscar morador' });
  }
};

export const criarMorador = async (req: Request, res: Response) => {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const { nome, cpf, telefone, email, apartamento_id, status, data_entrada, foto } = req.body;

    const [result] = await db.execute<ResultSetHeader>(
      `INSERT INTO moradores (nome, cpf, telefone, email, apartamento_id, status, data_entrada)
       VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_DATE))`,
      [nome, cpf, telefone, email, apartamento_id || null, status || 'ativo', data_entrada || null]
    );

    await salvarFoto(db, result.insertId, foto);
    await db.commit();
    res.status(201).json({ id: result.insertId, message: 'Morador criado com sucesso' });
  } catch (error: any) {
    await db.rollback();
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(409).json({ error: 'Apartamento não encontrado' });
    console.error('Erro ao criar morador:', error.code);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'CPF ou email já cadastrado' });
    }
    res.status(500).json({ error: 'Erro ao criar morador' });
  } finally {
    db.release();
  }
};

export const atualizarMorador = async (req: Request, res: Response) => {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const { id } = req.params;
    const { nome, cpf, telefone, email, apartamento_id, status, data_entrada, data_saida, foto } = req.body;

    const [result] = await db.execute<ResultSetHeader>(
      `UPDATE moradores 
       SET nome = ?, cpf = ?, telefone = ?, email = ?, 
           apartamento_id = ?, status = ?,
           data_entrada = CASE WHEN ? THEN ? ELSE data_entrada END,
           data_saida = CASE
             WHEN ? = 'ativo' THEN NULL
             WHEN ? THEN ?
             ELSE COALESCE(data_saida, CURRENT_DATE)
           END
       WHERE id = ?`,
      [nome, cpf, telefone, email, apartamento_id || null, status, data_entrada !== undefined, data_entrada ?? null,
        status, data_saida !== undefined, data_saida ?? null, id]
    );

    if (result.affectedRows === 0) {
      await db.rollback();
      return res.status(404).json({ error: 'Morador não encontrado' });
    }

    await salvarFoto(db, String(id), foto);
    await db.commit();
    res.json({ message: 'Morador atualizado com sucesso' });
  } catch (error: any) {
    await db.rollback();
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(409).json({ error: 'Apartamento não encontrado' });
    console.error('Erro ao atualizar morador:', error.code);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'CPF ou email já cadastrado' });
    }
    res.status(500).json({ error: 'Erro ao atualizar morador' });
  } finally {
    db.release();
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
    console.error('Erro ao deletar morador:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao deletar morador' });
  }
};