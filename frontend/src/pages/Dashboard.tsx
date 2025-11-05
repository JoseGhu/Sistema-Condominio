import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout/Layout';
import { Users, Building2, LayoutGrid, CheckCircle } from 'lucide-react';
import api from '../services/api';
import './Dashboard.css';

interface Stats {
  totalMoradores: number;
  moradoresAtivos: number;
  totalApartamentos: number;
  apartamentosOcupados: number;
  apartamentosLivres: number;
  totalBlocos: number;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats>({
    totalMoradores: 0,
    moradoresAtivos: 0,
    totalApartamentos: 0,
    apartamentosOcupados: 0,
    apartamentosLivres: 0,
    totalBlocos: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [moradoresRes, apartamentosRes, blocosRes] = await Promise.all([
        api.get('/moradores', { params: { limit: 1 } }),
        api.get('/apartamentos', { params: { limit: 1 } }),
        api.get('/blocos'),
      ]);

      const moradoresTotal = moradoresRes.data.pagination.total;
      const apartamentosData = apartamentosRes.data;
      const blocosData = blocosRes.data;

      // Buscar moradores ativos
      const moradoresAtivosRes = await api.get('/moradores', {
        params: { limit: 1, status: 'ativo' },
      });

      // Buscar apartamentos ocupados
      const apartamentosOcupadosRes = await api.get('/apartamentos', {
        params: { limit: 1, status: 'ocupado' },
      });

      setStats({
        totalMoradores: moradoresTotal,
        moradoresAtivos: moradoresAtivosRes.data.pagination.total,
        totalApartamentos: apartamentosData.pagination.total,
        apartamentosOcupados: apartamentosOcupadosRes.data.pagination.total,
        apartamentosLivres:
          apartamentosData.pagination.total -
          apartamentosOcupadosRes.data.pagination.total,
        totalBlocos: blocosData.length,
      });
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    } finally {
      setLoading(false);
    }
  };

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
      title: 'Blocos',
      value: stats.totalBlocos,
      subtitle: 'Total no condomínio',
      icon: LayoutGrid,
      color: 'warning',
    },
  ];

  if (loading) {
    return (
      <Layout title="Dashboard" subtitle="Visão geral do condomínio">
        <div className="loading">Carregando...</div>
      </Layout>
    );
  }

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

      <div className="dashboard-row">
        <div className="card">
          <h3 className="card-title">Bem-vindo ao CondoManager</h3>
          <p className="card-description">
            Sistema completo para gestão do seu condomínio. Gerencie moradores,
            apartamentos e blocos de forma fácil e organizada.
          </p>
          <div className="features-list">
            <div className="feature-item">
              <CheckCircle size={20} className="feature-icon" />
              <span>Cadastro completo de moradores</span>
            </div>
            <div className="feature-item">
              <CheckCircle size={20} className="feature-icon" />
              <span>Controle de apartamentos e ocupação</span>
            </div>
            <div className="feature-item">
              <CheckCircle size={20} className="feature-icon" />
              <span>Gestão de blocos e unidades</span>
            </div>
            <div className="feature-item">
              <CheckCircle size={20} className="feature-icon" />
              <span>Relatórios e estatísticas</span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;