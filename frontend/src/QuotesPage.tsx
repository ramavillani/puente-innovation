import { Check, ClipboardList, Clock3, FileDown, Mail, Pencil, Plus, Printer, Search, Send, Trash2, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Client, convertQuote, createQuote, getToken, listClients, listQuotes, QuoteInput, QuoteRecord, QuoteSource, QuoteStatus, QuoteTripInput, TripType, updateQuote, sendQuoteEmail } from './auth';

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
const vehicleTypes = ['Bus 46', 'Bus 37', 'Minibus', 'Sprinter', 'Hiace'];
const statusLabel = (status: QuoteStatus) => statuses.find(item => item.value === status)?.label ?? status;
const fmt = (value: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-AR', options).format(new Date(value));
const localDateTimeInput = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
const defaultQuote = (): QuoteInput => {
  const start = new Date(); start.setMinutes(0, 0, 0); start.setHours(start.getHours() + 1);
  const end = new Date(start); end.setHours(end.getHours() + 2);
  const firstTrip = { startsAt: localDateTimeInput(start), endsAt: localDateTimeInput(end), origin: '', destination: '' };
  return { clientId: 0, source: 'CARGA_MANUAL', serviceType: '', tripType: 'IDA', ...firstTrip, trips: [firstTrip], intermediateStops: '', passengerCount: 1, luggageCount: 0, requestedUnitType: '', quotedAmount: null, currency: 'ARS', commercialTerms: '', validUntil: null, status: 'NUEVA', internalObservations: '' };
};
const sourceLabel = (source: QuoteSource) => sources.find(item => item.value === source)?.label ?? source;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
const tripLabel = (trip: TripType) => trips.find(item => item.value === trip)?.label ?? trip;
async function createQuotePdf(quote: QuoteRecord) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const left = 18;
  const right = 192;
  const width = right - left;
  const navy = [11, 34, 56] as const;
  const red = [196, 38, 45] as const;
  const muted = [115, 131, 150] as const;
  const line = [216, 224, 230] as const;
  const text = (value: string | null | undefined) => value?.trim() || 'A coordinar';
  const date = (value: string) => fmt(value, { day: '2-digit', month: 'long', year: 'numeric' });
  const dateTime = (value: string) => `${date(value)} · ${value.slice(11, 16)} hs`;
  const amount = quote.quotedAmount == null ? 'A presupuestar' : `${quote.currency} ${quote.quotedAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;

  pdf.setProperties({ title: `Cotización ${quote.number} · Turismo El Puente`, author: 'Turismo El Puente S. A.' });
  try {
    const response = await fetch(`${window.location.origin}/tep-logo.png`);
    if (response.ok) {
      const blob = await response.blob();
      const image = await createImageBitmap(blob);
      const imageWidth = Math.min(480, image.width);
      const imageHeight = Math.round(image.height * imageWidth / image.width);
      const canvas = document.createElement('canvas');
      canvas.width = imageWidth;
      canvas.height = imageHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No se pudo preparar el logo.');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, imageWidth, imageHeight);
      context.drawImage(image, 0, 0, imageWidth, imageHeight);
      image.close();
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.82), 'JPEG', left + 2, 12, 16, 8);
    }
  } catch { /* El PDF sigue siendo utilizable si no se puede cargar el logo. */ }

  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(12); pdf.setTextColor(...navy);
  pdf.text('TURISMO EL PUENTE', left + 25, 17);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(...muted);
  pdf.text('S. A.', left + 25, 23);
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8); pdf.setTextColor(...muted);
  pdf.text('COTIZACIÓN', right, 14, { align: 'right' });
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(17); pdf.setTextColor(...navy);
  pdf.text(quote.number, right, 23, { align: 'right' });
  pdf.setDrawColor(...red); pdf.setLineWidth(0.8); pdf.line(left, 31, right, 31);

  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(...navy);
  pdf.text('Cliente', left, 41); pdf.text('Fecha', left, 47);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.setTextColor(...navy);
  pdf.text(text(quote.clientName), left + 24, 41); pdf.text(date(quote.createdAt), left + 24, 47);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9.5); pdf.setTextColor(...navy);
  const intro = pdf.splitTextToSize('Por medio de la presente acercamos la cotización estimada para el servicio solicitado. El itinerario y las condiciones comerciales se detallan a continuación.', width);
  pdf.text(intro, left, 61);

  let y = 61 + intro.length * 4.7 + 9;
  const sectionTitle = (title: string) => {
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(...red);
    pdf.text(title.toUpperCase(), left, y); y += 5;
    pdf.setDrawColor(...line); pdf.setLineWidth(0.3); pdf.line(left, y, right, y); y += 8;
  };
  const field = (label: string, value: string, x: number, top: number, maxWidth: number) => {
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(7); pdf.setTextColor(...muted);
    pdf.text(label.toUpperCase(), x, top);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(...navy);
    const lines = pdf.splitTextToSize(value, maxWidth);
    pdf.text(lines, x, top + 5);
    return lines.length;
  };
  sectionTitle('Detalle del servicio');
  const columnWidth = width / 2;
  const detailRow = (leftLabel: string, leftValue: string, rightLabel: string, rightValue: string) => {
    const leftLines = pdf.splitTextToSize(leftValue, columnWidth - 8).length;
    const rightLines = pdf.splitTextToSize(rightValue, columnWidth - 8).length;
    const rowHeight = Math.max(18, Math.max(leftLines, rightLines) * 4.5 + 9);
    pdf.setFillColor(243, 246, 248); pdf.rect(left, y, width, rowHeight, 'F');
    field(leftLabel, leftValue, left + 3, y + 5, columnWidth - 8);
    field(rightLabel, rightValue, left + columnWidth + 3, y + 5, columnWidth - 8);
    y += rowHeight + 0.8;
  };
  detailRow('Vehículo elegido', text(quote.requestedUnitType), 'Modalidad', tripLabel(quote.tripType));
  detailRow('Cantidad de viajes', String(quote.trips?.length ?? 1), 'Pasajeros por viaje', String(quote.passengerCount));
  const trips = quote.trips?.length ? quote.trips : [{ order: 1, startsAt: quote.startsAt, endsAt: quote.endsAt, origin: quote.origin, destination: quote.destination }];
  for (const trip of trips) {
    const lines = pdf.splitTextToSize(`${dateTime(trip.startsAt)} a ${trip.endsAt.slice(11, 16)} hs\n${trip.origin} → ${trip.destination}`, width - 8);
    const rowHeight = Math.max(17, lines.length * 4.5 + 8);
    if (y + rowHeight > 235) { pdf.addPage(); y = 22; }
    pdf.setFillColor(243, 246, 248); pdf.rect(left, y, width, rowHeight, 'F');
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(7); pdf.setTextColor(...muted); pdf.text(`VIAJE ${trip.order}`, left + 3, y + 5);
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.setTextColor(...navy); pdf.text(lines, left + 3, y + 11);
    y += rowHeight + 0.8;
  }
  if (quote.intermediateStops?.trim()) {
    const lines = pdf.splitTextToSize(quote.intermediateStops.trim(), width);
    const rowHeight = Math.max(18, lines.length * 4.5 + 9);
    pdf.setFillColor(243, 246, 248); pdf.rect(left, y, width, rowHeight, 'F');
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(7); pdf.setTextColor(...muted); pdf.text('PARADAS INTERMEDIAS', left, y);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(...navy); pdf.text(lines, left + 3, y + 10);
    y += rowHeight + 0.8;
  }

  if (y > 220) { pdf.addPage(); y = 22; }
  y += 6;
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(...navy);
  pdf.text('Descripción', left, y); pdf.text('Importe', right, y, { align: 'right' });
  pdf.setDrawColor(170, 181, 190); pdf.setLineWidth(0.3); pdf.line(left, y + 4, right, y + 4);
  const description = `Servicio de ${quote.serviceType.trim() || 'transporte'} según recorrido y horarios detallados.`;
  const descriptionLines = pdf.splitTextToSize(description, 120);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.setTextColor(...navy); pdf.text(descriptionLines, left, y + 12);
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.text(amount, right, y + 12, { align: 'right' });
  y += Math.max(descriptionLines.length * 4.7 + 12, 24);
  pdf.setDrawColor(...line); pdf.line(left, y, right, y); y += 11;
  pdf.setDrawColor(...red); pdf.setLineWidth(0.7); pdf.line(left, y, right, y);
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(...red); pdf.text('TOTAL', left, y + 8);
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(14); pdf.setTextColor(...navy); pdf.text(amount, right, y + 8, { align: 'right' });
  y += 14; pdf.setDrawColor(...line); pdf.setLineWidth(0.3); pdf.line(left, y, right, y); y += 5;
  if (quote.validUntil) {
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(...muted);
    pdf.text(`Vigencia de esta propuesta: hasta el ${date(`${quote.validUntil}T12:00:00`)}.`, left, y + 3); y += 8;
  }
  if (quote.commercialTerms?.trim()) {
    y += 7;
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(...navy); pdf.text('Condiciones comerciales', left, y); y += 5;
    pdf.setDrawColor(...line); pdf.line(left, y, right, y); y += 7;
    const lines = pdf.splitTextToSize(quote.commercialTerms.trim(), width);
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.setTextColor(...navy);
    for (const lineText of lines) {
      if (y > 273) { pdf.addPage(); y = 22; }
      pdf.text(lineText, left, y); y += 4.7;
    }
  }
  pdf.setDrawColor(...line); pdf.setLineWidth(0.3); pdf.line(left, 280, right, 280);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7); pdf.setTextColor(...muted);
  pdf.text('Turismo El Puente S. A. · Transporte turístico y corporativo', left, 286);
  pdf.text(quote.number, right, 286, { align: 'right' });
  return pdf;
}

async function saveQuotePdf(quote: QuoteRecord) { (await createQuotePdf(quote)).save(`Cotizacion-${quote.number}.pdf`); }

async function sendQuoteByEmail(token: string, quote: QuoteRecord) {
  const pdf = await createQuotePdf(quote);
  const dataUri = pdf.output('datauristring');
  const base64 = dataUri.slice(dataUri.indexOf(',') + 1);
  return sendQuoteEmail(token, quote.id, base64);
}

function printQuote(quote: QuoteRecord) {
  const documentWindow = window.open('', '_blank', 'popup,width=900,height=1000');
  if (!documentWindow) return;
  const money = quote.quotedAmount == null ? 'A presupuestar' : `${quote.currency} ${quote.quotedAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
  const date = (value: string) => fmt(value, { day: '2-digit', month: 'long', year: 'numeric' });
  const value = (input: string | null | undefined) => escapeHtml(input?.trim() || 'A coordinar');
  const dateTime = (input: string) => `${date(input)} · ${escapeHtml(input.slice(11, 16))} hs`;
  const trips = quote.trips?.length ? quote.trips : [{ order: 1, startsAt: quote.startsAt, endsAt: quote.endsAt, origin: quote.origin, destination: quote.destination }];
  const tripRows = trips.map(trip => `<div class="trip-row"><b>Viaje ${trip.order}</b><span>${dateTime(trip.startsAt)} a ${escapeHtml(trip.endsAt.slice(11, 16))} hs</span><span>${value(trip.origin)} → ${value(trip.destination)}</span></div>`).join('');
  const stops = quote.intermediateStops?.trim()
    ? `<div class="detail-row detail-row-full"><div class="detail-cell"><small>Paradas intermedias</small><strong>${value(quote.intermediateStops)}</strong></div></div>`
    : '';
  const conditions = quote.commercialTerms?.trim()
    ? `<section class="section"><h2>Condiciones comerciales</h2><div class="terms">${value(quote.commercialTerms)}</div></section>`
    : '';
  const validity = quote.validUntil
    ? `<p class="validity">Vigencia de esta propuesta: hasta el ${date(`${quote.validUntil}T12:00:00`)}.</p>`
    : '';
  documentWindow.document.open();
  documentWindow.document.write(`<!doctype html>
    <html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Cotización ${escapeHtml(quote.number)} · Turismo El Puente</title><style>
    @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=DM+Sans:wght@400;500;600;700;800&display=swap');
    *{box-sizing:border-box}body{margin:0;background:#eef1f4;color:#152b40;font:14px 'DM Sans',Arial,sans-serif}
    .toolbar{position:sticky;top:0;display:flex;justify-content:center;gap:10px;padding:14px;background:#091a2b}.toolbar button{border:0;border-radius:6px;padding:10px 16px;background:#c4262d;color:#fff;font:700 13px 'DM Sans',Arial;cursor:pointer}.toolbar button.secondary{background:#fff;color:#152b40}
    .sheet{width:min(850px,calc(100% - 32px));min-height:1000px;margin:28px auto;padding:48px 58px;background:#fff;box-shadow:0 10px 38px #13273b1c}
    .brand{display:flex;align-items:center;gap:15px}.brand img{width:78px;height:58px;object-fit:contain}.brand strong{display:block;font-size:16px;letter-spacing:.1em}.brand small{display:block;margin-top:5px;color:#7a8795;font-size:10px;letter-spacing:.34em}
    .topline{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #c4262d;padding-bottom:20px}.ref{text-align:right}.ref small{display:block;color:#798899;font-size:10px;font-weight:700;letter-spacing:.12em}.ref strong{display:block;margin-top:6px;font:800 24px 'Barlow Condensed',Arial;color:#10283e}
    .title{margin:28px 0 8px;font:800 32px 'Barlow Condensed',Arial;text-transform:uppercase;color:#091a2b}.intro{margin:22px 0 0;color:#1e3347;font-size:12px;line-height:1.6}
    .client-data{display:grid;grid-template-columns:90px 1fr;gap:3px 10px;margin-top:26px}.client-data b{font-size:11px}.client-data span{font-size:12px}
    .section{margin-top:28px}.section h2{margin:0 0 12px;border-bottom:1px solid #bfc8d0;padding-bottom:9px;color:#c4262d;font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
    .detail-table{background:#f3f6f8}.detail-row{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #fff}.detail-row:last-child{border-bottom:0}.detail-cell{min-width:0;min-height:44px;padding:9px 12px}.detail-row-full{grid-template-columns:1fr}.detail-cell small{display:block;margin-bottom:5px;color:#8290a0;font-size:8px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.detail-cell strong{display:block;color:#1b344b;font-size:11px;line-height:1.5;white-space:pre-wrap}.trip-list{padding:5px 12px}.trip-row{display:grid;grid-template-columns:70px 1fr 1fr;gap:12px;padding:9px 0;border-bottom:1px solid #fff;color:#1b344b;font-size:10px}.trip-row:last-child{border:0}.trip-row b{color:#c4262d}
    .description-head{display:flex;justify-content:space-between;border-bottom:1px solid #aab5be;padding-bottom:9px;font-size:11px;font-weight:700}.description-row{display:flex;justify-content:space-between;gap:20px;padding:13px 0 18px;border-bottom:1px solid #dce3e8;font-size:11px;line-height:1.6}.description-row p{max-width:480px;margin:0}.description-row strong{white-space:nowrap;font-size:12px}
    .total{display:flex;align-items:baseline;justify-content:space-between;gap:20px;margin-top:24px;border-top:1.5px solid #c4262d;border-bottom:1px solid #d8e0e6;padding:13px 0 12px}.total span{color:#c4262d;font-size:11px;font-weight:800}.total strong{color:#10283e;font:800 22px 'Barlow Condensed',Arial;text-align:right}
    .terms{color:#40566c;font-size:10px;line-height:1.7;white-space:pre-wrap}.validity{margin:9px 0 0;color:#718093;font-size:9px}.note{margin-top:35px;border-top:1px solid #dce3e8;padding-top:13px;color:#778596;font-size:9px;line-height:1.7}.footer{display:flex;justify-content:space-between;margin-top:26px;color:#8090a0;font-size:8px}.footer b{color:#c4262d}
    @media print{body{background:#fff}.toolbar{display:none}.sheet{width:auto;min-height:0;margin:0;padding:18mm 16mm;box-shadow:none}@page{size:A4;margin:0}}
    </style></head><body>
    <div class="toolbar"><button class="secondary" onclick="window.close()">Cerrar</button><button onclick="window.print()">Imprimir</button></div>
    <main class="sheet">
      <header class="topline"><div class="brand"><img src="${window.location.origin}/tep-logo.png" alt="TEP"><div><strong>TURISMO EL PUENTE</strong><small>S. A.</small></div></div><div class="ref"><small>COTIZACIÓN</small><strong>${escapeHtml(quote.number)}</strong></div></header>
      <div class="client-data"><b>Cliente</b><span>${value(quote.clientName)}</span><b>Fecha</b><span>${date(quote.createdAt)}</span></div>
      <p class="intro">Por medio de la presente acercamos la cotización estimada para el servicio solicitado. El itinerario y las condiciones comerciales se detallan a continuación.</p>
      <section class="section"><h2>Detalle del servicio</h2>
        <div class="detail-table">
          <div class="detail-row"><div class="detail-cell"><small>Vehículo elegido</small><strong>${value(quote.requestedUnitType)}</strong></div><div class="detail-cell"><small>Viajes cotizados</small><strong>${trips.length}</strong></div></div>
          <div class="detail-row"><div class="detail-cell"><small>Modalidad</small><strong>${escapeHtml(tripLabel(quote.tripType))}</strong></div><div class="detail-cell"><small>Pasajeros</small><strong>${quote.passengerCount} por viaje</strong></div></div>
          <div class="trip-list">${tripRows}</div>
          ${stops}
        </div>
      </section>
      <section class="section"><div class="description-head"><span>Descripción</span><span>Importe</span></div><div class="description-row"><p>Servicio de ${value(quote.serviceType).toLowerCase()} según recorrido y horarios detallados.</p><strong>${escapeHtml(money)}</strong></div>
        <div class="total"><span>TOTAL</span><strong>${escapeHtml(money)}</strong></div>${validity}
      </section>
      ${conditions}
      <p class="note">La asignación de vehículo y conductor se confirma al programar el servicio. Para aceptar esta propuesta, comunicate con nuestro equipo comercial indicando el número de cotización.</p>
      <footer class="footer"><span><b>Turismo El Puente S. A.</b> · Transporte turístico y corporativo</span><span>${escapeHtml(quote.number)}</span></footer>
    </main><script>window.addEventListener('load',()=>setTimeout(()=>window.print(),350))</script></body></html>`);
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
  const [sending, setSending] = useState<number | null>(null);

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
      trips: quote.trips?.length ? quote.trips.map(({ startsAt, endsAt, origin, destination }) => ({ startsAt, endsAt, origin, destination })) : [{ startsAt: quote.startsAt, endsAt: quote.endsAt, origin: quote.origin, destination: quote.destination }],
      intermediateStops: quote.intermediateStops ?? '', passengerCount: quote.passengerCount, luggageCount: quote.luggageCount,
      requestedUnitType: quote.requestedUnitType ?? '', quotedAmount: quote.quotedAmount, currency: quote.currency,
      commercialTerms: quote.commercialTerms ?? '', validUntil: quote.validUntil, status: quote.status,
      internalObservations: quote.internalObservations ?? '' });
    setError(''); setSuccess(''); setModal(true);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSuccess('');
    if (!draft.clientId) { setError('Elegí un cliente para la cotización.'); return; }
    if (draft.trips.some(trip => new Date(trip.endsAt).getTime() <= new Date(trip.startsAt).getTime())) { setError('El final estimado debe ser posterior al inicio en cada viaje.'); return; }
    setSaving(true);
    try {
      const firstTrip = draft.trips[0];
      const data: QuoteInput = { ...draft, startsAt: firstTrip.startsAt, endsAt: firstTrip.endsAt, origin: firstTrip.origin, destination: firstTrip.destination };
      const saved = editing ? await updateQuote(token, editing.id, data) : await createQuote(token, data);
      setModal(false); setRefresh(value => value + 1);
      setSuccess(`${saved.number} quedó guardada. Para enviarla, usá el botón “Enviar” de la fila.`);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo guardar la cotización.'); }
    finally { setSaving(false); }
  }
  async function sendEmail(quote: QuoteRecord) {
    setSending(quote.id); setError(''); setSuccess('');
    try { const sent = await sendQuoteByEmail(token, quote); setSuccess(`${quote.number} se envió a ${sent.recipient} con el PDF adjunto.`); setRefresh(value => value + 1); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo enviar la cotización.'); }
    finally { setSending(null); }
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
      <div className="clients-toolbar"><label className="search-box"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar número, cliente, vehículo o recorrido" aria-label="Buscar cotizaciones" /></label><select className="quotes-filter" aria-label="Filtrar cotizaciones por estado" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">Todos los estados</option>{statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select><span className="record-count">{quotes.length} {quotes.length === 1 ? 'cotización' : 'cotizaciones'}</span></div>
      {error && !modal && <div className="inline-error" role="alert">{error}</div>}
      {success && <div className="quote-success" role="status"><Check size={15} />{success}<button type="button" onClick={onOpenServices}>Ir a Servicios</button></div>}
      {loading ? <div className="table-empty">Cargando cotizaciones…</div> : quotes.length === 0 ? <div className="table-empty"><ClipboardList size={25} /><strong>{search || statusFilter ? 'No hay resultados' : 'Todavía no hay cotizaciones'}</strong><span>{search || statusFilter ? 'Probá con otros filtros o términos de búsqueda.' : 'Cargá la primera solicitud para empezar a hacer seguimiento.'}</span>{!search && !statusFilter && <button className="text-action" onClick={openCreate}>Nueva cotización <span>→</span></button>}</div> : <div className="table-scroll"><table className="clients-table quotes-table"><thead><tr><th>COTIZACIÓN</th><th>CLIENTE</th><th>VEHÍCULO RECOMENDADO</th><th>SALIDA</th><th>RECORRIDO</th><th>IMPORTE</th><th>ESTADO</th><th aria-label="Acciones" /></tr></thead><tbody>{quotes.map(quote => <tr key={quote.id}>
        <td><strong>{quote.number}</strong><small>{sourceLabel(quote.source)}{quote.validUntil ? ` · válida hasta ${quote.validUntil}` : ''}</small></td>
        <td>{quote.clientName}</td><td><strong>{quote.requestedUnitType || 'A coordinar'}</strong><small>{quote.serviceType} · {quote.passengerCount} pasajeros</small></td>
        <td>{fmt(quote.startsAt, { day: '2-digit', month: 'short', year: 'numeric' })}<small>{quote.trips?.length > 1 ? `${quote.trips.length} viajes · ${quote.startsAt.slice(11, 16)} hs primer salida` : `${quote.startsAt.slice(11, 16)} a ${quote.endsAt.slice(11, 16)}`}</small></td>
        <td>{quote.origin}<small>→ {quote.destination}</small></td><td>{quote.quotedAmount == null ? 'A presupuestar' : `${quote.currency} ${quote.quotedAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`}</td>
        <td><span className={`quote-status quote-${quote.status.toLowerCase()}`}>{statusLabel(quote.status)}</span>{quote.convertedServiceNumber && <small>Servicio {quote.convertedServiceNumber}</small>}</td>
        <td><div className="row-actions"><button className="quote-send-button" data-tooltip={quote.quotedAmount == null ? 'Cargar el importe antes de enviar' : undefined} aria-label={`Enviar ${quote.number} por email`} disabled={sending === quote.id || quote.quotedAmount == null || ['ACEPTADA', 'RECHAZADA', 'VENCIDA'].includes(quote.status)} onClick={() => void sendEmail(quote)}><Mail size={14} />{sending === quote.id ? 'Enviando…' : 'Enviar'}</button><button data-tooltip="Imprimir cotización" aria-label={`Imprimir ${quote.number}`} onClick={() => printQuote(quote)}><Printer size={15} /></button><button data-tooltip="Guardar PDF" aria-label={`Guardar ${quote.number} como PDF`} onClick={() => { void saveQuotePdf(quote).catch(() => window.alert('No se pudo generar el PDF. Revisá la conexión e intentá nuevamente.')); }}><FileDown size={15} /></button><button data-tooltip="Editar" aria-label={`Editar ${quote.number}`} disabled={Boolean(quote.convertedServiceId)} onClick={() => openEdit(quote)}><Pencil size={15} /></button>{quote.convertedServiceId ? <button data-tooltip="Abrir Servicios" aria-label={`Abrir ${quote.convertedServiceNumber}`} onClick={onOpenServices}><Send size={15} /></button> : quote.status === 'ACEPTADA' ? <button data-tooltip="Convertir en servicio" aria-label={`Convertir ${quote.number} en servicio`} disabled={converting === quote.id} onClick={() => convert(quote)}><Check size={15} /></button> : null}</div></td>
      </tr>)}</tbody></table></div>}
    </section>
    <footer className="app-footer"><span>Turismo El Puente S. A.</span><span>Las cotizaciones aceptadas pasan a Servicios pendientes de asignación.</span></footer>
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving) setModal(false); }}><section className="client-modal quote-modal" role="dialog" aria-modal="true" aria-labelledby="quote-form-title">
      <header className="modal-header"><div><div className="eyebrow"><Clock3 size={12} /> SEGUIMIENTO COMERCIAL</div><h2 id="quote-form-title">{editing ? `Editar ${editing.number}` : 'Nueva cotización'}</h2></div><button className="modal-close" type="button" onClick={() => !saving && setModal(false)} aria-label="Cerrar"><X size={18} /></button></header>
      <form onSubmit={save} className="client-form">
        <label className="form-field full-field">Cliente<select value={draft.clientId || ''} onChange={event => setDraft({ ...draft, clientId: Number(event.target.value) })} required><option value="">Seleccionar cliente…</option>{clients.filter(client => client.active || client.id === editing?.clientId).map(client => <option key={client.id} value={client.id}>{client.name}{client.active ? '' : ' · Inactivo'}</option>)}</select>{clients.length === 0 && <small className="field-hint">Primero cargá un cliente en Clientes.</small>}</label>
        <label className="form-field">Ingreso por<select value={draft.source} onChange={event => setDraft({ ...draft, source: event.target.value as QuoteSource })}>{sources.map(source => <option key={source.value} value={source.value}>{source.label}</option>)}</select></label>
        <label className="form-field">Estado<select value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value as QuoteStatus })}>{statuses.filter(item => item.value !== 'ENVIADA' || draft.status === 'ENVIADA').map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label className="form-field">Tipo de servicio<input list="quote-service-types" value={draft.serviceType} onChange={event => setDraft({ ...draft, serviceType: event.target.value })} required maxLength={80} placeholder="Corporativo, aeropuerto…" /><datalist id="quote-service-types"><option>Corporativo</option><option>Turismo receptivo</option><option>Evento o congreso</option><option>Transfer aeroportuario</option><option>Excursión</option><option>Servicio especial</option></datalist></label>
        <label className="form-field">Tipo de viaje<select value={draft.tripType} onChange={event => setDraft({ ...draft, tripType: event.target.value as TripType })}>{trips.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <section className="quote-trips-editor full-field"><div className="quote-trips-heading"><div><strong>Viajes de la cotización</strong><small>Cada viaje puede tener fecha, horario y recorrido propios.</small></div><button type="button" className="secondary-button" onClick={() => setDraft({ ...draft, trips: [...draft.trips, { startsAt: draft.trips.at(-1)?.startsAt ?? defaultQuote().startsAt, endsAt: draft.trips.at(-1)?.endsAt ?? defaultQuote().endsAt, origin: '', destination: '' }] })}><Plus size={14} /> Agregar viaje</button></div>
          {draft.trips.map((trip, index) => <fieldset className="quote-trip-editor" key={index}><legend>Viaje {index + 1}</legend><label className="form-field">Salida<input type="datetime-local" value={trip.startsAt} onChange={event => setDraft({ ...draft, trips: draft.trips.map((row, rowIndex) => rowIndex === index ? { ...row, startsAt: event.target.value } : row) })} required /></label><label className="form-field">Llegada / fin estimado<input type="datetime-local" value={trip.endsAt} onChange={event => setDraft({ ...draft, trips: draft.trips.map((row, rowIndex) => rowIndex === index ? { ...row, endsAt: event.target.value } : row) })} required /></label><label className="form-field">Origen<input value={trip.origin} onChange={event => setDraft({ ...draft, trips: draft.trips.map((row, rowIndex) => rowIndex === index ? { ...row, origin: event.target.value } : row) })} required maxLength={240} /></label><label className="form-field">Destino<input value={trip.destination} onChange={event => setDraft({ ...draft, trips: draft.trips.map((row, rowIndex) => rowIndex === index ? { ...row, destination: event.target.value } : row) })} required maxLength={240} /></label><button type="button" className="quote-trip-remove" disabled={draft.trips.length === 1} onClick={() => setDraft({ ...draft, trips: draft.trips.filter((_, rowIndex) => rowIndex !== index) })}><Trash2 size={14} /> Quitar viaje</button></fieldset>)}
        </section>
        <label className="form-field">Pasajeros<input type="number" min={1} value={draft.passengerCount} onChange={event => setDraft({ ...draft, passengerCount: Number(event.target.value) })} required /></label>
        <label className="form-field">Equipajes<input type="number" min={0} value={draft.luggageCount} onChange={event => setDraft({ ...draft, luggageCount: Number(event.target.value) })} required /></label>
        <label className="form-field">Vehículo elegido<select value={draft.requestedUnitType ?? ''} onChange={event => setDraft({ ...draft, requestedUnitType: event.target.value || null })}><option value="">A coordinar / sin preferencia</option>{draft.requestedUnitType && !vehicleTypes.includes(draft.requestedUnitType) && <option value={draft.requestedUnitType}>{draft.requestedUnitType} · existente</option>}{vehicleTypes.map(type => <option key={type} value={type}>{type}</option>)}</select></label>
        <label className="form-field">Vigencia hasta<input type="date" value={draft.validUntil ?? ''} onChange={event => setDraft({ ...draft, validUntil: event.target.value || null })} /></label>
        <label className="form-field">Importe presupuestado<input type="number" min={0} step="0.01" value={draft.quotedAmount ?? ''} onChange={event => setDraft({ ...draft, quotedAmount: event.target.value ? Number(event.target.value) : null })} /><small className="field-hint">El importe corresponde al total de todos los viajes de esta cotización.</small></label>
        <label className="form-field">Moneda<select value={draft.currency} onChange={event => setDraft({ ...draft, currency: event.target.value })}><option value="ARS">ARS · Pesos</option><option value="USD">USD · Dólares</option></select></label>
        <label className="form-field full-field">Paradas intermedias<textarea value={draft.intermediateStops ?? ''} onChange={event => setDraft({ ...draft, intermediateStops: event.target.value })} rows={2} maxLength={1500} /></label>
        <label className="form-field full-field">Condiciones comerciales<textarea value={draft.commercialTerms ?? ''} onChange={event => setDraft({ ...draft, commercialTerms: event.target.value })} rows={2} maxLength={2000} placeholder="Forma de pago, alcance y condiciones…" /></label>
        <label className="form-field full-field">Observaciones internas<textarea value={draft.internalObservations ?? ''} onChange={event => setDraft({ ...draft, internalObservations: event.target.value })} rows={2} maxLength={1500} /></label>
        <div className="quote-form-note full-field">Guardar la cotización no envía ningún correo. Cuando esté lista, usá el botón “Enviar” en el listado; el PDF se manda al email del cliente. Al aceptar la cotización, se crea un servicio pendiente de asignación por cada viaje.</div>
        {error && <p className="login-error full-field" role="alert">{error}</p>}
        <div className="form-actions full-field"><button type="button" className="cancel-button" onClick={() => !saving && setModal(false)}>Cancelar</button><button className="primary save-button" disabled={saving || clients.length === 0}>{saving ? 'Guardando…' : <><Check size={15} /> Guardar cotización</>}</button></div>
      </form>
    </section></div>}
  </>;
}
