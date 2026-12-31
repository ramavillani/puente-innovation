export type Role = 'ADMIN' | 'OPERADOR' | 'CONDUCTOR';
export type User = { id: number; email: string; fullName: string; roles: Role[]; enabled: boolean };
export type Session = { accessToken: string; tokenType: 'Bearer'; expiresInSeconds: number; user: User };
export type ClientType = 'PERSONA' | 'EMPRESA' | 'SIN_CLASIFICAR';
export type Client = {
  id: number; type: ClientType; name: string; contactName: string | null; email: string | null; phone: string | null;
  taxId: string | null; notes: string | null; active: boolean; createdAt: string; updatedAt: string;
};
export type ClientInput = { type: ClientType; name: string; contactName: string; email: string; phone: string; taxId: string; notes: string };
export type CreateUserInput = { email: string; password: string; fullName: string; roles: Role[] };
export type UpdateUserInput = { fullName: string; roles: Role[] };
export type VehicleStatus = 'DISPONIBLE' | 'ASIGNADO' | 'EN_SERVICIO' | 'MANTENIMIENTO' | 'FUERA_DE_SERVICIO';
export type Vehicle = {
  id: number; registration: string; unitType: string; brand: string | null; model: string | null; modelYear: number | null;
  passengerCapacity: number; luggageCapacity: number; status: VehicleStatus; observations: string | null; documentation: string | null;
  documentationExpiresAt: string | null; maintenanceInfo: string | null; createdAt: string; updatedAt: string; createdBy: string | null; updatedBy: string | null;
};
export type VehicleInput = Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy'>;
export type Driver = {
  id: number; fullName: string; dni: string; phone: string | null; email: string | null; licenseNumber: string | null;
  licenseCategory: string | null; licenseExpiresAt: string | null; active: boolean; observations: string | null;
  createdAt: string; updatedAt: string; createdBy: string | null; updatedBy: string | null; photoData: string | null;
};
export type DriverInput = Omit<Driver, 'id' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy'> & { createAppAccess?: boolean };
export type ServiceStatus = 'PENDIENTE_ASIGNACION' | 'PROGRAMADO' | 'CONFIRMADO' | 'EN_CURSO' | 'FINALIZADO' | 'CANCELADO';
export type TripType = 'IDA' | 'IDA_Y_VUELTA' | 'A_DISPOSICION';
export type ServiceRecord = {
  id: number; number: string; clientId: number; clientName: string; serviceType: string; tripType: TripType; startsAt: string; endsAt: string;
  actualStartsAt: string | null; actualEndsAt: string | null;
  origin: string; destination: string; intermediateStops: string | null; passengerCount: number; luggageCount: number;
  requestedUnitType: string | null; assignedVehicleId: number | null; assignedVehicleRegistration: string | null;
  assignedDriverId: number | null; assignedDriverName: string | null; quoteId: number | null; quoteNumber: string | null;
  quotedAmount: number | null; currency: string; status: ServiceStatus; observations: string | null;
  createdAt: string; updatedAt: string; createdBy: string | null; updatedBy: string | null;
};
export type DriverPortalService = {
  id: number; number: string; clientName: string; clientContactName: string | null; clientPhone: string | null; clientEmail: string | null;
  serviceType: string; startsAt: string; endsAt: string; origin: string; destination: string; intermediateStops: string | null;
  passengerCount: number; vehicleRegistration: string | null; status: ServiceStatus; observations: string | null;
  actualStartsAt: string | null; actualEndsAt: string | null; updatedAt: string;
};
export type ServiceInput = Omit<ServiceRecord, 'id' | 'number' | 'clientName' | 'assignedVehicleRegistration' | 'assignedDriverName' | 'quoteNumber' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy'>;
export type SettlementStatus = 'BORRADOR' | 'APROBADA' | 'PAGADA';
export type DriverSettlement = {
  id: number | null; driverId: number; driverName: string; dni: string; monthStart: string; rateEffectiveFrom: string | null;
  hourlyRate: number | null; monthlyFixedAmount: number | null; workedHours: number; hourlySubtotal: number | null;
  totalAmount: number | null; currency: string; serviceCount: number; status: SettlementStatus | null;
  approvedAt: string | null; paidAt: string | null; hasRate: boolean;
};
export type QuoteSource = 'LLAMADA' | 'WHATSAPP' | 'EMAIL' | 'FORMULARIO_WEB' | 'CARGA_MANUAL';
export type QuoteStatus = 'NUEVA' | 'EN_ANALISIS' | 'PRESUPUESTADA' | 'ENVIADA' | 'ACEPTADA' | 'RECHAZADA' | 'VENCIDA';
export type QuoteTrip = { order: number; startsAt: string; endsAt: string; origin: string; destination: string };
export type QuoteTripInput = Omit<QuoteTrip, 'order'>;
export type QuoteRecord = {
  id: number; number: string; clientId: number; clientName: string; source: QuoteSource; serviceType: string;
  tripType: TripType; startsAt: string; endsAt: string; origin: string; destination: string; intermediateStops: string | null;
  passengerCount: number; luggageCount: number; requestedUnitType: string | null; quotedAmount: number | null; currency: string;
  commercialTerms: string | null; validUntil: string | null; status: QuoteStatus; internalObservations: string | null;
  convertedServiceId: number | null; convertedServiceNumber: string | null;
  createdAt: string; updatedAt: string; createdBy: string | null; updatedBy: string | null; trips: QuoteTrip[];
};
export type QuoteInput = Omit<QuoteRecord, 'id' | 'number' | 'clientName' | 'convertedServiceId' | 'convertedServiceNumber' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy' | 'trips'> & { trips: QuoteTripInput[] };

