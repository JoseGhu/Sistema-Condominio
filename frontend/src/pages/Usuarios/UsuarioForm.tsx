import { apiError } from '../../services/apiError';
import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import type { UsuarioSistema } from '../../types';
import { Eye, EyeOff } from 'lucide-react';

interface UsuarioFormProps {
  usuario: UsuarioSistema | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const UsuarioForm: React.FC<UsuarioFormProps> = ({
  usuario,
  onSuccess,
  onCancel,
}) => {
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: '',
    confirmarSenha: '',
    papel: 'porteiro',
    status: 'ativo',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (usuario) {
      setFormData({
        nome: usuario.nome,
        email: usuario.email,
        senha: '',
        confirmarSenha: '',
        papel: usuario.papel,
        status: usuario.status,
      });
    }
  }, [usuario]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email é obrigatório';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    // Senha obrigatória apenas para novo usuário
    if (!usuario) {
      if (!formData.senha) {
        newErrors.senha = 'Senha é obrigatória';
      } else if (formData.senha.length < 12) {
        newErrors.senha = 'A senha deve ter no mínimo 12 caracteres';
      }

      if (formData.senha !== formData.confirmarSenha) {
        newErrors.confirmarSenha = 'As senhas não coincidem';
      }
    } else {
      // Se editando e preencheu senha, validar
      if (formData.senha) {
        if (formData.senha.length < 12) {
          newErrors.senha = 'A senha deve ter no mínimo 12 caracteres';
        }
        if (formData.senha !== formData.confirmarSenha) {
          newErrors.confirmarSenha = 'As senhas não coincidem';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setLoading(true);

    try {
      const dataToSend: { nome: string; email: string; papel: string; status: string; senha?: string } = {
        nome: formData.nome,
        email: formData.email,
        papel: formData.papel,
        status: formData.status,
      };

      // Incluir senha apenas se preenchida
      if (formData.senha) {
        dataToSend.senha = formData.senha;
      }

      if (usuario) {
        await api.put(`/usuarios/${usuario.id}`, dataToSend);
        alert('Usuário atualizado com sucesso!');
      } else {
        await api.post('/usuarios', dataToSend);
        alert('Usuário cadastrado com sucesso!');
      }

      onSuccess();
    } catch (error) {
      console.error('Erro ao salvar usuário:', error);
      alert(apiError(error, 'Erro ao salvar usuário'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="morador-form">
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
            placeholder="Ex: José Augusto Silva"
          />
          {errors.nome && <span className="error-message">{errors.nome}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="email" className="label">
            Email *
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className={`input ${errors.email ? 'input-error' : ''}`}
            value={formData.email}
            onChange={handleChange}
            disabled={loading}
            placeholder="usuario@condominio.com"
          />
          {errors.email && <span className="error-message">{errors.email}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="senha" className="label">
            Senha {!usuario && '*'}
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="senha"
              name="senha"
              type={showPassword ? 'text' : 'password'}
              className={`input ${errors.senha ? 'input-error' : ''}`}
              value={formData.senha}
              onChange={handleChange}
              disabled={loading}
              placeholder={usuario ? 'Deixe em branco para manter' : 'Mínimo 6 caracteres'}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: 'absolute',
                right: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-tertiary)',
              }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.senha && <span className="error-message">{errors.senha}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="confirmarSenha" className="label">
            Confirmar Senha {!usuario && '*'}
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="confirmarSenha"
              name="confirmarSenha"
              type={showConfirmPassword ? 'text' : 'password'}
              className={`input ${errors.confirmarSenha ? 'input-error' : ''}`}
              value={formData.confirmarSenha}
              onChange={handleChange}
              disabled={loading}
              placeholder="Confirme a senha"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              style={{
                position: 'absolute',
                right: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-tertiary)',
              }}
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.confirmarSenha && (
            <span className="error-message">{errors.confirmarSenha}</span>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="papel" className="label">
            Papel no Sistema *
          </label>
          <select
            id="papel"
            name="papel"
            className="input"
            value={formData.papel}
            onChange={handleChange}
            disabled={loading}
          >
            {usuario?.papel === 'morador' ? <option value="morador">Morador</option> : <>
            <option value="porteiro">Porteiro</option>
            <option value="sindico">Síndico</option>
            <option value="administrador">Administrador</option>
            </>}
          </select>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
            {formData.papel === 'administrador' && 'Acesso total ao sistema'}
            {formData.papel === 'porteiro' && 'Visualização e cadastros básicos'}
            {formData.papel === 'sindico' && 'Gestão e relatórios completos'}
          </p>
        </div>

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
          {loading ? 'Salvando...' : usuario ? 'Atualizar' : 'Cadastrar'}
        </button>
      </div>
    </form>
  );
};

export default UsuarioForm;