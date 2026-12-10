import { useState, type FormEvent } from 'react';
import Layout from '../components/Layout/Layout';
import { useAuth } from '../contexts/useAuth';
import api from '../services/api';
import { apiError } from '../services/apiError';

export default function MinhaConta() {
  const { user } = useAuth();
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSucesso(false);
    if (novaSenha !== confirmacao) {
      setErro('A confirmação deve ser igual à nova senha.');
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      await api.put(`/usuarios/${user.id}/senha`, { senhaAtual, novaSenha });
      setSucesso(true);
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmacao('');
    } catch (error) {
      setErro(apiError(error, 'Não foi possível alterar a senha.'));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Layout title="Minha conta" subtitle={user?.email}>
      <section className="card" style={{ maxWidth: '36rem' }}>
        <h2>Alterar senha</h2>
        <form className="morador-form" onSubmit={salvar}>
          <label className="label" htmlFor="senha-atual">Senha atual</label>
          <input className="input" id="senha-atual" type="password" autoComplete="current-password"
            required value={senhaAtual} onChange={event => setSenhaAtual(event.target.value)} />
          <label className="label" htmlFor="nova-senha">Nova senha</label>
          <input className="input" id="nova-senha" type="password" autoComplete="new-password"
            required minLength={12} value={novaSenha} onChange={event => setNovaSenha(event.target.value)} />
          <label className="label" htmlFor="confirmacao-senha">Confirme a nova senha</label>
          <input className="input" id="confirmacao-senha" type="password" autoComplete="new-password"
            required minLength={12} value={confirmacao} onChange={event => setConfirmacao(event.target.value)} />
          {erro && <p className="error-message" role="alert">{erro}</p>}
          {sucesso && <p role="status">Senha alterada com sucesso.</p>}
          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? 'Salvando…' : 'Salvar senha'}
          </button>
        </form>
      </section>
    </Layout>
  );
}
