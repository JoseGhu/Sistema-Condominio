import { RowDataPacket } from 'mysql2';

export interface Usuario extends RowDataPacket {
  id: number;
  nome: string;
  email: string;
  papel: 'administrador' | 'porteiro' | 'sindico' | 'morador';
  morador_id?: number;
  status: 'ativo' | 'inativo';
}

declare global {
  namespace Express {
    interface Request {
      user?: Usuario;
    }
  }
}