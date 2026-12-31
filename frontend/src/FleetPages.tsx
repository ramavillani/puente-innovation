import { Check, History, LayoutGrid, List, Pencil, Plus, Power, Search, UserRound, Users, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { createDriver, createVehicle, Driver, DriverInput, getToken, listDrivers, listServiceHistory, listVehicles, ServiceRecord, setDriverActive, setVehicleStatus, updateDriver, updateVehicle, Vehicle, VehicleInput, VehicleStatus } from './auth';

const vehicleStatuses: { value: VehicleStatus; label: string }[] = [
  { value: 'DISPONIBLE', label: 'Disponible' }, { value: 'ASIGNADO', label: 'Asignado' }, { value: 'EN_SERVICIO', label: 'En servicio' },
  { value: 'MANTENIMIENTO', label: 'En mantenimiento' }, { value: 'FUERA_DE_SERVICIO', label: 'Fuera de servicio' },
];
const statusLabel = (status: VehicleStatus) => vehicleStatuses.find(item => item.value === status)?.label ?? status;
const today = () => new Date().toISOString().slice(0, 10);
const expired = (date: string | null) => Boolean(date && date < today());
type HistorySubject = { vehicleId?: number; driverId?: number; title: string; detail: string };
const fleetModels = [
  { type: 'Bus 46', seats: 46, passengers: 45, luggage: 45, subtitle: 'Gran capacidad', photos: ['/fleet/bus-46-1.webp', '/fleet/bus-46-2.webp', '/fleet/bus-46-3.webp'] },
  { type: 'Bus 37', seats: 37, passengers: 36, luggage: 24, subtitle: 'Servicio de turismo', photos: ['/fleet/bus-37-1.webp', '/fleet/bus-37-2.webp', '/fleet/bus-37-3.webp'] },
  { type: 'Minibus', seats: 24, passengers: 23, luggage: 17, subtitle: 'Grupos medianos', photos: ['/fleet/minibus-1.webp', '/fleet/minibus-2.webp', '/fleet/minibus-3.webp'] },
  { type: 'Sprinter', seats: 19, passengers: 18, luggage: 12, subtitle: 'Traslados y grupos', photos: ['/fleet/sprinter-1.webp', '/fleet/sprinter-2.webp', '/fleet/sprinter-3.webp'] },
  { type: 'Hiace', seats: 13, passengers: 12, luggage: 6, subtitle: 'Grupos reducidos', photos: ['/fleet/hiace-1.webp', '/fleet/hiace-2.webp', '/fleet/hiace-3.webp', '/fleet/hiace-4.webp'] },
];
const normalizedType = (type: string) => type.replace(/\s+/g, '').toLowerCase();
const emptyVehicle: VehicleInput = { registration: '', unitType: '', brand: '', model: '', modelYear: null, passengerCapacity: 1, luggageCapacity: 0, status: 'DISPONIBLE', observations: '', documentation: '', documentationExpiresAt: null, maintenanceInfo: '' };
const emptyDriver: DriverInput = { fullName: '', dni: '', phone: '', email: '', licenseNumber: '', licenseCategory: '', licenseExpiresAt: null, active: true, observations: '', photoData: null, createAppAccess: true };
async function encodeDriverPhoto(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Elegí una foto en formato JPG, PNG o WebP.');
  if (file.size > 10 * 1024 * 1024) throw new Error('La foto original no puede superar los 10 MB.');
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const loaded = new Image();
      loaded.onload = () => resolve(loaded);
      loaded.onerror = () => reject(new Error('No se pudo abrir la foto seleccionada.'));
      loaded.src = url;
    });
    const scale = Math.min(1, 640 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const photo = canvas.toDataURL('image/jpeg', 0.76);
    if (photo.length > 400_000) throw new Error('La foto sigue siendo muy pesada. Probá con una imagen más liviana.');
    return photo;
  } finally { URL.revokeObjectURL(url); }
}

