import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './contexts/useAuth';

// Páginas
import Login from './pages/Login';
import MinhaConta from './pages/MinhaConta';
import Encomendas from './pages/Portaria/Encomendas';
import { ConferirVisita, MinhasVisitas } from './pages/Portaria/Visitas';
import Dashboard from './pages/Dashboard';
import MoradoresList from './pages/Moradores/MoradoresList';
import ApartamentosList from './pages/Apartamentos/ApartamentosList';
import BlocosList from './pages/Blocos/BlocosList';
import UsuariosList from './pages/Usuarios/UsuariosList'; // ADICIONAR ESTA LINHA

// Componente de rota protegida
const PrivateRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean; portal?: boolean; conta?: boolean }> = ({
  children,
  adminOnly,
  portal,
  conta,
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100vh',
        fontSize: '1.125rem',
        color: 'var(--text-secondary)'
      }}>
        Carregando...
      </div>
    );
  }

  if (user?.papel === 'morador' && !portal && !conta) return <Navigate to="/portal/encomendas" replace />;
  if (user && user.papel !== 'morador' && portal) return <Navigate to="/dashboard" replace />;
  if (adminOnly && user && user.papel !== 'administrador') return <Navigate to="/dashboard" replace />;

  return user ? <>{children}</> : <Navigate to="/login" />;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/moradores"
        element={
          <PrivateRoute>
            <MoradoresList />
          </PrivateRoute>
        }
      />
      <Route
        path="/apartamentos"
        element={
          <PrivateRoute>
            <ApartamentosList />
          </PrivateRoute>
        }
      />
      <Route
        path="/blocos"
        element={
          <PrivateRoute>
            <BlocosList />
          </PrivateRoute>
        }
      />
      {/* ADICIONAR ESTA ROTA */}
      <Route
        path="/usuarios"
        element={
          <PrivateRoute adminOnly>
            <UsuariosList />
          </PrivateRoute>
        }
      />
      <Route path="/encomendas" element={<PrivateRoute><Encomendas /></PrivateRoute>} />
      <Route path="/conferir-visita" element={<PrivateRoute><ConferirVisita /></PrivateRoute>} />
      <Route path="/portal/encomendas" element={<PrivateRoute portal><Encomendas pessoal /></PrivateRoute>} />
      <Route path="/portal/visitas" element={<PrivateRoute portal><MinhasVisitas /></PrivateRoute>} />
      <Route path="/minha-conta" element={<PrivateRoute conta><MinhaConta /></PrivateRoute>} />
      <Route path="/" element={<Navigate to="/dashboard" />} />
      <Route path="*" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;