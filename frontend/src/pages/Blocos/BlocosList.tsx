import { useAuth } from '../../contexts/useAuth';
import { apiError } from '../../services/apiError';
import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Modal from '../../components/Common/Modal';
import BlocoForm from './BlocoForm';
import { Plus, Edit, Trash2, Building2 } from 'lucide-react';
import api from '../../services/api';
import type { Bloco } from '../../types';

const BlocosList: React.FC = () => {
  const { user } = useAuth();
  const canDelete = user?.papel === 'administrador';
  const canEdit = canDelete || user?.papel === 'sindico';
  const [blocos, setBlocos] = useState<Bloco[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBloco, setEditingBloco] = useState<Bloco | null>(null);

  useEffect(() => {
    loadBlocos();
  }, []);

  const loadBlocos = async () => {
    try {
      setLoading(true);
      const response = await api.get('/blocos');
      setBlocos(response.data);
    } catch (error) {
      console.error('Erro ao carregar blocos:', error);
      alert('Erro ao carregar blocos');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir este bloco?')) {
      return;
    }

    try {
      await api.delete(`/blocos/${id}`);
      alert('Bloco excluído com sucesso!');
      loadBlocos();
    } catch (error) {
      console.error('Erro ao excluir bloco:', error);
      alert(apiError(error, 'Erro ao excluir bloco'));
    }
  };

  const handleEdit = (bloco: Bloco) => {
    setEditingBloco(bloco);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingBloco(null);
  };

  const handleSaveSuccess = () => {
    handleCloseModal();
    loadBlocos();
  };

  return (
    <Layout title="Blocos" subtitle="Gerenciar blocos do condomínio">
      {canEdit && (<div className="page-header">
        <button
          className="btn btn-primary"
          onClick={() => setIsModalOpen(true)}
        >
          <Plus size={20} />
          Novo Bloco
        </button>
      </div>)}

      {loading ? (
        <div className="loading">Carregando...</div>
      ) : blocos.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <p>Nenhum bloco cadastrado</p>
          </div>
        </div>
      ) : (
        <div className="dashboard-grid">
          {blocos.map((bloco) => (
            <div key={bloco.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: 'var(--radius-lg)',
                      background: 'rgba(59, 130, 246, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--primary)',
                    }}
                  >
                    <Building2 size={24} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {bloco.nome}
                    </h3>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      {bloco.total_andares} andares
                    </p>
                  </div>
                </div>
                <div className="action-buttons">
                  {canEdit && <button
                    className="btn-icon-sm btn-edit"
                    onClick={() => handleEdit(bloco)}
                    title="Editar"
                  >
                    <Edit size={16} />
                  </button>}
                  {canDelete && <button
                    className="btn-icon-sm btn-delete"
                    onClick={() => handleDelete(bloco.id)}
                    title="Excluir"
                  >
                    <Trash2 size={16} />
                  </button>}
                </div>
              </div>

              {bloco.descricao && (
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  {bloco.descricao}
                </p>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '1rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid var(--border)',
                }}
              >
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: '0.25rem' }}>
                    Total
                  </p>
                  <p style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                    {bloco.total_apartamentos || 0}
                  </p>
                </div>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: '0.25rem' }}>
                    Ocupados
                  </p>
                  <p style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--info)' }}>
                    {bloco.apartamentos_ocupados || 0}
                  </p>
                </div>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: '0.25rem' }}>
                    Livres
                  </p>
                  <p style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--success)' }}>
                    {bloco.apartamentos_livres || 0}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingBloco ? 'Editar Bloco' : 'Novo Bloco'}
        size="sm"
      >
        <BlocoForm
          bloco={editingBloco}
          onSuccess={handleSaveSuccess}
          onCancel={handleCloseModal}
        />
      </Modal>
    </Layout>
  );
};

export default BlocosList;