import api from './axiosConfig';

export const customerService = {
    // 1. GET ALL (Server-Side Pagination, Search & Sort)
    getAll: async (companyId, page = 0, size = 10, search = '', sortBy = 'customerName', direction = 'asc') => {
        const params = new URLSearchParams({
            companyId,
            page,
            size,
            search,
            sortBy,
            direction
        });
        const response = await api.get(`/api/customers?${params.toString()}`);
        return response.data; 
    },

    // 2. CREATE
    create: async (data) => {
        return await api.post('/api/customers', data);
    },

    // 3. UPDATE
    update: async (id, data) => {
        return await api.put(`/api/customers/${id}`, data);
    },

    // 4. DELETE
    delete: async (id) => {
        return await api.delete(`/api/customers/${id}`);
    }
};