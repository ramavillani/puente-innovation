import { BarChart3, BusFront, CalendarDays, Clock3, Download, TrendingUp, WalletCards } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getToken, listQuotes, listServices, listVehicles, QuoteRecord, ServiceRecord, Vehicle } from './auth';

type PeriodMode = 'mes' | 'semana' | 'rango';
type VehicleTypeBucket = { type: string; count: number };
type UnitUsage = { id: number; registration: string; type: string; count: number };
const defaultVehicleTypes = ['Bus 46', 'Bus 37', 'Minibus', 'Sprinter', 'Hiace'];
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const fromKey = (key: string) => new Date(`${key}T00:00:00`);
const addDays = (date: Date, days: number) => { const result = new Date(date); result.setDate(result.getDate() + days); return result; };
const monday = (date: Date) => addDays(date, -((date.getDay() + 6) % 7));
const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-AR', options).format(date);
const serviceStatusLabel: Record<ServiceRecord['status'], string> = {
  PENDIENTE_ASIGNACION: 'Pendiente de asignación', PROGRAMADO: 'Programado', CONFIRMADO: 'Confirmado',
  EN_CURSO: 'En curso', FINALIZADO: 'Finalizado', CANCELADO: 'Cancelado',
};
const quoteStatusLabel: Record<QuoteRecord['status'], string> = {
  NUEVA: 'Nueva', EN_ANALISIS: 'En análisis', PRESUPUESTADA: 'Presupuestada', ENVIADA: 'Enviada',
  ACEPTADA: 'Aceptada', RECHAZADA: 'Rechazada', VENCIDA: 'Vencida',
};
function periodRange(mode: PeriodMode, reference: Date, customFrom: string, customTo: string): [string, string] {
  if (mode === 'rango') return [customFrom, customTo];
  if (mode === 'semana') { const first = monday(reference); return [dateKey(first), dateKey(addDays(first, 6))]; }
  return [dateKey(new Date(reference.getFullYear(), reference.getMonth(), 1)), dateKey(new Date(reference.getFullYear(), reference.getMonth() + 1, 0))];
}
function periodLabel(mode: PeriodMode, from: string, to: string, reference: Date) {
  if (mode === 'mes') return formatDate(reference, { month: 'long', year: 'numeric' });
  if (!from || !to) return 'Elegí un rango de fechas';
  if (mode === 'semana') return `${formatDate(fromKey(from), { day: 'numeric', month: 'short' })} – ${formatDate(fromKey(to), { day: 'numeric', month: 'short', year: 'numeric' })}`;
  return `${formatDate(fromKey(from), { day: 'numeric', month: 'short', year: 'numeric' })} – ${formatDate(fromKey(to), { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
function csvCell(value: unknown) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}
function downloadExcelCsv(rows: unknown[][], name: string) {
  const csv = '\ufeff' + rows.map(row => row.map(csvCell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = `reporte-${name.replace(/[^a-z0-9-]+/gi, '-')}.csv`; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function ReportsPage() {
  const token = getToken() ?? '';
  const [mode, setMode] = useState<PeriodMode>('mes');
  const [reference, setReference] = useState(() => new Date());
  const [customFrom, setCustomFrom] = useState(() => dateKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [customTo, setCustomTo] = useState(() => dateKey(new Date()));
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [from, to] = periodRange(mode, reference, customFrom, customTo);
  const rangeText = useMemo(() => periodLabel(mode, from, to, reference), [mode, from, to, reference]);

  useEffect(() => {
    if (!from || !to || to < from) { setError('La fecha final tiene que ser igual o posterior a la inicial.'); return; }
    let cancelled = false;
    setLoading(true); setError('');
    Promise.all([listServices(token, from, to), listQuotes(token), listVehicles(token)]).then(([serviceRows, quoteRows, vehicleRows]) => {
      if (!cancelled) { setServices(serviceRows); setQuotes(quoteRows); setVehicles(vehicleRows); }
    }).catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudieron cargar los reportes.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [from, to, token]);

  const activeServices = useMemo(() => services.filter(service => service.status !== 'CANCELADO'), [services]);
  const quotesInRange = useMemo(() => quotes.filter(quote => quote.createdAt.slice(0, 10) >= from && quote.createdAt.slice(0, 10) <= to), [from, quotes, to]);
  const acceptedQuotes = quotesInRange.filter(quote => quote.status === 'ACEPTADA').length;
  const rejectedQuotes = quotesInRange.filter(quote => quote.status === 'RECHAZADA' || quote.status === 'VENCIDA').length;
  const decidedQuotes = acceptedQuotes + rejectedQuotes;
  const pendingQuotes = quotesInRange.length - decidedQuotes;
  const acceptedRate = decidedQuotes ? Math.round(acceptedQuotes / decidedQuotes * 100) : 0;
  const notAcceptedRate = decidedQuotes ? 100 - acceptedRate : 0;
  const avgDuration = activeServices.length ? activeServices.reduce((total, service) => total + Math.max(0, new Date(service.endsAt).getTime() - new Date(service.startsAt).getTime()), 0) / activeServices.length / 3_600_000 : 0;
  const weeksInRange = from && to ? Math.max(1, Math.floor((monday(fromKey(to)).getTime() - monday(fromKey(from)).getTime()) / 604_800_000) + 1) : 1;
  const avgPerWeek = activeServices.length / weeksInRange;
  const vehicleById = useMemo(() => new Map(vehicles.map(vehicle => [vehicle.id, vehicle])), [vehicles]);
  const unitUsage = useMemo<UnitUsage[]>(() => vehicles.map(vehicle => ({
    id: vehicle.id, registration: vehicle.registration, type: vehicle.unitType,
    count: activeServices.filter(service => service.assignedVehicleId === vehicle.id).length,
  })).sort((a, b) => b.count - a.count || a.registration.localeCompare(b.registration)), [activeServices, vehicles]);
  const assignedTrips = unitUsage.reduce((total, item) => total + item.count, 0);
  const unitsUsed = unitUsage.filter(item => item.count > 0).length;
  const avgTripsPerUnit = unitsUsed ? assignedTrips / unitsUsed : 0;
  const vehicleTypeCounts = useMemo<VehicleTypeBucket[]>(() => {
    const counts = new Map<string, number>(defaultVehicleTypes.map(type => [type, 0]));
    for (const vehicle of vehicles) if (!counts.has(vehicle.unitType)) counts.set(vehicle.unitType, 0);
    for (const service of activeServices) {
      const actualType = service.assignedVehicleId == null ? null : vehicleById.get(service.assignedVehicleId)?.unitType;
      const type = actualType || service.requestedUnitType || 'A coordinar';
      counts.set(type, (counts.get(type) ?? 0) + 1);
    }
    return [...counts].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
  }, [activeServices, vehicleById, vehicles]);
  const maxTypeCount = Math.max(1, ...vehicleTypeCounts.map(item => item.count));

  function moveReference(direction: -1 | 1) {
    const next = new Date(reference);
    if (mode === 'mes') next.setMonth(next.getMonth() + direction, 1); else next.setDate(next.getDate() + direction * 7);
    setReference(next);
  }
  function exportReport() {
    const rows: unknown[][] = [
      ['Reporte de actividad', rangeText], [], ['Indicador', 'Valor'],
      ['Servicios del período (sin cancelados)', activeServices.length], ['Promedio de servicios por semana', avgPerWeek.toFixed(1)],
      ['Duración programada promedio (horas)', avgDuration.toFixed(1)], ['Promedio de viajes por unidad con asignaciones', avgTripsPerUnit.toFixed(1)],
      ['Cotizaciones aceptadas (%)', `${acceptedRate}%`],
      ['Cotizaciones rechazadas o vencidas (%)', `${notAcceptedRate}%`], ['Cotizaciones todavía abiertas', pendingQuotes], [],
      ['Viajes por tipo de vehículo', 'Cantidad'], ...vehicleTypeCounts.map(item => [item.type, item.count]), [],
      ['Viajes por unidad', 'Tipo', 'Cantidad'], ...unitUsage.filter(item => item.count > 0).map(item => [item.registration, item.type, item.count]), [],
      ['Detalle de servicios'], ['Número', 'Fecha', 'Cliente', 'Tipo', 'Unidad', 'Conductor', 'Origen', 'Destino', 'Estado'],
      ...activeServices.map(service => [service.number, service.startsAt, service.clientName, service.serviceType, service.assignedVehicleRegistration || service.requestedUnitType || 'A coordinar', service.assignedDriverName || 'A coordinar', service.origin, service.destination, serviceStatusLabel[service.status]]), [],
      ['Cotizaciones del período'], ['Número', 'Creada', 'Cliente', 'Estado', 'Vehículo recomendado'],
      ...quotesInRange.map(quote => [quote.number, quote.createdAt, quote.clientName, quoteStatusLabel[quote.status], quote.requestedUnitType || 'A coordinar']),
    ];
    downloadExcelCsv(rows, rangeText);
  }

  return <>
    <section className="clients-heading reports-heading"><div><div className="eyebrow"><i /> ANÁLISIS DE LA OPERACIÓN</div><h1>Reportes</h1><p>Promedios y actividad de servicios y cotizaciones.</p></div><button className="primary reports-export" onClick={exportReport} disabled={loading || Boolean(error)} title="Descarga un archivo CSV compatible con Excel"><Download size={15} /> Descargar para Excel</button></section>
    <section className="reports-panel">
      <div className="reports-toolbar"><div className="reports-period-toggle" role="group" aria-label="Período del reporte">{(['mes', 'semana', 'rango'] as PeriodMode[]).map(item => <button key={item} className={mode === item ? 'active' : ''} type="button" aria-pressed={mode === item} onClick={() => setMode(item)}>{item === 'mes' ? 'Mes' : item === 'semana' ? 'Semana' : 'Rango de fechas'}</button>)}</div>
        {mode === 'rango' ? <div className="reports-date-range"><label>Desde<input type="date" value={customFrom} onChange={event => setCustomFrom(event.target.value)} /></label><label>Hasta<input type="date" value={customTo} onChange={event => setCustomTo(event.target.value)} /></label></div> : <div className="reports-period-nav"><button type="button" onClick={() => moveReference(-1)} aria-label="Período anterior">←</button><strong><CalendarDays size={14} />{rangeText}</strong><button type="button" onClick={() => moveReference(1)} aria-label="Período siguiente">→</button></div>}
      </div>
      {error ? <div className="inline-error" role="alert">{error}</div> : loading ? <div className="table-empty">Calculando reportes…</div> : <>
        <div className="report-metric-grid">
          <article className="report-metric"><span className="report-metric-icon"><CalendarDays size={18} /></span><div><small>Servicios del período</small><strong>{activeServices.length}</strong><span>Cancelados excluidos</span></div></article>
          <article className="report-metric"><span className="report-metric-icon"><BarChart3 size={18} /></span><div><small>Promedio por semana</small><strong>{avgPerWeek.toFixed(1)}</strong><span>En el período elegido</span></div></article>
          <article className="report-metric"><span className="report-metric-icon"><Clock3 size={18} /></span><div><small>Duración programada promedio</small><strong>{avgDuration.toFixed(1)} <em>h</em></strong><span>Por servicio no cancelado</span></div></article>
          <article className="report-metric"><span className="report-metric-icon"><BusFront size={18} /></span><div><small>Viajes promedio por unidad</small><strong>{avgTripsPerUnit.toFixed(1)}</strong><span>{unitsUsed} unidades con viajes asignados</span></div></article>
        </div>
        <div className="reports-chart-grid">
          <section className="report-card report-weekly"><header><div><span className="eyebrow">RITMO DE TRABAJO</span><h2>Viajes por tipo de vehículo</h2></div><span className="report-unit">{mode === 'mes' ? 'Este mes' : mode === 'semana' ? 'Esta semana' : 'Rango elegido'} · {rangeText}</span></header>
            {activeServices.length ? <div className="vehicle-type-bars">{vehicleTypeCounts.map(item => <div className="vehicle-type-bar" key={item.type}><div><strong>{item.type}</strong><b>{item.count} {item.count === 1 ? 'viaje' : 'viajes'}</b></div><div className="vehicle-type-track"><span style={{ width: `${item.count ? Math.max(3, item.count / maxTypeCount * 100) : 0}%` }} /></div></div>)}</div> : <div className="report-empty">No hay servicios en este período.</div>}
          </section>
          <section className="report-card report-quotes"><header><div><span className="eyebrow">CONVERSIÓN COMERCIAL</span><h2>Cotizaciones</h2></div><TrendingUp size={18} /></header>
            <div className="quote-rate-main"><strong>{acceptedRate}%</strong><span>de las cotizaciones definidas fueron aceptadas</span></div>
            <div className="quote-rate-track"><span style={{ width: `${acceptedRate}%` }} /></div>
            <div className="quote-rate-legend"><span><i className="accepted-dot" />Aceptadas <b>{acceptedQuotes}</b><small>{acceptedRate}%</small></span><span><i className="not-accepted-dot" />Rechazadas o vencidas <b>{rejectedQuotes}</b><small>{notAcceptedRate}%</small></span></div>
            <p className="report-footnote">{pendingQuotes} cotizaciones nuevas o en proceso quedan fuera del porcentaje hasta que tengan una definición.</p>
          </section>
        </div>
        <section className="report-card idle-report"><header><div><span className="eyebrow">USO DE FLOTA</span><h2>Viajes por unidad</h2></div><span className="report-unit">{unitsUsed} {unitsUsed === 1 ? 'unidad con viajes' : 'unidades con viajes'}</span></header>
          <p className="report-explainer">Cantidad de servicios asignados a cada vehículo dentro del período seleccionado.</p>
          {unitUsage.some(item => item.count > 0) ? <div className="unit-usage-list">{unitUsage.filter(item => item.count > 0).map(item => <div className="unit-usage-row" key={item.id}><span><strong>{item.registration}</strong><small>{item.type}</small></span><div className="unit-usage-track"><i style={{ width: `${Math.max(5, item.count / Math.max(1, ...unitUsage.map(unit => unit.count)) * 100)}%` }} /></div><b>{item.count}</b></div>)}</div> : <div className="report-empty">No hay vehículos asignados a servicios en este período.</div>}
        </section>
        <section className="report-card report-future"><span className="report-future-icon"><WalletCards size={17} /></span><div><span className="eyebrow">A FUTURO</span><h2>Ingresos generados</h2><p>Lo dejamos previsto para cuando registremos facturación, cobros y gastos. Las cotizaciones por sí solas no representan dinero cobrado.</p></div><span className="report-future-badge">Próximamente</span></section>
      </>}
    </section>
  </>;
}
