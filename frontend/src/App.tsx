import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Páginas
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MoradoresList from './pages/Moradores/MoradoresList';
import ApartamentosList from './pages/Apartamentos/ApartamentosList';
import BlocosList from './pages/Blocos/BlocosList';
import UsuariosList from './pages/Usuarios/UsuariosList'; // ADICIONAR ESTA LINHA

// Componente de rota protegida
const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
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
          <PrivateRoute>
            <UsuariosList />
          </PrivateRoute>
        }
      />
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