import { CalendarDays, Check, ChevronLeft, ChevronRight, CircleDollarSign, Pencil, RefreshCw, Undo2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { calculateDriverSettlement, DriverSettlement, getToken, listDriverSettlements, saveDriverPayRate, setDriverSettlementStatus, SettlementStatus } from './auth';

const currentMonth = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`; };
const money = (value: number | null, currency: string) => value == null ? '—' : new Intl.NumberFormat('es-AR', { style: 'currency', currency }).format(value);
const monthLabel = (value: string) => { const date = new Date(`${value}-01T00:00:00`); const label = new Intl.DateTimeFormat('es-AR', { month: 'long' }).format(date); return `${label.charAt(0).toLocaleUpperCase('es-AR') + label.slice(1)} ${date.getFullYear()}`; };
const shiftMonth = (value: string, offset: number) => { const [year, month] = value.split('-').map(Number); const date = new Date(year, month - 1 + offset, 1); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; };
const statusName = (status: DriverSettlement['status']) => status === 'PAGADA' ? 'Pagada' : status === 'APROBADA' ? 'Aprobada' : status === 'BORRADOR' ? 'Borrador' : 'Sin calcular';

export function SettlementsPage() {
  const token = getToken() ?? '';
  const [month, setMonth] = useState(currentMonth);
  const [rows, setRows] = useState<DriverSettlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rateDriver, setRateDriver] = useState<DriverSettlement | null>(null);
  const [hourlyRate, setHourlyRate] = useState('');
  const [fixedAmount, setFixedAmount] = useState('');
  const [currency, setCurrency] = useState('ARS');
  const [busyDriver, setBusyDriver] = useState<number | null>(null);

  async function refresh() {
    setLoading(true); setError('');
    try { setRows(await listDriverSettlements(token, month)); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudieron cargar las liquidaciones.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, [month, token]);
  function configure(row: DriverSettlement) {
    setRateDriver(row); setHourlyRate(row.hourlyRate == null ? '' : String(row.hourlyRate));
    setFixedAmount(row.monthlyFixedAmount == null ? '0' : String(row.monthlyFixedAmount)); setCurrency(row.currency || 'ARS');
  }
  async function saveRate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!rateDriver) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await saveDriverPayRate(token, rateDriver.driverId, { effectiveFrom: `${month}-01`, hourlyRate: Number(hourlyRate), monthlyFixedAmount: Number(fixedAmount), currency });
      setRateDriver(null); setNotice(`Tarifa de ${rateDriver.driverName} guardada desde ${monthLabel(month)}.`); await refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo guardar la tarifa.'); }
    finally { setSaving(false); }
  }
  async function calculate(row: DriverSettlement) {
    setBusyDriver(row.driverId); setError(''); setNotice('');
    try { await calculateDriverSettlement(token, row.driverId, month); setNotice(`Liquidación de ${row.driverName} calculada.`); await refresh(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo calcular la liquidación.'); }
    finally { setBusyDriver(null); }
  }
  async function changeStatus(row: DriverSettlement, next: SettlementStatus) {
    if (!row.id) return; setBusyDriver(row.driverId); setError(''); setNotice('');
    try { await setDriverSettlementStatus(token, row.id, next); setNotice(next === 'APROBADA' ? 'Liquidación aprobada.' : next === 'BORRADOR' ? 'Liquidación devuelta a borrador.' : 'Pago registrado.'); await refresh(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo actualizar la liquidación.'); }
    finally { setBusyDriver(null); }
  }
  return <div className="settlements-page">
    <section className="settlements-heading"><div><div className="eyebrow"><i /> PAGOS A CONDUCTORES</div><h1>Liquidaciones</h1><p>Revisá las horas reales y el importe mensual de cada conductor.</p></div></section>
    {error && <div className="inline-error" role="alert">{error}</div>}{notice && <div className="settlement-notice" role="status">{notice}</div>}
    <section className="settlement-panel"><header><div><h2>Por conductor</h2></div><div className="settlement-month-switcher"><button type="button" aria-label="Mes anterior" onClick={() => setMonth(value => shiftMonth(value, -1))}><ChevronLeft size={17} /></button><strong>{monthLabel(month)}</strong><button type="button" aria-label="Mes siguiente" onClick={() => setMonth(value => shiftMonth(value, 1))}><ChevronRight size={17} /></button><label className="settlement-month-picker" aria-label="Elegir mes"><CalendarDays size={16} /><input type="month" value={month} onChange={event => event.target.value && setMonth(event.target.value)} /></label></div></header>
      {loading ? <div className="settlement-empty">Cargando liquidaciones…</div> : rows.length === 0 ? <div className="settlement-empty">No hay conductores registrados.</div> : <div className="settlement-table-wrap"><table className="settlement-table"><thead><tr><th>CONDUCTOR</th><th>SERVICIOS</th><th title="Cada viaje se redondea hacia arriba a la hora entera siguiente.">HORAS A PAGAR</th><th>POR HORA</th><th>FIJO MENSUAL</th><th>TOTAL</th><th>ESTADO</th><th>ACCIONES</th></tr></thead><tbody>{rows.map(row => <tr key={row.driverId}>
        <td><strong>{row.driverName}</strong><small>DNI {row.dni}</small></td><td>{row.serviceCount}</td><td>{row.workedHours.toFixed(2)} h</td>
        <td>{row.hasRate ? money(row.hourlyRate, row.currency) : 'Sin tarifa'}</td><td>{row.hasRate ? money(row.monthlyFixedAmount, row.currency) : '—'}</td>
        <td className="settlement-total">{money(row.totalAmount, row.currency)}</td><td><span className={`settlement-status ${row.status?.toLowerCase() ?? 'sin-calcular'}`}>{statusName(row.status)}</span></td>
        <td><div className="settlement-actions"><button className="settlement-icon-button" data-tooltip="Configurar tarifa" aria-label={`Configurar tarifa de ${row.driverName}`} onClick={() => configure(row)}><Pencil size={14} /></button>{row.status === 'PAGADA' ? <span className="settlement-paid">Registrada</span> : row.status === 'APROBADA' ? <><button className="settlement-action-button secondary" disabled={busyDriver === row.driverId} onClick={() => void changeStatus(row, 'BORRADOR')}><Undo2 size={13} /> Volver a borrador</button><button className="settlement-action-button" disabled={busyDriver === row.driverId} onClick={() => void changeStatus(row, 'PAGADA')}><Check size={14} /> Registrar pago</button></> : row.status === 'BORRADOR' ? <><button className="settlement-action-button secondary" disabled={busyDriver === row.driverId} onClick={() => void calculate(row)}><RefreshCw size={13} /> Recalcular</button><button className="settlement-action-button" disabled={busyDriver === row.driverId} onClick={() => void changeStatus(row, 'APROBADA')}><Check size={14} /> Aprobar</button></> : <button className="settlement-action-button" disabled={!row.hasRate || busyDriver === row.driverId} onClick={() => void calculate(row)}><CircleDollarSign size={14} /> Calcular</button>}</div></td>
      </tr>)}</tbody></table></div>}
    </section>
    {rateDriver && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving) setRateDriver(null); }}><section className="client-modal settlement-rate-modal" role="dialog" aria-modal="true" aria-labelledby="settlement-rate-title"><header className="modal-header"><div><div className="eyebrow">TARIFA CON VIGENCIA MENSUAL</div><h2 id="settlement-rate-title">{rateDriver.driverName}</h2></div><button className="modal-close" type="button" onClick={() => !saving && setRateDriver(null)} aria-label="Cerrar">×</button></header><form className="client-form" onSubmit={saveRate}><label className="form-field full-field">Vigente desde<input type="month" value={month} onChange={event => event.target.value && setMonth(event.target.value)} required /><small className="field-hint">Se conserva el historial de tarifas por mes.</small></label><label className="form-field">Valor por hora<input type="number" min="0" step="0.01" value={hourlyRate} onChange={event => setHourlyRate(event.target.value)} required /></label><label className="form-field">Monto fijo mensual<input type="number" min="0" step="0.01" value={fixedAmount} onChange={event => setFixedAmount(event.target.value)} required /></label><label className="form-field">Moneda<select value={currency} onChange={event => setCurrency(event.target.value)}><option value="ARS">ARS · Pesos</option><option value="USD">USD · Dólares</option></select></label><p className="settlement-rate-note full-field">El total se calcula sumando el monto fijo mensual al importe de las horas registradas.</p><div className="form-actions full-field"><button type="button" className="cancel-button" disabled={saving} onClick={() => setRateDriver(null)}>Cancelar</button><button className="primary save-button" disabled={saving}>{saving ? 'Guardando…' : 'Guardar tarifa'}</button></div></form></section></div>}
  </div>;
}
