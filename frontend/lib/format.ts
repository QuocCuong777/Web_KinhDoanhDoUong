export function formatPrice(value: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND'
  }).format(value);
}

export function categoryEmoji(name: string) {
  const n = name.toLowerCase();
  if (n.includes('ca phe') || n.includes('cà phê')) return '☕';
  if (n.includes('tra') || n.includes('trà')) return '🧋';
  if (n.includes('sinh to') || n.includes('nuoc ep')) return '🥤';
  return '🍹';
}

export function formatImageUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    return `http://localhost:3001${url}`;
  }
  return url;
}
