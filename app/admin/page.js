'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bike, Database, HardDrive, LayoutDashboard, LogOut, MousePointerClick, ShoppingBag,
  ExternalLink, Wrench,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { adminStyles } from '@/components/admin/adminStyles';
import Dashboard from '@/components/admin/Dashboard';
import BikesManager from '@/components/admin/BikesManager';
import PartsManager from '@/components/admin/PartsManager';
import ProductsManager from '@/components/admin/ProductsManager';
import MigrationPanel from '@/components/admin/MigrationPanel';
import CachePanel from '@/components/admin/CachePanel';
import ClicksPanel from '@/components/admin/ClicksPanel';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'bikes', label: 'Sepeda', icon: Bike },
  { id: 'parts', label: 'Kategori Part', icon: Wrench },
  { id: 'products', label: 'Produk', icon: ShoppingBag },
  { id: 'clicks', label: 'Statistik Klik', icon: MousePointerClick },
  { id: 'migration', label: 'Migrasi Data', icon: Database },
  { id: 'cache', label: 'Cache', icon: HardDrive },
];

export default function AdminPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState('dashboard');
  const [email, setEmail] = useState('');
  const [checking, setChecking] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (!data?.user) {
        router.replace('/login');
        return;
      }
      setEmail(data.user.email || '');
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [router, supabase]);

  async function logout() {
    setLogoutLoading(true);
    await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  if (checking) {
    return (
      <>
        <style dangerouslySetInnerHTML={{ __html: adminStyles }} />
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="muted">Memeriksa sesi...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: adminStyles }} />
      <header className="adm-top">
        <a className="adm-logo" href="/"><Bike size={18} /> Upgrade<span>Sepeda</span> <span style={{ color: '#666', fontWeight: 500, fontSize: 12 }}>Admin</span></a>
        <div className="adm-top-right">
          <span className="adm-user">{email}</span>
          <a className="btn btn-outline btn-sm" href="/" target="_blank" rel="noopener">
            <ExternalLink size={13} /> Website
          </a>
          <button className="btn btn-outline btn-sm" onClick={logout} disabled={logoutLoading}>
            <LogOut size={13} /> {logoutLoading ? 'Keluar...' : 'Logout'}
          </button>
        </div>
      </header>

      <div className="adm-layout">
        <nav className="adm-side">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`adm-tab ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </nav>

        <main className="adm-main">
          {tab === 'dashboard' && <Dashboard onNavigate={setTab} />}
          {tab === 'bikes' && <BikesManager />}
          {tab === 'parts' && <PartsManager />}
          {tab === 'products' && <ProductsManager />}
          {tab === 'clicks' && <ClicksPanel />}
          {tab === 'migration' && <MigrationPanel />}
          {tab === 'cache' && <CachePanel />}
        </main>
      </div>
    </>
  );
}
