import { Activity, BusFront, CalendarDays, Check, ClipboardList, LayoutDashboard, LockKeyhole, MapPinned, Pencil, Plus, Power, Search, Users, WalletCards, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { clearToken, Client, ClientInput, createClient, getCurrentUser, getToken, listClients, saveToken, setClientActive, signIn, updateClient, User } from './auth';

type Page = 'inicio' | 'clientes';
const nav: { icon: typeof LayoutDashboard; name: string; page?: Page; enabled: boolean }[] = [
  { icon: LayoutDashboard, name: 'Inicio', page: 'inicio', enabled: true },
  { icon: Users, name: 'Clientes', page: 'clientes', enabled: true },
  { icon: ClipboardList, name: 'Cotizaciones', enabled: false },
  { icon: CalendarDays, name: 'Servicios', enabled: false },
  { icon: BusFront, name: 'Flota', enabled: false },
  { icon: MapPinned, name: 'Operativa', enabled: false },
  { icon: WalletCards, name: 'Reportes', enabled: false },
];

function Brand() {
  return <div className="brand-lockup">
    <img className="brand-logo" src="/tep-logo.png" alt="TEP" />
    <div className="brand-name"><strong>TURISMO EL PUENTE</strong><small>S. A.</small></div>
  </div>;
}

function Header({ user, page, onNavigate, onLogout }: { user: User; page: Page; onNavigate: (page: Page) => void; onLogout: () => void }) {
  const canManageClients = user.roles.some(role => role === 'ADMIN' || role === 'OPERADOR');
  return <header className="app-header">
    <Brand />
    <nav className="primary-nav" aria-label="Navegación principal">
      {nav.map(({ icon: Icon, name, page: target, enabled }) => {
        const available = enabled && (target !== 'clientes' || canManageClients);
        return <button
          className={target === page ? 'nav-link active' : 'nav-link'}
          key={name}
          type="button"
          disabled={!available}
          title={available ? undefined : 'Próximamente'}
          onClick={() => target && available && onNavigate(target)}
        ><Icon className="nav-icon" size={16} aria-hidden="true" /><span>{name}</span></button>;
      })}
    </nav>
    <div className="account-actions">
      <div className="avatar">{user.fullName.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</div>
      <div className="user"><strong>{user.fullName}</strong><small>{user.roles.join(' · ')}</small></div>
      <button className="logout" onClick={onLogout}>Salir</button>
    </div>
  </header>;
}

function HomePage({ user }: { user: User }) {
  return <>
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
        <div className="eyebrow">FASE 2 · CLIENTES</div>
        <h2>La operación empieza por conocer a cada cliente</h2>
        <p>El módulo de clientes ya está disponible. Podés registrar contactos, buscar cuentas y mantener la información activa desde el menú superior.</p>
      </div>
      <div className="phase-number"><span>02</span><small>GESTIÓN</small></div>
    </section>
    <section className="section-heading">
      <div><div className="eyebrow">SIGUIENTES MÓDULOS</div><h2>La operación, conectada</h2></div>
      <p>Seguimos incorporando herramientas con información real de la empresa.</p>
    </section>
    <div className="module-grid">
      <article className="module-card"><div className="module-icon"><BusFront size={20} /></div><span className="module-index">02</span><h3>Flota y conductores</h3><p>Unidades, documentación y disponibilidad.</p><span className="module-state">Siguiente</span></article>
      <article className="module-card"><div className="module-icon"><ClipboardList size={20} /></div><span className="module-index">03</span><h3>Cotizaciones y servicios</h3><p>Solicitudes, programación y operación.</p><span className="module-state">Planificado</span></article>
      <article className="module-card"><div className="module-icon"><MapPinned size={20} /></div><span className="module-index">04</span><h3>Calendario operativo</h3><p>Asignaciones con validación de disponibilidad.</p><span className="module-state">Planificado</span></article>
    </div>
  </>;
}

const emptyClient: ClientInput = { type: 'PERSONA', name: '', contactName: '', email: '', phone: '', taxId: '', notes: '' };

function ClientsPage() {
  const token = getToken() ?? '';
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState<ClientInput>(emptyClient);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listClients(token, search).then(result => {
      if (!cancelled) { setClients(result); setError(''); }
    }).catch(failure => {
      if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudieron cargar los clientes.');
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [search, refresh, token]);

  function openNew() { setEditing(null); setForm({ ...emptyClient }); setError(''); setModal(true); }
  function openEdit(client: Client) {
    setEditing(client);
    setForm({ type: client.type, name: client.name, contactName: client.contactName ?? '', email: client.email ?? '', phone: client.phone ?? '', taxId: client.taxId ?? '', notes: client.notes ?? '' });
    setError('');
    setModal(true);
  }
  function closeModal() { if (!saving) setModal(false); }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      if (editing) await updateClient(token, editing.id, form);
      else await createClient(token, form);
      setModal(false); setEditing(null); setForm({ ...emptyClient }); setSearch(''); setRefresh(value => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo guardar el cliente.');
    } finally { setSaving(false); }
  }
  async function toggleStatus(client: Client) {
    try {
      await setClientActive(token, client.id, !client.active);
      setRefresh(value => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo cambiar el estado.');
    }
  }

  return <>
    <div className="breadcrumb"><span>OPERATIVA</span><b>/</b> CLIENTES</div>
    <section className="clients-heading">
      <div><div className="eyebrow"><i /> ETAPA 2 · DATOS MAESTROS</div><h1>Clientes</h1><p>Administrá las cuentas y los contactos de la empresa.</p></div>
      <button className="primary new-client" onClick={openNew}><Plus size={16} /> Nuevo cliente</button>
    </section>
    <section className="clients-panel">
      <div className="clients-toolbar">
        <label className="search-box"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar por nombre, contacto, email o CUIT/CUIL" aria-label="Buscar clientes" /></label>
        <span className="record-count">{clients.length} {clients.length === 1 ? 'cliente' : 'clientes'}</span>
      </div>
      {error && !modal && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="table-empty">Cargando clientes…</div> : clients.length === 0 ? <div className="table-empty"><Users size={25} /><strong>{search ? 'No hay resultados' : 'Todavía no hay clientes'}</strong><span>{search ? 'Probá con otro término.' : 'Agregá el primer cliente para comenzar a organizar la operación.'}</span>{!search && <button className="text-action" onClick={openNew}>Crear primer cliente <span>→</span></button>}</div> : <div className="table-scroll"><table className="clients-table">
        <thead><tr><th>CLIENTE</th><th>TIPO</th><th>CONTACTO</th><th>EMAIL</th><th>TELÉFONO</th><th>CUIT / CUIL</th><th>ESTADO</th><th aria-label="Acciones" /></tr></thead>
        <tbody>{clients.map(client => <tr key={client.id} className={client.active ? '' : 'inactive-row'}>
          <td><strong>{client.name}</strong>{client.notes && <small>{client.notes}</small>}</td>
          <td>{client.type === 'EMPRESA' ? 'Empresa' : client.type === 'PERSONA' ? 'Persona' : 'Sin clasificar'}</td>
          <td>{client.contactName || '—'}</td><td>{client.email || '—'}</td><td>{client.phone || '—'}</td><td>{client.taxId || '—'}</td>
          <td><span className={client.active ? 'client-status active-status' : 'client-status inactive-status'}><i />{client.active ? 'Activo' : 'Inactivo'}</span></td>
          <td><div className="row-actions"><button title="Editar cliente" aria-label={`Editar ${client.name}`} onClick={() => openEdit(client)}><Pencil size={15} /></button><button title={client.active ? 'Desactivar cliente' : 'Activar cliente'} aria-label={`${client.active ? 'Desactivar' : 'Activar'} ${client.name}`} onClick={() => toggleStatus(client)}><Power size={15} /></button></div></td>
        </tr>)}</tbody>
      </table></div>}
    </section>
    <footer className="app-footer"><span>Turismo El Puente S. A.</span><span>Clientes <b>·</b> Etapa 2</span></footer>
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeModal(); }}>
      <section className="client-modal" role="dialog" aria-modal="true" aria-labelledby="client-form-title">
        <header className="modal-header"><div><div className="eyebrow">DATOS DEL CLIENTE</div><h2 id="client-form-title">{editing ? 'Editar cliente' : 'Nuevo cliente'}</h2></div><button className="modal-close" type="button" onClick={closeModal} aria-label="Cerrar"><X size={18} /></button></header>
        <form onSubmit={save} className="client-form">
          <label className="form-field">Tipo de cliente<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as ClientInput['type'], contactName: e.target.value === 'PERSONA' ? '' : form.contactName })}><option value="PERSONA">Persona</option><option value="EMPRESA">Empresa</option>{editing?.type === 'SIN_CLASIFICAR' && <option value="SIN_CLASIFICAR">Sin clasificar</option>}</select></label>
          <label className="form-field">{form.type === 'EMPRESA' ? 'CUIT (opcional)' : 'CUIL o CUIT (opcional)'}<input value={form.taxId} onChange={e => setForm({ ...form, taxId: e.target.value })} maxLength={20} /></label>
          <label className="form-field full-field">{form.type === 'EMPRESA' ? 'Razón social' : 'Nombre y apellido'}<input autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={160} /></label>
          {form.type === 'EMPRESA' && <label className="form-field full-field">Persona de contacto (opcional)<input value={form.contactName} onChange={e => setForm({ ...form, contactName: e.target.value })} maxLength={160} /></label>}
          <label className="form-field">Email<input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} maxLength={254} /></label>
          <label className="form-field">Teléfono<input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} maxLength={40} /></label>
          <label className="form-field full-field">Notas<textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={1500} rows={3} /></label>
          {error && <p className="login-error full-field" role="alert">{error}</p>}
          <div className="form-actions full-field"><button type="button" className="cancel-button" onClick={closeModal}>Cancelar</button><button className="primary save-button" disabled={saving}>{saving ? 'Guardando…' : <><Check size={15} /> Guardar cliente</>}</button></div>
        </form>
      </section>
    </div>}
  </>;
}

function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [page, setPage] = useState<Page>('inicio');
  return <div className="app-shell">
    <Header user={user} page={page} onNavigate={setPage} onLogout={onLogout} />
    <main className="content">{page === 'clientes' ? <ClientsPage /> : <HomePage user={user} />}</main>
  </div>;
}

function Login({ onSignedIn }: { onSignedIn: (user: User) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setPending(true);
    try {
      const session = await signIn(email, password);
      saveToken(session.accessToken);
      onSignedIn(session.user);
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
  return user ? <Dashboard user={user} onLogout={logout} /> : <Login onSignedIn={setUser} />;
}
