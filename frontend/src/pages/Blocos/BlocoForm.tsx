import { apiError } from '../../services/apiError';
import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import type { Bloco } from '../../types';

interface BlocoFormProps {
  bloco: Bloco | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const BlocoForm: React.FC<BlocoFormProps> = ({ bloco, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    total_andares: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (bloco) {
      setFormData({
        nome: bloco.nome,
        descricao: bloco.descricao || '',
        total_andares: bloco.total_andares.toString(),
      });
    }
  }, [bloco]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const dataToSend = {
        ...formData,
        total_andares: parseInt(formData.total_andares) || 0,
      };

      if (bloco) {
        await api.put(`/blocos/${bloco.id}`, dataToSend);
        alert('Bloco atualizado com sucesso!');
      } else {
        await api.post('/blocos', dataToSend);
        alert('Bloco cadastrado com sucesso!');
      }

      onSuccess();
    } catch (error) {
      console.error('Erro ao salvar bloco:', error);
      alert(apiError(error, 'Erro ao salvar bloco'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="morador-form">
      <div className="form-group">
        <label htmlFor="nome" className="label">
          Nome do Bloco *
        </label>
        <input
          id="nome"
          name="nome"
          type="text"
          className="input"
          value={formData.nome}
          onChange={handleChange}
          required
          disabled={loading}
          placeholder="Ex: Bloco A"
        />
      </div>

      <div className="form-group">
        <label htmlFor="descricao" className="label">
          Descrição
        </label>
        <textarea
          id="descricao"
          name="descricao"
          className="input"
          value={formData.descricao}
          onChange={handleChange}
          disabled={loading}
          rows={3}
          placeholder="Descrição opcional do bloco"
          style={{ resize: 'vertical' }}
        />
      </div>

      <div className="form-group">
        <label htmlFor="total_andares" className="label">
          Total de Andares
        </label>
        <input
          id="total_andares"
          name="total_andares"
          type="number"
          className="input"
          value={formData.total_andares}
          onChange={handleChange}
          disabled={loading}
          min="0"
        />
      </div>

      <div className="form-actions">
        <button
          type="button"
          className="btn btn-outline"
          onClick={onCancel}
          disabled={loading}
        >
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Salvando...' : bloco ? 'Atualizar' : 'Cadastrar'}
        </button>
      </div>
    </form>
  );
};

export default BlocoForm;