export function FleetPage() {
  const [tab, setTab] = useState<'vehicles' | 'drivers'>('vehicles');
  return tab === 'vehicles' ? <VehiclesPage tab={tab} onTabChange={setTab} /> : <DriversPage tab={tab} onTabChange={setTab} />;
}

function FleetTabs({ active, onChange }: { active: 'vehicles' | 'drivers'; onChange: (tab: 'vehicles' | 'drivers') => void }) {
  return <div className="fleet-tabs" role="tablist" aria-label="Administración de flota">
    <button className={active === 'vehicles' ? 'fleet-tab active' : 'fleet-tab'} role="tab" aria-selected={active === 'vehicles'} onClick={() => onChange('vehicles')}>Vehículos</button>
    <button className={active === 'drivers' ? 'fleet-tab active' : 'fleet-tab'} role="tab" aria-selected={active === 'drivers'} onClick={() => onChange('drivers')}>Conductores</button>
  </div>;
}

function VehiclesPage({ tab, onTabChange }: { tab: 'vehicles' | 'drivers'; onTabChange: (tab: 'vehicles' | 'drivers') => void }) {
  const token = getToken() ?? '';
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [draft, setDraft] = useState<VehicleInput>(emptyVehicle);
  const [saving, setSaving] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [historySubject, setHistorySubject] = useState<HistorySubject | null>(null);
  const selectedVehicles = selectedType === '__ALL__' ? vehicles : vehicles.filter(vehicle => normalizedType(vehicle.unitType) === normalizedType(selectedType));
  const unitsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selectedType) unitsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedType]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listVehicles(token, search).then(rows => { if (!cancelled) { setVehicles(rows); setError(''); } })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudo cargar la flota.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [refresh, search, token]);
  function openCreate(type = '') { const model = fleetModels.find(item => normalizedType(item.type) === normalizedType(type)); setEditing(null); setDraft({ ...emptyVehicle, unitType: model?.type ?? '', passengerCapacity: model?.passengers ?? 1, luggageCapacity: model?.luggage ?? 0 }); setError(''); setModal(true); }
  function openEdit(vehicle: Vehicle) {
    setEditing(vehicle);
    setDraft({ registration: vehicle.registration, unitType: vehicle.unitType, brand: vehicle.brand ?? '', model: vehicle.model ?? '', modelYear: vehicle.modelYear,
      passengerCapacity: vehicle.passengerCapacity, luggageCapacity: vehicle.luggageCapacity, status: vehicle.status, observations: vehicle.observations ?? '',
      documentation: vehicle.documentation ?? '', documentationExpiresAt: vehicle.documentationExpiresAt, maintenanceInfo: vehicle.maintenanceInfo ?? '' });
    setError(''); setModal(true);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      if (editing) await updateVehicle(token, editing.id, draft); else await createVehicle(token, draft);
      setModal(false); setRefresh(value => value + 1);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo guardar el vehículo.'); }
    finally { setSaving(false); }
  }
  async function cycleStatus(vehicle: Vehicle) {
    const next: VehicleStatus = vehicle.status === 'DISPONIBLE' ? 'MANTENIMIENTO' : 'DISPONIBLE';
    try { await setVehicleStatus(token, vehicle.id, next); setRefresh(value => value + 1); setError(''); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo cambiar el estado.'); }
  }
  return <>
    <section className="clients-heading fleet-heading"><div><div className="eyebrow"><i /> GESTIÓN DE FLOTA</div><h1>Vehículos</h1><p>Unidades, capacidades, documentación y mantenimiento.</p></div><div className="fleet-heading-controls"><FleetTabs active={tab} onChange={onTabChange} /><button className="primary new-client" onClick={() => openCreate()}><Plus size={16} /> Nuevo vehículo</button></div></section>
    <section className="clients-panel fleet-gallery-panel">
      <div className="clients-toolbar"><label className="search-box"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar por patente, tipo, marca o modelo" aria-label="Buscar vehículos" /></label><button className="fleet-view-all" onClick={() => setSelectedType(selectedType === '__ALL__' ? '' : '__ALL__')}>{selectedType === '__ALL__' ? 'Ocultar listado' : 'Ver flota completa'} <span>→</span></button><span className="record-count">{vehicles.length} {vehicles.length === 1 ? 'vehículo' : 'vehículos'}</span></div>
      {error && !modal && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="table-empty">Cargando flota…</div> : <>
        <div className="fleet-type-grid">{fleetModels.map(model => {
          const units = vehicles.filter(vehicle => normalizedType(vehicle.unitType) === normalizedType(model.type));
          const available = units.filter(vehicle => vehicle.status === 'DISPONIBLE').length;
          return <article key={model.type} className={`fleet-type-card ${selectedType === model.type ? 'chosen' : ''}`}>
            <FleetTypeCard model={model} unitCount={units.length} availableCount={available} onView={() => setSelectedType(selectedType === model.type ? '' : model.type)} onAdd={() => openCreate(model.type)} selected={selectedType === model.type} />
          </article>;
        })}</div>
        {selectedType && <div className="fleet-units-block" ref={unitsRef} tabIndex={-1}><header><div><div className="eyebrow">DETALLE DE FLOTA</div><h2>{selectedType === '__ALL__' ? 'Toda la flota' : selectedType}</h2></div><span>{selectedVehicles.length} {selectedVehicles.length === 1 ? 'unidad registrada' : 'unidades registradas'}</span></header>
        {selectedVehicles.length === 0 ? <div className="fleet-no-units"><strong>{selectedType === '__ALL__' ? 'Todavía no hay vehículos cargados.' : 'Todavía no hay unidades de este tipo.'}</strong><button className="text-action" onClick={() => openCreate(selectedType === '__ALL__' ? '' : selectedType)}>Agregar {selectedType === '__ALL__' ? 'vehículo' : 'la primera unidad'} <span>→</span></button></div> : <div className="table-scroll"><table className="clients-table fleet-table">
        <thead><tr><th>UNIDAD</th><th>TIPO</th><th>CAPACIDAD</th><th>ESTADO</th><th>DOCUMENTACIÓN</th><th>ACTUALIZADO POR</th><th aria-label="Acciones" /></tr></thead>
        <tbody>{selectedVehicles.map(vehicle => <tr key={vehicle.id}>
          <td><strong>{vehicle.registration}</strong><small>{[vehicle.brand, vehicle.model, vehicle.modelYear].filter(Boolean).join(' ') || 'Marca y modelo pendientes'}</small></td>
          <td>{vehicle.unitType}</td><td>{vehicle.passengerCapacity} pasajeros · equipaje hasta {vehicle.luggageCapacity} pax.</td>
          <td><span className={`client-status ${vehicle.status === 'DISPONIBLE' ? 'active-status' : 'inactive-status'}`}><i />{statusLabel(vehicle.status)}</span></td>
          <td>{vehicle.documentationExpiresAt ? <span className={expired(vehicle.documentationExpiresAt) ? 'expiry-alert' : ''}>{expired(vehicle.documentationExpiresAt) ? 'Vencida · ' : 'Vence · '}{vehicle.documentationExpiresAt}</span> : 'Sin fecha cargada'}</td>
          <td>{vehicle.updatedBy || '—'}</td><td><div className="row-actions"><button data-tooltip="Ver historial" aria-label={`Ver historial de ${vehicle.registration}`} onClick={() => setHistorySubject({ vehicleId: vehicle.id, title: vehicle.registration, detail: vehicle.unitType })}><History size={15} /></button><button data-tooltip="Editar" aria-label={`Editar ${vehicle.registration}`} onClick={() => openEdit(vehicle)}><Pencil size={15} /></button><button data-tooltip={vehicle.status === 'MANTENIMIENTO' ? 'Marcar disponible' : vehicle.status === 'DISPONIBLE' ? 'Enviar a mantenimiento' : 'El estado se cambia desde Editar'} aria-label={`Cambiar estado de ${vehicle.registration}`} disabled={vehicle.status !== 'DISPONIBLE' && vehicle.status !== 'MANTENIMIENTO'} onClick={() => cycleStatus(vehicle)}><Power size={15} /></button></div></td>
        </tr>)}</tbody>
      </table></div>}</div>}
      </>}
    </section>
    {historySubject && <ServiceHistoryModal token={token} subject={historySubject} onClose={() => setHistorySubject(null)} />}
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving) setModal(false); }}><section className="client-modal fleet-modal" role="dialog" aria-modal="true" aria-labelledby="vehicle-form-title">
      <header className="modal-header"><div><div className="eyebrow">DATOS DE LA UNIDAD</div><h2 id="vehicle-form-title">{editing ? 'Editar vehículo' : 'Nuevo vehículo'}</h2></div><button className="modal-close" type="button" onClick={() => !saving && setModal(false)} aria-label="Cerrar"><X size={18} /></button></header>
      <form onSubmit={save} className="client-form">
        <label className="form-field">Patente<input autoFocus value={draft.registration} onChange={event => setDraft({ ...draft, registration: event.target.value.toUpperCase() })} required maxLength={12} /></label>
        <label className="form-field">Tipo de unidad<input value={draft.unitType} onChange={event => { const model = fleetModels.find(item => normalizedType(item.type) === normalizedType(event.target.value)); setDraft({ ...draft, unitType: event.target.value, ...(model && !editing ? { passengerCapacity: model.passengers, luggageCapacity: model.luggage } : {}) }); }} list="vehicle-types" required maxLength={60} placeholder="Bus 46, Minibus…" /><datalist id="vehicle-types"><option>Bus 46</option><option>Bus 37</option><option>Minibus</option><option>Sprinter</option><option>Hiace</option></datalist></label>
        <label className="form-field">Marca<input value={draft.brand ?? ''} onChange={event => setDraft({ ...draft, brand: event.target.value })} maxLength={80} /></label>
        <label className="form-field">Modelo<input value={draft.model ?? ''} onChange={event => setDraft({ ...draft, model: event.target.value })} maxLength={100} /></label>
        <label className="form-field">Año<input type="number" value={draft.modelYear ?? ''} onChange={event => setDraft({ ...draft, modelYear: event.target.value ? Number(event.target.value) : null })} min={1950} max={2100} /></label>
        <label className="form-field">Capacidad de pasajeros<input type="number" value={draft.passengerCapacity} onChange={event => setDraft({ ...draft, passengerCapacity: Number(event.target.value) })} min={1} required /></label>
        <label className="form-field">Equipaje (equivalente de pasajeros)<input type="number" value={draft.luggageCapacity} onChange={event => setDraft({ ...draft, luggageCapacity: Number(event.target.value) })} min={0} required /></label>
        <label className="form-field">Estado<select value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value as VehicleStatus })}>{vehicleStatuses.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label>
        <label className="form-field full-field">Documentación<input value={draft.documentation ?? ''} onChange={event => setDraft({ ...draft, documentation: event.target.value })} maxLength={500} placeholder="Seguro, VTV, habilitación…" /></label>
        <label className="form-field">Vencimiento de documentación<input type="date" value={draft.documentationExpiresAt ?? ''} onChange={event => setDraft({ ...draft, documentationExpiresAt: event.target.value || null })} /></label>
        <label className="form-field">Notas de mantenimiento<input value={draft.maintenanceInfo ?? ''} onChange={event => setDraft({ ...draft, maintenanceInfo: event.target.value })} maxLength={1500} /></label>
        <label className="form-field full-field">Observaciones<textarea value={draft.observations ?? ''} onChange={event => setDraft({ ...draft, observations: event.target.value })} maxLength={1500} rows={2} /></label>
        {error && <p className="login-error full-field" role="alert">{error}</p>}
        <div className="form-actions full-field"><button type="button" className="cancel-button" onClick={() => !saving && setModal(false)}>Cancelar</button><button className="primary save-button" disabled={saving}>{saving ? 'Guardando…' : <><Check size={15} /> Guardar vehículo</>}</button></div>
      </form>
    </section></div>}
  </>;
}

