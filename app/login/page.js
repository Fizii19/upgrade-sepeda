'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bike, Lock, LogIn, Mail, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active && data?.user) router.replace('/admin');
    });
    return () => {
      active = false;
    };
  }, [router, supabase]);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (err) {
      setError('Login gagal: email atau password salah.');
      return;
    }
    router.replace('/admin');
    router.refresh();
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: loginCss }} />
      <div className="login-wrap">
        <div className="login-card">
          <div className="login-logo">
            <Bike size={22} /> Upgrade<span>Sepeda</span>
          </div>
          <h1>Login Admin</h1>
          <p>Masuk untuk mengelola sepeda, part, dan produk affiliate.</p>

          <form onSubmit={onSubmit}>
            <label>
              <span>Email</span>
              <div className="login-input">
                <Mail size={16} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@email.com"
                  autoComplete="email"
                  required
                />
              </div>
            </label>
            <label>
              <span>Password</span>
              <div className="login-input">
                <Lock size={16} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
              </div>
            </label>

            {error && <div className="login-error">{error}</div>}

            <button className="login-btn" type="submit" disabled={loading}>
              {loading ? <Loader2 size={16} className="spin" /> : <LogIn size={16} />}
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <a className="login-back" href="/">← Kembali ke website</a>
        </div>
      </div>
    </>
  );
}

const loginCss = `
.login-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:linear-gradient(135deg,#f0fdf4,#e0f2fe)}
.login-card{width:100%;max-width:380px;background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:28px 24px;box-shadow:0 20px 50px rgba(0,0,0,.08)}
.login-logo{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:800;color:#111;margin-bottom:18px}
.login-logo span{color:#16a34a}
.login-card h1{font-size:22px;margin-bottom:6px;color:#111}
.login-card p{font-size:13px;color:#666;margin-bottom:20px;line-height:1.5}
.login-card label{display:block;margin-bottom:14px}
.login-card label>span{display:block;font-size:11px;font-weight:700;color:#555;text-transform:uppercase;letter-spacing:.4px;margin-bottom:6px}
.login-input{display:flex;align-items:center;gap:8px;border:1.5px solid #e5e7eb;border-radius:10px;padding:0 12px;background:#fff;color:#999;transition:border-color .15s}
.login-input:focus-within{border-color:#16a34a}
.login-input input{flex:1;border:none;outline:none;padding:12px 0;font-size:14px;font-family:inherit;color:#111;background:transparent}
.login-error{background:#fef2f2;border:1px solid #fecaca;color:#dc2626;font-size:12px;border-radius:8px;padding:9px 11px;margin-bottom:12px}
.login-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;background:#16a34a;color:#fff;border:none;border-radius:10px;padding:12px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit;transition:background .15s}
.login-btn:hover{background:#15803d}
.login-btn:disabled{opacity:.6;cursor:not-allowed}
.login-btn .spin{animation:spin 1s linear infinite}
.login-back{display:block;text-align:center;margin-top:16px;font-size:12px;color:#999;text-decoration:none}
.login-back:hover{color:#16a34a}
@keyframes spin{to{transform:rotate(360deg)}}
`;
