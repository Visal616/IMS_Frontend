import api from './axiosConfig';

export const salesService = {
    // Get all sales for a branch
    getAll: async (branchId) => {
        try {
            const response = await api.get(`/api/sales?branchId=${branchId}`);
            return response.data; 
        } catch (error) {
            console.error("Fetch Sales Error:", error);
            return []; 
        }
    },

    // Create a new Sale (POS)
    create: async (salesData) => {
        const response = await api.post('/api/sales', salesData);
        return response.data;
    },

    getCustomers: async () => {
        try {
            const response = await api.get('/api/customers');
            return response.data;
        } catch (e) { 
            return []; 
        }
    },

    addPayment: async (invoiceId, paymentData) => {
        try {
            const response = await api.post(`/api/sales/payments/${invoiceId}`, paymentData);
            return response.data;
        } catch (error) {
            console.error("Payment Error:", error);
            throw error;
        }
    }
};