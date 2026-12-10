import { useAuth } from '../../contexts/useAuth';
import { apiError } from '../../services/apiError';
import React, { useCallback, useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Modal from '../../components/Common/Modal';
import ApartamentoForm from './ApartamentoForm';
import {
  Plus,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Filter,
} from 'lucide-react';
import api from '../../services/api';
import type { Apartamento, Bloco, PaginationData } from '../../types';

const ApartamentosList: React.FC = () => {
  const { user } = useAuth();
  const canDelete = user?.papel === 'administrador';
  const canEdit = canDelete || user?.papel === 'sindico';
  const [apartamentos, setApartamentos] = useState<Apartamento[]>([]);
  const [blocos, setBlocos] = useState<Bloco[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [blocoFilter, setBlocoFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApartamento, setEditingApartamento] =
    useState<Apartamento | null>(null);

  useEffect(() => {
    loadBlocos();
  }, []);

  const loadBlocos = async () => {
    try {
      const response = await api.get('/blocos');
      setBlocos(response.data);
    } catch (error) {
      console.error('Erro ao carregar blocos:', error);
    }
  };

  const { page, limit } = pagination;
  const loadApartamentos = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      const response = await api.get('/apartamentos', {
        signal,
        params: {
          page,
          limit,
          status: statusFilter || undefined,
          bloco_id: blocoFilter || undefined,
        },
      });

      if (signal?.aborted) return;
      if (page > Math.max(1, response.data.pagination.totalPages)) {
        setPagination(previous => ({ ...previous, page: Math.max(1, response.data.pagination.totalPages) }));
        return;
      }
      setApartamentos(response.data.apartamentos);
      setPagination(response.data.pagination);
    } catch (error) {
      if (signal?.aborted) return;
      console.error('Erro ao carregar apartamentos:', error);
      alert('Erro ao carregar apartamentos');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, limit, statusFilter, blocoFilter]);

  useEffect(() => {
    const controller = new AbortController();
    void loadApartamentos(controller.signal);
    return () => controller.abort();
  }, [loadApartamentos]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir este apartamento?')) {
      return;
    }

    try {
      await api.delete(`/apartamentos/${id}`);
      alert('Apartamento excluído com sucesso!');
      loadApartamentos();
    } catch (error) {
      console.error('Erro ao excluir apartamento:', error);
      alert(apiError(error, 'Erro ao excluir apartamento'));
    }
  };

  const handleEdit = (apartamento: Apartamento) => {
    setEditingApartamento(apartamento);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingApartamento(null);
  };

  const handleSaveSuccess = () => {
    handleCloseModal();
    loadApartamentos();
  };

  const getTipoLabel = (tipo: string) => {
    const tipos: Record<string, string> = {
      '1_quarto': '1 Quarto',
      '2_quartos': '2 Quartos',
      '3_quartos': '3 Quartos',
      cobertura: 'Cobertura',
      studio: 'Studio',
    };
    return tipos[tipo] || tipo;
  };

  return (
    <Layout
      title="Apartamentos"
      subtitle="Gerenciar apartamentos do condomínio"
    >
      {canEdit && (<div className="page-header">
        <button
          className="btn btn-primary"
          onClick={() => setIsModalOpen(true)}
        >
          <Plus size={20} />
          Novo Apartamento
        </button>
      </div>)}

      <div className="card">
        <div className="filters-bar">
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <Filter size={20} color="var(--text-secondary)" />
            <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Filtros:
            </span>
          </div>

          <select
            className="input filter-select"
            value={blocoFilter}
            onChange={(e) => {
              setBlocoFilter(e.target.value);
              setPagination({ ...pagination, page: 1 });
            }}
          >
            <option value="">Todos os blocos</option>
            {blocos.map((bloco) => (
              <option key={bloco.id} value={bloco.id}>
                {bloco.nome}
              </option>
            ))}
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
            <option value="livre">Livres</option>
            <option value="ocupado">Ocupados</option>
            <option value="em_reforma">Em Reforma</option>
          </select>
        </div>

        {loading ? (
          <div className="loading">Carregando...</div>
        ) : apartamentos.length === 0 ? (
          <div className="empty-state">
            <p>Nenhum apartamento encontrado</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Número</th>
                    <th>Bloco</th>
                    <th>Tipo</th>
                    <th>Área (m²)</th>
                    <th>Moradores</th>
                    <th>Status</th>
                    {canEdit && <th>Ações</th>}
                  </tr>
                </thead>
                <tbody>
                  {apartamentos.map((apartamento) => (
                    <tr key={apartamento.id}>
                      <td className="font-medium">{apartamento.numero}</td>
                      <td>{apartamento.bloco_nome}</td>
                      <td>{getTipoLabel(apartamento.tipo)}</td>
                      <td>{apartamento.area_m2 || '-'}</td>
                      <td>{apartamento.total_moradores || 0}</td>
                      <td>
                        <span
                          className={`badge ${
                            apartamento.status === 'livre'
                              ? 'badge-success'
                              : apartamento.status === 'ocupado'
                              ? 'badge-info'
                              : 'badge-warning'
                          }`}
                        >
                          {apartamento.status === 'em_reforma'
                            ? 'Em Reforma'
                            : apartamento.status}
                        </span>
                      </td>
                      {canEdit && <td>
                        <div className="action-buttons">
                          {canEdit && <button
                            className="btn-icon-sm btn-edit"
                            onClick={() => handleEdit(apartamento)}
                            title="Editar"
                          >
                            <Edit size={16} />
                          </button>}
                          {canDelete && <button
                            className="btn-icon-sm btn-delete"
                            onClick={() => handleDelete(apartamento.id)}
                            title="Excluir"
                          >
                            <Trash2 size={16} />
                          </button>}
                        </div>
                      </td>}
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
        title={
          editingApartamento ? 'Editar Apartamento' : 'Novo Apartamento'
        }
      >
        <ApartamentoForm
          apartamento={editingApartamento}
          onSuccess={handleSaveSuccess}
          onCancel={handleCloseModal}
        />
      </Modal>
    </Layout>
  );
};

export default ApartamentosList;