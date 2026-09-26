import api from '../api';

// -------------------- PROJECT KITS / PROJECTS --------------------
export const getProjects = async (params = {}) => {
  const response = await api.get('/api/projects', { params });
  return response.data;
};

export const searchProjects = async (query) => {
  const response = await api.get(`/api/projects/search`, { params: { q: query } });
  return response.data;
};

export const getProjectBySlug = async (slug) => {
  const response = await api.get(`/api/projects/by-slug/${slug}`);
  return response.data;
};

export const getProjectsByCategorySlug = async (slug) => {
  const response = await api.get(`/api/projects/by-category-slug/${slug}`);
  return response.data;
};

export const getProjectsBySubcategory = async (subcategoryId) => {
  const response = await api.get(`/api/projects/by-subcategory/${subcategoryId}`);
  return response.data;
};

export const getProjectById = async (id) => {
  const response = await api.get(`/api/projects/${id}`);
  return response.data;
};

export const createProject = async (data) => {
  const response = await api.post('/api/projects/create-project', data);
  return response.data;
};

export const updateProject = async (id, data) => {
  const response = await api.put(`/api/projects/${id}`, data);
  return response.data;
};

export const deleteProject = async (id) => {
  const response = await api.delete(`/api/projects/${id}`);
  return response.data;
};

// -------------------- PROJECT CATEGORY APIS --------------------
export const getProjectCategory = async (id) => {
  const response = await api.get(`/api/projects/category/${id}`);
  return response.data;
};

export const updateProjectCategory = async (id, data) => {
  const response = await api.put(`/api/projects/category/${id}`, data);
  return response.data;
};

export const deleteProjectCategory = async (id) => {
  const response = await api.delete(`/api/projects/category/${id}`);
  return response.data;
};

// -------------------- PROJECT SUBCATEGORY APIS --------------------
export const getAllProjectSubcategories = async () => {
  const response = await api.get('/api/categories/getallsubcategory');
  return response.data;
};

export const getProjectSubcategory = async (id) => {
  const response = await api.get(`/api/projects/subcategory/${id}`);
  return response.data;
};

export const updateProjectSubcategory = async (id, data) => {
  const response = await api.put(`/api/projects/subcategory/${id}`, data);
  return response.data;
};

export const deleteProjectSubcategory = async (id) => {
  const response = await api.delete(`/api/projects/subcategory/${id}`);
  return response.data;
};
