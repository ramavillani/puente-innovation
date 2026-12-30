import { BarChart3, BusFront, CalendarDays, CheckCircle2, ClipboardList, Clock3, Download, FileText, TrendingUp, Users, WalletCards, Wrench } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Client, Driver, getToken, listClients, listDrivers, listQuotes, listServices, listVehicles, QuoteRecord, ServiceRecord, Vehicle } from './auth';

type PeriodMode = 'mes' | 'semana' | 'rango';
type Category = 'resumen' | 'operativos' | 'flota' | 'comercial' | 'economicos' | 'conductores' | 'incidencias';
type TableColumn<T> = { key: string; label: string; value: (row: T) => string | number };
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const fromKey = (key: string) => new Date(`${key}T00:00:00`);
const addDays = (date: Date, days: number) => { const result = new Date(date); result.setDate(result.getDate() + days); return result; };
const monday = (date: Date) => addDays(date, -((date.getDay() + 6) % 7));
const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-AR', options).format(date);
const statusText: Record<ServiceRecord['status'], string> = { PENDIENTE_ASIGNACION: 'Pendiente de asignación', PROGRAMADO: 'Programado', CONFIRMADO: 'Confirmado', EN_CURSO: 'En curso', FINALIZADO: 'Finalizado', CANCELADO: 'Cancelado' };
const quoteStatusText: Record<QuoteRecord['status'], string> = { NUEVA: 'Nueva', EN_ANALISIS: 'En análisis', PRESUPUESTADA: 'Presupuestada', ENVIADA: 'Enviada', ACEPTADA: 'Aceptada', RECHAZADA: 'Rechazada', VENCIDA: 'Vencida' };
const categoryItems: { id: Category; name: string; icon: typeof ClipboardList }[] = [
  { id: 'resumen', name: 'Resumen', icon: BarChart3 }, { id: 'operativos', name: 'Operativos', icon: CalendarDays },
  { id: 'flota', name: 'Flota', icon: BusFront }, { id: 'comercial', name: 'Comercial y clientes', icon: Users },
  { id: 'economicos', name: 'Económicos', icon: WalletCards }, { id: 'conductores', name: 'Conductores', icon: Users },
  { id: 'incidencias', name: 'Incidencias', icon: Wrench },
];
function rangeFor(mode: PeriodMode, reference: Date, customFrom: string, customTo: string): [string, string] {
  if (mode === 'rango') return [customFrom, customTo];
  if (mode === 'semana') { const start = monday(reference); return [dateKey(start), dateKey(addDays(start, 6))]; }
  return [dateKey(new Date(reference.getFullYear(), reference.getMonth(), 1)), dateKey(new Date(reference.getFullYear(), reference.getMonth() + 1, 0))];
}
function rangeName(mode: PeriodMode, from: string, to: string, reference: Date) {
  if (mode === 'mes') return formatDate(reference, { month: 'long', year: 'numeric' });
  if (!from || !to) return 'Elegí un rango de fechas';
  return `${formatDate(fromKey(from), { day: 'numeric', month: 'short' })} – ${formatDate(fromKey(to), { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
function previousRange(from: string, to: string): [string, string] {
  const days = Math.max(1, Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86_400_000) + 1);
  const end = addDays(fromKey(from), -1); return [dateKey(addDays(end, -days + 1)), dateKey(end)];
}
function filteredServiceRows(rows: ServiceRecord[], filters: { client: string; serviceType: string; vehicle: string; driver: string; status: string }) {
  return rows.filter(row => (!filters.client || String(row.clientId) === filters.client)
    && (!filters.serviceType || row.serviceType === filters.serviceType)
    && (!filters.vehicle || String(row.assignedVehicleId ?? '') === filters.vehicle)
    && (!filters.driver || String(row.assignedDriverId ?? '') === filters.driver)
    && (!filters.status || row.status === filters.status));
}
function csvCell(value: unknown) { return `"${String(value ?? '').replace(/"/g, '""')}"`; }
function downloadCsv(rows: unknown[][], name: string) {
  const csv = '\ufeff' + rows.map(row => row.map(csvCell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = `reporte-${name.replace(/[^a-z0-9-]+/gi, '-')}.csv`; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function percent(part: number, total: number) { return total ? Math.round(part / total * 100) : 0; }
function fmtHours(hours: number) { return `${hours.toFixed(1)} h`; }
function DataTable<T>({ rows, columns, empty }: { rows: T[]; columns: TableColumn<T>[]; empty: string }) {
  const [sortKey, setSortKey] = useState(columns[0]?.key ?? '');
  const [descending, setDescending] = useState(false);
  const [page, setPage] = useState(0);
  const pageSize = 8;
  useEffect(() => setPage(0), [rows]);
  const sorted = [...rows].sort((left, right) => {
    const column = columns.find(item => item.key === sortKey); if (!column) return 0;
    const a = column.value(left); const b = column.value(right);
    const compared = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'es', { numeric: true });
    return descending ? -compared : compared;
  });
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  if (!rows.length) return <div className="report-empty">{empty}</div>;
  return <><div className="table-scroll"><table className="clients-table report-table"><thead><tr>{columns.map(column => <th key={column.key}><button type="button" className="report-sort" onClick={() => { if (sortKey === column.key) setDescending(value => !value); else { setSortKey(column.key); setDescending(false); } }}>{column.label}{sortKey === column.key ? descending ? ' ↓' : ' ↑' : ''}</button></th>)}</tr></thead><tbody>{sorted.slice(page * pageSize, page * pageSize + pageSize).map((row, index) => <tr key={index}>{columns.map(column => <td key={column.key}>{column.value(row)}</td>)}</tr>)}</tbody></table></div><div className="report-pagination"><span>{sorted.length} registros · página {page + 1} de {pages}</span><div><button type="button" disabled={page === 0} onClick={() => setPage(value => Math.max(0, value - 1))}>Anterior</button><button type="button" disabled={page + 1 >= pages} onClick={() => setPage(value => Math.min(pages - 1, value + 1))}>Siguiente</button></div></div></>;
}
export function ReportsPage() {
  const token = getToken() ?? '';
  const [category, setCategory] = useState<Category>('resumen');
  const [mode, setMode] = useState<PeriodMode>('mes');
  const [reference, setReference] = useState(() => new Date());
  const [customFrom, setCustomFrom] = useState(() => dateKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [customTo, setCustomTo] = useState(() => dateKey(new Date()));
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [previousServices, setPreviousServices] = useState<ServiceRecord[]>([]);
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [clientFilter, setClientFilter] = useState('');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [driverFilter, setDriverFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [from, to] = rangeFor(mode, reference, customFrom, customTo);
  const titleRange = rangeName(mode, from, to, reference);
  const [previousFrom, previousTo] = from && to && to >= from ? previousRange(from, to) : ['', ''];
  useEffect(() => {
    if (!from || !to || to < from) { setError('La fecha final debe ser igual o posterior a la inicial.'); return; }
    let cancelled = false; setLoading(true); setError('');
    Promise.all([listServices(token, from, to), listServices(token, previousFrom, previousTo), listQuotes(token), listVehicles(token), listDrivers(token), listClients(token)])
      .then(([serviceRows, previousRows, quoteRows, vehicleRows, driverRows, clientRows]) => { if (!cancelled) { setServices(serviceRows); setPreviousServices(previousRows); setQuotes(quoteRows); setVehicles(vehicleRows); setDrivers(driverRows); setClients(clientRows); } })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudieron cargar los reportes.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [from, previousFrom, previousTo, to, token]);

  const vehicleById = useMemo(() => new Map(vehicles.map(vehicle => [String(vehicle.id), vehicle])), [vehicles]);
  const filters = { client: clientFilter, serviceType: serviceTypeFilter, vehicle: vehicleFilter, driver: driverFilter, status: statusFilter };
  const filteredServices = useMemo(() => filteredServiceRows(services, filters), [services, clientFilter, serviceTypeFilter, vehicleFilter, driverFilter, statusFilter]);
  const filteredPrevious = useMemo(() => filteredServiceRows(previousServices, filters), [previousServices, clientFilter, serviceTypeFilter, vehicleFilter, driverFilter, statusFilter]);
  const operatingServices = filteredServices.filter(service => service.status !== 'CANCELADO');
  const finalServices = filteredServices.filter(service => service.status === 'FINALIZADO');
  const canceledServices = filteredServices.filter(service => service.status === 'CANCELADO');
  const passengers = finalServices.reduce((total, service) => total + service.passengerCount, 0);
  const averageDuration = operatingServices.length ? operatingServices.reduce((total, service) => total + Math.max(0, new Date(service.endsAt).getTime() - new Date(service.startsAt).getTime()), 0) / operatingServices.length / 3_600_000 : 0;
  const prevOperating = filteredPrevious.filter(service => service.status !== 'CANCELADO').length;
  const serviceDelta = filteredServices.length - filteredPrevious.length;
  const quotesInRange = quotes.filter(quote => quote.createdAt.slice(0, 10) >= from && quote.createdAt.slice(0, 10) <= to)
    .filter(quote => !clientFilter || String(quote.clientId) === clientFilter)
    .filter(quote => !serviceTypeFilter || quote.serviceType === serviceTypeFilter)
    .filter(quote => !vehicleFilter || quote.requestedUnitType === vehicleById.get(vehicleFilter)?.unitType);
  const quoteAccepted = quotesInRange.filter(quote => quote.status === 'ACEPTADA').length;
  const quoteNotAccepted = quotesInRange.filter(quote => quote.status === 'RECHAZADA' || quote.status === 'VENCIDA').length;
  const quoteDecided = quoteAccepted + quoteNotAccepted;
  const quoteOpen = quotesInRange.length - quoteDecided;
  const conversion = percent(quoteAccepted, quoteDecided);
  const previousQuoteRows = quotes.filter(quote => quote.createdAt.slice(0, 10) >= previousFrom && quote.createdAt.slice(0, 10) <= previousTo)
    .filter(quote => !clientFilter || String(quote.clientId) === clientFilter)
    .filter(quote => !serviceTypeFilter || quote.serviceType === serviceTypeFilter)
    .filter(quote => !vehicleFilter || quote.requestedUnitType === vehicleById.get(vehicleFilter)?.unitType);
  const previousDecided = previousQuoteRows.filter(quote => ['ACEPTADA', 'RECHAZADA', 'VENCIDA'].includes(quote.status)).length;
  const previousConversion = percent(previousQuoteRows.filter(quote => quote.status === 'ACEPTADA').length, previousDecided);
  const conversionDelta = conversion - previousConversion;
  const weekCount = Math.max(1, Math.floor((monday(fromKey(to)).getTime() - monday(fromKey(from)).getTime()) / 604_800_000) + 1);
  const averagePerWeek = filteredServices.length / weekCount;
  const statusCounts = [
    { label: 'Finalizados', count: filteredServices.filter(item => item.status === 'FINALIZADO').length, color: '#287b50' },
    { label: 'En curso', count: filteredServices.filter(item => item.status === 'EN_CURSO').length, color: '#2e75a8' },
    { label: 'Programados', count: filteredServices.filter(item => ['PROGRAMADO', 'CONFIRMADO', 'PENDIENTE_ASIGNACION'].includes(item.status)).length, color: '#d69a2d' },
    { label: 'Cancelados', count: canceledServices.length, color: '#c4262d' },
  ];
  const serviceTypes = [...new Set([...services.map(item => item.serviceType), ...quotesInRange.map(item => item.serviceType)])].sort();
  const vehicleTypes = [...new Set(vehicles.map(item => item.unitType))];
  const vehicleTypeRows = useMemo(() => {
    const counts = new Map<string, number>(vehicleTypes.map(type => [type, 0]));
    for (const service of operatingServices) {
      const type = service.assignedVehicleId ? vehicleById.get(String(service.assignedVehicleId))?.unitType : service.requestedUnitType;
      const label = type || 'A coordinar'; counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return [...counts].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
  }, [operatingServices, vehicleById, vehicleTypes]);
  const fleetRows = useMemo(() => vehicles.map(vehicle => ({ ...vehicle, trips: operatingServices.filter(service => service.assignedVehicleId === vehicle.id).length })), [operatingServices, vehicles]);
  const driverRows = useMemo(() => drivers.map(driver => {
    const assigned = operatingServices.filter(service => service.assignedDriverId === driver.id);
    return { ...driver, trips: assigned.length, hours: assigned.reduce((total, service) => total + Math.max(0, new Date(service.endsAt).getTime() - new Date(service.startsAt).getTime()), 0) / 3_600_000 };
  }), [drivers, operatingServices]);
  const clientRows = useMemo(() => clients.map(client => {
    const clientQuotes = quotesInRange.filter(quote => quote.clientId === client.id);
    return { ...client, quotesCount: clientQuotes.length, accepted: clientQuotes.filter(quote => quote.status === 'ACEPTADA').length, serviceCount: filteredServices.filter(service => service.clientId === client.id).length };
  }).filter(client => client.quotesCount || client.serviceCount).sort((a, b) => b.serviceCount - a.serviceCount || b.quotesCount - a.quotesCount), [clients, filteredServices, quotesInRange]);
  const trends = useMemo(() => {
    const span = Math.max(1, Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86_400_000) + 1);
    const step = span > 70 ? 7 : span > 28 ? 7 : 1;
    const buckets = new Map<string, number>();
    for (let i = 0; i < span; i += step) { const key = dateKey(addDays(fromKey(from), i)); buckets.set(key, 0); }
    for (const service of filteredServices) { const date = service.startsAt.slice(0, 10); const key = step === 1 ? date : dateKey(addDays(fromKey(date), -((fromKey(date).getDay() + 6) % 7))); if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1); }
    return [...buckets].map(([key, value]) => ({ label: formatDate(fromKey(key), { day: 'numeric', month: 'short' }), value }));
  }, [filteredServices, from, to]);

  function movePeriod(direction: -1 | 1) {
    const next = new Date(reference); if (mode === 'mes') next.setMonth(next.getMonth() + direction, 1); else next.setDate(next.getDate() + direction * 7); setReference(next);
  }
  function exportCsv() {
    downloadCsv([['Reporte Turismo El Puente', titleRange], [], ['Indicador', 'Valor'], ['Servicios totales', filteredServices.length], ['Finalizados', finalServices.length], ['Cancelados', canceledServices.length], ['Pasajeros transportados en finalizados', passengers], ['Promedio por semana', averagePerWeek.toFixed(1)], ['Conversión de cotizaciones definidas (%)', quoteDecided ? `${conversion}%` : 'Sin cotizaciones definidas'], [], ['Viajes por tipo de vehículo', 'Cantidad'], ...vehicleTypeRows.map(row => [row.type, row.count]), [], ['Detalle de servicios'], ['Número', 'Cliente', 'Servicio', 'Vehículo asignado/recomendado', 'Conductor', 'Salida prevista', 'Estado'], ...filteredServices.map(row => [row.number, row.clientName, row.serviceType, row.assignedVehicleRegistration || row.requestedUnitType || 'A coordinar', row.assignedDriverName || 'A coordinar', row.startsAt, statusText[row.status]]), [], ['Cotizaciones'], ['Número', 'Cliente', 'Tipo', 'Estado', 'Creada'], ...quotesInRange.map(row => [row.number, row.clientName, row.serviceType, quoteStatusText[row.status], row.createdAt])], titleRange);
  }
  async function exportPdf() {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF(); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(18); pdf.text('Reporte de actividad', 15, 18);
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10); pdf.text(`Período: ${titleRange}`, 15, 27);
    const lines = [`Servicios totales: ${filteredServices.length}`, `Finalizados: ${finalServices.length}`, `Cancelados: ${canceledServices.length}`, `Pasajeros transportados: ${passengers}`, `Promedio semanal: ${averagePerWeek.toFixed(1)}`, `Conversión de cotizaciones definidas: ${quoteDecided ? `${conversion}%` : 'sin datos suficientes'}`, '', 'Viajes por tipo de vehículo:', ...vehicleTypeRows.map(row => `• ${row.type}: ${row.count}`), '', 'Montos, costos, kilómetros e incidencias: sin datos registrados.'];
    let y = 37; for (const line of lines) { if (y > 275) { pdf.addPage(); y = 18; } pdf.text(line, 15, y); y += line ? 7 : 4; }
    pdf.save(`reporte-${titleRange.replace(/[^a-z0-9-]+/gi, '-')}.pdf`);
  }

  const serviceColumns: TableColumn<ServiceRecord>[] = [
    { key: 'number', label: 'SERVICIO', value: row => row.number }, { key: 'client', label: 'CLIENTE', value: row => row.clientName },
    { key: 'type', label: 'TIPO', value: row => row.serviceType }, { key: 'vehicle', label: 'VEHÍCULO', value: row => row.assignedVehicleRegistration || row.requestedUnitType || 'A coordinar' },
    { key: 'driver', label: 'CONDUCTOR', value: row => row.assignedDriverName || 'A coordinar' },
    { key: 'date', label: 'SALIDA PREVISTA', value: row => row.startsAt }, { key: 'status', label: 'ESTADO', value: row => statusText[row.status] },
  ];
  const fleetColumns: TableColumn<(typeof fleetRows)[number]>[] = [
    { key: 'registration', label: 'PATENTE', value: row => row.registration }, { key: 'type', label: 'TIPO', value: row => row.unitType },
    { key: 'status', label: 'ESTADO', value: row => row.status }, { key: 'trips', label: 'VIAJES', value: row => row.trips },
  ];
  const driverColumns: TableColumn<(typeof driverRows)[number]>[] = [
    { key: 'name', label: 'CONDUCTOR', value: row => row.fullName }, { key: 'dni', label: 'DNI', value: row => row.dni },
    { key: 'trips', label: 'VIAJES', value: row => row.trips }, { key: 'hours', label: 'HORAS PROGRAMADAS', value: row => row.hours.toFixed(1) },
  ];
  const clientColumns: TableColumn<(typeof clientRows)[number]>[] = [
    { key: 'name', label: 'CLIENTE', value: row => row.name }, { key: 'quotes', label: 'COTIZACIONES', value: row => row.quotesCount },
    { key: 'accepted', label: 'ACEPTADAS', value: row => row.accepted }, { key: 'services', label: 'SERVICIOS', value: row => row.serviceCount },
  ];
  const categories = categoryItems.filter(item => item.id !== 'resumen');
  const showEmpty = (title: string, detail: string, icon: typeof FileText) => { const Icon = icon; return <div className="report-data-empty"><Icon size={26} /><strong>{title}</strong><p>{detail}</p></div>; };

  return <>
    <section className="clients-heading reports-heading"><div><div className="eyebrow"><i /> ANALÍTICA DE LA OPERACIÓN</div><h1>Reportes</h1><p>Indicadores calculados con servicios, cotizaciones, flota y conductores registrados.</p></div><div className="reports-export-group"><button className="secondary-button" onClick={exportPdf} disabled={loading || Boolean(error)}><FileText size={15} /> PDF</button><button className="primary reports-export" onClick={exportCsv} disabled={loading || Boolean(error)} title="Archivo CSV compatible con Excel"><Download size={15} /> Excel</button></div></section>
    <section className="reports-panel">
      <div className="reports-toolbar"><div className="reports-period-toggle" role="group" aria-label="Período del reporte">{(['mes', 'semana', 'rango'] as PeriodMode[]).map(item => <button key={item} className={mode === item ? 'active' : ''} type="button" aria-pressed={mode === item} onClick={() => setMode(item)}>{item === 'mes' ? 'Mes' : item === 'semana' ? 'Semana' : 'Rango'}</button>)}</div>{mode === 'rango' ? <div className="reports-date-range"><label>Desde<input type="date" value={customFrom} onChange={event => setCustomFrom(event.target.value)} /></label><label>Hasta<input type="date" value={customTo} onChange={event => setCustomTo(event.target.value)} /></label></div> : <div className="reports-period-nav"><button type="button" onClick={() => movePeriod(-1)} aria-label="Período anterior">←</button><strong><CalendarDays size={14} />{titleRange}</strong><button type="button" onClick={() => movePeriod(1)} aria-label="Período siguiente">→</button></div>}</div>
      <div className="reports-filters"><label>Cliente<select value={clientFilter} onChange={event => setClientFilter(event.target.value)}><option value="">Todos</option>{clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}</select></label><label>Tipo de servicio<select value={serviceTypeFilter} onChange={event => setServiceTypeFilter(event.target.value)}><option value="">Todos</option>{serviceTypes.map(type => <option key={type}>{type}</option>)}</select></label><label>Vehículo<select value={vehicleFilter} onChange={event => setVehicleFilter(event.target.value)}><option value="">Todos</option>{vehicles.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.registration} · {vehicle.unitType}</option>)}</select></label><label>Conductor<select value={driverFilter} onChange={event => setDriverFilter(event.target.value)}><option value="">Todos</option>{drivers.map(driver => <option key={driver.id} value={driver.id}>{driver.fullName}</option>)}</select></label><label>Estado del servicio<select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">Todos</option>{Object.entries(statusText).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
      <nav className="reports-categories" aria-label="Categorías de reportes">{categoryItems.map(item => { const Icon = item.icon; return <button type="button" className={category === item.id ? 'active' : ''} key={item.id} onClick={() => setCategory(item.id)}><Icon size={14} />{item.name}</button>; })}</nav>
      {error ? <div className="inline-error" role="alert">{error}</div> : loading ? <div className="table-empty">Calculando reportes…</div> : <>
        {category === 'resumen' && <>
          <div className="report-metric-grid">
            <Metric icon={CalendarDays} label="Servicios totales" value={filteredServices.length} detail={`${serviceDelta > 0 ? '+' : ''}${serviceDelta} vs. período anterior`} />
            <Metric icon={CheckCircle2} label="Finalizados" value={finalServices.length} detail={`${passengers} pasajeros transportados`} />
            <Metric icon={Clock3} label="Promedio por semana" value={averagePerWeek.toFixed(1)} detail={`Duración programada media: ${averageDuration.toFixed(1)} h`} />
            <Metric icon={TrendingUp} label="Conversión de cotizaciones" value={quoteDecided ? `${conversion}%` : '—'} detail={quoteDecided ? `${conversionDelta >= 0 ? '+' : ''}${conversionDelta} puntos vs. período anterior` : 'Sin cotizaciones definidas'} />
          </div>
          <div className="reports-chart-grid"><section className="report-card"><header><div><span className="eyebrow">OPERACIÓN</span><h2>Servicios en el período</h2></div><span className="report-unit">{titleRange}</span></header><TrendLine rows={buildTrend(filteredServices, from, to)} /></section><section className="report-card"><header><div><span className="eyebrow">ESTADOS</span><h2>Distribución de servicios</h2></div></header><StatusDonut counts={statusCounts} /></section></div>
          <section className="report-card report-category-shortcuts"><header><div><span className="eyebrow">EXPLORAR</span><h2>Categorías de reportes</h2></div></header><div className="report-shortcut-grid">{categories.map(item => { const Icon = item.icon; return <button key={item.id} type="button" onClick={() => setCategory(item.id)}><Icon size={18} /><strong>{item.name}</strong><span>Ver indicadores y detalle →</span></button>; })}</div></section>
        </>}
        {category === 'operativos' && <ReportSection title="Reportes operativos" description="Volumen, estado, pasajeros y horarios registrados."><div className="report-metric-grid"><Metric icon={CalendarDays} label="Servicios totales" value={filteredServices.length} detail={`${serviceDelta > 0 ? '+' : ''}${serviceDelta} vs. período anterior`} /><Metric icon={CheckCircle2} label="Finalizados" value={finalServices.length} detail={`${passengers} pasajeros transportados`} /><Metric icon={ClipboardList} label="Cancelados" value={canceledServices.length} detail="Sin mezclar con finalizados" /><Metric icon={Clock3} label="Duración prevista media" value={averageDuration ? fmtHours(averageDuration) : '—'} detail="Calculada con inicio y fin programados" /></div><div className="reports-chart-grid"><section className="report-card"><header><div><span className="eyebrow">TENDENCIA</span><h2>Servicios por semana</h2></div></header><TrendLine rows={buildTrend(filteredServices, from, to)} /></section><section className="report-card"><header><div><span className="eyebrow">HORARIOS REALES</span><h2>Demoras</h2></div></header>{showEmpty('Todavía no se pueden calcular demoras', 'El sistema registra horarios programados, pero todavía no guarda la hora real de salida y finalización de cada viaje.', Clock3)}</section></div><section className="report-card"><header><div><span className="eyebrow">DETALLE</span><h2>Servicios</h2></div></header><DataTable rows={filteredServices} columns={serviceColumns} empty="No hay servicios para estos filtros." /></section></ReportSection>}
        {category === 'flota' && <ReportSection title="Reportes de flota" description="Viajes asignados por tipo y por unidad registrada."><div className="report-metric-grid"><Metric icon={BusFront} label="Unidades con viajes" value={fleetRows.filter(row => row.trips > 0).length} detail={`de ${vehicles.length} vehículos registrados`} /><Metric icon={BarChart3} label="Viajes con unidad asignada" value={fleetRows.reduce((sum, row) => sum + row.trips, 0)} detail="En el período seleccionado" /></div><section className="report-card"><header><div><span className="eyebrow">RITMO DE TRABAJO</span><h2>Viajes por tipo de vehículo</h2></div><span className="report-unit">{mode === 'mes' ? 'Mes' : mode === 'semana' ? 'Semana' : 'Rango'} · {titleRange}</span></header><HorizontalBars rows={vehicleTypeRows.map(row => ({ label: row.type, value: row.count }))} noun="viajes" /></section><section className="report-card"><header><div><span className="eyebrow">UNIDADES</span><h2>Viajes por vehículo</h2></div></header><DataTable rows={fleetRows} columns={fleetColumns} empty="No hay vehículos registrados para mostrar." /></section><p className="report-footnote">Estos datos muestran servicios asignados. No se informa un porcentaje de utilización de horas porque todavía no hay disponibilidad operativa ni horarios reales registrados.</p></ReportSection>}
        {category === 'comercial' && <ReportSection title="Reportes comerciales y de clientes" description="Actividad de cotizaciones, conversión y servicios por cliente."><div className="report-metric-grid"><Metric icon={ClipboardList} label="Cotizaciones" value={quotesInRange.length} detail={`${quoteOpen} todavía abiertas`} /><Metric icon={CheckCircle2} label="Aceptadas" value={quoteAccepted} detail={quoteDecided ? `${percent(quoteAccepted, quoteDecided)}% de las definidas` : 'Sin definiciones registradas'} /><Metric icon={TrendingUp} label="No aceptadas" value={quoteNotAccepted} detail="Rechazadas o vencidas" /></div><section className="report-card"><header><div><span className="eyebrow">CONVERSIÓN</span><h2>Resultado de cotizaciones</h2></div><span className="report-unit">El porcentaje excluye cotizaciones abiertas</span></header>{quoteDecided ? <div className="conversion-report"><div className="conversion-bar"><i style={{ width: `${conversion}%` }} /></div><div><span>Aceptadas <b>{quoteAccepted} ({conversion}%)</b></span><span>Rechazadas o vencidas <b>{quoteNotAccepted} ({percent(quoteNotAccepted, quoteDecided)}%)</b></span></div></div> : showEmpty('Sin cotizaciones definidas', 'Para calcular conversión, se necesitan cotizaciones aceptadas, rechazadas o vencidas.', ClipboardList)}</section><section className="report-card"><header><div><span className="eyebrow">CLIENTES</span><h2>Actividad por cliente</h2></div></header><DataTable rows={clientRows} columns={clientColumns} empty="No hay actividad comercial o servicios para estos filtros." /></section><section className="report-card report-no-money"><WalletCards size={20} /><div><span className="eyebrow">MONTOS</span><h2>Sin facturación registrada</h2><p>Se puede ver el importe cotizado en Cotizaciones, pero no equivale a ingreso generado ni cobrado.</p></div></section></ReportSection>}
        {category === 'economicos' && <ReportSection title="Reportes económicos" description="Facturación, costos e ingresos asociados a los servicios.">{showEmpty('Todavía no hay datos económicos', 'Para calcular facturación e ingresos, hay que registrar facturas y pagos. Para costos y rentabilidad, también hay que registrar gastos asociados a cada servicio.', WalletCards)}<section className="report-card report-no-money"><span>Datos necesarios: importe facturado, pagos recibidos, saldo pendiente, costos operativos y notas de crédito.</span></section></ReportSection>}
        {category === 'conductores' && <ReportSection title="Reportes de conductores" description="Servicios y horas programadas por conductor."><div className="report-metric-grid"><Metric icon={Users} label="Conductores registrados" value={drivers.length} detail={`${drivers.filter(driver => driver.active).length} activos`} /><Metric icon={Clock3} label="Viajes con conductor" value={driverRows.reduce((sum, row) => sum + row.trips, 0)} detail="Según asignaciones de servicio" /></div><section className="report-card"><header><div><span className="eyebrow">ACTIVIDAD</span><h2>Servicios y horas previstas por conductor</h2></div></header><DataTable rows={driverRows} columns={driverColumns} empty="No hay conductores registrados para mostrar." /></section><p className="report-footnote">Las horas son duración programada, no horas reales trabajadas. Para medir demoras o jornada real, hay que registrar salida y finalización reales.</p></ReportSection>}
        {category === 'incidencias' && <ReportSection title="Reportes de incidencias" description="Cantidad, clasificación y seguimiento de incidentes operativos.">{showEmpty('Todavía no se registran incidencias', 'Hace falta incorporar un registro de incidencias con fecha, servicio, vehículo o conductor, categoría, gravedad, descripción y estado para construir estos reportes.', Wrench)}</ReportSection>}
      </>}
    </section>
  </>;
}
function Metric({ icon: Icon, label, value, detail }: { icon: typeof CalendarDays; label: string; value: string | number; detail: string }) { return <article className="report-metric"><span className="report-metric-icon"><Icon size={18} /></span><div><small>{label}</small><strong>{value}</strong><span>{detail}</span></div></article>; }
function ReportSection({ title, description, children }: { title: string; description: string; children: ReactNode }) { return <div className="report-section"><header><div><h2>{title}</h2><p>{description}</p></div></header>{children}</div>; }
function HorizontalBars({ rows, noun }: { rows: { label: string; value: number }[]; noun: string }) {
  const maximum = Math.max(1, ...rows.map(row => row.value));
  if (!rows.some(row => row.value > 0)) return <div className="report-empty">No hay viajes asignados para estos filtros.</div>;
  return <div className="vehicle-type-bars">{rows.map(row => <div className="vehicle-type-bar" key={row.label}><div><strong>{row.label}</strong><b>{row.value} {noun}</b></div><div className="vehicle-type-track"><span style={{ width: `${row.value ? Math.max(3, row.value / maximum * 100) : 0}%` }} /></div></div>)}</div>;
}
function TrendLine({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map(row => row.value));
  const points = rows.map((row, index) => `${rows.length < 2 ? 50 : 8 + index * 84 / (rows.length - 1)},${82 - row.value / max * 66}`).join(' ');
  return rows.length ? <div className="report-line-chart"><svg viewBox="0 0 100 90" preserveAspectRatio="none" role="img" aria-label="Tendencia de servicios"><polyline points={points} fill="none" stroke="#c4262d" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />{rows.map((row, index) => <circle key={`${row.label}-${index}`} cx={rows.length < 2 ? 50 : 8 + index * 84 / (rows.length - 1)} cy={82 - row.value / max * 66} r="2" fill="#c4262d" />)}</svg><div className="report-line-labels">{rows.filter((_, index) => index === 0 || index === rows.length - 1 || index % Math.ceil(rows.length / 6) === 0).map(row => <small key={row.label}>{row.label}</small>)}</div></div> : <div className="report-empty">No hay servicios en este período.</div>;
}
function StatusDonut({ counts }: { counts: { label: string; count: number; color: string }[] }) {
  const total = counts.reduce((sum, item) => sum + item.count, 0); let cursor = 0;
  const stops = counts.map(item => { const start = cursor; cursor += total ? item.count / total * 100 : 0; return `${item.color} ${start}% ${cursor}%`; });
  return <div className="report-status-chart"><div className="report-donut" style={{ background: total ? `conic-gradient(${stops.join(',')})` : '#e8edf1' }}><strong>{total}</strong><small>servicios</small></div><div className="report-status-legend">{counts.map(item => <div key={item.label}><i style={{ background: item.color }} /><span>{item.label}</span><b>{item.count}</b></div>)}</div></div>;
}
function buildTrend(rows: ServiceRecord[], from: string, to: string) {
  if (!from || !to || to < from) return [];
  const days = Math.max(1, Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86_400_000) + 1);
  const step = days > 42 ? 7 : 1; const buckets = new Map<string, number>();
  for (let i = 0; i < days; i += step) { const date = addDays(fromKey(from), i); const key = dateKey(step === 7 ? monday(date) : date); buckets.set(key, 0); }
  for (const service of rows) { const date = fromKey(service.startsAt.slice(0, 10)); const key = dateKey(step === 7 ? monday(date) : date); if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1); }
  return [...buckets].map(([key, value]) => ({ label: formatDate(fromKey(key), { day: 'numeric', month: 'short' }), value }));
}
