import api from './axiosConfig';

export const branchService = {
    // Get all branches
    getAll: async () => {
        const response = await api.get('/api/branches');
        return response.data;
    },

    // Get branches by Company ID
    getByCompany: async (companyId) => {
        const response = await api.get(`/api/branches/company/${companyId}`);
        return response.data;
    },

    // Create a new branch
    create: async (data) => {
        const response = await api.post('/api/branches', data);
        return response.data;
    },

    // Update an existing branch
    update: async (id, data) => {
        const response = await api.put(`/api/branches/${id}`, data);
        return response.data;
    },

    // Delete a branch
    delete: async (id) => {
        const response = await api.delete(`/api/branches/${id}`);
        return response.data;
    }
};