function FleetTypeCard({ model, unitCount, availableCount, onView, onAdd, selected }: {
  model: (typeof fleetModels)[number]; unitCount: number; availableCount: number; onView: () => void; onAdd: () => void; selected: boolean;
}) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const stepPhoto = (direction: number) => setPhotoIndex(index => (index + direction + model.photos.length) % model.photos.length);
  return <>
    <div className="fleet-type-visual">
      <button className="fleet-photo-open" type="button" onClick={onView} aria-label={`Ver unidades ${model.type}`} aria-pressed={selected}><img src={model.photos[photoIndex]} alt={`${model.type} de Turismo El Puente`} loading="lazy" /></button>
      <span className="fleet-capacity-badge">{model.seats} butacas</span>
      {model.photos.length > 1 && <>
        <button className="fleet-photo-arrow previous" type="button" onClick={() => stepPhoto(-1)} aria-label={`Foto anterior de ${model.type}`}>‹</button>
        <button className="fleet-photo-arrow next" type="button" onClick={() => stepPhoto(1)} aria-label={`Foto siguiente de ${model.type}`}>›</button>
        <div className="fleet-photo-dots">{model.photos.map((_, index) => <button key={index} type="button" className={photoIndex === index ? 'active' : ''} aria-label={`Foto ${index + 1} de ${model.type}`} onClick={() => setPhotoIndex(index)} />)}</div>
      </>}
    </div>
    <button className="fleet-type-copy" type="button" onClick={onView} aria-pressed={selected}>
      <div className="fleet-type-title"><h2>{model.type}</h2><span>{unitCount} {unitCount === 1 ? 'unidad' : 'unidades'}</span></div>
      <p>{model.subtitle}</p><div className="fleet-availability">{availableCount} disponibles · {unitCount - availableCount} no disponibles</div>
    </button>
    <div className="fleet-type-actions"><button className="fleet-units-button" onClick={onView} aria-pressed={selected}>{selected ? 'Ocultar unidades' : 'Ver unidades'} <span>→</span></button><button className="fleet-add-unit" onClick={onAdd}><Plus size={14} /> Agregar unidad</button></div>
  </>;
}

