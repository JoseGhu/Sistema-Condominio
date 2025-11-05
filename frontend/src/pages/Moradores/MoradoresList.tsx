import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Modal from '../../components/Common/Modal';
import MoradorForm from './MoradorForm';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../../services/api';
import type { Morador, PaginationData } from '../../types';
import './MoradoresList.css';

const MoradoresList: React.FC = () => {
  const [moradores, setMoradores] = useState<Morador[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMorador, setEditingMorador] = useState<Morador | null>(null);

  useEffect(() => {
    loadMoradores();
  }, [pagination.page, statusFilter]);

  const loadMoradores = async () => {
    try {
      setLoading(true);
      const response = await api.get('/moradores', {
        params: {
          page: pagination.page,
          limit: pagination.limit,
          status: statusFilter || undefined,
          busca: searchTerm || undefined,
        },
      });

      setMoradores(response.data.moradores);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Erro ao carregar moradores:', error);
      alert('Erro ao carregar moradores');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination({ ...pagination, page: 1 });
    loadMoradores();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir este morador?')) {
      return;
    }

    try {
      await api.delete(`/moradores/${id}`);
      alert('Morador excluído com sucesso!');
      loadMoradores();
    } catch (error) {
      console.error('Erro ao excluir morador:', error);
      alert('Erro ao excluir morador');
    }
  };

  const handleEdit = (morador: Morador) => {
    setEditingMorador(morador);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingMorador(null);
  };

  const handleSaveSuccess = () => {
    handleCloseModal();
    loadMoradores();
  };

  const formatCPF = (cpf: string) => {
    return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };

  const formatPhone = (phone: string) => {
    if (!phone) return '-';
    return phone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  };

  return (
    <Layout title="Moradores" subtitle="Gerenciar moradores do condomínio">
      <div className="page-header">
        <button
          className="btn btn-primary"
          onClick={() => setIsModalOpen(true)}
        >
          <Plus size={20} />
          Novo Morador
        </button>
      </div>

      <div className="card">
        <div className="filters-bar">
          <form onSubmit={handleSearch} className="search-form">
            <div className="search-input-wrapper">
              <Search size={20} className="search-icon" />
              <input
                type="text"
                className="input search-input"
                placeholder="Buscar por nome, CPF ou email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Buscar
            </button>
          </form>

          <select
            className="input filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Todos os status</option>
            <option value="ativo">Ativos</option>
            <option value="inativo">Inativos</option>
          </select>
        </div>

        {loading ? (
          <div className="loading">Carregando...</div>
        ) : moradores.length === 0 ? (
          <div className="empty-state">
            <p>Nenhum morador encontrado</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>CPF</th>
                    <th>Telefone</th>
                    <th>Email</th>
                    <th>Apartamento</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {moradores.map((morador) => (
                    <tr key={morador.id}>
                      <td className="font-medium">{morador.nome}</td>
                      <td>{formatCPF(morador.cpf)}</td>
                      <td>{formatPhone(morador.telefone || '')}</td>
                      <td>{morador.email || '-'}</td>
                      <td>
                        {morador.bloco_nome && morador.apartamento_numero
                          ? `${morador.bloco_nome} - Apt ${morador.apartamento_numero}`
                          : '-'}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            morador.status === 'ativo'
                              ? 'badge-success'
                              : 'badge-danger'
                          }`}
                        >
                          {morador.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="btn-icon-sm btn-edit"
                            onClick={() => handleEdit(morador)}
                            title="Editar"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            className="btn-icon-sm btn-delete"
                            onClick={() => handleDelete(morador.id)}
                            title="Excluir"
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
        title={editingMorador ? 'Editar Morador' : 'Novo Morador'}
        size="lg"
      >
        <MoradorForm
          morador={editingMorador}
          onSuccess={handleSaveSuccess}
          onCancel={handleCloseModal}
        />
      </Modal>
    </Layout>
  );
};

export default MoradoresList;