export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
}

export function requireToken(): string {
  const token = getToken();
  if (!token) throw new Error('Vui lòng đăng nhập');
  return token;
}
