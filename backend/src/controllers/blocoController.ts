import { statusApartamento } from '../services/ocupacao';
import { Request, Response } from 'express';
import { pool } from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export const listarBlocos = async (req: Request, res: Response) => {
  try {
    const [blocos] = await pool.execute<RowDataPacket[]>(
      `SELECT b.*, 
              COUNT(DISTINCT a.id) as total_apartamentos,
              COUNT(DISTINCT CASE WHEN (${statusApartamento}) = 'ocupado' THEN a.id END) as apartamentos_ocupados,
              COUNT(DISTINCT CASE WHEN (${statusApartamento}) = 'livre' THEN a.id END) as apartamentos_livres
       FROM blocos b
       LEFT JOIN apartamentos a ON a.bloco_id = b.id
       GROUP BY b.id
       ORDER BY b.nome`
    );

    res.json(blocos);
  } catch (error) {
    console.error('Erro ao listar blocos:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao listar blocos' });
  }
};

export const buscarBloco = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const [blocos] = await pool.execute<RowDataPacket[]>(
      `SELECT b.*,
              COUNT(DISTINCT a.id) as total_apartamentos
       FROM blocos b
       LEFT JOIN apartamentos a ON a.bloco_id = b.id
       WHERE b.id = ?
       GROUP BY b.id`,
      [id]
    );

    if (blocos.length === 0) {
      return res.status(404).json({ error: 'Bloco não encontrado' });
    }

    // Buscar apartamentos do bloco
    const [apartamentos] = await pool.execute<RowDataPacket[]>(
      `SELECT a.*, a.status AS status_cadastrado, ${statusApartamento} AS status, COUNT(m.id) as total_moradores
       FROM apartamentos a
       LEFT JOIN moradores m ON m.apartamento_id = a.id AND m.status = 'ativo'
       WHERE a.bloco_id = ?
       GROUP BY a.id
       ORDER BY a.numero`,
      [id]
    );

    res.json({ ...blocos[0], apartamentos });
  } catch (error) {
    console.error('Erro ao buscar bloco:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao buscar bloco' });
  }
};

export const criarBloco = async (req: Request, res: Response) => {
  try {
    const { nome, descricao, total_andares } = req.body;

    if (!nome) {
      return res.status(400).json({ error: 'Nome do bloco é obrigatório' });
    }

    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO blocos (nome, descricao, total_andares) VALUES (?, ?, ?)',
      [nome, descricao || null, total_andares || 0]
    );

    res.status(201).json({ id: result.insertId, message: 'Bloco criado com sucesso' });
  } catch (error: any) {
    console.error('Erro ao criar bloco:', (error as { code?: string }).code);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Já existe um bloco com este nome' });
    }
    res.status(500).json({ error: 'Erro ao criar bloco' });
  }
};

export const atualizarBloco = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { nome, descricao, total_andares } = req.body;

    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE blocos SET nome = ?, descricao = ?, total_andares = ? WHERE id = ?',
      [nome, descricao, total_andares, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Bloco não encontrado' });
    }

    res.json({ message: 'Bloco atualizado com sucesso' });
  } catch (error: any) {
    console.error('Erro ao atualizar bloco:', (error as { code?: string }).code);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Já existe um bloco com este nome' });
    }
    res.status(500).json({ error: 'Erro ao atualizar bloco' });
  }
};

export const deletarBloco = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Verificar se há apartamentos
    const [apartamentos] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as total FROM apartamentos WHERE bloco_id = ?',
      [id]
    );

    if (apartamentos[0].total > 0) {
      return res.status(400).json({ error: 'Não é possível deletar bloco com apartamentos cadastrados' });
    }

    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM blocos WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Bloco não encontrado' });
    }

    res.json({ message: 'Bloco deletado com sucesso' });
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Bloco possui apartamentos vinculados' });
    }
    console.error('Erro ao deletar bloco:', (error as { code?: string }).code);
    res.status(500).json({ error: 'Erro ao deletar bloco' });
  }
};