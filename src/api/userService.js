import api from './axiosConfig';

export const userService = {
    // --- DASHBOARD ---
    // Added to sync with backend's /me endpoint
    getCurrentUser: async () => {
        const response = await api.get('/api/users/me');
        return response.data;
    },

    // --- CRUD METHODS ---
    getAll: async () => {
        const response = await api.get('/api/users');
        return response.data;
    },
    
    getByCompany: async (companyId) => {
        const response = await api.get(`/api/users/company/${companyId}`);
        return response.data;
    },
    
    create: async (userData) => {
        const response = await api.post('/api/users', userData);
        return response.data;
    },
    
    update: async (id, userData) => {
        const response = await api.put(`/api/users/${id}`, userData);
        return response.data;
    },
    
    delete: async (id) => {
        const response = await api.delete(`/api/users/${id}`);
        return response.data;
    },

    // --- FILE UPLOAD ---
    uploadImage: async (file) => {
        const formData = new FormData();
        formData.append('file', file); 

        const response = await api.post('/api/users/upload-image', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        
        return response.data; 
    }
};