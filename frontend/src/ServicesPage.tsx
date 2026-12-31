import { BusFront, CalendarDays, Check, ChevronLeft, ChevronRight, ClipboardList, Pencil, Plus, Search, UserRound, X } from 'lucide-react';
import { CSSProperties, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Client, createService, Driver, getToken, listClients, listDrivers, listServices, listVehicles, ServiceInput, ServiceRecord, ServiceStatus, TripType, updateService, Vehicle } from './auth';

type Period = 'mes' | 'semana' | 'dia';
type Presentation = 'calendario' | 'lista';
const statuses: { value: ServiceStatus; label: string }[] = [
  { value: 'PENDIENTE_ASIGNACION', label: 'Pendiente de asignación' }, { value: 'PROGRAMADO', label: 'Programado' },
  { value: 'CONFIRMADO', label: 'Confirmado' }, { value: 'EN_CURSO', label: 'En curso' },
  { value: 'FINALIZADO', label: 'Finalizado' }, { value: 'CANCELADO', label: 'Cancelado' },
];
const trips: { value: TripType; label: string }[] = [
  { value: 'IDA', label: 'Ida' }, { value: 'IDA_Y_VUELTA', label: 'Ida y vuelta' }, { value: 'A_DISPOSICION', label: 'A disposición' },
];
const statusLabel = (value: ServiceStatus) => statuses.find(item => item.value === value)?.label ?? value;
const tripLabel = (value: TripType) => trips.find(item => item.value === value)?.label ?? value;
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const parseDateKey = (key: string) => { const [year, month, day] = key.split('-').map(Number); return new Date(year, month - 1, day); };
const addDays = (date: Date, amount: number) => { const next = new Date(date); next.setDate(next.getDate() + amount); return next; };
const mondayOf = (date: Date) => addDays(date, -((date.getDay() + 6) % 7));
const monthDays = (date: Date) => { const start = mondayOf(new Date(date.getFullYear(), date.getMonth(), 1)); return Array.from({ length: 42 }, (_, index) => addDays(start, index)); };
const weekDays = (date: Date) => { const start = mondayOf(date); return Array.from({ length: 7 }, (_, index) => addDays(start, index)); };
const rangeFor = (date: Date, period: Period, presentation: Presentation): [string, string] => {
  if (period === 'dia') { const key = dateKey(date); return [key, key]; }
  if (period === 'semana') { const days = weekDays(date); return [dateKey(days[0]), dateKey(days[6])]; }
  if (presentation === 'calendario') { const days = monthDays(date); return [dateKey(days[0]), dateKey(days[41])]; }
  return [dateKey(new Date(date.getFullYear(), date.getMonth(), 1)), dateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0))];
};
const fmt = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-AR', options).format(date);
const periodTitle = (date: Date, period: Period) => {
  if (period === 'mes') return fmt(date, { month: 'long', year: 'numeric' });
  if (period === 'dia') return fmt(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const days = weekDays(date);
  return `${days[0].getDate()} – ${fmt(days[6], { day: 'numeric', month: 'long', year: 'numeric' })}`;
};
const movePeriod = (date: Date, period: Period, direction: number) => {
  const next = new Date(date);
  if (period === 'mes') next.setMonth(next.getMonth() + direction, 1);
  else next.setDate(next.getDate() + direction * (period === 'semana' ? 7 : 1));
  return next;
};
const timeLabel = (dateTime: string) => dateTime.slice(11, 16);
const localDateTimeInput = (date: Date) => `${dateKey(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
const defaultInput = (): ServiceInput => {
  const start = new Date(); start.setMinutes(0, 0, 0); start.setHours(start.getHours() + 1);
  const end = new Date(start); end.setHours(end.getHours() + 2);
  return { clientId: 0, serviceType: '', tripType: 'IDA', startsAt: localDateTimeInput(start), endsAt: localDateTimeInput(end), actualStartsAt: null, actualEndsAt: null, origin: '', destination: '', intermediateStops: '', passengerCount: 1, luggageCount: 0, requestedUnitType: '', assignedVehicleId: null, assignedDriverId: null, quoteId: null, quotedAmount: null, currency: 'ARS', status: 'PENDIENTE_ASIGNACION', observations: '' };
};

export function ServicesPage({ initialDate, initialStatus }: { initialDate?: string; initialStatus?: ServiceStatus }) {
  const token = getToken() ?? '';
  const [selectedDate, setSelectedDate] = useState(() => initialDate ? parseDateKey(initialDate) : new Date());
  const [period, setPeriod] = useState<Period>(() => initialDate ? 'dia' : 'mes');
  const [presentation, setPresentation] = useState<Presentation>(() => initialDate ? 'lista' : 'calendario');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus ?? '');
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<ServiceRecord | null>(null);
  const [draft, setDraft] = useState<ServiceInput>(defaultInput());
  const [saving, setSaving] = useState(false);
  const [from, to] = rangeFor(selectedDate, period, presentation);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listClients(token), listVehicles(token), listDrivers(token)]).then(([clientRows, vehicleRows, driverRows]) => { if (!cancelled) { setClients(clientRows); setVehicles(vehicleRows); setDrivers(driverRows); } })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudieron cargar los clientes.'); });
    return () => { cancelled = true; };
  }, [token]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listServices(token, from, to, search, statusFilter).then(rows => { if (!cancelled) { setServices(rows); setError(''); } })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudieron cargar los servicios.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token, from, to, search, statusFilter, refresh]);

  const days = useMemo(() => period === 'mes' ? monthDays(selectedDate) : period === 'semana' ? weekDays(selectedDate) : [selectedDate], [period, selectedDate]);
  const servicesByDay = useMemo(() => {
    const grouped = new Map<string, ServiceRecord[]>();
    for (const service of services) {
      const key = service.startsAt.slice(0, 10);
      grouped.set(key, [...(grouped.get(key) ?? []), service]);
    }
    return grouped;
  }, [services]);

  function openCreate() { setEditing(null); setDraft(defaultInput()); setError(''); setModal(true); }
  function openEdit(service: ServiceRecord) {
    setEditing(service);
    setDraft({ clientId: service.clientId, serviceType: service.serviceType, tripType: service.tripType, startsAt: service.startsAt,
      endsAt: service.endsAt, origin: service.origin, destination: service.destination, intermediateStops: service.intermediateStops ?? '',
      actualStartsAt: service.actualStartsAt, actualEndsAt: service.actualEndsAt,
      passengerCount: service.passengerCount, luggageCount: service.luggageCount, requestedUnitType: service.requestedUnitType ?? '',
      assignedVehicleId: service.assignedVehicleId, assignedDriverId: service.assignedDriverId, quoteId: service.quoteId,
      quotedAmount: service.quotedAmount, currency: service.currency, status: service.status, observations: service.observations ?? '' });
    setError(''); setModal(true);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    if (!draft.clientId) { setError('Elegí un cliente para el servicio.'); return; }
    if (new Date(draft.endsAt).getTime() <= new Date(draft.startsAt).getTime()) { setError('La finalización estimada debe ser posterior al inicio.'); return; }
    setSaving(true);
    try {
      if (editing) await updateService(token, editing.id, draft); else await createService(token, draft);
      setModal(false); setRefresh(value => value + 1);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo guardar el servicio.'); }
    finally { setSaving(false); }
  }

  return <>
    <section className="services-heading">
      <div><div className="eyebrow"><i /> OPERATIVA</div><h1>Servicios</h1><p>Organizá los traslados y seguí su estado.</p></div>
      <button className="primary new-client" onClick={openCreate}><Plus size={16} /> Nuevo servicio</button>
    </section>
    <section className="services-panel">
      <div className="services-controls">
        <div className="service-control-group">
          <div className="service-presentation" role="tablist" aria-label="Presentación de servicios">
            <button className={presentation === 'calendario' ? 'selected' : ''} onClick={() => setPresentation('calendario')}><CalendarDays size={14} /> Calendario</button>
            <button className={presentation === 'lista' ? 'selected' : ''} onClick={() => setPresentation('lista')}><ClipboardList size={14} /> Lista</button>
          </div>
          <div className="service-period" aria-label="Período del calendario">{(['mes', 'semana', 'dia'] as Period[]).map(value => <button key={value} className={period === value ? 'selected' : ''} onClick={() => setPeriod(value)}>{value === 'dia' ? 'Día' : value[0].toUpperCase() + value.slice(1)}</button>)}</div>
        </div>
        <div className="service-date-nav"><button className="date-arrow" aria-label="Período anterior" onClick={() => setSelectedDate(movePeriod(selectedDate, period, -1))}><ChevronLeft size={17} /></button><strong>{periodTitle(selectedDate, period)}</strong><button className="date-arrow" aria-label="Período siguiente" onClick={() => setSelectedDate(movePeriod(selectedDate, period, 1))}><ChevronRight size={17} /></button><button className="today-button" onClick={() => setSelectedDate(new Date())}>Hoy</button></div>
      </div>
      <div className="services-filters">
        <label className="search-box"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar cliente, tipo o recorrido" aria-label="Buscar servicios" /></label>
        <select aria-label="Filtrar por estado" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">Todos los estados</option>{statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
        <span className="record-count">{services.length} {services.length === 1 ? 'servicio' : 'servicios'}</span>
      </div>
      {error && !modal && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="service-empty">Cargando servicios…</div> : presentation === 'calendario' ? period === 'mes' ? <div className="service-calendar-scroll"><CalendarGrid days={days} selectedDate={selectedDate} period={period} servicesByDay={servicesByDay} onSelectDate={date => { setSelectedDate(date); setPeriod('dia'); }} onSelectService={openEdit} /></div> : <ServiceTimeline days={days} services={services} onSelect={openEdit} /> : <ServiceList services={services} onSelect={openEdit} />}
    </section>
    {modal && <ServiceModal clients={clients} vehicles={vehicles} drivers={drivers} draft={draft} setDraft={setDraft} editing={editing} saving={saving} error={error} onClose={() => !saving && setModal(false)} onSubmit={save} />}
  </>;
}

function CalendarGrid({ days, selectedDate, period, servicesByDay, onSelectDate, onSelectService }: {
  days: Date[]; selectedDate: Date; period: Period; servicesByDay: Map<string, ServiceRecord[]>; onSelectDate: (date: Date) => void; onSelectService: (service: ServiceRecord) => void;
}) {
  const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  return <div className={`service-calendar-grid ${period === 'semana' ? 'week-grid' : 'month-grid'}`}>
    {weekdays.map(day => <div className="calendar-weekday" key={day}>{day}</div>)}
    {days.map(day => {
      const key = dateKey(day); const events = servicesByDay.get(key) ?? [];
      return <div className={`calendar-cell ${period === 'mes' && day.getMonth() !== selectedDate.getMonth() ? 'outside-month' : ''} ${key === dateKey(new Date()) ? 'current-day' : ''}`} key={key}>
        <button className="calendar-day-number" onClick={() => onSelectDate(day)}>{day.getDate()}</button>
        <div className="calendar-events">{events.slice(0, period === 'mes' ? 3 : 12).map(service => <ServiceEvent key={service.id} service={service} onClick={() => onSelectService(service)} compact={period === 'mes'} />)}
          {period === 'mes' && events.length > 3 && <button className="more-events" onClick={() => onSelectDate(day)}>+{events.length - 3} más</button>}</div>
      </div>;
    })}
  </div>;
}

function ServiceEvent({ service, onClick, compact }: { service: ServiceRecord; onClick: () => void; compact: boolean }) {
  return <button className={`service-event status-${service.status.toLowerCase()} ${compact ? 'compact' : ''}`} onClick={onClick} title={`${timeLabel(service.startsAt)} · ${service.clientName} · ${statusLabel(service.status)}`}>
    <strong>{timeLabel(service.startsAt)}</strong><span>{service.clientName}</span>{!compact && <small>{service.origin} → {service.destination}</small>}
  </button>;
}

function layoutDayServices(dayServices: ServiceRecord[]) {
  const minute = (value: string) => {
    const [hour, minutes] = value.slice(11, 16).split(':').map(Number);
    return hour * 60 + minutes;
  };
  const sorted = [...dayServices].sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.endsAt.localeCompare(b.endsAt));
  const groups: ServiceRecord[][] = [];
  let group: ServiceRecord[] = [];
  let groupEnd = -1;
  for (const service of sorted) {
    const end = service.endsAt.slice(0, 10) === service.startsAt.slice(0, 10) ? minute(service.endsAt) : 1440;
    const start = minute(service.startsAt);
    if (group.length && start >= groupEnd) { groups.push(group); group = []; groupEnd = -1; }
    group.push(service);
    groupEnd = Math.max(groupEnd, end);
  }
  if (group.length) groups.push(group);
  return groups.flatMap(overlapGroup => {
    const laneEnds: number[] = [];
    const placements = overlapGroup.map(service => {
      const start = minute(service.startsAt);
      const end = service.endsAt.slice(0, 10) === service.startsAt.slice(0, 10) ? minute(service.endsAt) : 1440;
      let lane = laneEnds.findIndex(laneEnd => laneEnd <= start);
      if (lane < 0) lane = laneEnds.length;
      laneEnds[lane] = end;
      return { service, lane };
    });
    const laneCount = laneEnds.length;
    return placements.map(placement => ({ ...placement, laneCount }));
  });
}

function ServiceTimeline({ days, services, onSelect }: { days: Date[]; services: ServiceRecord[]; onSelect: (service: ServiceRecord) => void }) {
  const hourHeight = 52;
  const hours = Array.from({ length: 24 }, (_, hour) => hour);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const interval = window.setInterval(() => setNow(new Date()), 30_000); return () => window.clearInterval(interval); }, []);
  const currentMinute = now.getHours() * 60 + now.getMinutes();
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  const dayKeys = days.map(dateKey).join(',');
  useEffect(() => {
    if (dayKeys.split(',').includes(dateKey(new Date()))) {
      timelineScrollRef.current?.scrollTo({ top: Math.max(0, currentMinute / 60 * hourHeight - 180), behavior: 'smooth' });
    }
  }, [dayKeys]);
  return <div className="week-timeline-scroll" ref={timelineScrollRef}><div className={`week-timeline ${days.length === 1 ? 'day-timeline' : ''}`} style={{ '--hour-height': `${hourHeight}px` } as CSSProperties}>
    <div className="week-timeline-head"><div />{days.map(day => <div key={dateKey(day)} className={dateKey(day) === dateKey(new Date()) ? 'today' : ''}><small>{fmt(day, { weekday: 'short' })}</small><strong>{day.getDate()}</strong></div>)}</div>
    <div className="week-timeline-body"><div className="week-time-axis">{hours.map(hour => <div key={hour}>{String(hour).padStart(2, '0')}:00</div>)}</div>
      {days.map(day => {
        const dayServices = services.filter(service => service.startsAt.slice(0, 10) === dateKey(day));
        const placements = layoutDayServices(dayServices);
        return <div className="week-day-column" key={dateKey(day)}>{hours.map(hour => <div className="week-hour-line" key={hour} />)}
          {placements.map(({ service, lane, laneCount }) => {
            const start = service.startsAt.slice(11, 16).split(':').map(Number); const end = service.endsAt.slice(11, 16).split(':').map(Number);
            const startMinute = start[0] * 60 + start[1];
            const endMinute = service.endsAt.slice(0, 10) === service.startsAt.slice(0, 10) ? end[0] * 60 + end[1] : 1440;
            const duration = Math.max(40, endMinute - startMinute);
            const laneWidth = 100 / laneCount;
            return <button key={service.id} className={`week-event status-${service.status.toLowerCase()} ${laneCount > 1 ? 'overlapping' : ''}`} style={{ top: `${startMinute / 60 * hourHeight}px`, height: `${Math.max(40, duration / 60 * hourHeight - 3)}px`, left: `calc(${lane * laneWidth}% + 3px)`, right: `calc(${(laneCount - lane - 1) * laneWidth}% + 3px)` }} onClick={() => onSelect(service)} title={`${timeLabel(service.startsAt)}–${timeLabel(service.endsAt)} · ${service.clientName}`}>
              <strong>{timeLabel(service.startsAt)}–{timeLabel(service.endsAt)} · {service.clientName}</strong><span>{service.origin} → {service.destination}</span><small>{service.assignedVehicleRegistration || 'Vehículo pendiente'} · {service.assignedDriverName || 'Conductor pendiente'}</small>
            </button>;
          })}
          {dateKey(day) === dateKey(now) && <div className="current-time-line" style={{ top: `${currentMinute / 60 * hourHeight}px` }}><span>Ahora {fmt(now, { hour: '2-digit', minute: '2-digit' })}</span></div>}
        </div>;
      })}
    </div>
  </div></div>;
}

function ServiceList({ services, onSelect }: { services: ServiceRecord[]; onSelect: (service: ServiceRecord) => void }) {
  if (services.length === 0) return <div className="service-empty"><CalendarDays size={25} /><strong>No hay servicios en este período</strong><span>Probá con otras fechas o agregá un servicio.</span></div>;
  return <div className="service-list">{services.map(service => <button className="service-list-row" key={service.id} onClick={() => onSelect(service)}>
    <span className="service-list-date"><strong>{fmt(parseDateKey(service.startsAt.slice(0, 10)), { day: '2-digit' })}</strong><small>{fmt(parseDateKey(service.startsAt.slice(0, 10)), { month: 'short' })}</small></span>
    <span className="service-list-time">{timeLabel(service.startsAt)}<small>hasta {timeLabel(service.endsAt)}</small></span>
    <span className="service-list-main"><strong>{service.clientName}</strong><small>{service.origin} → {service.destination}</small></span>
    <span className="service-list-details">{service.serviceType}<small>{service.quoteNumber ? `${service.quoteNumber} · ` : ''}{service.passengerCount} pasajeros · {service.assignedVehicleRegistration || service.requestedUnitType || 'Unidad pendiente'} · {service.assignedDriverName || 'Conductor pendiente'}</small></span>
    <span className={`service-status status-${service.status.toLowerCase()}`}>{statusLabel(service.status)}</span><Pencil size={15} />
  </button>)}</div>;
}

function ServiceModal({ clients, vehicles, drivers, draft, setDraft, editing, saving, error, onClose, onSubmit }: {
  clients: Client[]; vehicles: Vehicle[]; drivers: Driver[]; draft: ServiceInput; setDraft: (draft: ServiceInput) => void; editing: ServiceRecord | null;
  saving: boolean; error: string; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section className="client-modal service-modal" role="dialog" aria-modal="true" aria-labelledby="service-form-title">
    <header className="modal-header"><div><div className="eyebrow">OPERACIÓN DE TRANSPORTE</div><h2 id="service-form-title">{editing ? `Editar ${editing.number}` : 'Nuevo servicio'}</h2></div><button className="modal-close" type="button" onClick={onClose} aria-label="Cerrar"><X size={18} /></button></header>
    <form onSubmit={onSubmit} className="client-form">
      <label className="form-field full-field">Cliente<select value={draft.clientId || ''} onChange={event => setDraft({ ...draft, clientId: Number(event.target.value) })} required><option value="">Seleccionar cliente…</option>{clients.map(client => <option key={client.id} value={client.id}>{client.name}{client.active ? '' : ' · Inactivo'}</option>)}</select>{clients.length === 0 && <small className="field-hint">Primero cargá un cliente en el módulo Clientes.</small>}</label>
      <label className="form-field">Tipo de servicio<input list="service-types" value={draft.serviceType} onChange={event => setDraft({ ...draft, serviceType: event.target.value })} required maxLength={80} placeholder="Corporativo, aeropuerto…" /><datalist id="service-types"><option>Corporativo</option><option>Turismo receptivo</option><option>Evento o congreso</option><option>Transfer aeroportuario</option><option>Excursión</option><option>Servicio especial</option></datalist></label>
      <label className="form-field">Tipo de viaje<select value={draft.tripType} onChange={event => setDraft({ ...draft, tripType: event.target.value as TripType })}>{trips.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      <label className="form-field">Inicio<input type="datetime-local" value={draft.startsAt} onChange={event => setDraft({ ...draft, startsAt: event.target.value })} required /></label>
      <label className="form-field">Finalización estimada<input type="datetime-local" value={draft.endsAt} onChange={event => setDraft({ ...draft, endsAt: event.target.value })} required /></label>
      <label className="form-field">Origen<input value={draft.origin} onChange={event => setDraft({ ...draft, origin: event.target.value })} required maxLength={240} /></label>
      <label className="form-field">Destino<input value={draft.destination} onChange={event => setDraft({ ...draft, destination: event.target.value })} required maxLength={240} /></label>
      <label className="form-field">Pasajeros<input type="number" min={1} value={draft.passengerCount} onChange={event => setDraft({ ...draft, passengerCount: Number(event.target.value) })} required /></label>
      <label className="form-field">Equipajes<input type="number" min={0} value={draft.luggageCount} onChange={event => setDraft({ ...draft, luggageCount: Number(event.target.value) })} required /></label>
      <label className="form-field">Unidad solicitada<input value={draft.requestedUnitType ?? ''} onChange={event => setDraft({ ...draft, requestedUnitType: event.target.value })} maxLength={60} placeholder="Opcional" /></label>
      <label className="form-field"><span className="assignment-label"><BusFront size={14} /> Vehículo asignado</span><select value={draft.assignedVehicleId ?? ''} onChange={event => setDraft({ ...draft, assignedVehicleId: event.target.value ? Number(event.target.value) : null })}><option value="">Pendiente de asignación</option>{vehicles.filter(vehicle => vehicle.status !== 'MANTENIMIENTO' && vehicle.status !== 'FUERA_DE_SERVICIO' && vehicle.passengerCapacity >= draft.passengerCount).map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.registration} · {vehicle.unitType} · {vehicle.passengerCapacity} pasajeros</option>)}</select><small className="field-hint">Se muestran unidades operativas con capacidad suficiente.</small></label>
      <label className="form-field"><span className="assignment-label"><UserRound size={14} /> Conductor asignado</span><select value={draft.assignedDriverId ?? ''} onChange={event => setDraft({ ...draft, assignedDriverId: event.target.value ? Number(event.target.value) : null })}><option value="">Pendiente de asignación</option>{drivers.filter(driver => driver.active && (!driver.licenseExpiresAt || driver.licenseExpiresAt >= draft.startsAt.slice(0, 10))).map(driver => <option key={driver.id} value={driver.id}>{driver.fullName}{driver.licenseExpiresAt ? ` · licencia hasta ${driver.licenseExpiresAt}` : ''}</option>)}</select><small className="field-hint">Se muestran conductores activos con licencia vigente para la fecha.</small></label>
      <label className="form-field">Estado<select value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value as ServiceStatus })}>{statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      {editing && <><div className="form-section-label full-field">Horario real trabajado</div><label className="form-field">Inicio real<input type="datetime-local" value={draft.actualStartsAt ?? ''} onChange={event => setDraft({ ...draft, actualStartsAt: event.target.value || null })} /><small className="field-hint">Al pasar a “En curso” se registra la hora actual automáticamente.</small></label><label className="form-field">Fin real<input type="datetime-local" value={draft.actualEndsAt ?? ''} onChange={event => setDraft({ ...draft, actualEndsAt: event.target.value || null })} /><small className="field-hint">Al finalizar, se completa automáticamente si hay inicio real.</small></label></>}
      <label className="form-field">Importe presupuestado<input type="number" min={0} step="0.01" value={draft.quotedAmount ?? ''} onChange={event => setDraft({ ...draft, quotedAmount: event.target.value ? Number(event.target.value) : null })} /></label>
      <label className="form-field">Moneda<select value={draft.currency} onChange={event => setDraft({ ...draft, currency: event.target.value })}><option value="ARS">ARS · Pesos</option><option value="USD">USD · Dólares</option></select></label>
      <label className="form-field full-field">Paradas intermedias<textarea value={draft.intermediateStops ?? ''} onChange={event => setDraft({ ...draft, intermediateStops: event.target.value })} rows={2} maxLength={1500} /></label>
      <label className="form-field full-field">Observaciones<textarea value={draft.observations ?? ''} onChange={event => setDraft({ ...draft, observations: event.target.value })} rows={2} maxLength={1500} /></label>
      {error && <p className="login-error full-field" role="alert">{error}</p>}
      <div className={`service-assignment-note full-field ${draft.assignedVehicleId && draft.assignedDriverId ? 'assignment-ready' : ''}`}>{draft.assignedVehicleId && draft.assignedDriverId ? 'Asignación completa. El viaje podrá iniciarse al guardar el estado “En curso”.' : 'Para iniciar el viaje, asigná un vehículo y un conductor. También se valida que no tengan otro servicio superpuesto.'}</div>
      <div className="form-actions full-field"><button type="button" className="cancel-button" onClick={onClose}>Cancelar</button><button className="primary save-button" disabled={saving || clients.length === 0}>{saving ? 'Guardando…' : <><Check size={15} /> Guardar servicio</>}</button></div>
    </form>
  </section></div>;
}
