const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '/api' : 'https://cms-vkent-be.onrender.com/api');

async function request(path, options = {}) {
  const token = localStorage.getItem('vkent_token');
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Yêu cầu thất bại');
  }
  return data;
}

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (path) => request(path, { method: 'DELETE' }),
};

export const authApi = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  changePassword: (current_password, new_password) => api.put('/auth/change-password', { current_password, new_password }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, new_password) => api.post('/auth/reset-password', { token, new_password }),
};

export const usersApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api.get(`/users${qs ? '?' + qs : ''}`);
  },
  get: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  lock: (id) => api.put(`/users/${id}/lock`),
  unlock: (id) => api.put(`/users/${id}/unlock`),
  suspend: (id) => api.put(`/users/${id}/suspend`),
  reactivate: (id) => api.put(`/users/${id}/reactivate`),
  bulkCreate: (users) => api.post('/users/bulk', { users }),
};

export const rolesApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api.get(`/roles${qs ? '?' + qs : ''}`);
  },
  get: (id) => api.get(`/roles/${id}`),
  create: (data) => api.post('/roles', data),
  update: (id, data) => api.put(`/roles/${id}`, data),
  delete: (id) => api.delete(`/roles/${id}`),
  assignPermissions: (id, permission_ids, branch_id) => api.put(`/roles/${id}/permissions`, { permission_ids, branch_id }),
};

export const branchesApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api.get(`/branches${qs ? '?' + qs : ''}`);
  },
  get: (id) => api.get(`/branches/${id}`),
  create: (data) => api.post('/branches', data),
  update: (id, data) => api.put(`/branches/${id}`, data),
  delete: (id) => api.delete(`/branches/${id}`),
  switchBranch: (branch_id) => api.post('/branches/switch', { branch_id }),
};

export const permissionsApi = {
  list: () => api.get('/permissions'),
  resources: () => api.get('/permissions/resources'),
};

export const notificationsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api.get(`/notifications${qs ? '?' + qs : ''}`);
  },
  get: (id) => api.get(`/notifications/${id}`),
  create: (data) => api.post('/notifications', data),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export const documentsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api.get(`/documents${qs ? '?' + qs : ''}`);
  },
  get: (id) => api.get(`/documents/${id}`),
  categories: () => api.get('/documents/categories'),
  upload: (formData) => {
    const token = localStorage.getItem('vkent_token');
    return fetch(`${API_BASE}/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    }).then((r) => r.json());
  },
  download: (id) => `${API_BASE}/documents/${id}/download`,
  delete: (id) => api.delete(`/documents/${id}`),
};

export const staffApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api.get(`/staff${qs ? '?' + qs : ''}`);
  },
  get: (id) => api.get(`/staff/${id}`),
  create: (data) => api.post('/staff', data),
  update: (id, data) => api.put(`/staff/${id}`, data),
  delete: (id) => api.delete(`/staff/${id}`),
  linkUser: (id, user_id) => api.put(`/staff/${id}/link-user`, { user_id }),
};

export const hrApi = {
  detail: (id) => api.get(`/hr/${id}`),
  update: (id, data) => api.put(`/hr/${id}`, data),
  report: () => api.get('/hr/report'),
  export: () => api.get('/hr/export'),
  createContract: (data) => api.post('/hr/contracts', data),
  createAttendance: (data) => api.post('/hr/attendance', data),
  createLeave: (data) => api.post('/hr/leave', data),
  createAsset: (data) => api.post('/hr/assets', data),
  uploadDocument: (formData) => {
    const token = localStorage.getItem('vkent_token');
    return fetch(`${API_BASE}/hr/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    }).then((r) => r.json());
  },
  listPositions: () => api.get('/hr/positions'),
  createPosition: (data) => api.post('/hr/positions', data),
};

export const attendanceApi = {
  list: (month) => api.get(`/attendance${month ? `?month=${month}` : ''}`),
  checkIn: () => api.post('/attendance/check-in', {}),
  checkOut: () => api.post('/attendance/check-out', {}),
};

export const modulePermissionApi = {
  list: () => api.get('/module-permissions'),
  matrix: () => api.get('/module-permissions/matrix'),
  getUser: (userId) => api.get(`/module-permissions/user/${userId}`),
  set: (userId, branch_id, permission_level) =>
    api.put(`/module-permissions/user/${userId}`, { branch_id, permission_level }),
  delete: (userId, branchId) =>
    api.delete(`/module-permissions/user/${userId}/branch/${branchId}`),
};

export const auditApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api.get(`/audit${qs ? '?' + qs : ''}`);
  },
};
