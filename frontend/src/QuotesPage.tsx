import { Check, ClipboardList, Clock3, FileDown, Pencil, Plus, Search, Send, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Client, convertQuote, createQuote, getToken, listClients, listQuotes, QuoteInput, QuoteRecord, QuoteSource, QuoteStatus, TripType, updateQuote } from './auth';

const statuses: { value: QuoteStatus; label: string }[] = [
  { value: 'NUEVA', label: 'Nueva' }, { value: 'EN_ANALISIS', label: 'En análisis' }, { value: 'PRESUPUESTADA', label: 'Presupuestada' },
  { value: 'ENVIADA', label: 'Enviada' }, { value: 'ACEPTADA', label: 'Aceptada' }, { value: 'RECHAZADA', label: 'Rechazada' }, { value: 'VENCIDA', label: 'Vencida' },
];
const sources: { value: QuoteSource; label: string }[] = [
  { value: 'LLAMADA', label: 'Llamada' }, { value: 'WHATSAPP', label: 'WhatsApp' }, { value: 'EMAIL', label: 'Email' },
  { value: 'FORMULARIO_WEB', label: 'Formulario web' }, { value: 'CARGA_MANUAL', label: 'Carga manual' },
];
const trips: { value: TripType; label: string }[] = [
  { value: 'IDA', label: 'Ida' }, { value: 'IDA_Y_VUELTA', label: 'Ida y vuelta' }, { value: 'A_DISPOSICION', label: 'A disposición' },
];
const statusLabel = (status: QuoteStatus) => statuses.find(item => item.value === status)?.label ?? status;
const fmt = (value: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-AR', options).format(new Date(value));
const localDateTimeInput = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
const defaultQuote = (): QuoteInput => {
  const start = new Date(); start.setMinutes(0, 0, 0); start.setHours(start.getHours() + 1);
  const end = new Date(start); end.setHours(end.getHours() + 2);
  return { clientId: 0, source: 'CARGA_MANUAL', serviceType: '', tripType: 'IDA', startsAt: localDateTimeInput(start), endsAt: localDateTimeInput(end), origin: '', destination: '', intermediateStops: '', passengerCount: 1, luggageCount: 0, requestedUnitType: '', quotedAmount: null, currency: 'ARS', commercialTerms: '', validUntil: null, status: 'NUEVA', internalObservations: '' };
};
const sourceLabel = (source: QuoteSource) => sources.find(item => item.value === source)?.label ?? source;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
const tripLabel = (trip: TripType) => trips.find(item => item.value === trip)?.label ?? trip;
function printQuote(quote: QuoteRecord) {
  const documentWindow = window.open('', '_blank', 'popup,width=900,height=1000');
  if (!documentWindow) return;
  const money = quote.quotedAmount == null ? 'A presupuestar' : `${quote.currency} ${quote.quotedAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
  const date = (value: string) => fmt(value, { day: '2-digit', month: 'long', year: 'numeric' });
  const value = (input: string | null | undefined) => escapeHtml(input?.trim() || 'A coordinar');
  documentWindow.document.open();
  documentWindow.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cotización ${escapeHtml(quote.number)} · Turismo El Puente</title><style>
    @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Montserrat:wght@400;500;600;700;800&display=swap');
    *{box-sizing:border-box}body{margin:0;background:#eef1f4;color:#152b40;font:14px Montserrat,Arial,sans-serif}.toolbar{position:sticky;top:0;display:flex;justify-content:center;gap:10px;padding:14px;background:#091a2b}.toolbar button{border:0;border-radius:6px;padding:10px 16px;background:#c4262d;color:#fff;font:700 13px Montserrat,Arial;cursor:pointer}.toolbar button.secondary{background:#fff;color:#152b40}.sheet{width:min(850px,calc(100% - 32px));min-height:1000px;margin:28px auto;padding:48px 58px;background:#fff;box-shadow:0 10px 38px #13273b1c}.brand{display:flex;align-items:center;gap:15px}.brand img{width:78px;height:58px;object-fit:contain}.brand strong{display:block;font-size:16px;letter-spacing:.1em}.brand small{display:block;margin-top:5px;color:#7a8795;font-size:10px;letter-spacing:.34em}.topline{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #c4262d;padding-bottom:20px}.ref{text-align:right}.ref small{display:block;color:#798899;font-size:10px;font-weight:700;letter-spacing:.12em}.ref strong{display:block;margin-top:6px;font:800 24px 'Barlow Condensed',Arial;color:#10283e}.title{margin:34px 0 7px;font:800 38px 'Barlow Condensed',Arial;text-transform:uppercase;color:#091a2b}.subtitle{margin:0;color:#768697;font-size:12px}.status{display:inline-block;margin-top:18px;border-radius:30px;padding:7px 13px;background:#edf4f8;color:#315c78;font-size:10px;font-weight:800;text-transform:uppercase}.section{margin-top:30px}.section h2{margin:0 0 13px;border-bottom:1px solid #dce3e8;padding-bottom:9px;color:#c4262d;font-size:11px;letter-spacing:.14em;text-transform:uppercase}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 28px}.item small{display:block;margin-bottom:5px;color:#8290a0;font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.item strong{display:block;color:#1b344b;font-size:13px;line-height:1.55;white-space:pre-wrap}.route{display:grid;grid-template-columns:1fr 34px 1fr;align-items:center;gap:12px;border-radius:8px;padding:17px;background:#f4f7f9}.route-arrow{text-align:center;color:#c4262d;font-size:24px}.amount{display:flex;align-items:flex-end;justify-content:space-between;border-radius:8px;padding:18px 20px;background:#0d263d;color:#fff}.amount small{font-size:10px;letter-spacing:.12em;text-transform:uppercase}.amount strong{font:800 26px 'Barlow Condensed',Arial}.terms{min-height:44px;color:#40566c;font-size:12px;line-height:1.7;white-space:pre-wrap}.validity{margin-top:12px;color:#718093;font-size:11px}.note{margin-top:46px;border-top:1px solid #dce3e8;padding-top:16px;color:#778596;font-size:10px;line-height:1.7}.footer{display:flex;justify-content:space-between;margin-top:32px;color:#8090a0;font-size:9px}.footer b{color:#c4262d}@media print{body{background:#fff}.toolbar{display:none}.sheet{width:auto;min-height:0;margin:0;padding:22mm 19mm;box-shadow:none}@page{size:A4;margin:0}}
    </style></head><body><div class="toolbar"><button class="secondary" onclick="window.close()">Cerrar</button><button onclick="window.print()">Imprimir / Guardar PDF</button></div><main class="sheet"><header class="topline"><div class="brand"><img src="${window.location.origin}/tep-logo.png" alt="TEP"><div><strong>TURISMO EL PUENTE</strong><small>S. A.</small></div></div><div class="ref"><small>COTIZACIÓN</small><strong>${escapeHtml(quote.number)}</strong></div></header><h1 class="title">Propuesta de transporte</h1><p class="subtitle">Gracias por considerar a Turismo El Puente para su viaje.</p><span class="status">${escapeHtml(statusLabel(quote.status))}</span>
    <section class="section"><h2>Cliente</h2><div class="grid"><div class="item"><small>Cliente</small><strong>${value(quote.clientName)}</strong></div><div class="item"><small>Tipo de servicio</small><strong>${value(quote.serviceType)}</strong></div></div></section>
    <section class="section"><h2>Detalles del viaje</h2><div class="grid"><div class="item"><small>Salida</small><strong>${date(quote.startsAt)} · ${escapeHtml(quote.startsAt.slice(11,16))} hs</strong></div><div class="item"><small>Regreso / fin estimado</small><strong>${date(quote.endsAt)} · ${escapeHtml(quote.endsAt.slice(11,16))} hs</strong></div></div><div class="route" style="margin-top:18px"><div class="item"><small>Origen</small><strong>${value(quote.origin)}</strong></div><div class="route-arrow">→</div><div class="item"><small>Destino</small><strong>${value(quote.destination)}</strong></div></div>${quote.intermediateStops?.trim() ? `<div class="item" style="margin-top:15px"><small>Paradas intermedias</small><strong>${value(quote.intermediateStops)}</strong></div>` : ''}<div class="grid" style="margin-top:19px"><div class="item"><small>Modalidad</small><strong>${escapeHtml(tripLabel(quote.tripType))}</strong></div><div class="item"><small>Pasajeros</small><strong>${quote.passengerCount}</strong></div><div class="item"><small>Unidad solicitada</small><strong>${value(quote.requestedUnitType)}</strong></div></div></section>
    <section class="section"><h2>Importe de la propuesta</h2><div class="amount"><small>Valor cotizado</small><strong>${escapeHtml(money)}</strong></div>${quote.validUntil ? `<div class="validity">Esta propuesta tiene vigencia hasta el ${date(`${quote.validUntil}T12:00:00`)}.</div>` : ''}</section>
    ${quote.commercialTerms?.trim() ? `<section class="section"><h2>Condiciones comerciales</h2><div class="terms">${value(quote.commercialTerms)}</div></section>` : ''}
    <p class="note">La asignación de vehículo y conductor se confirma al programar el servicio. Para aceptar esta propuesta, comunicate con nuestro equipo comercial indicando el número de cotización.</p><footer class="footer"><span><b>Turismo El Puente S. A.</b> · Transporte turístico y corporativo</span><span>${escapeHtml(quote.number)}</span></footer></main><script>window.addEventListener('load',()=>setTimeout(()=>window.print(),350))</script></body></html>`);
  documentWindow.document.close();
}

