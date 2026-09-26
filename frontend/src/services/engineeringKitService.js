import api from '../api';

// -------------------- ENGINEERING KITS SUBCATEGORIES --------------------
export const getEngineeringSubcategories = async () => {
  const response = await api.get('/api/engineering-kits/subcategories');
  return response.data;
};

export const createEngineeringSubcategory = async (data) => {
  const response = await api.post('/api/engineering-kits/subcategories', data);
  return response.data;
};

export const updateEngineeringSubcategory = async (id, data) => {
  const response = await api.put(`/api/engineering-kits/subcategories/${id}`, data);
  return response.data;
};

export const deleteEngineeringSubcategory = async (id) => {
  const response = await api.delete(`/api/engineering-kits/subcategories/${id}`);
  return response.data;
};

// -------------------- ENGINEERING KITS --------------------
export const getEngineeringKits = async (params = {}) => {
  const response = await api.get('/api/engineering-kits', { params });
  return response.data;
};

export const getEngineeringKitsBySubcategory = async (subcategoryId) => {
  const response = await api.get(`/api/engineering-kits/by-subcategory/${subcategoryId}`);
  return response.data;
};

export const getEngineeringKitById = async (id) => {
  const response = await api.get(`/api/engineering-kits/${id}`);
  return response.data;
};

export const createEngineeringKit = async (data) => {
  const response = await api.post('/api/engineering-kits', data);
  return response.data;
};

export const updateEngineeringKit = async (id, data) => {
  const response = await api.put(`/api/engineering-kits/${id}`, data);
  return response.data;
};

export const deleteEngineeringKit = async (id) => {
  const response = await api.delete(`/api/engineering-kits/${id}`);
  return response.data;
};
