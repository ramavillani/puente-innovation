import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Bell, BusFront, CalendarDays, Check, ChevronDown, ChevronRight, Clock3, KeyRound, LayoutDashboard, List, LogOut, Mail, MapPin, MessageCircle, Navigation, Users, X } from 'lucide-react';
import { changePassword, DriverPortalService, listMyDriverServices, ServiceStatus, User } from './auth';

type PortalPage = 'inicio' | 'servicios';
const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const moveDay = (offset: number) => { const date = new Date(); date.setDate(date.getDate() + offset); return dayKey(date); };
const dateLabel = (value: string) => new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
const timeLabel = (value: string) => value.slice(11, 16);
const serviceStatus: Record<ServiceStatus, string> = { PENDIENTE_ASIGNACION: 'Pendiente', PROGRAMADO: 'Programado', CONFIRMADO: 'Confirmado', EN_CURSO: 'En curso', FINALIZADO: 'Finalizado', CANCELADO: 'Cancelado' };
const greeting = () => new Date().getHours() < 12 ? 'Buen día' : new Date().getHours() < 19 ? 'Buenas tardes' : 'Buenas noches';
function whatsappUrl(phone: string) {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.startsWith('15')) digits = digits.slice(2);
  if (!digits.startsWith('54')) digits = `54${digits}`;
  return `https://wa.me/${digits}`;
}

