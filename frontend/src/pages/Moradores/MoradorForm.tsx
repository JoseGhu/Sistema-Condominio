import { apiError } from '../../services/apiError';
import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import type { Morador, Apartamento, Bloco } from '../../types';
import './MoradorForm.css';

interface MoradorFormProps {
  morador: Morador | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const MoradorForm: React.FC<MoradorFormProps> = ({
  morador,
  onSuccess,
  onCancel,
}) => {
  const [formData, setFormData] = useState({
    nome: '',
    cpf: '',
    telefone: '',
    email: '',
    apartamento_id: '',
    status: 'ativo',
    data_entrada: '',
  });
  const [blocos, setBlocos] = useState<Bloco[]>([]);
  const [apartamentos, setApartamentos] = useState<Apartamento[]>([]);
  const [selectedBloco, setSelectedBloco] = useState('');
  const [foto, setFoto] = useState<File | null>();
  const [loading, setLoading] = useState(false);
  const [loadingApartamentos, setLoadingApartamentos] = useState(false);
  const [erroApartamentos, setErroApartamentos] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadBlocos();
    if (morador) {
      setFormData({
        nome: morador.nome,
        cpf: morador.cpf,
        telefone: morador.telefone || '',
        email: morador.email || '',
        apartamento_id: morador.apartamento_id?.toString() || '',
        status: morador.status,
        data_entrada: morador.data_entrada?.slice(0, 10) || '',
      });
      if (morador.bloco_id) {
        setSelectedBloco(morador.bloco_id.toString());

      }
    }
  }, [morador]);

  const loadBlocos = async () => {
    try {
      const response = await api.get('/blocos');
      setBlocos(response.data);
    } catch (error) {
      console.error('Erro ao carregar blocos:', error);
    }
  };

  useEffect(() => {
    if (!selectedBloco) return;
    const controller = new AbortController();
    setLoadingApartamentos(true);
    setErroApartamentos(false);
    api.get<{ apartamentos: Apartamento[] }>(`/blocos/${selectedBloco}`, {
      signal: controller.signal,
    }).then(response => setApartamentos(response.data.apartamentos))
      .catch(() => {
        if (!controller.signal.aborted) setErroApartamentos(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingApartamentos(false);
      });
    return () => controller.abort();
  }, [selectedBloco]);

  const handleBlocoChange = (blocoId: string) => {
    setSelectedBloco(blocoId);
    setApartamentos([]);
    setErroApartamentos(false);
    setLoadingApartamentos(Boolean(blocoId));
    setFormData(previous => ({ ...previous, apartamento_id: '' }));
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    // Limpar erro do campo
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    if (!formData.cpf.trim()) {
      newErrors.cpf = 'CPF é obrigatório';
    } else if (formData.cpf.replace(/\D/g, '').length !== 11) {
      newErrors.cpf = 'CPF inválido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    if (foto && (foto.type !== 'image/jpeg' || foto.size > 1024 * 1024)) {
      setErrors(previous => ({ ...previous, foto: 'Selecione um JPEG de até 1 MB.' }));
      return;
    }
    setLoading(true);

    try {
      const fotoBase64 = foto
        ? await new Promise<string>((resolve, reject) => {
            const leitor = new FileReader();
            leitor.onerror = () => reject(new Error('Não foi possível abrir a foto.'));
            leitor.onload = () => resolve(String(leitor.result).split(',')[1]);
            leitor.readAsDataURL(foto);
          })
        : foto;
      const dataToSend = {
        ...formData,
        foto: fotoBase64,
        apartamento_id: formData.apartamento_id || null,
        cpf: formData.cpf.replace(/\D/g, ''),
        telefone: formData.telefone.replace(/\D/g, ''),
      };

      if (morador) {
        await api.put(`/moradores/${morador.id}`, dataToSend);
        alert('Morador atualizado com sucesso!');
      } else {
        await api.post('/moradores', dataToSend);
        alert('Morador cadastrado com sucesso!');
      }

      onSuccess();
    } catch (error) {
      console.error('Erro ao salvar morador:', error);
      alert(apiError(error, 'Erro ao salvar morador'));
    } finally {
      setLoading(false);
    }
  };

  const formatCPF = (value: string) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})/, '$1-$2')
      .replace(/(-\d{2})\d+?$/, '$1');
  };

  const formatPhone = (value: string) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
      .replace(/(-\d{4})\d+?$/, '$1');
  };

  return (
    <form onSubmit={handleSubmit} className="morador-form">
      <div className="form-group">
        <label className="label" htmlFor="foto-morador">Foto do morador (JPEG de até 1 MB)</label>
        <input className="input" id="foto-morador" type="file" accept="image/jpeg" disabled={loading}
          onChange={event => {
            setFoto(event.target.files?.[0]);
            setErrors(previous => ({ ...previous, foto: '' }));
          }} />
        {Boolean(morador?.tem_foto) && <label>
          <input type="checkbox" checked={foto === null} disabled={loading}
            onChange={event => {
              setFoto(event.target.checked ? null : undefined);
              const campo = document.getElementById('foto-morador') as HTMLInputElement;
              campo.value = '';
              setErrors(previous => ({ ...previous, foto: '' }));
            }} /> Remover foto atual
        </label>}
        {errors.foto && <p role="alert">{errors.foto}</p>}
      </div>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="nome" className="label">
            Nome Completo *
          </label>
          <input
            id="nome"
            name="nome"
            type="text"
            className={`input ${errors.nome ? 'input-error' : ''}`}
            value={formData.nome}
            onChange={handleChange}
            disabled={loading}
          />
          {errors.nome && <span className="error-message">{errors.nome}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="cpf" className="label">
            CPF *
          </label>
          <input
            id="cpf"
            name="cpf"
            type="text"
            className={`input ${errors.cpf ? 'input-error' : ''}`}
            value={formData.cpf}
            onChange={(e) => {
              const formatted = formatCPF(e.target.value);
              setFormData({ ...formData, cpf: formatted });
            }}
            disabled={loading}
            maxLength={14}
          />
          {errors.cpf && <span className="error-message">{errors.cpf}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="telefone" className="label">
            Telefone
          </label>
          <input
            id="telefone"
            name="telefone"
            type="text"
            className="input"
            value={formData.telefone}
            onChange={(e) => {
              const formatted = formatPhone(e.target.value);
              setFormData({ ...formData, telefone: formatted });
            }}
            disabled={loading}
            maxLength={15}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="input"
            value={formData.email}
            onChange={handleChange}
            disabled={loading}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="bloco" className="label">
            Bloco
          </label>
          <select
            id="bloco"
            className="input"
            value={selectedBloco}
            onChange={(e) => handleBlocoChange(e.target.value)}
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

        <div className="form-group">
          <label htmlFor="apartamento_id" className="label">
            Apartamento
          </label>
          <select
            id="apartamento_id"
            name="apartamento_id"
            className="input"
            value={formData.apartamento_id}
            onChange={handleChange}
            disabled={loading || !selectedBloco || loadingApartamentos || erroApartamentos}
          >
            <option value="">{loadingApartamentos ? 'Carregando apartamentos…' : 'Selecione um apartamento'}</option>
            {apartamentos.map((apt) => (
              <option key={apt.id} value={apt.id}>
                Apt {apt.numero} - {apt.tipo.replace('_', ' ')}
              </option>
            ))}
          </select>
          {erroApartamentos && <p role="alert">Não foi possível carregar os apartamentos do bloco.</p>}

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
            <option value="ativo">Ativo</option>
            <option value="inativo">Inativo</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="data_entrada" className="label">
            Data de Entrada
          </label>
          <input
            id="data_entrada"
            name="data_entrada"
            type="date"
            className="input"
            value={formData.data_entrada}
            onChange={handleChange}
            disabled={loading}
          />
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
        <button type="submit" className="btn btn-primary" disabled={loading || loadingApartamentos || erroApartamentos}>
          {loading ? 'Salvando...' : morador ? 'Atualizar' : 'Cadastrar'}
        </button>
      </div>
    </form>
  );
};

export default MoradorForm;