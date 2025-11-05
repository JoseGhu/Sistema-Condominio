import React from 'react';
import { Bell, Menu } from 'lucide-react';
import './Header.css';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

const Header: React.FC<HeaderProps> = ({ title, subtitle }) => {
  return (
    <header className="header">
      <div className="header-left">
        <button className="btn-menu">
          <Menu size={24} />
        </button>
        <div>
          <h1 className="header-title">{title}</h1>
          {subtitle && <p className="header-subtitle">{subtitle}</p>}
        </div>
      </div>
      <div className="header-right">
        <button className="btn-icon">
          <Bell size={20} />
        </button>
      </div>
    </header>
  );
};

export default Header;
