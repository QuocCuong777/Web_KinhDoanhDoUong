const labels: Record<string, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  preparing: 'Đang pha chế',
  delivering: 'Đang giao',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
  cod: 'Thanh toán khi nhận (COD)',
  momo: 'Ví MoMo',
  vnpay: 'VNPay'
};

export function orderStatusLabel(status: string) {
  return labels[status] ?? status;
}

export function paymentMethodLabel(method: string) {
  return labels[method] ?? method;
}
