import { Activity, AlertTriangle, ArrowRight, Bell, BusFront, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, CircleDollarSign, ClipboardList, Clock3, KeyRound, LayoutDashboard, LogOut, Mail, MapPin, MapPinned, MessageCircle, Pencil, Plus, Power, Search, Settings, ShieldCheck, Users, UserCog, WalletCards, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { changePassword, clearToken, Client, ClientInput, createClient, CreateUserInput, createUser, Driver, getCurrentUser, getToken, listClients, listDrivers, listServices, listUsers, listVehicles, Role, saveToken, ServiceRecord, ServiceStatus, setClientActive, setUserEnabled, signIn, updateClient, updateUser, User, Vehicle } from './auth';
import { FleetPage } from './FleetPages';
import { QuotesPage } from './QuotesPage';
import { ReportsPage, reportCategoryItems, ReportCategory } from './ReportsPage';
import { ServicesPage } from './ServicesPage';
import { SettlementsPage } from './SettlementsPage';
import { DriverPortal } from './DriverPortal';

type Page = 'inicio' | 'clientes' | 'cotizaciones' | 'servicios' | 'flota' | 'liquidaciones' | 'reportes' | 'configuracion' | 'usuarios';
const nav: { icon: typeof LayoutDashboard; name: string; page?: Page; enabled: boolean }[] = [
  { icon: LayoutDashboard, name: 'Inicio', page: 'inicio', enabled: true },
  { icon: Users, name: 'Clientes', page: 'clientes', enabled: true },
  { icon: ClipboardList, name: 'Cotizaciones', page: 'cotizaciones', enabled: true },
  { icon: CalendarDays, name: 'Servicios', page: 'servicios', enabled: true },
  { icon: BusFront, name: 'Flota', page: 'flota', enabled: true },
  { icon: MapPinned, name: 'Operativa', enabled: false },
  { icon: CircleDollarSign, name: 'Liquidaciones', page: 'liquidaciones', enabled: true },
  { icon: WalletCards, name: 'Reportes', page: 'reportes', enabled: true },
];

function Brand() {
  return <div className="brand-lockup">
    <img className="brand-logo" src="/tep-logo.png" alt="TEP" />
    <div className="brand-name"><strong>TURISMO EL PUENTE</strong><small>S. A.</small></div>
  </div>;
}

function Header({ user, page, reportCategory, notifications, onNavigate, onReportCategory, onLogout }: { user: User; page: Page; reportCategory: ReportCategory; notifications: OperationalNotification[]; onNavigate: (page: Page) => void; onReportCategory: (category: ReportCategory) => void; onLogout: () => void }) {
  const canManageClients = user.roles.some(role => role === 'ADMIN' || role === 'OPERADOR');
  const isAdmin = user.roles.includes('ADMIN');
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [contactAlert, setContactAlert] = useState<OperationalNotification | null>(null);
  const [reportMenuPosition, setReportMenuPosition] = useState({ top: 0, left: 0 });
  const accountRef = useRef<HTMLDivElement>(null);
  const reportMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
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
  useEffect(() => {
    if (!reportsOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !reportMenuRef.current?.contains(event.target)) setReportsOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) { if (event.key === 'Escape') setReportsOpen(false); }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [reportsOpen]);
  useEffect(() => {
    if (!notificationsOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !notificationsRef.current?.contains(event.target)) { setNotificationsOpen(false); setContactAlert(null); }
    }
    function onKeyDown(event: KeyboardEvent) { if (event.key === 'Escape') { setNotificationsOpen(false); setContactAlert(null); } }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('pointerdown', onPointerDown); document.removeEventListener('keydown', onKeyDown); };
  }, [notificationsOpen]);
  return <header className="app-header">
    <Brand />
    <nav className="primary-nav" aria-label="Navegación principal">
      {nav.filter(item => item.page !== 'reportes' && (item.page !== 'liquidaciones' || isAdmin)).map(({ icon: Icon, name, page: target, enabled }) => {
        const available = enabled && (target === 'liquidaciones' ? isAdmin : target !== 'clientes' && target !== 'cotizaciones' && target !== 'flota' && target !== 'servicios' && target !== 'reportes' || canManageClients);
        return <button
          className={target === page ? 'nav-link active' : 'nav-link'}
          key={name}
          type="button"
          disabled={!available}
          title={available ? undefined : 'Próximamente'}
          onClick={() => target && available && onNavigate(target)}
        ><Icon className="nav-icon" size={16} aria-hidden="true" /><span>{name}</span></button>;
      })}
      {canManageClients && <div className="report-nav-wrap" ref={reportMenuRef}>
        <button className={page === 'reportes' ? 'nav-link active' : reportsOpen ? 'nav-link open' : 'nav-link'} type="button" aria-haspopup="menu" aria-expanded={reportsOpen} onClick={event => { const rect = event.currentTarget.getBoundingClientRect(); setReportMenuPosition({ top: rect.bottom + 6, left: rect.left }); setReportsOpen(open => !open); }}><WalletCards className="nav-icon" size={16} aria-hidden="true" /><span>Reportes</span><ChevronDown className="report-nav-chevron" size={13} /></button>
        {reportsOpen && <div className="report-nav-menu" role="menu" style={{ top: reportMenuPosition.top, left: reportMenuPosition.left }} aria-label="Categorías de reportes">{reportCategoryItems.map(({ id, name, icon: Icon }) => <button key={id} type="button" role="menuitem" className={page === 'reportes' && reportCategory === id ? 'selected' : ''} onClick={() => { setReportsOpen(false); onReportCategory(id); }}><Icon size={15} /><span>{name}</span></button>)}</div>}
      </div>}
    </nav>
    <div className="header-right">
    <div className="header-notifications" ref={notificationsRef}>
      <button className={notificationsOpen ? 'notification-trigger open' : 'notification-trigger'} type="button" aria-label={`Notificaciones${notifications.length ? `, ${notifications.length} pendientes` : ''}`} aria-haspopup="dialog" aria-expanded={notificationsOpen} onClick={() => { setMenuOpen(false); setContactAlert(null); setNotificationsOpen(open => !open); }}>
        <Bell size={18} aria-hidden="true" />{notifications.length > 0 && <span className="notification-badge">{notifications.length > 99 ? '99+' : notifications.length}</span>}
      </button>
      {notificationsOpen && <section className="notification-popover" role="dialog" aria-label="Notificaciones operativas">
        <header><div><strong>Notificaciones</strong><small>{notifications.length ? `${notifications.length} requieren atención` : 'No hay alertas pendientes'}</small></div><button type="button" className="notification-close" aria-label="Cerrar notificaciones" onClick={() => { setNotificationsOpen(false); setContactAlert(null); }}><X size={15} /></button></header>
        {notifications.length === 0 ? <div className="notification-empty"><CheckCircle2 size={20} /><span>Todo en orden por ahora.</span></div> : <div className="notification-list">{notifications.slice(0, 10).map(alert => <button key={alert.id} type="button" className={`notification-item ${alert.kind}`} onClick={() => {
          if (alert.id.startsWith('driver-')) setContactAlert(alert);
          else { setNotificationsOpen(false); onNavigate(alert.id.startsWith('vehicle-') ? 'flota' : 'servicios'); }
        }}><span className="notification-item-icon">{alert.kind === 'critical' ? <AlertTriangle size={15} /> : <Clock3 size={15} />}</span><span><strong>{alert.title}</strong><small>{alert.detail}</small></span><ChevronRight size={14} /></button>)}</div>}
        {notifications.length > 10 && <p className="notification-more">Mostrando 10 de {notifications.length} alertas.</p>}
        {contactAlert && <div className="notification-contact"><button type="button" className="notification-contact-back" onClick={() => setContactAlert(null)}>← Todas las notificaciones</button><strong>{contactAlert.title}</strong><small>{contactAlert.detail}</small><p>Elegí cómo avisarle al conductor:</p><div>{contactAlert.driverEmail && <a href={`mailto:${contactAlert.driverEmail}?subject=${encodeURIComponent('Aviso de vencimiento de licencia')}&body=${encodeURIComponent(`Hola, te recordamos que ${contactAlert.detail.toLowerCase()}. Por favor, compartinos la documentación renovada. Gracias.`)}`}><Mail size={14} /> Email</a>}{contactAlert.driverPhone && <a href={`https://wa.me/${(() => { const digits = contactAlert.driverPhone!.replace(/\D/g, '').replace(/^0/, '').replace(/^15/, ''); return digits.startsWith('54') ? digits : `54${digits}`; })()}?text=${encodeURIComponent(`Hola, ${contactAlert.detail.toLowerCase()}. Cuando puedas, por favor compartinos la licencia renovada. Gracias.`)}`} target="_blank" rel="noreferrer"><MessageCircle size={14} /> WhatsApp</a>}</div>{!contactAlert.driverEmail && !contactAlert.driverPhone && <small>No hay email ni teléfono cargados para este conductor.</small>}</div>}
      </section>}
    </div>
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
    </div>
  </header>;
}

function dashboardDateKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function dashboardDateLabel(date: Date) { return new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date); }
function dashboardDayOffset(day: string) { const date = new Date(`${day}T00:00:00`); date.setDate(date.getDate() + 1); return dashboardDateKey(date); }
function dashboardStatus(status: ServiceStatus) {
  return ({ PENDIENTE_ASIGNACION: 'Pendiente de asignación', PROGRAMADO: 'Programado', CONFIRMADO: 'Confirmado', EN_CURSO: 'En curso', FINALIZADO: 'Finalizado', CANCELADO: 'Cancelado' } as Record<ServiceStatus, string>)[status];
}
type OperationalNotification = { id: string; title: string; detail: string; date: string; kind: 'critical' | 'warning'; driverEmail?: string | null; driverPhone?: string | null };
function buildOperationalNotifications(services: ServiceRecord[], vehicles: Vehicle[], drivers: Driver[], today: string): OperationalNotification[] {
  const todayDate = new Date(`${today}T00:00:00`);
  const remainingDays = (value: string) => Math.ceil((new Date(`${value}T00:00:00`).getTime() - todayDate.getTime()) / 86_400_000);
  const expiryDetail = (label: string, value: string) => {
    const days = remainingDays(value);
    return days < 0 ? `${label} vencida el ${value}` : days === 0 ? `${label} vence hoy` : `${label} vence en ${days} días`;
  };
  return [
    ...services.filter(service => service.status !== 'CANCELADO' && (!service.assignedVehicleId || !service.assignedDriverId)).map(service => ({
      id: `service-${service.id}`, title: `${service.number} · ${service.clientName}`,
      detail: [!service.assignedVehicleId && 'Falta asignar vehículo', !service.assignedDriverId && 'Falta asignar conductor'].filter(Boolean).join(' · '),
      date: service.startsAt.slice(11, 16), kind: 'critical' as const,
    })),
    ...vehicles.filter(vehicle => vehicle.documentationExpiresAt && remainingDays(vehicle.documentationExpiresAt) <= 30).map(vehicle => ({
      id: `vehicle-${vehicle.id}`, title: 'Vencimiento de documentación',
      detail: `${vehicle.registration} · ${expiryDetail('Documentación', vehicle.documentationExpiresAt!)}`,
      date: vehicle.documentationExpiresAt!, kind: (remainingDays(vehicle.documentationExpiresAt!) < 0 ? 'critical' : 'warning') as 'critical' | 'warning',
    })),
    ...drivers.filter(driver => driver.licenseExpiresAt && remainingDays(driver.licenseExpiresAt) <= 30).map(driver => ({
      id: `driver-${driver.id}`, title: 'Vencimiento de licencia',
      detail: `Licencia de ${driver.fullName} ${remainingDays(driver.licenseExpiresAt!) < 0 ? `venció el ${driver.licenseExpiresAt}` : remainingDays(driver.licenseExpiresAt!) === 0 ? 'vence hoy' : `vence en ${remainingDays(driver.licenseExpiresAt!)} días`}`,
      date: driver.licenseExpiresAt!, kind: (remainingDays(driver.licenseExpiresAt!) < 0 ? 'critical' : 'warning') as 'critical' | 'warning',
      driverEmail: driver.email, driverPhone: driver.phone,
    })),
  ].sort((first, second) => first.date.localeCompare(second.date));
}
function HomePage({ user, notifications, onOpenServices, onNavigate }: { user: User; notifications: OperationalNotification[]; onOpenServices: (date: string, status?: ServiceStatus) => void; onNavigate: (page: Page) => void }) {
  const token = getToken() ?? '';
  const [today] = useState(() => dashboardDateKey(new Date()));
  const [agendaDate, setAgendaDate] = useState(today);
  const [todayServices, setTodayServices] = useState<ServiceRecord[]>([]);
  const [agendaServices, setAgendaServices] = useState<ServiceRecord[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false; setLoading(true); setError('');
    Promise.all([listServices(token, today, today), agendaDate === today ? listServices(token, today, today) : listServices(token, agendaDate, agendaDate), listVehicles(token), listDrivers(token)])
      .then(([todayRows, agendaRows, vehicleRows, driverRows]) => { if (!cancelled) { setTodayServices(todayRows); setAgendaServices(agendaRows); setVehicles(vehicleRows); setDrivers(driverRows); } })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudo cargar la operación del día.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [agendaDate, today, token]);

  const summary: { label: string; status?: ServiceStatus; count: number; icon: typeof CalendarDays; tone: string }[] = [
    { label: 'Servicios de hoy', count: todayServices.length, icon: CalendarDays, tone: 'navy' },
    { label: 'Confirmados', status: 'CONFIRMADO', count: todayServices.filter(service => service.status === 'CONFIRMADO').length, icon: CheckCircle2, tone: 'blue' },
    { label: 'En curso', status: 'EN_CURSO', count: todayServices.filter(service => service.status === 'EN_CURSO').length, icon: Activity, tone: 'amber' },
    { label: 'Finalizados', status: 'FINALIZADO', count: todayServices.filter(service => service.status === 'FINALIZADO').length, icon: Check, tone: 'green' },
    { label: 'Pendientes de asignación', status: 'PENDIENTE_ASIGNACION', count: todayServices.filter(service => service.status === 'PENDIENTE_ASIGNACION').length, icon: CircleAlert, tone: 'red' },
  ];
  const upcomingAlerts = notifications;
  const todayDate = new Date(`${today}T00:00:00`);
  const orderedAgenda = [...agendaServices].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const greeting = new Date().getHours() < 12 ? 'Buenos días' : new Date().getHours() < 19 ? 'Buenas tardes' : 'Buenas noches';
  const displayDate = dashboardDateLabel(new Date(`${agendaDate}T00:00:00`));

  return <div className="dashboard-home">
    <div className="breadcrumb"><span>OPERATIVA</span><b>/</b> INICIO</div>
    <section className="dashboard-welcome">
      <div><div className="eyebrow"><i /> CENTRO DE OPERACIONES</div><h1>{greeting}, {user.fullName.split(/\s+/)[0]}.</h1><p>¿Cómo viene la operación de hoy?</p><span className="dashboard-today-date">{dashboardDateLabel(todayDate)}</span></div>
      <button type="button" className="dashboard-notification" onClick={() => document.getElementById('dashboard-alerts')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><Bell size={17} /><span>Alertas</span>{upcomingAlerts.length > 0 && <b>{upcomingAlerts.length}</b>}</button>
    </section>
    {error && <div className="inline-error" role="alert">{error}</div>}
    <section className="dashboard-section"><header className="dashboard-section-head"><div><div className="eyebrow">RESUMEN DIARIO</div><h2>Servicios de hoy</h2></div><button className="dashboard-text-link" onClick={() => onOpenServices(today)}>Ver todos los servicios <ArrowRight size={14} /></button></header>
      {loading ? <div className="dashboard-loading">Cargando servicios del día…</div> : <div className="dashboard-stat-grid">{summary.map(item => { const Icon = item.icon; return <button key={item.label} className={`dashboard-stat ${item.tone}`} onClick={() => onOpenServices(today, item.status)} type="button"><span className="dashboard-stat-icon"><Icon size={17} /></span><span className="dashboard-stat-copy"><small>{item.label}</small><strong>{item.count}</strong></span><ArrowRight size={15} className="dashboard-stat-arrow" /></button>; })}</div>}
    </section>
    <div className="dashboard-lower-grid">
      <section className="dashboard-section dashboard-agenda"><header className="dashboard-section-head"><div><div className="eyebrow">OPERACIÓN DIARIA</div><h2>Agenda de hoy</h2></div><div className="dashboard-date-nav"><button type="button" aria-label="Día anterior" onClick={() => setAgendaDate(date => { const prev = new Date(`${date}T00:00:00`); prev.setDate(prev.getDate() - 1); return dashboardDateKey(prev); })}><ChevronLeft size={16} /></button><label><CalendarDays size={14} /><span>{displayDate}</span><input aria-label="Elegir fecha de agenda" type="date" value={agendaDate} onChange={event => event.target.value && setAgendaDate(event.target.value)} /></label><button type="button" aria-label="Día siguiente" onClick={() => setAgendaDate(dashboardDayOffset)}><ChevronRight size={16} /></button></div></header>
        {loading ? <div className="dashboard-loading">Cargando agenda…</div> : orderedAgenda.length === 0 ? <div className="dashboard-empty"><CalendarDays size={22} /><strong>No hay servicios para esta fecha</strong><span>Al crear o programar un servicio, va a aparecer en esta agenda.</span></div> : <div className="dashboard-agenda-list">{orderedAgenda.slice(0, 5).map(service => <article key={service.id} className={`dashboard-agenda-item ${!service.assignedDriverId || !service.assignedVehicleId ? 'incomplete' : ''}`}><time>{service.startsAt.slice(11, 16)}</time><div className="dashboard-agenda-main"><div className="dashboard-agenda-title"><strong>{service.number}</strong><span className={`dashboard-status status-${service.status.toLowerCase()}`}>{dashboardStatus(service.status)}</span></div><p>{service.serviceType} · {service.clientName}</p><div className="dashboard-route"><MapPin size={12} />{service.origin} <span>→</span> {service.destination}</div><div className="dashboard-assignments"><span className={!service.assignedVehicleId ? 'missing' : ''}><BusFront size={12} />{service.assignedVehicleRegistration || 'Sin vehículo'}</span><span className={!service.assignedDriverId ? 'missing' : ''}><Users size={12} />{service.assignedDriverName || 'Sin conductor'}</span></div></div></article>)}</div>}
        {orderedAgenda.length > 5 && <p className="dashboard-agenda-more">Mostrando 5 de {orderedAgenda.length} servicios.</p>}
        <button type="button" className="dashboard-all-services" onClick={() => onOpenServices(agendaDate)}>Ver todos los servicios <ArrowRight size={14} /></button>
      </section>
      <section className="dashboard-section dashboard-alerts" id="dashboard-alerts"><header className="dashboard-section-head"><div><div className="eyebrow">CENTRO DE ALERTAS</div><h2>Requieren atención</h2></div><span className="dashboard-alert-count">{upcomingAlerts.length}</span></header>
        {loading ? <div className="dashboard-loading">Revisando alertas…</div> : upcomingAlerts.length === 0 ? <div className="dashboard-empty dashboard-no-alerts"><CheckCircle2 size={23} /><strong>Todo en orden</strong><span>No hay asignaciones incompletas ni vencimientos próximos detectados.</span></div> : <div className="dashboard-alert-list">{upcomingAlerts.map(alert => <button key={alert.id} type="button" className={`dashboard-alert ${alert.kind}`} onClick={() => alert.id.startsWith('service-') ? onOpenServices(today, 'PENDIENTE_ASIGNACION') : onNavigate('flota')}><span className="dashboard-alert-icon">{alert.kind === 'critical' ? <AlertTriangle size={16} /> : <Clock3 size={16} />}</span><span><strong>{alert.title}</strong><small>{alert.detail}</small></span><ArrowRight size={14} /></button>)}</div>}
      </section>
    </div>
    <section className="dashboard-section dashboard-quick"><header className="dashboard-section-head"><div><div className="eyebrow">ACCESOS RÁPIDOS</div><h2>Ir a</h2></div></header><div className="dashboard-quick-grid">{[{ page: 'servicios' as Page, icon: CalendarDays, label: 'Servicios', detail: 'Abrir agenda operativa' }, { page: 'cotizaciones' as Page, icon: ClipboardList, label: 'Cotizaciones', detail: 'Ver solicitudes y presupuestos' }, { page: 'flota' as Page, icon: BusFront, label: 'Flota', detail: 'Vehículos y conductores' }, { page: 'clientes' as Page, icon: Users, label: 'Clientes', detail: 'Buscar o administrar clientes' }].map(item => { const Icon = item.icon; return <button key={item.page} onClick={() => item.page === 'servicios' ? onOpenServices(today) : onNavigate(item.page)}><Icon size={17} /><span><strong>{item.label}</strong><small>{item.detail}</small></span><ArrowRight size={14} /></button>; })}</div></section>
  </div>;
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
          <td><div className="row-actions"><button data-tooltip="Editar" aria-label={`Editar ${client.name}`} onClick={() => openEdit(client)}><Pencil size={15} /></button><button data-tooltip={client.active ? 'Desactivar cliente' : 'Activar cliente'} aria-label={`${client.active ? 'Desactivar' : 'Activar'} ${client.name}`} onClick={() => toggleStatus(client)}><Power size={15} /></button></div></td>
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
          <td><div className="row-actions"><button data-tooltip="Editar" aria-label={`Editar ${user.fullName}`} onClick={() => openEdit(user)}><Pencil size={15} /></button><button data-tooltip={user.enabled ? 'Desactivar usuario' : 'Activar usuario'} aria-label={`${user.enabled ? 'Desactivar' : 'Activar'} ${user.fullName}`} disabled={user.id === currentUser.id} onClick={() => toggleEnabled(user)}><Power size={15} /></button></div></td>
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
  const token = getToken() ?? '';
  const [page, setPage] = useState<Page>('inicio');
  const [reportCategory, setReportCategory] = useState<ReportCategory>('resumen');
  const [serviceJump, setServiceJump] = useState<{ date: string; status?: ServiceStatus } | null>(null);
  const [notifications, setNotifications] = useState<OperationalNotification[]>([]);
  useEffect(() => {
    let cancelled = false;
    const canView = user.roles.some(role => role === 'ADMIN' || role === 'OPERADOR');
    if (!canView) { setNotifications([]); return; }
    const refreshNotifications = () => {
      const today = dashboardDateKey(new Date());
      Promise.all([listServices(token, today, today), listVehicles(token), listDrivers(token)])
        .then(([services, vehicles, drivers]) => { if (!cancelled) setNotifications(buildOperationalNotifications(services, vehicles, drivers, today)); })
        .catch(() => { if (!cancelled) setNotifications([]); });
    };
    refreshNotifications();
    const timer = window.setInterval(refreshNotifications, 60_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [token, user.roles]);
  if (user.roles.includes('CONDUCTOR') && !user.roles.includes('ADMIN') && !user.roles.includes('OPERADOR')) {
    return <DriverPortal user={user} onLogout={onLogout} />;
  }
  function navigate(nextPage: Page) { setServiceJump(null); setPage(nextPage); }
  function openServices(date: string, status?: ServiceStatus) { setServiceJump({ date, status }); setPage('servicios'); }
  function openReportCategory(category: ReportCategory) { setReportCategory(category); navigate('reportes'); }
  const content = page === 'clientes' ? <ClientsPage />
      : page === 'flota' ? <FleetPage />
        : page === 'servicios' ? <ServicesPage key={`${serviceJump?.date ?? 'default'}-${serviceJump?.status ?? 'all'}`} initialDate={serviceJump?.date} initialStatus={serviceJump?.status} />
          : page === 'cotizaciones' ? <QuotesPage onOpenServices={() => navigate('servicios')} />
          : page === 'reportes' ? <ReportsPage initialCategory={reportCategory} />
          : page === 'liquidaciones' ? <SettlementsPage />
          : page === 'configuracion' ? <SettingsPage />
      : page === 'usuarios' ? <UsersPage currentUser={user} />
        : <HomePage user={user} notifications={notifications} onOpenServices={openServices} onNavigate={navigate} />;
  return <div className="app-shell">
    <Header user={user} page={page} reportCategory={reportCategory} notifications={notifications} onNavigate={navigate} onReportCategory={openReportCategory} onLogout={onLogout} />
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
