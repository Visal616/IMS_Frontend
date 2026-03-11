import api from './axiosConfig';

export const purchaseService = {

    create: async (purchaseData, file) => {
        const formData = new FormData();
        
        const jsonBlob = new Blob([JSON.stringify(purchaseData)], {
            type: 'application/json'
        });
        formData.append("data", jsonBlob);

        if (file) {
            formData.append("file", file);
        }

        const response = await api.post('/api/purchases', formData, {
            headers: {
                "Content-Type": "multipart/form-data" 
            }
        });
        return response.data;
    },

    getAll: async (branchId) => {
        const response = await api.get(`/api/purchases/branch/${branchId}`);
        return response.data;
    },

    updateStatus: async (id, status) => {
        const response = await api.put(`/api/purchases/${id}/status?status=${status}`);
        return response.data;
    },
    
    getProducts: async () => {
        const response = await api.get('/api/products');
        return response.data;
    },

    // FIXED: Changed 'axios' to 'api' to match your config
    addPayment: async (purchaseId, paymentData) => {
        try {
            const response = await api.post(`/api/purchases/${purchaseId}/payments`, paymentData);
            return response.data;
        } catch (error) {
            console.error("Error adding payment:", error);
            throw error;
        }
    },

    uploadInvoice: async (id, file) => {
        const formData = new FormData();
        formData.append("file", file);

        const response = await api.post(`/api/purchases/${id}/invoice`, formData, {
            headers: {
                "Content-Type": undefined 
            }
        });
        return response.data;
    },
};