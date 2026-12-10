export interface Usuario {
    id: number;
    nome: string;
    email: string;
    papel: 'administrador' | 'porteiro' | 'sindico' | 'morador';
  }

  export interface Morador {
    id: number;
    nome: string;
    cpf: string;
    tem_foto?: number;
    telefone?: string;
    email?: string;
    apartamento_id?: number;
    apartamento_numero?: string;
    bloco_nome?: string;
    bloco_id?: number;
    status: 'ativo' | 'inativo';
    data_entrada?: string;
    data_saida?: string;
  }
  
  export interface Apartamento {
    id: number;
    numero: string;
    bloco_id: number;
    bloco_nome?: string;
    tipo: '1_quarto' | '2_quartos' | '3_quartos' | 'cobertura' | 'studio';
    status: 'ocupado' | 'livre' | 'em_reforma';
    status_cadastrado?: Apartamento['status'];
    area_m2?: number;
    total_moradores?: number;
  }
  
  export interface Bloco {
    id: number;
    nome: string;
    descricao?: string;
    total_andares: number;
    total_apartamentos?: number;
    apartamentos_ocupados?: number;
    apartamentos_livres?: number;
  }
  
  export interface AuthContextType {
    user: Usuario | null;
    token: string | null;
    login: (email: string, senha: string) => Promise<void>;
    logout: () => void;
    loading: boolean;
  }
  
  export interface PaginationData {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  }

  export interface UsuarioSistema {
    id: number;
    nome: string;
    email: string;
    papel: 'administrador' | 'porteiro' | 'sindico' | 'morador';
    status: 'ativo' | 'inativo';
    ultimo_acesso?: string;
    created_at?: string;
  }