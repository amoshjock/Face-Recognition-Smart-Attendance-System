import { apiClient } from './client';
export const biometricsApi = {
    recordConsent: async (agreed_to_terms, understand_data_use) => {
        const res = await apiClient.post('/biometrics/consent/', {
            agreed_to_terms,
            understand_data_use,
        });
        return res.data;
    },
    enrolBiometric: async (imageBase64) => {
        const res = await apiClient.post('/biometrics/enrol/', {
            image_base64: imageBase64,
        });
        return res.data;
    },
    getStatus: async () => {
        const res = await apiClient.get('/biometrics/status/');
        return res.data;
    },
};
