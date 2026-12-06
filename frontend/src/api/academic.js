import { apiClient } from './client';
export const academicApi = {
    // Faculties
    getFaculties: async () => {
        const res = await apiClient.get('/academic/faculties/');
        return res.data;
    },
    createFaculty: async (payload) => {
        const res = await apiClient.post('/academic/faculties/', payload);
        return res.data;
    },
    deleteFaculty: async (id) => {
        const res = await apiClient.delete(`/academic/faculties/${id}/`);
        return res.data;
    },
    // Departments
    getDepartments: async () => {
        const res = await apiClient.get('/academic/departments/');
        return res.data;
    },
    createDepartment: async (payload) => {
        const res = await apiClient.post('/academic/departments/', payload);
        return res.data;
    },
    updateDepartment: async (id, payload) => {
        const res = await apiClient.patch(`/academic/departments/${id}/`, payload);
        return res.data;
    },
    deleteDepartment: async (id) => {
        const res = await apiClient.delete(`/academic/departments/${id}/`);
        return res.data;
    },
    // Programmes
    getProgrammes: async () => {
        const res = await apiClient.get('/academic/programmes/');
        return res.data;
    },
    createProgramme: async (payload) => {
        const res = await apiClient.post('/academic/programmes/', payload);
        return res.data;
    },
    deleteProgramme: async (id) => {
        const res = await apiClient.delete(`/academic/programmes/${id}/`);
        return res.data;
    },
    // Academic Years & Semesters
    getAcademicYears: async () => {
        const res = await apiClient.get('/academic/academic-years/');
        return res.data;
    },
    getSemesters: async () => {
        const res = await apiClient.get('/academic/semesters/');
        return res.data;
    },
    // Course Units
    getCourseUnits: async () => {
        const res = await apiClient.get('/academic/course-units/');
        return res.data;
    },
    createCourseUnit: async (payload) => {
        const res = await apiClient.post('/academic/course-units/', payload);
        return res.data;
    },
    updateCourseUnit: async (id, payload) => {
        const res = await apiClient.patch(`/academic/course-units/${id}/`, payload);
        return res.data;
    },
    deleteCourseUnit: async (id) => {
        const res = await apiClient.delete(`/academic/course-units/${id}/`);
        return res.data;
    },
    // Student Course Enrolments
    getEnrolments: async () => {
        const res = await apiClient.get('/academic/enrolments/');
        return res.data;
    },
    createEnrolment: async (payload) => {
        const res = await apiClient.post('/academic/enrolments/', payload);
        return res.data;
    },
    deleteEnrolment: async (id) => {
        const res = await apiClient.delete(`/academic/enrolments/${id}/`);
        return res.data;
    },
    // Lecturer Course Assignments
    getLecturerAssignments: async () => {
        const res = await apiClient.get('/academic/lecturer-assignments/');
        return res.data;
    },
    createLecturerAssignment: async (payload) => {
        const res = await apiClient.post('/academic/lecturer-assignments/', payload);
        return res.data;
    },
    deleteLecturerAssignment: async (id) => {
        const res = await apiClient.delete(`/academic/lecturer-assignments/${id}/`);
        return res.data;
    },
    getMyCourses: async () => {
        const res = await apiClient.get('/academic/lecturer-assignments/my-courses/');
        return res.data;
    },
    getMyEnrolments: async () => {
        const res = await apiClient.get('/academic/enrolments/my-enrolments/');
        return res.data;
    },
    bulkImportExcel: async (importType, file) => {
        const formData = new FormData();
        formData.append('file', file);
        const res = await apiClient.post(`/academic/bulk-import/${importType}/`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return res.data;
    },
    downloadBulkTemplate: async (importType) => {
        const res = await apiClient.get(`/academic/bulk-template/${importType}/`, {
            responseType: 'blob',
        });
        const blob = new Blob([res.data], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `KU_${importType}_import_template.xlsx`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    },
};
