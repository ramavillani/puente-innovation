export type Role = 'ADMIN' | 'OPERADOR' | 'CONDUCTOR';
export type User = { id: number; email: string; fullName: string; roles: Role[] };
export type Session = { accessToken: string; tokenType: 'Bearer'; expiresInSeconds: number; user: User };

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
export const saveToken = (token: string) => sessionStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY);
