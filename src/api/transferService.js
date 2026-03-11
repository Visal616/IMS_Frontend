import axios from 'axios';

const API_URL = 'http://localhost:8080/api/transfers'; 

const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

export const transferService = {
    // Get all transfers related to a specific branch (both incoming and outgoing)
    getAll: async (branchId) => {
        try {
            const response = await axios.get(`${API_URL}/branch/${branchId}`, { headers: getAuthHeaders() });
            return response.data;
        } catch (error) {
            console.error("Error fetching transfers:", error);
            throw error;
        }
    },

    // Get a specific transfer by ID
    getById: async (id) => {
        try {
            const response = await axios.get(`${API_URL}/${id}`, { headers: getAuthHeaders() });
            return response.data;
        } catch (error) {
            console.error("Error fetching transfer details:", error);
            throw error;
        }
    },

    // Create a new transfer request
    create: async (transferData) => {
        try {
            const response = await axios.post(API_URL, transferData, { headers: getAuthHeaders() });
            return response.data;
        } catch (error) {
            console.error("Error creating transfer:", error);
            throw error;
        }
    },

    // Update transfer status (Approve, Reject, Receive, Cancel)
    updateStatus: async (id, status) => {
        try {
            const response = await axios.put(`${API_URL}/${id}/status`, null, {
                params: { status },
                headers: getAuthHeaders()
            });
            return response.data;
        } catch (error) {
            console.error("Error updating transfer status:", error);
            throw error;
        }
    }
};