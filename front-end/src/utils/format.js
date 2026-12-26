export { formatMoney as formatCurrency } from './preferences';

export const formatDate = (date) => {
  if (!date) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(date));
};

export const toInputDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

export const getErrorMessage = (error) => {
  if (error?.code === 'ERR_NETWORK') return 'Không thể kết nối máy chủ. Hãy kiểm tra backend và kết nối mạng rồi thử lại.';
  if ([502, 503, 504].includes(error?.response?.status) && !error?.response?.data?.message) {
    return 'Không thể kết nối dịch vụ lúc này. Vui lòng thử lại sau hoặc kiểm tra máy chủ.';
  }
  return (
    error?.response?.data?.message ||
    error?.message ||
    'Đã xảy ra lỗi. Vui lòng thử lại.'
  );
};

