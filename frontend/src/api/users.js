import { apiClient } from './client';
export const usersApi = {
    // Students CRUD
    getStudents: async (search) => {
        const res = await apiClient.get('/auth/students/', { params: search ? { search } : {} });
        return res.data;
    },
    createStudent: async (payload) => {
        const res = await apiClient.post('/auth/students/', payload);
        return res.data;
    },
    updateStudent: async (id, payload) => {
        const res = await apiClient.patch(`/auth/students/${id}/`, payload);
        return res.data;
    },
    deleteStudent: async (id) => {
        const res = await apiClient.delete(`/auth/students/${id}/`);
        return res.data;
    },
    toggleStudentActive: async (id) => {
        const res = await apiClient.post(`/auth/students/${id}/toggle-active/`);
        return res.data;
    },
    resetStudentPassword: async (id) => {
        const res = await apiClient.post(`/auth/students/${id}/reset-password/`);
        return res.data;
    },
    // Lecturers CRUD
    getLecturers: async (search) => {
        const res = await apiClient.get('/auth/lecturers/', { params: search ? { search } : {} });
        return res.data;
    },
    createLecturer: async (payload) => {
        const res = await apiClient.post('/auth/lecturers/', payload);
        return res.data;
    },
    updateLecturer: async (id, payload) => {
        const res = await apiClient.patch(`/auth/lecturers/${id}/`, payload);
        return res.data;
    },
    deleteLecturer: async (id) => {
        const res = await apiClient.delete(`/auth/lecturers/${id}/`);
        return res.data;
    },
    toggleLecturerActive: async (id) => {
        const res = await apiClient.post(`/auth/lecturers/${id}/toggle-active/`);
        return res.data;
    },
    resetLecturerPassword: async (id) => {
        const res = await apiClient.post(`/auth/lecturers/${id}/reset-password/`);
        return res.data;
    },
};