export function QuotesPage({ onOpenServices }: { onOpenServices: () => void }) {
  const token = getToken() ?? '';
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<QuoteRecord | null>(null);
  const [draft, setDraft] = useState<QuoteInput>(defaultQuote());
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    listClients(token).then(rows => { if (!cancelled) setClients(rows); })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudieron cargar los clientes.'); });
    return () => { cancelled = true; };
  }, [token]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listQuotes(token, search, statusFilter).then(rows => { if (!cancelled) { setQuotes(rows); setError(''); } })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudieron cargar las cotizaciones.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token, search, statusFilter, refresh]);

  function openCreate() { setEditing(null); setDraft(defaultQuote()); setError(''); setSuccess(''); setModal(true); }
  function openEdit(quote: QuoteRecord) {
    setEditing(quote);
    setDraft({ clientId: quote.clientId, source: quote.source, serviceType: quote.serviceType, tripType: quote.tripType,
      startsAt: quote.startsAt, endsAt: quote.endsAt, origin: quote.origin, destination: quote.destination,
      intermediateStops: quote.intermediateStops ?? '', passengerCount: quote.passengerCount, luggageCount: quote.luggageCount,
      requestedUnitType: quote.requestedUnitType ?? '', quotedAmount: quote.quotedAmount, currency: quote.currency,
      commercialTerms: quote.commercialTerms ?? '', validUntil: quote.validUntil, status: quote.status,
      internalObservations: quote.internalObservations ?? '' });
    setError(''); setSuccess(''); setModal(true);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSuccess('');
    if (!draft.clientId) { setError('Elegí un cliente para la cotización.'); return; }
    if (new Date(draft.endsAt).getTime() <= new Date(draft.startsAt).getTime()) { setError('El regreso o fin estimado debe ser posterior a la salida.'); return; }
    setSaving(true);
    try {
      if (editing) await updateQuote(token, editing.id, draft); else await createQuote(token, draft);
      setModal(false); setRefresh(value => value + 1);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo guardar la cotización.'); }
    finally { setSaving(false); }
  }
  async function convert(quote: QuoteRecord) {
    setError(''); setSuccess(''); setConverting(quote.id);
    try {
      const result = await convertQuote(token, quote.id);
      setRefresh(value => value + 1);
      setSuccess(`${quote.number} se convirtió en ${result.convertedServiceNumber}. Quedó pendiente de asignación.`);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo convertir la cotización.'); }
    finally { setConverting(null); }
  }

  return <>
    <section className="clients-heading quotes-heading"><div><div className="eyebrow"><i /> COMERCIAL</div><h1>Cotizaciones</h1><p>Registrá solicitudes, cargá importes y seguí su estado.</p></div><button className="primary new-client" onClick={openCreate}><Plus size={16} /> Nueva cotización</button></section>
    <section className="clients-panel quotes-panel">
      <div className="clients-toolbar"><label className="search-box"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar número, cliente, servicio o recorrido" aria-label="Buscar cotizaciones" /></label><select className="quotes-filter" aria-label="Filtrar cotizaciones por estado" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">Todos los estados</option>{statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select><span className="record-count">{quotes.length} {quotes.length === 1 ? 'cotización' : 'cotizaciones'}</span></div>
      {error && !modal && <div className="inline-error" role="alert">{error}</div>}
      {success && <div className="quote-success" role="status"><Check size={15} />{success}<button type="button" onClick={onOpenServices}>Ir a Servicios</button></div>}
      {loading ? <div className="table-empty">Cargando cotizaciones…</div> : quotes.length === 0 ? <div className="table-empty"><ClipboardList size={25} /><strong>{search || statusFilter ? 'No hay resultados' : 'Todavía no hay cotizaciones'}</strong><span>{search || statusFilter ? 'Probá con otros filtros o términos de búsqueda.' : 'Cargá la primera solicitud para empezar a hacer seguimiento.'}</span>{!search && !statusFilter && <button className="text-action" onClick={openCreate}>Nueva cotización <span>→</span></button>}</div> : <div className="table-scroll"><table className="clients-table quotes-table"><thead><tr><th>COTIZACIÓN</th><th>CLIENTE</th><th>SERVICIO</th><th>SALIDA</th><th>RECORRIDO</th><th>IMPORTE</th><th>ESTADO</th><th aria-label="Acciones" /></tr></thead><tbody>{quotes.map(quote => <tr key={quote.id}>
        <td><strong>{quote.number}</strong><small>{sourceLabel(quote.source)}{quote.validUntil ? ` · válida hasta ${quote.validUntil}` : ''}</small></td>
        <td>{quote.clientName}</td><td>{quote.serviceType}<small>{quote.passengerCount} pasajeros · {quote.requestedUnitType || 'Unidad a definir'}</small></td>
        <td>{fmt(quote.startsAt, { day: '2-digit', month: 'short', year: 'numeric' })}<small>{quote.startsAt.slice(11, 16)} a {quote.endsAt.slice(11, 16)}</small></td>
        <td>{quote.origin}<small>→ {quote.destination}</small></td><td>{quote.quotedAmount == null ? 'A presupuestar' : `${quote.currency} ${quote.quotedAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`}</td>
        <td><span className={`quote-status quote-${quote.status.toLowerCase()}`}>{statusLabel(quote.status)}</span>{quote.convertedServiceNumber && <small>Servicio {quote.convertedServiceNumber}</small>}</td>
        <td><div className="row-actions"><button title="Generar PDF" aria-label={`Generar PDF de ${quote.number}`} onClick={() => printQuote(quote)}><FileDown size={15} /></button><button title="Editar cotización" aria-label={`Editar ${quote.number}`} disabled={Boolean(quote.convertedServiceId)} onClick={() => openEdit(quote)}><Pencil size={15} /></button>{quote.convertedServiceId ? <button title="Abrir Servicios" aria-label={`Abrir ${quote.convertedServiceNumber}`} onClick={onOpenServices}><Send size={15} /></button> : quote.status === 'ACEPTADA' ? <button title="Convertir en servicio" aria-label={`Convertir ${quote.number} en servicio`} disabled={converting === quote.id} onClick={() => convert(quote)}><Check size={15} /></button> : null}</div></td>
      </tr>)}</tbody></table></div>}
    </section>
    <footer className="app-footer"><span>Turismo El Puente S. A.</span><span>Las cotizaciones aceptadas pasan a Servicios pendientes de asignación.</span></footer>
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving) setModal(false); }}><section className="client-modal quote-modal" role="dialog" aria-modal="true" aria-labelledby="quote-form-title">
      <header className="modal-header"><div><div className="eyebrow"><Clock3 size={12} /> SEGUIMIENTO COMERCIAL</div><h2 id="quote-form-title">{editing ? `Editar ${editing.number}` : 'Nueva cotización'}</h2></div><button className="modal-close" type="button" onClick={() => !saving && setModal(false)} aria-label="Cerrar"><X size={18} /></button></header>
      <form onSubmit={save} className="client-form">
        <label className="form-field full-field">Cliente<select value={draft.clientId || ''} onChange={event => setDraft({ ...draft, clientId: Number(event.target.value) })} required><option value="">Seleccionar cliente…</option>{clients.filter(client => client.active || client.id === editing?.clientId).map(client => <option key={client.id} value={client.id}>{client.name}{client.active ? '' : ' · Inactivo'}</option>)}</select>{clients.length === 0 && <small className="field-hint">Primero cargá un cliente en Clientes.</small>}</label>
        <label className="form-field">Ingreso por<select value={draft.source} onChange={event => setDraft({ ...draft, source: event.target.value as QuoteSource })}>{sources.map(source => <option key={source.value} value={source.value}>{source.label}</option>)}</select></label>
        <label className="form-field">Estado<select value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value as QuoteStatus })}>{statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label className="form-field">Tipo de servicio<input list="quote-service-types" value={draft.serviceType} onChange={event => setDraft({ ...draft, serviceType: event.target.value })} required maxLength={80} placeholder="Corporativo, aeropuerto…" /><datalist id="quote-service-types"><option>Corporativo</option><option>Turismo receptivo</option><option>Evento o congreso</option><option>Transfer aeroportuario</option><option>Excursión</option><option>Servicio especial</option></datalist></label>
        <label className="form-field">Tipo de viaje<select value={draft.tripType} onChange={event => setDraft({ ...draft, tripType: event.target.value as TripType })}>{trips.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label className="form-field">Salida<input type="datetime-local" value={draft.startsAt} onChange={event => setDraft({ ...draft, startsAt: event.target.value })} required /></label>
        <label className="form-field">Regreso / fin estimado<input type="datetime-local" value={draft.endsAt} onChange={event => setDraft({ ...draft, endsAt: event.target.value })} required /></label>
        <label className="form-field">Origen<input value={draft.origin} onChange={event => setDraft({ ...draft, origin: event.target.value })} required maxLength={240} /></label>
        <label className="form-field">Destino<input value={draft.destination} onChange={event => setDraft({ ...draft, destination: event.target.value })} required maxLength={240} /></label>
        <label className="form-field">Pasajeros<input type="number" min={1} value={draft.passengerCount} onChange={event => setDraft({ ...draft, passengerCount: Number(event.target.value) })} required /></label>
        <label className="form-field">Equipajes<input type="number" min={0} value={draft.luggageCount} onChange={event => setDraft({ ...draft, luggageCount: Number(event.target.value) })} required /></label>
        <label className="form-field">Unidad solicitada<input value={draft.requestedUnitType ?? ''} onChange={event => setDraft({ ...draft, requestedUnitType: event.target.value })} maxLength={60} placeholder="Opcional" /></label>
        <label className="form-field">Vigencia hasta<input type="date" value={draft.validUntil ?? ''} onChange={event => setDraft({ ...draft, validUntil: event.target.value || null })} /></label>
        <label className="form-field">Importe presupuestado<input type="number" min={0} step="0.01" value={draft.quotedAmount ?? ''} onChange={event => setDraft({ ...draft, quotedAmount: event.target.value ? Number(event.target.value) : null })} /></label>
        <label className="form-field">Moneda<select value={draft.currency} onChange={event => setDraft({ ...draft, currency: event.target.value })}><option value="ARS">ARS · Pesos</option><option value="USD">USD · Dólares</option></select></label>
        <label className="form-field full-field">Paradas intermedias<textarea value={draft.intermediateStops ?? ''} onChange={event => setDraft({ ...draft, intermediateStops: event.target.value })} rows={2} maxLength={1500} /></label>
        <label className="form-field full-field">Condiciones comerciales<textarea value={draft.commercialTerms ?? ''} onChange={event => setDraft({ ...draft, commercialTerms: event.target.value })} rows={2} maxLength={2000} placeholder="Forma de pago, alcance y condiciones…" /></label>
        <label className="form-field full-field">Observaciones internas<textarea value={draft.internalObservations ?? ''} onChange={event => setDraft({ ...draft, internalObservations: event.target.value })} rows={2} maxLength={1500} /></label>
        <div className="quote-form-note full-field">Al aceptar la cotización, se habilita convertirla en un servicio pendiente de asignación.</div>
        {error && <p className="login-error full-field" role="alert">{error}</p>}
        <div className="form-actions full-field"><button type="button" className="cancel-button" onClick={() => !saving && setModal(false)}>Cancelar</button><button className="primary save-button" disabled={saving || clients.length === 0}>{saving ? 'Guardando…' : <><Check size={15} /> Guardar cotización</>}</button></div>
      </form>
    </section></div>}
  </>;
}
