import { apiError } from '../../services/apiError';
import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import type { Apartamento, Bloco } from '../../types';

interface ApartamentoFormProps {
  apartamento: Apartamento | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const ApartamentoForm: React.FC<ApartamentoFormProps> = ({
  apartamento,
  onSuccess,
  onCancel,
}) => {
  const [formData, setFormData] = useState({
    numero: '',
    bloco_id: '',
    tipo: '2_quartos',
    status: 'livre',
    area_m2: '',
  });
  const [blocos, setBlocos] = useState<Bloco[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadBlocos();
    if (apartamento) {
      setFormData({
        numero: apartamento.numero,
        bloco_id: apartamento.bloco_id.toString(),
        tipo: apartamento.tipo,
        status: apartamento.status_cadastrado ?? apartamento.status,
        area_m2: apartamento.area_m2?.toString() || '',
      });
    }
  }, [apartamento]);

  const loadBlocos = async () => {
    try {
      const response = await api.get('/blocos');
      setBlocos(response.data);
    } catch (error) {
      console.error('Erro ao carregar blocos:', error);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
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
        area_m2: formData.area_m2 ? parseFloat(formData.area_m2) : null,
      };

      if (apartamento) {
        await api.put(`/apartamentos/${apartamento.id}`, dataToSend);
        alert('Apartamento atualizado com sucesso!');
      } else {
        await api.post('/apartamentos', dataToSend);
        alert('Apartamento cadastrado com sucesso!');
      }

      onSuccess();
    } catch (error) {
      console.error('Erro ao salvar apartamento:', error);
      alert(apiError(error, 'Erro ao salvar apartamento'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="morador-form">
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="numero" className="label">
            Número *
          </label>
          <input
            id="numero"
            name="numero"
            type="text"
            className="input"
            value={formData.numero}
            onChange={handleChange}
            required
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="bloco_id" className="label">
            Bloco *
          </label>
          <select
            id="bloco_id"
            name="bloco_id"
            className="input"
            value={formData.bloco_id}
            onChange={handleChange}
            required
            disabled={loading}
          >
            <option value="">Selecione um bloco</option>
            {blocos.map((bloco) => (
              <option key={bloco.id} value={bloco.id}>
                {bloco.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="tipo" className="label">
            Tipo *
          </label>
          <select
            id="tipo"
            name="tipo"
            className="input"
            value={formData.tipo}
            onChange={handleChange}
            required
            disabled={loading}
          >
            <option value="1_quarto">1 Quarto</option>
            <option value="2_quartos">2 Quartos</option>
            <option value="3_quartos">3 Quartos</option>
            <option value="cobertura">Cobertura</option>
            <option value="studio">Studio</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="area_m2" className="label">
            Área (m²)
          </label>
          <input
            id="area_m2"
            name="area_m2"
            type="number"
            step="0.01"
            className="input"
            value={formData.area_m2}
            onChange={handleChange}
            disabled={loading}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="status" className="label">
            Status
          </label>
          <select
            id="status"
            name="status"
            className="input"
            value={formData.status}
            onChange={handleChange}
            disabled={loading}
          >
            <option value="livre">Livre</option>
            <option value="ocupado">Ocupado</option>
            <option value="em_reforma">Em Reforma</option>
          </select>
        </div>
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
          {loading ? 'Salvando...' : apartamento ? 'Atualizar' : 'Cadastrar'}
        </button>
      </div>
    </form>
  );
};

export default ApartamentoForm;