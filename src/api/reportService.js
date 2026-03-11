import api from './axiosConfig';

export const reportService = {
    getAll: async (branchId) => {
        const response = await api.get('/api/reports', {
            params: { branchId }
        });
        return response.data;
    },

    generate: async (userId, reportType, filters) => {
        const { format, branchId, categoryId, startDate, endDate } = filters;
        
        const response = await api.post('/api/reports/generate', null, {
            params: { userId, reportType, format, branchId, categoryId, startDate, endDate }
        });
        return response.data;
    },

    download: async (reportId, fileName) => {
        const response = await api.get(`/api/reports/download/${reportId}`, { responseType: 'blob' });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    }
};