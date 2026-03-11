import api from './axiosConfig';

export const categoryService = {
    getAll: async (companyId, page = 0, size = 10, search = '', sortBy = 'categoryName', direction = 'asc') => {
        const params = new URLSearchParams({
            companyId,
            page,
            size,
            search,
            sortBy,
            direction
        });
        const response = await api.get(`/api/categories?${params.toString()}`);
        return response.data; 
    },


    create: async (data) => {
        return await api.post('/api/categories', data);
    },


    update: async (id, data) => {
        return await api.put(`/api/categories/${id}`, data);
    },

    delete: async (id) => {
        return await api.delete(`/api/categories/${id}`);
    }
};