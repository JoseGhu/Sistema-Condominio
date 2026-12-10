import { isAxiosError } from 'axios';
import { apiError } from '../../services/apiError';
import React, { useCallback, useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Modal from '../../components/Common/Modal';
import UsuarioForm from './UsuarioForm';
import {
  Plus,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../../services/api';
import type { UsuarioSistema, PaginationData } from '../../types';
import { useAuth } from '../../contexts/useAuth';
import './UsuariosList.css';

const UsuariosList: React.FC = () => {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [papelFilter, setPapelFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<UsuarioSistema | null>(null);

  const { page, limit } = pagination;
  const loadUsuarios = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      const response = await api.get('/usuarios', {
        signal,
        params: {
          page,
          limit,
          status: statusFilter || undefined,
          papel: papelFilter || undefined,
        },
      });

      if (signal?.aborted) return;
      if (page > Math.max(1, response.data.pagination.totalPages)) {
        setPagination(previous => ({ ...previous, page: Math.max(1, response.data.pagination.totalPages) }));
        return;
      }
      setUsuarios(response.data.usuarios);
      setPagination(response.data.pagination);
    } catch (error) {
      if (signal?.aborted) return;
      console.error('Erro ao carregar usuários:', error);
      if (isAxiosError(error) && error.response?.status === 403) {
        alert('Você não tem permissão para acessar esta página');
      } else {
        alert('Erro ao carregar usuários');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, limit, statusFilter, papelFilter]);

  useEffect(() => {
    const controller = new AbortController();
    void loadUsuarios(controller.signal);
    return () => controller.abort();
  }, [loadUsuarios]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir este usuário?')) {
      return;
    }

    try {
      await api.delete(`/usuarios/${id}`);
      alert('Usuário excluído com sucesso!');
      loadUsuarios();
    } catch (error) {
      console.error('Erro ao excluir usuário:', error);
      alert(apiError(error, 'Erro ao excluir usuário'));
    }
  };

  const handleEdit = (usuario: UsuarioSistema) => {
    setEditingUsuario(usuario);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUsuario(null);
  };

  const handleSaveSuccess = () => {
    handleCloseModal();
    loadUsuarios();
  };

  const getPapelLabel = (papel: string) => {
    const papeis: Record<string, string> = {
      administrador: 'Administrador',
      morador: 'Morador',
      porteiro: 'Porteiro',
      sindico: 'Síndico',
    };
    return papeis[papel] || papel;
  };

  const getPapelBadge = (papel: string) => {
    const classes: Record<string, string> = {
      administrador: 'badge-danger',
      porteiro: 'badge-info',
      sindico: 'badge-warning',
    };
    return classes[papel] || 'badge-info';
  };

  const formatDate = (date: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Verificar se é administrador
  if (user?.papel !== 'administrador') {
    return (
      <Layout title="Usuários" subtitle="Acesso Negado">
        <div className="card">
          <div className="empty-state">
            <p>Você não tem permissão para acessar esta página.</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>
              Apenas administradores podem gerenciar usuários do sistema.
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Usuários" subtitle="Gerenciar usuários do sistema">
      <div className="page-header">
        <button
          className="btn btn-primary"
          onClick={() => setIsModalOpen(true)}
        >
          <Plus size={20} />
          Novo Usuário
        </button>
      </div>

      <div className="card">
        <div className="filters-bar">
          <select
            className="input filter-select"
            value={papelFilter}
            onChange={(e) => {
              setPapelFilter(e.target.value);
              setPagination({ ...pagination, page: 1 });
            }}
          >
            <option value="">Todos os papéis</option>
            <option value="administrador">Administrador</option>
            <option value="porteiro">Porteiro</option>
            <option value="sindico">Gestor / Síndico</option>
            <option value="morador">Morador</option>
          </select>

          <select
            className="input filter-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPagination({ ...pagination, page: 1 });
            }}
          >
            <option value="">Todos os status</option>
            <option value="ativo">Ativos</option>
            <option value="inativo">Inativos</option>
          </select>
        </div>

        {loading ? (
          <div className="loading">Carregando...</div>
        ) : usuarios.length === 0 ? (
          <div className="empty-state">
            <p>Nenhum usuário encontrado</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Email</th>
                    <th>Papel</th>
                    <th>Status</th>
                    <th>Último Acesso</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((usuario) => (
                    <tr key={usuario.id}>
                      <td className="font-medium">{usuario.nome}</td>
                      <td>{usuario.email}</td>
                      <td>
                        <span className={`badge ${getPapelBadge(usuario.papel)}`}>
                          {getPapelLabel(usuario.papel)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            usuario.status === 'ativo'
                              ? 'badge-success'
                              : 'badge-danger'
                          }`}
                        >
                          {usuario.status}
                        </span>
                      </td>
                      <td>{formatDate(usuario.ultimo_acesso || '')}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="btn-icon-sm btn-edit"
                            onClick={() => handleEdit(usuario)}
                            title="Editar"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            className="btn-icon-sm btn-delete"
                            onClick={() => handleDelete(usuario.id)}
                            title="Excluir"
                            disabled={usuario.id === user.id}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <div className="pagination-info">
                Mostrando {(pagination.page - 1) * pagination.limit + 1} -{' '}
                {Math.min(pagination.page * pagination.limit, pagination.total)}{' '}
                de {pagination.total} registros
              </div>
              <div className="pagination-controls">
                <button
                  className="btn btn-outline"
                  onClick={() =>
                    setPagination({ ...pagination, page: pagination.page - 1 })
                  }
                  disabled={pagination.page === 1}
                >
                  <ChevronLeft size={16} />
                  Anterior
                </button>
                <span className="pagination-current">
                  Página {pagination.page} de {pagination.totalPages}
                </span>
                <button
                  className="btn btn-outline"
                  onClick={() =>
                    setPagination({ ...pagination, page: pagination.page + 1 })
                  }
                  disabled={pagination.page === pagination.totalPages}
                >
                  Próxima
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingUsuario ? 'Editar Usuário' : 'Novo Usuário'}
      >
        <UsuarioForm
          usuario={editingUsuario}
          onSuccess={handleSaveSuccess}
          onCancel={handleCloseModal}
        />
      </Modal>
    </Layout>
  );
};

export default UsuariosList;