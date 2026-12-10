import { useEffect, useState, type FormEvent } from 'react';
import Layout from '../../components/Layout/Layout';
import { useAuth } from '../../contexts/useAuth';
import api from '../../services/api';
import { apiError } from '../../services/apiError';
import type { Morador } from '../../types';

interface Encomenda {
  id: number;
  destinatario?: string;
  apartamento?: string;
  bloco?: string;
  loja: string;
  recebido_por_nome: string;
  recebido_em: number;
}

export default function Encomendas({ pessoal = false }: { pessoal?: boolean }) {
  const { user } = useAuth();
  const podeRegistrar = !pessoal && (user?.papel === 'porteiro' || user?.papel === 'sindico');
  const [registros, setRegistros] = useState<Encomenda[]>([]);
  const [pagina, setPagina] = useState(1);
  const [mais, setMais] = useState(false);
  const [recarregar, setRecarregar] = useState(0);
  const [busca, setBusca] = useState('');
  const [moradores, setMoradores] = useState<Morador[]>([]);
  const [selecionado, setSelecionado] = useState<Morador>();
  const [loja, setLoja] = useState('');
  const [erro, setErro] = useState('');
  const [erroLista, setErroLista] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setCarregando(true);
    setErroLista('');
    api.get(pessoal ? '/portal/encomendas' : '/encomendas', {
      params: { page: pagina, limit: 20 }, signal: controller.signal,
    }).then(({ data }) => {
      setRegistros(data.encomendas);
      setMais(pessoal ? data.temMais : pagina * 20 < data.total);
    }).catch(error => {
      if (!controller.signal.aborted) setErroLista(apiError(error, 'Não foi possível carregar as encomendas.'));
    }).finally(() => {
      if (!controller.signal.aborted) setCarregando(false);
    });
    return () => controller.abort();
  }, [pessoal, pagina, recarregar]);

  async function consultar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro('');
    setSelecionado(undefined);
    setMoradores([]);
    setMensagem('');
    setOcupado(true);
    try {
      const { data } = await api.get('/moradores', { params: { busca: busca.trim(), status: 'ativo', limit: 20 } });
      setMoradores(data.moradores);
      if (!data.pagination.total) setMensagem('Nenhum morador ativo encontrado.');
      else if (data.pagination.total > 20) setMensagem('Refine a busca para ver os demais resultados.');
    } catch (error) {
      setErro(apiError(error, 'Não foi possível buscar moradores.'));
    } finally { setOcupado(false); }
  }

  async function registrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selecionado) return;
    setOcupado(true);
    setErro('');
    setMensagem('');
    try {
      await api.post('/encomendas', { morador_id: selecionado.id, loja });
      setMensagem('Encomenda registrada.');
      setSelecionado(undefined);
      setMoradores([]);
      setLoja('');
      setBusca('');
      setPagina(1);
      setRecarregar(atual => atual + 1);
    } catch (error) {
      setErro(apiError(error, 'Não foi possível registrar a encomenda.'));
    } finally { setOcupado(false); }
  }

  return (
    <Layout title={pessoal ? 'Minhas encomendas' : 'Encomendas'}>
      {podeRegistrar && <section className="card">
        <h2>Registrar recebimento</h2>
        <form onSubmit={consultar} className="form-row">
          <div className="form-group">
            <label className="label" htmlFor="busca-destinatario">Buscar morador</label>
            <input className="input" id="busca-destinatario" required maxLength={254}
              placeholder="Nome, CPF, apartamento ou bloco" value={busca}
              onChange={event => { setBusca(event.target.value); setSelecionado(undefined); setMoradores([]); }} />
          </div>
          <button type="submit" className="btn btn-outline" disabled={ocupado || !busca.trim()}>Buscar</button>
        </form>
        {moradores.length > 0 && <form onSubmit={registrar} className="morador-form">
          <label className="label" htmlFor="destinatario">Destinatário</label>
          <select className="input" id="destinatario" required value={selecionado?.id ?? ''}
            onChange={event => setSelecionado(moradores.find(m => m.id === Number(event.target.value)))}>
            <option value="">Selecione o morador</option>
            {moradores.map(m => <option key={m.id} value={m.id}>
              {m.nome}{m.apartamento_numero ? ` · ${m.bloco_nome} · Apto ${m.apartamento_numero}` : ''}
            </option>)}
          </select>
          <label className="label" htmlFor="loja">Loja ou transportadora</label>
          <input className="input" id="loja" value={loja} onChange={event => setLoja(event.target.value)}
            required maxLength={150} />
          <button type="submit" className="btn btn-primary" disabled={ocupado || !selecionado || !loja.trim()}>
            Registrar encomenda
          </button>
        </form>}
        {erro && <p role="alert">{erro}</p>}
        {mensagem && <p role="status">{mensagem}</p>}
      </section>}
      <section className="card">
        <h2>{pessoal ? 'Avisos de chegada' : 'Recebimentos'}</h2>
        {carregando ? <p role="status">Carregando…</p> : erroLista ? <p role="alert">{erroLista}</p> :
          registros.length === 0 ? <p>Nenhuma encomenda registrada.</p> :
          <div className="table-container"><table className="table">
            <thead><tr>{!pessoal && <th>Destinatário</th>}<th>Loja ou transportadora</th><th>Recebido em</th><th>Recebido por</th></tr></thead>
            <tbody>{registros.map(registro => <tr key={registro.id}>
              {!pessoal && <td>{registro.destinatario}{registro.apartamento && <small> · {registro.bloco} · {registro.apartamento}</small>}</td>}
              <td>{registro.loja}</td><td>{new Date(registro.recebido_em).toLocaleString('pt-BR')}</td><td>{registro.recebido_por_nome}</td>
            </tr>)}</tbody>
          </table></div>}
        <div className="pagination-controls">
          <button className="btn btn-outline" disabled={pagina === 1 || carregando} onClick={() => setPagina(pagina - 1)}>Anterior</button>
          <button className="btn btn-outline" disabled={!mais || carregando} onClick={() => setPagina(pagina + 1)}>Próxima</button>
        </div>
      </section>
    </Layout>
  );
}
