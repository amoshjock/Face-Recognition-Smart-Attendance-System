import { apiClient } from './client';

const triggerBlobDownload = (blobData, filename, mimeType) => {
    const blob = new Blob([blobData], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};

export const reportsApi = {
    getDashboardStats: async () => {
        const res = await apiClient.get('/reports/dashboard-stats/');
        return res.data;
    },
    downloadSessionPdf: async (sessionId, statusFilter = 'ALL') => {
        const res = await apiClient.get(`/reports/session-pdf/${sessionId}/`, {
            params: { status: statusFilter },
            responseType: 'blob',
        });
        triggerBlobDownload(
            res.data,
            `KU_Session_Attendance_${statusFilter}.pdf`,
            'application/pdf'
        );
    },
    downloadAdminAttendancePdf: async (statusFilter = 'ALL') => {
        const res = await apiClient.get('/reports/attendance-pdf/', {
            params: { status: statusFilter },
            responseType: 'blob',
        });
        triggerBlobDownload(
            res.data,
            `KU_Admin_Attendance_${statusFilter}.pdf`,
            'application/pdf'
        );
    },
    downloadCourseExcel: async (assignmentId) => {
        const res = await apiClient.get(`/reports/course-excel/${assignmentId}/`, {
            responseType: 'blob',
        });
        triggerBlobDownload(
            res.data,
            `KU_Course_Attendance_Register.xlsx`,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
    },
};
