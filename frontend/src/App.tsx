import { Activity, BusFront, CalendarDays, ClipboardList, LayoutDashboard, LockKeyhole, MapPinned, Users, WalletCards } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { clearToken, getCurrentUser, getToken, saveToken, signIn, User } from './auth';

const nav = [
  { icon: LayoutDashboard, name: 'Panel principal', active: true }, { icon: ClipboardList, name: 'Cotizaciones' },
  { icon: CalendarDays, name: 'Servicios' }, { icon: BusFront, name: 'Flota' }, { icon: Users, name: 'Clientes y equipo' },
  { icon: MapPinned, name: 'Operaciones' }, { icon: WalletCards, name: 'Reportes' },
];

function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  return <div className="shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark">P</div><div><strong>TURISMO EL PUENTE</strong><small>GESTIÓN DE TRANSPORTE</small></div></div>
      <div className="workspace-label">ESPACIO DE TRABAJO</div><nav>{nav.map(({icon: Icon, name, active}) => <a className={active ? 'nav-item active' : 'nav-item disabled-nav'} key={name} aria-disabled="true"><Icon size={18}/><span>{name}</span>{name !== 'Panel principal' && <small className="soon">Próximamente</small>}</a>)}</nav>
      <div className="sidebar-bottom"><div className="support-dot"/><div><strong>Sesión autenticada</strong><small>Acceso protegido por rol</small></div><Activity size={16} className="activity"/></div>
    </aside>
    <main className="main"><header className="topbar"><div className="crumb">Operación <span>/</span> Panel principal</div><div className="top-right"><span className="today">Turismo El Puente</span><div className="avatar">{user.fullName.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</div><div className="user"><strong>{user.fullName}</strong><small>{user.roles.join(' · ')}</small></div><button className="logout" onClick={onLogout}>Salir</button></div></header>
      <section className="content"><div className="heading"><div><div className="eyebrow">CENTRO DE OPERACIONES</div><h1>Buen día, {user.fullName.split(' ')[0]}</h1><p>Tu sesión está activa. Los módulos operativos se habilitarán en las siguientes fases.</p></div></div>
        <div className="phase-card"><div className="phase-icon"><LockKeyhole size={21}/></div><div><div className="eyebrow">FASE 1 · ACCESO Y SEGURIDAD</div><h2>Base segura lista para comenzar</h2><p>La cuenta ingresó con autenticación JWT y permisos asociados al rol <strong>{user.roles.join(', ')}</strong>. Todavía no hay datos operativos cargados.</p></div></div>
        <div className="section-title"><div><h2>Próximos módulos</h2><p>Se incorporarán progresivamente sin mostrar información de ejemplo como si fuera real.</p></div></div>
        <div className="module-grid"><article className="metric"><div className="metric-head"><span>Clientes</span><div className="metric-icon blue"><Users size={19}/></div></div><p>Gestión de cuentas, contactos e historial.</p></article><article className="metric"><div className="metric-head"><span>Flota y conductores</span><div className="metric-icon violet"><BusFront size={19}/></div></div><p>Unidades, documentación y disponibilidad.</p></article><article className="metric"><div className="metric-head"><span>Cotizaciones y servicios</span><div className="metric-icon amber"><ClipboardList size={19}/></div></div><p>Solicitudes, programación y operación.</p></article></div>
        <footer>Turismo El Puente <span>·</span> Sistema de gestión operativa <span className="version">Fase 1 · Acceso inicial</span></footer>
      </section>
    </main>
  </div>;
}

function Login({ onSignedIn }: { onSignedIn: (user: User, token: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setPending(true);
    try { const session = await signIn(email, password); saveToken(session.accessToken); onSignedIn(session.user, session.accessToken); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo iniciar sesión.'); }
    finally { setPending(false); }
  }
  return <main className="login-page"><section className="login-card"><div className="login-brand"><div className="brand-mark">P</div><div><strong>TURISMO EL PUENTE</strong><small>GESTIÓN DE TRANSPORTE</small></div></div><div className="login-copy"><div className="eyebrow">ACCESO AL SISTEMA</div><h1>Bienvenido</h1><p>Ingresá con tu cuenta de operador.</p></div><form onSubmit={submit} className="login-form"><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254}/><label htmlFor="password">Contraseña</label><input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required/><button className="primary login-button" disabled={pending}>{pending ? 'Ingresando…' : 'Iniciar sesión'}</button>{error && <p className="login-error" role="alert">{error}</p>}</form><small className="login-foot">Acceso exclusivo para personal autorizado.</small></section></main>;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    const token = getToken();
    if (!token) { setChecking(false); return; }
    getCurrentUser(token).then(setUser).catch(() => clearToken()).finally(() => setChecking(false));
  }, []);
  function logout() { clearToken(); setUser(null); }
  if (checking) return <main className="login-page"><p className="checking">Verificando sesión…</p></main>;
  return user ? <Dashboard user={user} onLogout={logout}/> : <Login onSignedIn={(nextUser) => setUser(nextUser)}/>;
}
