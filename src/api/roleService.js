import api from './axiosConfig';

export const roleService = {
    getAll: async () => {
        const response = await api.get('/api/roles');
        return response.data;
    },
    create: async (roleData) => {
        const response = await api.post('/api/roles', roleData);
        return response.data;
    },
    update: async (id, roleData) => {
        // Added update method for the Edit feature
        const response = await api.put(`/api/roles/${id}`, roleData);
        return response.data;
    },
    delete: async (id) => {
        await api.delete(`/api/roles/${id}`);
    }
};