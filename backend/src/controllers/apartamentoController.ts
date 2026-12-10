import { statusApartamento } from '../services/ocupacao';
import { Request, Response } from 'express';
import { pool } from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export const listarApartamentos = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 10, status, bloco_id, tipo } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT a.*, a.status AS status_cadastrado, ${statusApartamento} AS status,
             b.nome as bloco_nome,
             COUNT(m.id) as total_moradores
      FROM apartamentos a
      LEFT JOIN blocos b ON a.bloco_id = b.id
      LEFT JOIN moradores m ON m.apartamento_id = a.id AND m.status = 'ativo'
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status) {
      query += ` AND (${statusApartamento}) = ?`;
      params.push(status);
    }

    if (bloco_id) {
      query += ' AND a.bloco_id = ?';
      params.push(bloco_id);
    }

    if (tipo) {
      query += ' AND a.tipo = ?';
      params.push(tipo);
    }

    query += ' GROUP BY a.id ORDER BY b.nome, a.numero, a.id LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);

    const [apartamentos] = await pool.execute<RowDataPacket[]>(query, params);

    let countQuery = 'SELECT COUNT(*) as total FROM apartamentos a WHERE 1=1';
    const countParams: any[] = [];

    if (status) {
      countQuery += ` AND (${statusApartamento}) = ?`;
      countParams.push(status);
    }

    if (bloco_id) {
      countQuery += ' AND a.bloco_id = ?';
      countParams.push(bloco_id);
    }

    if (tipo) {
      countQuery += ' AND a.tipo = ?';
      countParams.push(tipo);
    }

    const [countResult] = await pool.execute<RowDataPacket[]>(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      apartamentos,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Erro ao listar apartamentos:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao listar apartamentos' });
  }
};

export const buscarApartamento = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const [apartamentos] = await pool.execute<RowDataPacket[]>(
      `SELECT a.*, a.status AS status_cadastrado, ${statusApartamento} AS status,
              b.nome as bloco_nome,
              b.id as bloco_id
       FROM apartamentos a
       LEFT JOIN blocos b ON a.bloco_id = b.id
       WHERE a.id = ?`,
      [id]
    );

    if (apartamentos.length === 0) {
      return res.status(404).json({ error: 'Apartamento não encontrado' });
    }

    // Buscar moradores do apartamento
    const [moradores] = await pool.execute<RowDataPacket[]>(
      'SELECT id, nome FROM moradores WHERE apartamento_id = ? AND status = "ativo"',
      [id]
    );

    res.json({ ...apartamentos[0], moradores });
  } catch (error) {
    console.error('Erro ao buscar apartamento:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao buscar apartamento' });
  }
};

export const criarApartamento = async (req: Request, res: Response) => {
  try {
    const { numero, bloco_id, tipo, status, area_m2 } = req.body;

    if (!numero || !bloco_id || !tipo) {
      return res.status(400).json({ error: 'Número, bloco e tipo são obrigatórios' });
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO apartamentos (numero, bloco_id, tipo, status, area_m2)
       VALUES (?, ?, ?, ?, ?)`,
      [numero, bloco_id, tipo, status || 'livre', area_m2 || null]
    );

    res.status(201).json({ id: result.insertId, message: 'Apartamento criado com sucesso' });
  } catch (error: any) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(409).json({ error: 'Bloco não encontrado' });
    console.error('Erro ao criar apartamento:', error.code);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Já existe um apartamento com este número neste bloco' });
    }
    res.status(500).json({ error: 'Erro ao criar apartamento' });
  }
};

export const atualizarApartamento = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { numero, bloco_id, tipo, status, area_m2 } = req.body;

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE apartamentos 
       SET numero = ?, bloco_id = ?, tipo = ?, status = ?, area_m2 = ?
       WHERE id = ?`,
      [numero, bloco_id, tipo, status, area_m2 || null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Apartamento não encontrado' });
    }

    res.json({ message: 'Apartamento atualizado com sucesso' });
  } catch (error: any) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(409).json({ error: 'Bloco não encontrado' });
    console.error('Erro ao atualizar apartamento:', error.code);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Já existe um apartamento com este número neste bloco' });
    }
    res.status(500).json({ error: 'Erro ao atualizar apartamento' });
  }
};

export const deletarApartamento = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Verificar se há moradores ativos
    const [moradores] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as total FROM moradores WHERE apartamento_id = ? AND status = "ativo"',
      [id]
    );

    if (moradores[0].total > 0) {
      return res.status(400).json({ error: 'Não é possível deletar apartamento com moradores vinculados' });
    }

    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM apartamentos WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Apartamento não encontrado' });
    }

    res.json({ message: 'Apartamento deletado com sucesso' });
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Apartamento possui moradores vinculados' });
    }
    console.error('Erro ao deletar apartamento:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao deletar apartamento' });
  }
};