function DriversPage({ tab, onTabChange }: { tab: 'vehicles' | 'drivers'; onTabChange: (tab: 'vehicles' | 'drivers') => void }) {
  const token = getToken() ?? '';
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [draft, setDraft] = useState<DriverInput>(emptyDriver);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const [historySubject, setHistorySubject] = useState<HistorySubject | null>(null);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listDrivers(token, search).then(rows => { if (!cancelled) { setDrivers(rows); setError(''); } })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudo cargar la lista de conductores.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [refresh, search, token]);
  function openCreate() { setEditing(null); setDraft({ ...emptyDriver }); setError(''); setSuccess(''); setModal(true); }
  function openEdit(driver: Driver) { setEditing(driver); setDraft({ fullName: driver.fullName, dni: driver.dni, phone: driver.phone ?? '', email: driver.email ?? '', licenseNumber: driver.licenseNumber ?? '', licenseCategory: driver.licenseCategory ?? '', licenseExpiresAt: driver.licenseExpiresAt, active: driver.active, observations: driver.observations ?? '', photoData: driver.photoData, createAppAccess: false }); setError(''); setSuccess(''); setModal(true); }
  async function choosePhoto(file?: File) {
    if (!file) return;
    setError('');
    try { const photoData = await encodeDriverPhoto(file); setDraft(current => ({ ...current, photoData })); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo preparar la foto.'); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    const phone = draft.phone?.trim() ?? '';
    if (phone && (!/^[0-9+().\s-]+$/.test(phone) || !/^11\d{8}$/.test(phone.replace(/\D/g, '')))) {
      setError('El teléfono debe tener 11 y ocho dígitos más (10 dígitos en total). Podés escribirlo con espacios o guiones.');
      return;
    }
    if (draft.createAppAccess && !draft.email?.trim()) { setError('Ingresá el email del conductor para crear su acceso a la app.'); return; }
    setSaving(true);
    try {
      if (editing) await updateDriver(token, editing.id, draft); else await createDriver(token, draft);
      setSuccess(draft.createAppAccess ? `Conductor guardado. El acceso quedó creado o vinculado${!editing ? '; la contraseña inicial es el DNI.' : '.'}` : editing ? 'Conductor actualizado.' : 'Conductor creado.');
      setModal(false); setRefresh(value => value + 1);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo guardar el conductor.'); }
    finally { setSaving(false); }
  }
  async function toggleActive(driver: Driver) {
    try { await setDriverActive(token, driver.id, !driver.active); setRefresh(value => value + 1); setError(''); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo cambiar el estado.'); }
  }
  return <>
    <section className="clients-heading fleet-heading"><div><div className="eyebrow"><i /> PERSONAL OPERATIVO</div><h1>Conductores</h1><p>Datos de contacto y vigencia de licencias.</p></div><div className="fleet-heading-controls"><FleetTabs active={tab} onChange={onTabChange} /><button className="primary new-client" onClick={openCreate}><Plus size={16} /> Nuevo conductor</button></div></section>
    <section className="clients-panel"><div className="clients-toolbar"><label className="search-box"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar por nombre, DNI, teléfono o licencia" aria-label="Buscar conductores" /></label><div className="driver-toolbar-end"><div className="driver-view-toggle" role="group" aria-label="Vista de conductores"><button type="button" className={view === 'cards' ? 'active' : ''} aria-pressed={view === 'cards'} onClick={() => setView('cards')}><LayoutGrid size={14} /> Fotos</button><button type="button" className={view === 'list' ? 'active' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={14} /> Lista</button></div><span className="record-count">{drivers.length} {drivers.length === 1 ? 'conductor' : 'conductores'}</span></div></div>
      {success && !modal && <div className="settlement-notice" role="status">{success}</div>}{error && !modal && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="table-empty">Cargando conductores…</div> : drivers.length === 0 ? <div className="table-empty"><Users size={25} /><strong>{search ? 'No hay resultados' : 'Todavía no hay conductores'}</strong><span>{search ? 'Probá con otro nombre, DNI o licencia.' : 'Agregá el primer conductor para empezar a mantener sus datos al día.'}</span>{!search && <button className="text-action" onClick={openCreate}>Agregar conductor <span>→</span></button>}</div> : view === 'cards' ? <div className="driver-card-grid">{drivers.map(driver => <article key={driver.id} className={`driver-card ${driver.active ? '' : 'inactive-row'}`}>
        <div className="driver-card-photo">{driver.photoData ? <img src={driver.photoData} alt={`Foto de ${driver.fullName}`} loading="lazy" /> : <div className="driver-photo-placeholder"><UserRound size={34} /><span>{driver.fullName.split(/\s+/).slice(0, 2).map(name => name[0]).join('').toUpperCase()}</span></div>}<span className={driver.active ? 'driver-state active' : 'driver-state inactive'}>{driver.active ? 'Activo' : 'Inactivo'}</span></div>
        <div className="driver-card-content"><h2>{driver.fullName}</h2><p className="driver-card-dni">DNI {driver.dni}</p><div className="driver-card-actions"><button type="button" onClick={() => setHistorySubject({ driverId: driver.id, title: driver.fullName, detail: `DNI ${driver.dni}` })}><History size={14} /> Historial</button><button type="button" onClick={() => openEdit(driver)}><Pencil size={14} /> Editar</button><button type="button" onClick={() => toggleActive(driver)}><Power size={14} /> {driver.active ? 'Desactivar' : 'Activar'}</button></div></div>
      </article>)}</div> : <div className="table-scroll"><table className="clients-table fleet-table"><thead><tr><th>CONDUCTOR</th><th>DNI</th><th>LICENCIA</th><th>VENCIMIENTO</th><th>CONTACTO</th><th>ESTADO</th><th aria-label="Acciones" /></tr></thead><tbody>{drivers.map(driver => <tr key={driver.id} className={driver.active ? '' : 'inactive-row'}>
        <td><strong>{driver.fullName}</strong><small>{driver.observations || `Actualizado por ${driver.updatedBy ?? '—'}`}</small></td><td>{driver.dni}</td><td>{[driver.licenseNumber, driver.licenseCategory].filter(Boolean).join(' · ') || '—'}</td>
        <td>{driver.licenseExpiresAt ? <span className={expired(driver.licenseExpiresAt) ? 'expiry-alert' : ''}>{expired(driver.licenseExpiresAt) ? 'Vencida · ' : ''}{driver.licenseExpiresAt}</span> : 'Sin fecha cargada'}</td>
        <td>{driver.phone || driver.email || '—'}</td><td><span className={driver.active ? 'client-status active-status' : 'client-status inactive-status'}><i />{driver.active ? 'Activo' : 'Inactivo'}</span></td>
        <td><div className="row-actions"><button data-tooltip="Ver historial" aria-label={`Ver historial de ${driver.fullName}`} onClick={() => setHistorySubject({ driverId: driver.id, title: driver.fullName, detail: `DNI ${driver.dni}` })}><History size={15} /></button><button data-tooltip="Editar" aria-label={`Editar ${driver.fullName}`} onClick={() => openEdit(driver)}><Pencil size={15} /></button><button data-tooltip={driver.active ? 'Desactivar conductor' : 'Activar conductor'} aria-label={`${driver.active ? 'Desactivar' : 'Activar'} ${driver.fullName}`} onClick={() => toggleActive(driver)}><Power size={15} /></button></div></td>
      </tr>)}</tbody></table></div>}
    </section>
    {historySubject && <ServiceHistoryModal token={token} subject={historySubject} onClose={() => setHistorySubject(null)} />}
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving) setModal(false); }}><section className="client-modal" role="dialog" aria-modal="true" aria-labelledby="driver-form-title">
      <header className="modal-header"><div><div className="eyebrow">DATOS DEL CONDUCTOR</div><h2 id="driver-form-title">{editing ? 'Editar conductor' : 'Nuevo conductor'}</h2></div><button className="modal-close" type="button" onClick={() => !saving && setModal(false)} aria-label="Cerrar"><X size={18} /></button></header>
      <form onSubmit={save} className="client-form">
        <label className="form-field full-field">Nombre y apellido<input autoFocus value={draft.fullName} onChange={event => setDraft({ ...draft, fullName: event.target.value })} required maxLength={160} /></label>
        <div className="form-field full-field"><span className="form-field-label">Foto del conductor</span><div className="driver-photo-editor">{draft.photoData ? <img src={draft.photoData} alt="Vista previa de la foto del conductor" /> : <div className="driver-photo-editor-placeholder"><UserRound size={26} /></div>}<div><label className="driver-photo-upload">Elegir foto<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { void choosePhoto(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} /></label>{draft.photoData && <button type="button" className="driver-photo-remove" onClick={() => setDraft({ ...draft, photoData: null })}>Quitar foto</button>}<small className="field-hint">JPG, PNG o WebP. Se optimiza para el sistema; máximo 10 MB por archivo original.</small></div></div></div>
        <label className="form-field">DNI<input value={draft.dni} onChange={event => setDraft({ ...draft, dni: event.target.value })} required maxLength={20} /></label>
        <label className="form-field">Teléfono<input type="tel" value={draft.phone ?? ''} onChange={event => setDraft({ ...draft, phone: event.target.value })} maxLength={40} /><small className="field-hint">11 seguido de ocho dígitos; se permiten espacios o guiones.</small></label>
        <label className="form-field">Email<input type="email" value={draft.email ?? ''} onChange={event => setDraft({ ...draft, email: event.target.value })} required={Boolean(draft.createAppAccess)} maxLength={254} /></label>
        <label className="driver-access-option full-field"><input type="checkbox" checked={Boolean(draft.createAppAccess)} onChange={event => setDraft({ ...draft, createAppAccess: event.target.checked })} /><span><strong>{editing ? 'Crear o vincular acceso a la app' : 'Crear acceso a la app'}</strong><small>El conductor inicia sesión con este email. Si se crea una cuenta nueva, la contraseña inicial será su DNI.</small></span></label>
        <label className="form-field">Número de licencia<input value={draft.licenseNumber ?? ''} onChange={event => setDraft({ ...draft, licenseNumber: event.target.value })} maxLength={40} /></label>
        <label className="form-field">Categoría de licencia<input value={draft.licenseCategory ?? ''} onChange={event => setDraft({ ...draft, licenseCategory: event.target.value })} maxLength={60} /></label>
        <label className="form-field">Vencimiento de licencia<input type="date" value={draft.licenseExpiresAt ?? ''} onChange={event => setDraft({ ...draft, licenseExpiresAt: event.target.value || null })} /></label>
        <label className="form-field">Estado<select value={draft.active ? 'true' : 'false'} onChange={event => setDraft({ ...draft, active: event.target.value === 'true' })}><option value="true">Activo</option><option value="false">Inactivo</option></select></label>
        <label className="form-field full-field">Observaciones<textarea value={draft.observations ?? ''} onChange={event => setDraft({ ...draft, observations: event.target.value })} maxLength={1500} rows={3} /></label>
        {error && <p className="login-error full-field" role="alert">{error}</p>}
        <div className="form-actions full-field"><button type="button" className="cancel-button" onClick={() => !saving && setModal(false)}>Cancelar</button><button className="primary save-button" disabled={saving}>{saving ? 'Guardando…' : <><Check size={15} /> Guardar conductor</>}</button></div>
      </form>
    </section></div>}
  </>;
}