const TOKEN_KEY = 'puente.accessToken';
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string; fields?: Record<string, string> } | null;
    const fieldDetails = body?.fields ? Object.entries(body.fields).map(([field, message]) => `${field}: ${message}`).join('; ') : '';
    throw new Error(fieldDetails ? `${body?.error || 'Solicitud inválida'} (${fieldDetails})` : body?.error || (response.status === 401 ? 'Email o contraseña incorrectos.' : 'No se pudo completar la solicitud.'));
  }
  return response.json() as Promise<T>;
}

export const signIn = (email: string, password: string) => request<Session>('/auth/login', {
  method: 'POST', body: JSON.stringify({ email, password }),
});
export const getCurrentUser = (token: string) => request<User>('/auth/me', {}, token);
export const changePassword = (token: string, currentPassword: string, newPassword: string) => request<{ message: string }>('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }, token);
export const listUsers = (token: string) => request<User[]>('/users', {}, token);
export const createUser = (token: string, data: CreateUserInput) => request<User>('/users', { method: 'POST', body: JSON.stringify(data) }, token);
export const updateUser = (token: string, id: number, data: UpdateUserInput) => request<User>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }, token);
export const setUserEnabled = (token: string, id: number, enabled: boolean) => request<User>(`/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ enabled }) }, token);
export const listClients = (token: string, search = '') => request<Client[]>(`/clients${search ? `?search=${encodeURIComponent(search)}` : ''}`, {}, token);
export const createClient = (token: string, data: ClientInput) => request<Client>('/clients', { method: 'POST', body: JSON.stringify(data) }, token);
export const updateClient = (token: string, id: number, data: ClientInput) => request<Client>(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) }, token);
export const setClientActive = (token: string, id: number, active: boolean) => request<Client>(`/clients/${id}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }, token);
export const listVehicles = (token: string, search = '') => request<Vehicle[]>(`/vehicles${search ? `?search=${encodeURIComponent(search)}` : ''}`, {}, token);
export const createVehicle = (token: string, data: VehicleInput) => request<Vehicle>('/vehicles', { method: 'POST', body: JSON.stringify(data) }, token);
export const updateVehicle = (token: string, id: number, data: VehicleInput) => request<Vehicle>(`/vehicles/${id}`, { method: 'PUT', body: JSON.stringify(data) }, token);
export const setVehicleStatus = (token: string, id: number, status: VehicleStatus) => request<Vehicle>(`/vehicles/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, token);
export const listDrivers = (token: string, search = '') => request<Driver[]>(`/drivers${search ? `?search=${encodeURIComponent(search)}` : ''}`, {}, token);
export const createDriver = (token: string, data: DriverInput) => request<Driver>('/drivers', { method: 'POST', body: JSON.stringify(data) }, token);
export const updateDriver = (token: string, id: number, data: DriverInput) => request<Driver>(`/drivers/${id}`, { method: 'PUT', body: JSON.stringify(data) }, token);
export const setDriverActive = (token: string, id: number, active: boolean) => request<Driver>(`/drivers/${id}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }, token);
export const listServices = (token: string, from: string, to: string, search = '', status = '') => {
  const params = new URLSearchParams({ from, to });
  if (search) params.set('search', search);
  if (status) params.set('status', status);
  return request<ServiceRecord[]>(`/services?${params.toString()}`, {}, token);
};
export const listMyDriverServices = (token: string, from: string, to: string) => request<DriverPortalService[]>(`/driver-portal/services?from=${from}&to=${to}`, {}, token);
export const listServiceHistory = (token: string, subject: { vehicleId?: number; driverId?: number }) => {
  const params = new URLSearchParams();
  if (subject.vehicleId != null) params.set('vehicleId', String(subject.vehicleId));
  if (subject.driverId != null) params.set('driverId', String(subject.driverId));
  return request<ServiceRecord[]>(`/services/history?${params.toString()}`, {}, token);
};
export const createService = (token: string, data: ServiceInput) => request<ServiceRecord>('/services', { method: 'POST', body: JSON.stringify(data) }, token);
export const updateService = (token: string, id: number, data: ServiceInput) => request<ServiceRecord>(`/services/${id}`, { method: 'PUT', body: JSON.stringify(data) }, token);
export const setServiceStatus = (token: string, id: number, status: ServiceStatus) => request<ServiceRecord>(`/services/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, token);
export const listDriverSettlements = (token: string, month: string) => request<DriverSettlement[]>(`/settlements?month=${encodeURIComponent(month)}`, {}, token);
export const saveDriverPayRate = (token: string, driverId: number, data: { effectiveFrom: string; hourlyRate: number; monthlyFixedAmount: number; currency: string }) => request<{ message: string }>(`/settlements/rates/${driverId}`, { method: 'PUT', body: JSON.stringify(data) }, token);
export const calculateDriverSettlement = (token: string, driverId: number, month: string) => request<DriverSettlement>(`/settlements/${driverId}/calculate?month=${encodeURIComponent(month)}`, { method: 'POST' }, token);
export const setDriverSettlementStatus = (token: string, id: number, status: SettlementStatus) => request<DriverSettlement>(`/settlements/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, token);
export const listQuotes = (token: string, search = '', status = '') => {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status) params.set('status', status);
  return request<QuoteRecord[]>(`/quotes${params.size ? `?${params.toString()}` : ''}`, {}, token);
};
export const createQuote = (token: string, data: QuoteInput) => request<QuoteRecord>('/quotes', { method: 'POST', body: JSON.stringify(data) }, token);
export const updateQuote = (token: string, id: number, data: QuoteInput) => request<QuoteRecord>(`/quotes/${id}`, { method: 'PUT', body: JSON.stringify(data) }, token);
export const convertQuote = (token: string, id: number) => request<QuoteRecord>(`/quotes/${id}/convert`, { method: 'POST' }, token);
export const sendQuoteEmail = (token: string, id: number, pdfBase64: string) => request<{ message: string; recipient: string }>(`/quotes/${id}/email`, { method: 'POST', body: JSON.stringify({ pdfBase64 }) }, token);
export const saveToken = (token: string) => sessionStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY);
