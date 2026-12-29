import { Activity, BusFront, CalendarDays, ClipboardList, LayoutDashboard, LockKeyhole, MapPinned, Users, WalletCards } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { clearToken, getCurrentUser, getToken, saveToken, signIn, User } from './auth';

const nav = [
  { icon: LayoutDashboard, name: 'Inicio', active: true },
  { icon: ClipboardList, name: 'Cotizaciones' },
  { icon: CalendarDays, name: 'Servicios' },
  { icon: BusFront, name: 'Flota' },
  { icon: Users, name: 'Clientes y equipo' },
  { icon: MapPinned, name: 'Operativa' },
  { icon: WalletCards, name: 'Reportes' },
];

function Brand() {
  return <div className="brand-lockup">
    <img className="brand-logo" src="/tep-logo.png" alt="TEP" />
    <div className="brand-name"><strong>TURISMO EL PUENTE</strong><small>S. A.</small></div>
  </div>;
}

function Header({ user, onLogout }: { user: User; onLogout: () => void }) {
  return <header className="app-header">
    <Brand />
    <nav className="primary-nav" aria-label="Navegación principal">
      {nav.map(({ icon: Icon, name, active }) => <button
        className={active ? 'nav-link active' : 'nav-link'}
        key={name}
        type="button"
        disabled={!active}
        title={active ? undefined : 'Próximamente'}
      ><Icon className="nav-icon" size={16} aria-hidden="true" /><span>{name}</span></button>)}
    </nav>
    <div className="account-actions">
      <div className="avatar">{user.fullName.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</div>
      <div className="user"><strong>{user.fullName}</strong><small>{user.roles.join(' · ')}</small></div>
      <button className="logout" onClick={onLogout}>Salir</button>
    </div>
  </header>;
}

function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  return <div className="app-shell">
    <Header user={user} onLogout={onLogout} />
    <main className="content">
      <div className="breadcrumb"><span>OPERATIVA</span><b>/</b> INICIO</div>
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><i /> CENTRO DE OPERACIONES</div>
          <h1>Buen día, {user.fullName.split(' ')[0]}</h1>
          <p>Coordiná el trabajo diario de Turismo El Puente desde un solo lugar.</p>
        </div>
        <div className="session-pill"><Activity size={16} /><span>Sesión activa</span></div>
      </section>

      <section className="phase-card">
        <div className="phase-mark"><LockKeyhole size={23} /></div>
        <div className="phase-copy">
          <div className="eyebrow">FASE 1 · ACCESO Y SEGURIDAD</div>
          <h2>Base segura lista para comenzar</h2>
          <p>Ingresaste con autenticación protegida y el rol <strong>{user.roles.join(', ')}</strong>. Los módulos operativos se habilitarán en las siguientes fases.</p>
        </div>
        <div className="phase-number"><span>01</span><small>GESTIÓN</small></div>
      </section>

      <section className="section-heading">
        <div><div className="eyebrow">PRÓXIMOS MÓDULOS</div><h2>La operación, conectada</h2></div>
        <p>Vamos a habilitarlos por etapas, con información real de la empresa.</p>
      </section>
      <div className="module-grid">
        <article className="module-card"><div className="module-icon"><Users size={20} /></div><span className="module-index">01</span><h3>Clientes y equipo</h3><p>Contactos, cuentas y permisos de acceso.</p><span className="module-state">Próximamente</span></article>
        <article className="module-card"><div className="module-icon"><BusFront size={20} /></div><span className="module-index">02</span><h3>Flota y conductores</h3><p>Unidades, documentación y disponibilidad.</p><span className="module-state">Próximamente</span></article>
        <article className="module-card"><div className="module-icon"><ClipboardList size={20} /></div><span className="module-index">03</span><h3>Cotizaciones y servicios</h3><p>Solicitudes, programación y operación.</p><span className="module-state">Próximamente</span></article>
      </div>
      <footer className="app-footer"><span>Turismo El Puente S. A.</span><span>Sistema de gestión operativa <b>·</b> Fase 1</span></footer>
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
    try {
      const session = await signIn(email, password);
      saveToken(session.accessToken);
      onSignedIn(session.user, session.accessToken);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo iniciar sesión.');
    } finally {
      setPending(false);
    }
  }
  return <main className="login-page">
    <header className="login-header"><Brand /><span className="login-header-label">GESTIÓN INTERNA</span></header>
    <section className="login-card">
      <div className="login-copy"><div className="eyebrow"><i /> ACCESO AL SISTEMA</div><h1>Bienvenido</h1><p>Ingresá con tu cuenta de operador.</p></div>
      <form onSubmit={submit} className="login-form">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254} />
        <label htmlFor="password">Contraseña</label>
        <input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
        <button className="primary login-button" disabled={pending}>{pending ? 'Ingresando…' : 'Iniciar sesión'}</button>
        {error && <p className="login-error" role="alert">{error}</p>}
      </form>
      <small className="login-foot">Acceso exclusivo para personal autorizado.</small>
    </section>
    <div className="login-caption">TURISMO EL PUENTE <span>·</span> BUENOS AIRES, ARGENTINA</div>
  </main>;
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
  if (checking) return <main className="login-page"><Brand /><p className="checking">Verificando sesión…</p></main>;
  return user ? <Dashboard user={user} onLogout={logout} /> : <Login onSignedIn={nextUser => setUser(nextUser)} />;
}