function ServiceHistoryModal({ token, subject, onClose }: { token: string; subject: HistorySubject; onClose: () => void }) {
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    listServiceHistory(token, { vehicleId: subject.vehicleId, driverId: subject.driverId })
      .then(rows => { if (!cancelled) setServices(rows); })
      .catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'No se pudo cargar el historial.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [subject.driverId, subject.vehicleId, token]);
  const statusName: Record<ServiceRecord['status'], string> = {
    PENDIENTE_ASIGNACION: 'Pendiente de asignación', PROGRAMADO: 'Programado', CONFIRMADO: 'Confirmado',
    EN_CURSO: 'En curso', FINALIZADO: 'Finalizado', CANCELADO: 'Cancelado',
  };
  const dateLabel = (date: string) => new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(date));
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="client-modal service-history-modal" role="dialog" aria-modal="true" aria-labelledby="service-history-title">
      <header className="modal-header"><div><div className="eyebrow">HISTORIAL OPERATIVO</div><h2 id="service-history-title">{subject.title}</h2><p className="service-history-subtitle">{subject.detail}</p></div><button className="modal-close" type="button" onClick={onClose} aria-label="Cerrar historial"><X size={18} /></button></header>
      {loading ? <div className="table-empty">Cargando historial…</div> : error ? <div className="inline-error" role="alert">{error}</div> : services.length === 0 ? <div className="table-empty"><History size={24} /><strong>Sin servicios registrados</strong><span>Cuando se asigne a un servicio, va a aparecer acá.</span></div> : <div className="service-history-list">{services.map(service => <article key={service.id} className="service-history-item">
        <div className="service-history-top"><strong>{service.number}</strong><span className="service-history-status">{statusName[service.status]}</span></div>
        <small>{dateLabel(service.startsAt)} · {service.clientName}</small>
        <p>{service.origin} <span>→</span> {service.destination}</p>
        <div className="service-history-detail">{service.serviceType} · {service.passengerCount} pasajeros{service.assignedVehicleRegistration ? ` · ${service.assignedVehicleRegistration}` : ''}{service.assignedDriverName ? ` · ${service.assignedDriverName}` : ''}</div>
      </article>)}</div>}
      <div className="form-actions service-history-footer"><button type="button" className="cancel-button" onClick={onClose}>Cerrar</button></div>
    </section>
  </div>;
}
