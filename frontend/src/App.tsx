import { Activity, BusFront, CalendarDays, Check, ChevronDown, ClipboardList, KeyRound, LayoutDashboard, LockKeyhole, LogOut, MapPinned, Pencil, Plus, Power, Search, Settings, ShieldCheck, Users, UserCog, WalletCards, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { changePassword, clearToken, Client, ClientInput, createClient, CreateUserInput, createUser, getCurrentUser, getToken, listClients, listUsers, Role, saveToken, setClientActive, setUserEnabled, signIn, updateClient, updateUser, User } from './auth';
import { FleetPage } from './FleetPages';
import { QuotesPage } from './QuotesPage';
import { ReportsPage } from './ReportsPage';
import { ServicesPage } from './ServicesPage';

type Page = 'inicio' | 'clientes' | 'cotizaciones' | 'servicios' | 'flota' | 'reportes' | 'configuracion' | 'usuarios';
const nav: { icon: typeof LayoutDashboard; name: string; page?: Page; enabled: boolean }[] = [
  { icon: LayoutDashboard, name: 'Inicio', page: 'inicio', enabled: true },
  { icon: Users, name: 'Clientes', page: 'clientes', enabled: true },
  { icon: ClipboardList, name: 'Cotizaciones', page: 'cotizaciones', enabled: true },
  { icon: CalendarDays, name: 'Servicios', page: 'servicios', enabled: true },
  { icon: BusFront, name: 'Flota', page: 'flota', enabled: true },
  { icon: MapPinned, name: 'Operativa', enabled: false },
  { icon: WalletCards, name: 'Reportes', page: 'reportes', enabled: true },
];

function Brand() {
  return <div className="brand-lockup">
    <img className="brand-logo" src="/tep-logo.png" alt="TEP" />
    <div className="brand-name"><strong>TURISMO EL PUENTE</strong><small>S. A.</small></div>
  </div>;
}

function Header({ user, page, onNavigate, onLogout }: { user: User; page: Page; onNavigate: (page: Page) => void; onLogout: () => void }) {
  const canManageClients = user.roles.some(role => role === 'ADMIN' || role === 'OPERADOR');
  const isAdmin = user.roles.includes('ADMIN');
  const [menuOpen, setMenuOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !accountRef.current?.contains(event.target)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) { if (event.key === 'Escape') setMenuOpen(false); }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);
  return <header className="app-header">
    <Brand />
    <nav className="primary-nav" aria-label="Navegación principal">
      {nav.map(({ icon: Icon, name, page: target, enabled }) => {
        const available = enabled && (target !== 'clientes' && target !== 'cotizaciones' && target !== 'flota' && target !== 'servicios' && target !== 'reportes' || canManageClients);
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
    <div className="account-actions" ref={accountRef}>
      <button className={menuOpen ? 'account-trigger open' : 'account-trigger'} type="button" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>
        <span className="avatar">{user.fullName.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span>
        <span className="user"><strong>{user.fullName}</strong><small>{user.roles.join(' · ')}</small></span>
        <ChevronDown className="account-chevron" size={15} />
      </button>
      {menuOpen && <div className="account-menu" role="menu">
        <div className="account-menu-heading"><strong>{user.fullName}</strong><small>{user.email}</small></div>
        <button role="menuitem" onClick={() => { setMenuOpen(false); onNavigate('configuracion'); }}><Settings size={16} /><span>Configuración</span></button>
        {isAdmin && <button role="menuitem" onClick={() => { setMenuOpen(false); onNavigate('usuarios'); }}><UserCog size={16} /><span>Usuarios y permisos</span><ShieldCheck className="admin-mark" size={14} /></button>}
        <div className="account-menu-divider" />
        <button className="account-menu-logout" role="menuitem" onClick={() => { setMenuOpen(false); onLogout(); }}><LogOut size={16} /><span>Cerrar sesión</span></button>
      </div>}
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
        <div className="eyebrow">GESTIÓN OPERATIVA</div>
        <h2>Clientes, flota y servicios conectados</h2>
        <p>Administrá clientes, mantené vehículos y conductores, y organizá los servicios en calendario mensual, semanal o diario.</p>
      </div>
      <div className="phase-number"><span>02</span><small>GESTIÓN</small></div>
    </section>
    <section className="section-heading">
      <div><div className="eyebrow">SIGUIENTES MÓDULOS</div><h2>La operación, conectada</h2></div>
      <p>Seguimos incorporando herramientas con información real de la empresa.</p>
    </section>
    <div className="module-grid">
      <article className="module-card"><div className="module-icon"><ClipboardList size={20} /></div><span className="module-index">04</span><h3>Cotizaciones</h3><p>Solicitudes, seguimiento y conversión a servicio.</p><span className="module-state">Disponible</span></article>
      <article className="module-card"><div className="module-icon"><BusFront size={20} /></div><span className="module-index">05</span><h3>Asignación operativa</h3><p>Vehículos y conductores con control de disponibilidad antes de iniciar.</p><span className="module-state">Disponible</span></article>
      <article className="module-card"><div className="module-icon"><MapPinned size={20} /></div><span className="module-index">06</span><h3>Novedades e informes</h3><p>Seguimiento de servicios e indicadores de operación.</p><span className="module-state">Planificado</span></article>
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

function SettingsPage() {
  const token = getToken() ?? '';
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSuccess('');
    if (newPassword !== confirmation) { setError('Las contraseñas nuevas no coinciden.'); return; }
    setSaving(true);
    try {
      const result = await changePassword(token, currentPassword, newPassword);
      setSuccess(result.message); setCurrentPassword(''); setNewPassword(''); setConfirmation('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo cambiar la contraseña.');
    } finally { setSaving(false); }
  }
  return <>
    <div className="breadcrumb"><span>CUENTA</span><b>/</b> CONFIGURACIÓN</div>
    <section className="settings-heading"><div><div className="eyebrow"><i /> SEGURIDAD DE LA CUENTA</div><h1>Configuración</h1><p>Actualizá tu contraseña de acceso.</p></div></section>
    <section className="settings-card">
      <div className="settings-card-title"><div className="settings-icon"><KeyRound size={19} /></div><div><h2>Cambiar contraseña</h2><p>Ingresá tu contraseña actual y elegí una nueva de al menos 12 caracteres.</p></div></div>
      <form className="settings-form" onSubmit={submit}>
        <label className="form-field">Contraseña actual<input type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required /></label>
        <label className="form-field">Nueva contraseña<input type="password" autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} minLength={12} maxLength={100} required /></label>
        <label className="form-field">Repetir nueva contraseña<input type="password" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} minLength={12} maxLength={100} required /></label>
        {error && <p className="login-error" role="alert">{error}</p>}
        {success && <p className="success-message" role="status">{success}</p>}
        <div className="form-actions"><button className="primary save-button" disabled={saving}>{saving ? 'Guardando…' : 'Guardar contraseña'}</button></div>
      </form>
    </section>
  </>;
}

const roles: { value: Role; label: string; description: string }[] = [
  { value: 'ADMIN', label: 'Administrador', description: 'Administra usuarios, permisos y configuración.' },
  { value: 'OPERADOR', label: 'Operador', description: 'Accede a clientes y a la gestión operativa.' },
  { value: 'CONDUCTOR', label: 'Conductor', description: 'Rol para funciones de conducción.' },
];
const roleLabel = (role: Role) => roles.find(item => item.value === role)?.label ?? role;
const emptyUser: CreateUserInput = { email: '', password: '', fullName: '', roles: ['OPERADOR'] };

function UsersPage({ currentUser }: { currentUser: User }) {
  const token = getToken() ?? '';
  const [users, setUsers] = useState<User[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [draft, setDraft] = useState<CreateUserInput>(emptyUser);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listUsers(token).then(result => { if (!cancelled) { setUsers(result); setError(''); } })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudieron cargar los usuarios.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [refresh, token]);

  if (!currentUser.roles.includes('ADMIN')) return <div className="permission-denied">No tenés permiso para administrar usuarios.</div>;
  function openCreate() { setEditing(null); setDraft({ ...emptyUser, roles: ['OPERADOR'] }); setError(''); setModal(true); }
  function openEdit(user: User) { setEditing(user); setDraft({ email: user.email, password: '', fullName: user.fullName, roles: [...user.roles] }); setError(''); setModal(true); }
  function toggleRole(role: Role) {
    const selected = draft.roles.includes(role);
    if (selected && draft.roles.length === 1) return;
    setDraft({ ...draft, roles: selected ? draft.roles.filter(value => value !== role) : [...draft.roles, role] });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      if (editing) await updateUser(token, editing.id, { fullName: draft.fullName, roles: draft.roles });
      else await createUser(token, draft);
      setModal(false); setEditing(null); setRefresh(value => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo guardar el usuario.');
    } finally { setSaving(false); }
  }
  async function toggleEnabled(user: User) {
    try { await setUserEnabled(token, user.id, !user.enabled); setRefresh(value => value + 1); setError(''); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo cambiar el estado.'); }
  }
  return <>
    <div className="breadcrumb"><span>CUENTA</span><b>/</b> USUARIOS Y PERMISOS</div>
    <section className="clients-heading"><div><div className="eyebrow"><i /> ADMINISTRACIÓN</div><h1>Usuarios y permisos</h1><p>Creá cuentas y definí qué puede hacer cada persona.</p></div><button className="primary new-client" onClick={openCreate}><Plus size={16} /> Nuevo usuario</button></section>
    {error && !modal && <div className="inline-error admin-page-error" role="alert">{error}</div>}
    <section className="clients-panel">
      {loading ? <div className="table-empty">Cargando usuarios…</div> : <div className="table-scroll"><table className="clients-table users-table">
        <thead><tr><th>USUARIO</th><th>EMAIL</th><th>ROLES</th><th>ESTADO</th><th aria-label="Acciones" /></tr></thead>
        <tbody>{users.map(user => <tr key={user.id} className={user.enabled ? '' : 'inactive-row'}>
          <td><strong>{user.fullName}</strong>{user.id === currentUser.id && <small>Tu cuenta</small>}</td>
          <td>{user.email}</td>
          <td><div className="role-chips">{user.roles.map(role => <span key={role}>{roleLabel(role)}</span>)}</div></td>
          <td><span className={user.enabled ? 'client-status active-status' : 'client-status inactive-status'}><i />{user.enabled ? 'Activo' : 'Inactivo'}</span></td>
          <td><div className="row-actions"><button title="Editar usuario y permisos" aria-label={`Editar ${user.fullName}`} onClick={() => openEdit(user)}><Pencil size={15} /></button><button title={user.enabled ? 'Desactivar usuario' : 'Activar usuario'} aria-label={`${user.enabled ? 'Desactivar' : 'Activar'} ${user.fullName}`} disabled={user.id === currentUser.id} onClick={() => toggleEnabled(user)}><Power size={15} /></button></div></td>
        </tr>)}</tbody>
      </table></div>}
    </section>
    <footer className="app-footer"><span>Turismo El Puente S. A.</span><span>Administración de usuarios y roles</span></footer>
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving) setModal(false); }}>
      <section className="client-modal user-modal" role="dialog" aria-modal="true" aria-labelledby="user-form-title">
        <header className="modal-header"><div><div className="eyebrow">ACCESO AL SISTEMA</div><h2 id="user-form-title">{editing ? 'Editar usuario' : 'Nuevo usuario'}</h2></div><button className="modal-close" type="button" onClick={() => !saving && setModal(false)} aria-label="Cerrar"><X size={18} /></button></header>
        <form onSubmit={save} className="client-form">
          <label className="form-field full-field">Nombre completo<input autoFocus value={draft.fullName} onChange={event => setDraft({ ...draft, fullName: event.target.value })} required maxLength={160} /></label>
          <label className="form-field full-field">Email<input type="email" value={draft.email} onChange={event => setDraft({ ...draft, email: event.target.value })} required maxLength={254} disabled={Boolean(editing)} /></label>
          {!editing && <label className="form-field full-field">Contraseña inicial<input type="password" autoComplete="new-password" value={draft.password} onChange={event => setDraft({ ...draft, password: event.target.value })} required minLength={12} maxLength={100} /><small className="field-hint">Mínimo 12 caracteres. La persona podrá cambiarla desde Configuración.</small></label>}
          <fieldset className="role-selector full-field"><legend>Roles y permisos</legend>{roles.map(role => <label className="role-option" key={role.value}><input type="checkbox" checked={draft.roles.includes(role.value)} disabled={Boolean(editing && editing.id === currentUser.id && role.value === 'ADMIN')} onChange={() => toggleRole(role.value)} /><span><strong>{role.label}</strong><small>{role.description}</small></span></label>)}</fieldset>
          {error && <p className="login-error full-field" role="alert">{error}</p>}
          <div className="form-actions full-field"><button type="button" className="cancel-button" onClick={() => !saving && setModal(false)}>Cancelar</button><button className="primary save-button" disabled={saving || draft.roles.length === 0}>{saving ? 'Guardando…' : <><Check size={15} /> Guardar usuario</>}</button></div>
        </form>
      </section>
    </div>}
  </>;
}

function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [page, setPage] = useState<Page>('inicio');
  const content = page === 'clientes' ? <ClientsPage />
      : page === 'flota' ? <FleetPage />
        : page === 'servicios' ? <ServicesPage />
          : page === 'cotizaciones' ? <QuotesPage onOpenServices={() => setPage('servicios')} />
          : page === 'reportes' ? <ReportsPage />
          : page === 'configuracion' ? <SettingsPage />
      : page === 'usuarios' ? <UsersPage currentUser={user} />
        : <HomePage user={user} />;
  return <div className="app-shell">
    <Header user={user} page={page} onNavigate={setPage} onLogout={onLogout} />
    <main className="content">{content}</main>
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
