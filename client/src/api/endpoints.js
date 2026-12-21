import api, { refreshSession } from './client';

/** Removes empty values so optional filters are not sent as empty strings. */
function cleanParams(params = {}) {
  const output = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    output[key] = value;
  }
  return output;
}

export const authApi = {
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data.data),
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data.data),
  refresh: () => refreshSession(),
  logout: () => api.post('/auth/logout', null, { skipAuth: true }).catch(() => {}),
  me: () => api.get('/auth/me').then((r) => r.data.data.user),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/reset-password', payload).then((r) => r.data),
  changePassword: (payload) => api.patch('/auth/change-password', payload).then((r) => r.data.data),
};

export const userApi = {
  updateProfile: (payload) => api.patch('/users/me', payload).then((r) => r.data.data.user),
  addAddress: (payload) => api.post('/users/me/addresses', payload).then((r) => r.data.data.user),
  updateAddress: (id, payload) => api.patch(`/users/me/addresses/${id}`, payload).then((r) => r.data.data.user),
  deleteAddress: (id) => api.delete(`/users/me/addresses/${id}`).then((r) => r.data.data.user),
};

export const productApi = {
  list: (params) => api.get('/products', { params: cleanParams(params) }).then((r) => r.data.data),
  get: (slug) => api.get(`/products/${slug}`).then((r) => r.data.data.product),
  related: (slug, limit = 4) => api.get(`/products/${slug}/related`, { params: { limit } }).then((r) => r.data.data.items),
  categories: () => api.get('/categories').then((r) => r.data.data.categories),
  reviews: (slug) => api.get(`/products/${slug}/reviews`).then((r) => r.data.data.reviews),
  createReview: (slug, payload) => api.post(`/products/${slug}/reviews`, payload).then((r) => r.data),
};

export const settingsApi = {
  get: () => api.get('/settings').then((r) => r.data.data.settings),
};

export const orderApi = {
  checkout: (payload) => api.post('/orders/checkout', payload).then((r) => r.data.data),
  list: (params) => api.get('/orders', { params: cleanParams(params) }).then((r) => r.data.data),
  get: (id) => api.get(`/orders/${id}`).then((r) => r.data.data.order),
  cancel: (id) => api.post(`/orders/${id}/cancel`).then((r) => r.data),
  track: (payload) => api.post('/orders/track', payload).then((r) => r.data.data.order),
};

export const paymentApi = {
  verify: (reference) => api.post('/payments/verify', { reference }).then((r) => r.data),
};

export const contactApi = {
  sendMessage: (payload) => api.post('/messages', payload).then((r) => r.data),
  subscribe: (email) => api.post('/subscribers', { email }).then((r) => r.data),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard').then((r) => r.data.data),

  products: (params) => api.get('/admin/products', { params: cleanParams(params) }).then((r) => r.data.data),
  product: (id) => api.get(`/admin/products/${id}`).then((r) => r.data.data.product),
  createProduct: (payload) => api.post('/admin/products', payload).then((r) => r.data.data.product),
  updateProduct: (id, payload) => api.put(`/admin/products/${id}`, payload).then((r) => r.data.data.product),
  updateProductFlags: (id, payload) => api.patch(`/admin/products/${id}/flags`, payload).then((r) => r.data.data.product),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`).then((r) => r.data),
  uploadImages: (files, onUploadProgress) => {
    const form = new FormData();
    files.forEach((file) => form.append('images', file));
    return api
      .post('/admin/uploads', form, { onUploadProgress, timeout: 120000 })
      .then((r) => r.data.data.images);
  },
  deleteUpload: (publicId) => api.delete('/admin/uploads', { data: { publicId } }).then((r) => r.data),

  orders: (params) => api.get('/admin/orders', { params: cleanParams(params) }).then((r) => r.data.data),
  order: (id) => api.get(`/admin/orders/${id}`).then((r) => r.data.data.order),
  updateOrder: (id, payload) => api.patch(`/admin/orders/${id}`, payload).then((r) => r.data.data.order),

  customers: (params) => api.get('/admin/customers', { params: cleanParams(params) }).then((r) => r.data.data),
  customer: (id) => api.get(`/admin/customers/${id}`).then((r) => r.data.data),
  updateCustomerStatus: (id, isActive) =>
    api.patch(`/admin/customers/${id}/status`, { isActive }).then((r) => r.data.data.customer),

  coupons: () => api.get('/admin/coupons').then((r) => r.data.data.items),
  createCoupon: (payload) => api.post('/admin/coupons', payload).then((r) => r.data.data.coupon),
  updateCoupon: (id, payload) => api.put(`/admin/coupons/${id}`, payload).then((r) => r.data.data.coupon),
  deleteCoupon: (id) => api.delete(`/admin/coupons/${id}`).then((r) => r.data),

  reviews: (params) => api.get('/admin/reviews', { params: cleanParams(params) }).then((r) => r.data.data),
  moderateReview: (id, isApproved) => api.patch(`/admin/reviews/${id}`, { isApproved }).then((r) => r.data),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`).then((r) => r.data),

  messages: (params) => api.get('/admin/messages', { params: cleanParams(params) }).then((r) => r.data.data),
  updateMessage: (id, isRead) => api.patch(`/admin/messages/${id}`, { isRead }).then((r) => r.data),
  deleteMessage: (id) => api.delete(`/admin/messages/${id}`).then((r) => r.data),
  subscribers: () => api.get('/admin/subscribers').then((r) => r.data.data),
  deleteSubscriber: (id) => api.delete(`/admin/subscribers/${id}`).then((r) => r.data),

  updateSettings: (payload) => api.put('/admin/settings', payload).then((r) => r.data.data.settings),
};
