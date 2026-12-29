export type Role = 'ADMIN' | 'OPERADOR' | 'CONDUCTOR';
export type User = { id: number; email: string; fullName: string; roles: Role[] };
export type Session = { accessToken: string; tokenType: 'Bearer'; expiresInSeconds: number; user: User };
export type ClientType = 'PERSONA' | 'EMPRESA' | 'SIN_CLASIFICAR';
export type Client = {
  id: number; type: ClientType; name: string; contactName: string | null; email: string | null; phone: string | null;
  taxId: string | null; notes: string | null; active: boolean; createdAt: string; updatedAt: string;
};
export type ClientInput = { type: ClientType; name: string; contactName: string; email: string; phone: string; taxId: string; notes: string };

const TOKEN_KEY = 'puente.accessToken';
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || (response.status === 401 ? 'Email o contraseña incorrectos.' : 'No se pudo completar la solicitud.'));
  }
  return response.json() as Promise<T>;
}

export const signIn = (email: string, password: string) => request<Session>('/auth/login', {
  method: 'POST', body: JSON.stringify({ email, password }),
});
export const getCurrentUser = (token: string) => request<User>('/auth/me', {}, token);
export const listClients = (token: string, search = '') => request<Client[]>(`/clients${search ? `?search=${encodeURIComponent(search)}` : ''}`, {}, token);
export const createClient = (token: string, data: ClientInput) => request<Client>('/clients', { method: 'POST', body: JSON.stringify(data) }, token);
export const updateClient = (token: string, id: number, data: ClientInput) => request<Client>(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) }, token);
export const setClientActive = (token: string, id: number, active: boolean) => request<Client>(`/clients/${id}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }, token);
export const saveToken = (token: string) => sessionStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY);
