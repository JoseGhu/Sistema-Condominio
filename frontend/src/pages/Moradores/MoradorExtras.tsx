import { useEffect, useState, type FormEvent } from 'react';
import api from '../../services/api';
import { apiError } from '../../services/apiError';
import type { Morador } from '../../types';

export function FotoMorador({ morador }: { morador: Morador }) {
  const [foto, setFoto] = useState('');
  const [erro, setErro] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let url = '';
    api.get<Blob>(`/moradores/${morador.id}/foto`, {
      signal: controller.signal, responseType: 'blob',
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(data);
      setFoto(url);
    }).catch(() => {
      if (!controller.signal.aborted) setErro('Não foi possível carregar a foto.');
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [morador.id]);
  if (erro) return <p role="alert">{erro}</p>;
  return foto ? <img src={foto} alt={`Foto de ${morador.nome}`} style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }} /> :
    <p role="status">Carregando a foto…</p>;
}

export function CriarAcesso({ morador, onSuccess }: { morador: Morador; onSuccess: () => void }) {
  const [email, setEmail] = useState(morador.email || '');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  async function criar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await api.post(`/portal/acessos/${morador.id}`, { email, senha });
      onSuccess();
    } catch (error) {
      setErro(apiError(error, 'Não foi possível criar o acesso.'));
    } finally { setEnviando(false); }
  }
  return <form className="morador-form" onSubmit={criar}>
    <label className="label" htmlFor="email-portal">E-mail para acessar o portal</label>
    <input className="input" id="email-portal" type="email" required maxLength={254} value={email}
      onChange={event => setEmail(event.target.value)} />
    <label className="label" htmlFor="senha-portal">Senha inicial</label>
    <input className="input" id="senha-portal" type="password" required minLength={12} maxLength={72}
      autoComplete="new-password" value={senha} onChange={event => setSenha(event.target.value)} />
    {erro && <p role="alert">{erro}</p>}
    <button className="btn btn-primary" disabled={enviando}>Criar acesso ao portal</button>
  </form>;
}
