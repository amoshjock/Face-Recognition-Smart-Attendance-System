import { apiClient } from './client';
export const attendanceApi = {
    getSessions: async () => {
        const res = await apiClient.get('/attendance/sessions/');
        return res.data;
    },
    getRecords: async (params) => {
        const res = await apiClient.get('/attendance/records/', { params });
        return res.data;
    },
    createSession: async (payload) => {
        const res = await apiClient.post('/attendance/sessions/', payload);
        return res.data;
    },
    openSession: async (sessionId) => {
        const res = await apiClient.post(`/attendance/sessions/${sessionId}/open/`);
        return res.data;
    },
    closeSession: async (sessionId) => {
        const res = await apiClient.post(`/attendance/sessions/${sessionId}/close/`);
        return res.data;
    },
    getLiveRoster: async (sessionId) => {
        const res = await apiClient.get(`/attendance/sessions/${sessionId}/live-roster/`);
        return res.data;
    },
    getActiveForStudent: async () => {
        const res = await apiClient.get('/attendance/sessions/active-for-student/');
        return res.data;
    },
    recognizeAttendance: async (sessionId, imageBase64) => {
        const res = await apiClient.post('/attendance/recognize/', {
            session_id: sessionId,
            image_base64: imageBase64,
        });
        return res.data;
    },
    recordException: async (payload) => {
        const res = await apiClient.post('/attendance/exceptions/', payload);
        return res.data;
    },
    submitSession: async (sessionId) => {
        const res = await apiClient.post(`/attendance/submissions/submit-session/${sessionId}/`);
        return res.data;
    },
    getSubmissions: async () => {
        const res = await apiClient.get('/attendance/submissions/');
        return res.data;
    },
    approveSubmission: async (submissionId, comments) => {
        const res = await apiClient.post(`/attendance/submissions/${submissionId}/approve/`, { comments });
        return res.data;
    },
    requestCorrection: async (submissionId, comments) => {
        const res = await apiClient.post(`/attendance/submissions/${submissionId}/request-correction/`, { comments });
        return res.data;
    },
};
