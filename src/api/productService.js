import api from './axiosConfig';

export const productService = {
    getCategories: async (companyId) => {
        const response = await api.get(`/api/products/categories?companyId=${companyId}`);
        return response.data;
    },
    // FIXED: Updated URL to match Java Controller
    uploadImage: async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await api.post('/api/images/upload', formData, { 
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data.url; 
    },

    createProduct: async (productData) => {
        const response = await api.post('/api/products', productData);
        return response.data;
    },

    getBranchInventory: async (branchId) => {
        const response = await api.get(`/api/products/branch/${branchId}`);
        return response.data;
    },

    addStock: async (branchId, productId, quantity) => {
        const params = new URLSearchParams();
        params.append('branchId', branchId);
        params.append('productId', productId);
        params.append('quantity', quantity);
        const response = await api.post(`/api/products/stock/add?${params.toString()}`);
        return response.data;
    },

    deductStock: async (branchId, productId, quantity) => {
        const response = await api.post(`/api/products/stock/deduct?branchId=${branchId}&productId=${productId}&quantity=${quantity}`);
        return response.data;
    },

    updateProduct: async (id, data) => {
        const response = await api.put(`/api/products/${id}`, data);
        return response.data;
    },

    deleteProduct: async (id) => {
        const response = await api.delete(`/api/products/${id}`);
        return response.data;
    },

    updateReorderLevel: async (inventoryId, level) => {
        const response = await api.put(`/api/products/branch-stock/${inventoryId}?reorderLevel=${level}`);
        return response.data;
    }
};