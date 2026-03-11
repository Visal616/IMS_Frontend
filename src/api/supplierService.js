import api from './axiosConfig';

export const supplierService = {

    getAll: async (companyId, page = 0, size = 10, search = '', sortBy = 'supplierName', direction = 'asc') => {
        const params = new URLSearchParams({
            companyId, page, size, search, sortBy, direction
        });
        const response = await api.get(`/api/suppliers?${params.toString()}`);
        return response.data;
    },

    create: async (data) => {
        return await api.post('/api/suppliers', data);
    },

    update: async (id, data) => {
        return await api.put(`/api/suppliers/${id}`, data);
    },

    delete: async (id) => {
        return await api.delete(`/api/suppliers/${id}`);
    }
};