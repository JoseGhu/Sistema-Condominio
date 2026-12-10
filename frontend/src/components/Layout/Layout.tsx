import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import './Layout.css';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

const Layout: React.FC<LayoutProps> = ({ children, title, subtitle }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="layout">
      <Sidebar open={menuOpen} onClose={closeMenu} />
      {menuOpen && <button className="sidebar-backdrop" aria-label="Fechar menu" onClick={closeMenu} />}
      <div className="main-content">
        <Header title={title} subtitle={subtitle} menuOpen={menuOpen} onMenu={() => setMenuOpen(open => !open)} />
        <main className="content">
          <div className="container">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;