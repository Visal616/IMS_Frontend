import api from './axiosConfig';

export const companyService = {
    // Get all companies
    getAll: async () => {
        const response = await api.get('/api/companies');
        return response.data;
    },

    // Get a single company by ID
    getById: async (id) => {
        const response = await api.get(`/api/companies/${id}`);
        return response.data;
    },

    // Create a new company
    create: async (companyData) => {
        const response = await api.post('/api/companies', companyData);
        return response.data;
    },

    // Update an existing company
    update: async (id, companyData) => {
        const response = await api.put(`/api/companies/${id}`, companyData);
        return response.data;
    },

    // Delete a company
    delete: async (id) => {
        const response = await api.delete(`/api/companies/${id}`);
        return response.data;
    }
};