export function DriverPortal({ user, onLogout }: { user: User; onLogout: () => void }) {
  const token = sessionStorage.getItem('puente.accessToken') ?? '';
  const [page, setPage] = useState<PortalPage>('inicio');
  const [services, setServices] = useState<DriverPortalService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const today = dayKey(new Date());
  const from = moveDay(-30);
  const to = moveDay(90);

  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    listMyDriverServices(token, from, to).then(rows => { if (active) setServices(rows); })
      .catch(failure => { if (active) setError(failure instanceof Error ? failure.message : 'No se pudieron cargar tus servicios.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [from, to, token]);

  const upcoming = useMemo(() => services.filter(service => service.startsAt.slice(0, 10) >= today && service.status !== 'CANCELADO' && service.status !== 'FINALIZADO'), [services, today]);
  const history = useMemo(() => services.filter(service => service.startsAt.slice(0, 10) < today || service.status === 'FINALIZADO' || service.status === 'CANCELADO'), [services, today]);
  const nextService = upcoming[0];
  const notices = services.filter(service => {
    const starts = new Date(service.startsAt).getTime();
    const now = Date.now();
    const recentlyUpdated = now - new Date(service.updatedAt).getTime() < 24 * 60 * 60 * 1000;
    return (service.status === 'CANCELADO' && recentlyUpdated) || (starts > now && starts - now < 24 * 60 * 60 * 1000) || (recentlyUpdated && starts > now);
  }).slice(0, 5);
  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPasswordMessage('');
    if (newPassword !== confirmPassword) { setPasswordMessage('Las contraseñas nuevas no coinciden.'); return; }
    setPasswordSaving(true);
    try {
      const result = await changePassword(token, currentPassword, newPassword);
      setPasswordMessage(result.message); setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (failure) { setPasswordMessage(failure instanceof Error ? failure.message : 'No se pudo cambiar la contraseña.'); }
    finally { setPasswordSaving(false); }
  }

  return <div className="driver-portal">
    <header className="driver-portal-header">
      <a className="driver-portal-brand" href="#inicio" onClick={event => { event.preventDefault(); setPage('inicio'); }}><img src="/tep-logo.png" alt="TEP" /><span><strong>TURISMO EL PUENTE</strong><small>PORTAL DEL CONDUCTOR</small></span></a>
      <nav aria-label="Navegación del conductor">
        <button className={page === 'inicio' ? 'active' : ''} onClick={() => setPage('inicio')}><LayoutDashboard size={16} /> Inicio</button>
        <button className={page === 'servicios' ? 'active' : ''} onClick={() => setPage('servicios')}><List size={16} /> Mis servicios</button>
      </nav>
      <div className="driver-portal-account"><span className="driver-portal-avatar">{user.fullName.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span><span><strong>{user.fullName}</strong><small>Conductor</small></span><button type="button" className="driver-account-trigger" aria-label="Opciones de cuenta" aria-expanded={accountOpen} onClick={() => setAccountOpen(open => !open)}><ChevronDown size={16} /></button>{accountOpen && <div className="driver-account-menu"><button type="button" onClick={() => { setAccountOpen(false); setPasswordOpen(true); setPasswordMessage(''); }}><KeyRound size={15} /> Cambiar contraseña</button><button type="button" onClick={onLogout}><LogOut size={15} /> Cerrar sesión</button></div>}</div>
    </header>
    <main className="driver-portal-main">
      {error && <div className="inline-error" role="alert">{error}</div>}
      {page === 'inicio' ? <>
        <section className="driver-welcome"><div><div className="eyebrow"><i /> TU JORNADA</div><h1>{greeting()}, {user.fullName.split(/\s+/)[0]}.</h1><p>{dateLabel(`${today}T00:00`)}</p></div><button type="button" onClick={() => setPage('servicios')}><CalendarDays size={16} /> Ver agenda completa</button></section>
        {notices.length > 0 && <section className="driver-alerts"><div className="driver-section-title"><span className="driver-alert-icon"><Bell size={17} /></span><div><strong>Avisos importantes</strong><small>Información de tus servicios</small></div></div><div className="driver-alert-list">{notices.map(service => <article key={service.id}><strong>{service.status === 'CANCELADO' ? 'Servicio cancelado' : new Date(service.startsAt).getTime() - Date.now() < 24 * 60 * 60 * 1000 ? 'Próxima salida' : 'Servicio actualizado'}</strong><span>{service.number} · {dateLabel(service.startsAt)} · {timeLabel(service.startsAt)}</span></article>)}</div></section>}
        <section className="driver-next-section"><div className="driver-section-title"><div><div className="eyebrow">PRÓXIMO SERVICIO</div><h2>{nextService ? dateLabel(nextService.startsAt) : 'No tenés viajes próximos'}</h2></div><span className="driver-service-count">{upcoming.length} próximos</span></div>
          {loading ? <div className="driver-portal-empty">Cargando tus servicios…</div> : nextService ? <DriverServiceCard service={nextService} featured /> : <div className="driver-portal-empty"><CalendarDays size={24} /><strong>No hay servicios asignados próximos</strong><span>Cuando te asignen un viaje, va a aparecer acá.</span></div>}
        </section>
        {!loading && upcoming.length > 1 && <section className="driver-upcoming"><div className="driver-section-title"><div><div className="eyebrow">DESPUÉS</div><h2>Otros servicios próximos</h2></div></div><div className="driver-service-list">{upcoming.slice(1, 4).map(service => <DriverServiceCard key={service.id} service={service} />)}</div></section>}
      </> : <section className="driver-services-page"><div className="driver-section-title"><div><div className="eyebrow">AGENDA PERSONAL</div><h1>Mis servicios</h1><p>Solo aparecen los viajes asignados a tu usuario.</p></div></div>
        <div className="driver-service-tabs"><span><CalendarDays size={15} /> Próximos ({upcoming.length})</span><span className="history-count">Anteriores ({history.length})</span></div>
        {loading ? <div className="driver-portal-empty">Cargando tus servicios…</div> : upcoming.length ? <div className="driver-service-list">{upcoming.map(service => <DriverServiceCard key={service.id} service={service} />)}</div> : <div className="driver-portal-empty"><CalendarDays size={24} /><strong>No hay servicios próximos</strong><span>Los viajes que te asignen aparecerán en esta lista.</span></div>}
        {history.length > 0 && <><div className="driver-section-title driver-history-heading"><div><div className="eyebrow">HISTORIAL RECIENTE</div><h2>Servicios anteriores</h2></div></div><div className="driver-service-list">{history.slice(0, 20).map(service => <DriverServiceCard key={service.id} service={service} />)}</div></>}
      </section>}
    </main>
    {passwordOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !passwordSaving) setPasswordOpen(false); }}><section className="client-modal driver-password-modal" role="dialog" aria-modal="true" aria-labelledby="driver-password-title"><header className="modal-header"><div><div className="eyebrow">SEGURIDAD DE LA CUENTA</div><h2 id="driver-password-title">Cambiar contraseña</h2></div><button className="modal-close" type="button" onClick={() => !passwordSaving && setPasswordOpen(false)} aria-label="Cerrar"><X size={18} /></button></header><form className="client-form" onSubmit={savePassword}><label className="form-field full-field">Contraseña actual<input type="password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required autoComplete="current-password" /></label><label className="form-field full-field">Nueva contraseña<input type="password" value={newPassword} onChange={event => setNewPassword(event.target.value)} required minLength={12} maxLength={100} autoComplete="new-password" /><small className="field-hint">Usá al menos 12 caracteres.</small></label><label className="form-field full-field">Repetir nueva contraseña<input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required minLength={12} maxLength={100} autoComplete="new-password" /></label>{passwordMessage && <p className={passwordMessage === 'Contraseña actualizada' ? 'settlement-notice full-field' : 'login-error full-field'} role="status">{passwordMessage}</p>}<div className="form-actions full-field"><button className="cancel-button" type="button" onClick={() => !passwordSaving && setPasswordOpen(false)}>Cerrar</button><button className="primary save-button" disabled={passwordSaving}>{passwordSaving ? 'Guardando…' : <><Check size={15} /> Actualizar contraseña</>}</button></div></form></section></div>}
  </div>;
}

function DriverServiceCard({ service, featured = false }: { service: DriverPortalService; featured?: boolean }) {
  const direction = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(service.origin)}&destination=${encodeURIComponent(service.destination)}`;
  return <article className={`driver-service-card${featured ? ' featured' : ''}`}>
    <div className="driver-service-top"><div><span className="driver-service-number">{service.number}</span><span className={`driver-service-status status-${service.status.toLowerCase()}`}>{serviceStatus[service.status]}</span></div><time><Clock3 size={14} /> {timeLabel(service.startsAt)}–{timeLabel(service.endsAt)}</time></div>
    <div className="driver-service-route"><div><small>ORIGEN</small><strong><MapPin size={15} /> {service.origin}</strong></div><span className="driver-route-arrow">→</span><div><small>DESTINO</small><strong><MapPin size={15} /> {service.destination}</strong></div></div>
    <div className="driver-service-meta"><span><Users size={15} /> {service.passengerCount} pasajeros</span><span><BusFront size={15} /> {service.vehicleRegistration || 'Vehículo pendiente'}</span><span>{service.serviceType}</span></div>
    <div className="driver-service-client"><div><small>CLIENTE</small><strong>{service.clientName}</strong>{service.clientContactName && <span>Contacto: {service.clientContactName}</span>}</div><div className="driver-client-actions">{service.clientPhone && <a className="driver-contact whatsapp" href={`${whatsappUrl(service.clientPhone)}?text=${encodeURIComponent(`Hola, soy ${service.clientName ? 'el conductor asignado' : 'el conductor'} de Turismo El Puente. Me contacto por el servicio ${service.number}.`)}`} target="_blank" rel="noreferrer"><MessageCircle size={15} /> WhatsApp</a>}{service.clientEmail && <a className="driver-contact" href={`mailto:${service.clientEmail}?subject=${encodeURIComponent(`Servicio ${service.number} · Turismo El Puente`)}`}><Mail size={15} /> Email</a>}</div></div>
    {service.intermediateStops && <p className="driver-service-stops"><strong>Paradas:</strong> {service.intermediateStops}</p>}{service.observations && <p className="driver-service-notes"><strong>Indicaciones:</strong> {service.observations}</p>}
    <a className="driver-route-link" href={direction} target="_blank" rel="noreferrer"><Navigation size={15} /> Abrir recorrido en Maps <ChevronRight size={15} /></a>
  </article>;
}
