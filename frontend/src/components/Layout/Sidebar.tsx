import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, Building2, LayoutGrid, LogOut, UserCog } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import './Sidebar.css';


const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();

  const menuItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/moradores', icon: Users, label: 'Moradores' },
    { path: '/apartamentos', icon: Building2, label: 'Apartamentos' },
    { path: '/blocos', icon: LayoutGrid, label: 'Blocos' },
  ];
  
  // Adicionar item de Usuários apenas para administradores
  if (user?.papel === 'administrador') {
    menuItems.push({ 
      path: '/usuarios', 
      icon: UserCog,
      label: 'Usuários' 
    });
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Building2 size={32} className="sidebar-logo" />
        <h2>CondoManager</h2>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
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