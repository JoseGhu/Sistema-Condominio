import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, Building2, LayoutGrid, LogOut, UserCog, KeyRound, X, Package, CalendarCheck } from 'lucide-react';
import { useAuth } from '../../contexts/useAuth';
import './Sidebar.css';


const Sidebar: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { user, logout } = useAuth();

  const menuItems = user?.papel === 'morador' ? [
    { path: '/portal/encomendas', icon: Package, label: 'Minhas encomendas' },
    { path: '/portal/visitas', icon: CalendarCheck, label: 'Minhas visitas' },
  ] : [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/moradores', icon: Users, label: 'Moradores' },
    { path: '/apartamentos', icon: Building2, label: 'Apartamentos' },
    { path: '/blocos', icon: LayoutGrid, label: 'Blocos' },
    { path: '/encomendas', icon: Package, label: 'Encomendas' },
    { path: '/conferir-visita', icon: CalendarCheck, label: 'Conferir visita' },
  ];
  
  // Adicionar item de Usuários apenas para administradores
  if (user?.papel === 'administrador') {
    menuItems.push({ 
      path: '/usuarios', 
      icon: UserCog,
      label: 'Usuários' 
    });
  }

  menuItems.push({ path: '/minha-conta', icon: KeyRound, label: 'Minha conta' });

  return (
    <aside id="menu-principal" className={`sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-header">
        <Building2 size={32} className="sidebar-logo" />
        <h2>CondoManager</h2>
        <button className="btn-menu" onClick={onClose} aria-label="Fechar navegação"><X size={20} /></button>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onClose}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">
            {user?.nome.charAt(0).toUpperCase()}
          </div>
          <div className="user-details">
            <p className="user-name">{user?.nome}</p>
            <p className="user-role">{user?.papel}</p>
          </div>
        </div>
        <button className="btn btn-outline btn-logout" onClick={logout}>
          <LogOut size={18} />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;