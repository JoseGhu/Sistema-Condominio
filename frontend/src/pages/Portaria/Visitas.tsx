import { useEffect, useState, type FormEvent } from 'react';
import Layout from '../../components/Layout/Layout';
import api from '../../services/api';
import { apiError } from '../../services/apiError';

interface Visita { id: number; visitante: string; inicio: string; fim: string; codigo: string; cancelada: number }
interface Conferencia { visitante: string; morador: string; bloco?: string; apartamento?: string; situacao: string }

export function ConferirVisita() {
  const [codigo, setCodigo] = useState('');
  const [resultado, setResultado] = useState<Conferencia>();
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  async function conferir(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResultado(undefined);
    setErro('');
    setOcupado(true);
    try {
      const { data } = await api.get<Conferencia>(`/portal/conferencia/${encodeURIComponent(codigo.trim())}`);
      setResultado(data);
    } catch (error) { setErro(apiError(error, 'Não foi possível conferir a visita.')); }
    finally { setOcupado(false); }
  }
  return <Layout title="Conferir visita">
    <section className="card">
      <form onSubmit={conferir} className="morador-form">
        <label className="label" htmlFor="codigo-visita">Código informado pelo visitante</label>
        <input className="input" id="codigo-visita" value={codigo} maxLength={12} required
          pattern="[A-Fa-f0-9]{12}" onChange={event => { setCodigo(event.target.value.toUpperCase()); setResultado(undefined); }} />
        <button className="btn btn-primary" disabled={ocupado}>Conferir autorização</button>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {resultado && <div role="status">
        <h2>{resultado.situacao === 'autorizada' ? 'Visita autorizada agora' : `Visita ${resultado.situacao}`}</h2>
        <p>Visitante: {resultado.visitante}</p>
        <p>Morador: {resultado.morador} {resultado.bloco && `· ${resultado.bloco} · Apto ${resultado.apartamento}`}</p>
      </div>}
    </section>
  </Layout>;
}

export function MinhasVisitas() {
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [pagina, setPagina] = useState(1);
  const [mais, setMais] = useState(false);
  const [recarregar, setRecarregar] = useState(0);
  const [visitante, setVisitante] = useState('');
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api.get('/portal/visitas', { params: { page: pagina }, signal: controller.signal }).then(({data}) => {
      setVisitas(data.visitas);
      setMais(data.temMais);
    }).catch(error => {
      if (!controller.signal.aborted) setErro(apiError(error, 'Não foi possível carregar as visitas.'));
    });
    return () => controller.abort();
  }, [pagina, recarregar]);

  async function autorizar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOcupado(true);
    setErro('');
    setMensagem('');
    try {
      const {data} = await api.post('/portal/visitas', {
        visitante, inicio: new Date(inicio).toISOString(), fim: new Date(fim).toISOString(),
      });
      setMensagem(`Visita agendada. Envie o código ${data.codigo} ao visitante.`);
      setVisitante('');
      setInicio('');
      setFim('');
      setPagina(1);
      setRecarregar(atual => atual + 1);
    } catch (error) { setErro(apiError(error, 'Não foi possível autorizar a visita.')); }
    finally { setOcupado(false); }
  }

  async function cancelar(id: number) {
    setOcupado(true);
    setErro('');
    setMensagem('');
    try {
      await api.put(`/portal/visitas/${id}/cancelar`);
      setMensagem('Autorização cancelada.');
      setRecarregar(atual => atual + 1);
    } catch (error) { setErro(apiError(error, 'Não foi possível cancelar a visita.')); }
    finally { setOcupado(false); }
  }

  return <Layout title="Minhas visitas">
    <section className="card">
      <h2>Autorizar visitante</h2>
      <form onSubmit={autorizar} className="morador-form">
        <label className="label" htmlFor="visitante">Nome do visitante</label>
        <input className="input" id="visitante" required maxLength={150} value={visitante} onChange={e => setVisitante(e.target.value)} />
        <label className="label" htmlFor="inicio-visita">Início da autorização</label>
        <input className="input" id="inicio-visita" type="datetime-local" required value={inicio} onChange={e => setInicio(e.target.value)} />
        <label className="label" htmlFor="fim-visita">Fim da autorização</label>
        <input className="input" id="fim-visita" type="datetime-local" required value={fim} min={inicio} onChange={e => setFim(e.target.value)} />
        <button className="btn btn-primary" disabled={ocupado}>Gerar código de visita</button>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
    </section>
    <section className="card">
      <h2>Autorizações</h2>
      {visitas.length === 0 ? <p>Nenhuma visita registrada.</p> :
        <div className="table-container"><table className="table">
          <thead><tr><th>Visitante</th><th>Código</th><th>Início</th><th>Fim</th><th>Autorização</th></tr></thead>
          <tbody>{visitas.map(v => <tr key={v.id}>
            <td>{v.visitante}</td><td><code>{v.codigo}</code></td>
            <td>{new Date(v.inicio).toLocaleString('pt-BR')}</td><td>{new Date(v.fim).toLocaleString('pt-BR')}</td>
            <td>{v.cancelada ? 'Cancelada' : Date.parse(v.fim) <= Date.now() ? 'Expirada' :
              <button className="btn btn-outline" disabled={ocupado} onClick={() => void cancelar(v.id)}>Cancelar</button>}</td>
          </tr>)}</tbody>
        </table></div>}
      <div className="pagination-controls">
        <button className="btn btn-outline" disabled={pagina === 1} onClick={() => setPagina(pagina - 1)}>Anterior</button>
        <button className="btn btn-outline" disabled={!mais} onClick={() => setPagina(pagina + 1)}>Próxima</button>
      </div>
    </section>
  </Layout>;
}
