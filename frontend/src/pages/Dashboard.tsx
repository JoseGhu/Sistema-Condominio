import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout/Layout';
import { Users, Building2, LayoutGrid, CheckCircle, Wrench } from 'lucide-react';
import api from '../services/api';
import './Dashboard.css';

interface Stats {
  totalMoradores: number;
  moradoresAtivos: number;
  totalApartamentos: number;
  apartamentosOcupados: number;
  apartamentosLivres: number;
  totalBlocos: number;
  apartamentosEmReforma: number;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get<Stats>('/dashboard', { signal: controller.signal })
      .then(response => setStats(response.data))
      .catch(() => {
        if (!controller.signal.aborted) setErro(true);
      });
    return () => controller.abort();
  }, [tentativa]);

  if (!stats) {
    return (
      <Layout title="Dashboard" subtitle="Visão geral do condomínio">
        {erro ? (
          <div role="alert">
            <p>Não foi possível carregar os indicadores.</p>
            <button className="btn btn-primary" onClick={() => {
              setErro(false);
              setTentativa(atual => atual + 1);
            }}>Tentar novamente</button>
          </div>
        ) : <div className="loading" role="status">Carregando...</div>}
      </Layout>
    );
  }

  const statCards = [
    {
      title: 'Total de Moradores',
      value: stats.totalMoradores,
      subtitle: `${stats.moradoresAtivos} ativos`,
      icon: Users,
      color: 'primary',
    },
    {
      title: 'Apartamentos',
      value: stats.totalApartamentos,
      subtitle: `${stats.apartamentosOcupados} ocupados`,
      icon: Building2,
      color: 'success',
    },
    {
      title: 'Apartamentos Livres',
      value: stats.apartamentosLivres,
      subtitle: 'Disponíveis',
      icon: CheckCircle,
      color: 'info',
    },
    {
      title: 'Apartamentos em Reforma',
      value: stats.apartamentosEmReforma,
      subtitle: 'Em manutenção',
      icon: Wrench,
      color: 'warning',
    },
    {
      title: 'Blocos',
      value: stats.totalBlocos,
      subtitle: 'Total no condomínio',
      icon: LayoutGrid,
      color: 'warning',
    },
  ];

  return (
    <Layout title="Dashboard" subtitle="Visão geral do condomínio">
      <div className="dashboard-grid">
        {statCards.map((card, index) => (
          <div key={index} className={`stat-card stat-card-${card.color}`}>
            <div className="stat-icon">
              <card.icon size={28} />
            </div>
            <div className="stat-content">
              <h3>{card.title}</h3>
              <p className="stat-value">{card.value}</p>
              <p className="stat-subtitle">{card.subtitle}</p>
            </div>
          </div>
        ))}
      </div>

    </Layout>
  );
};

export default Dashboard;