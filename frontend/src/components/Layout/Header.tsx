import React from 'react';
import { Menu } from 'lucide-react';
import './Header.css';

interface HeaderProps {
  title: string;
  subtitle?: string;
  menuOpen: boolean;
  onMenu: () => void;
}

const Header: React.FC<HeaderProps> = ({ title, subtitle, menuOpen, onMenu }) => {
  return (
    <header className="header">
      <div className="header-left">
        <button className="btn-menu" onClick={onMenu} aria-label="Abrir menu" aria-expanded={menuOpen} aria-controls="menu-principal">
          <Menu size={24} />
        </button>
        <div>
          <h1 className="header-title">{title}</h1>
          {subtitle && <p className="header-subtitle">{subtitle}</p>}
        </div>
      </div>
    </header>
  );
};

export default Header;
