import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Navbar } from '../../components/Navbar';
import { Sidebar } from '../../components/Sidebar';
import { BottomNav } from '../../components/BottomNav';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { reportsApi } from '../../api/reports';
import { attendanceApi } from '../../api/attendance';
import { academicApi } from '../../api/academic';
import { usersApi } from '../../api/users';
import { apiClient } from '../../api/client';
import { Shield, Users, GraduationCap, CalendarCheck, FileCheck, CheckCircle2, AlertTriangle, History, Building, Plus, Edit2, Trash2, Power, KeyRound, Search, BookOpen, ClipboardList, UserPlus, RefreshCw } from 'lucide-react';
export const AdminDashboardPage = () => {
    const { user } = useAuth();
    const { showToast } = useToast();
    const location = useLocation();
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [students, setStudents] = useState([]);
    const [lecturers, setLecturers] = useState([]);
    const [programmes, setProgrammes] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [courseUnits, setCourseUnits] = useState([]);
    const [enrolments, setEnrolments] = useState([]);
    const [lecturerAssignments, setLecturerAssignments] = useState([]);
    const [academicYears, setAcademicYears] = useState([]);
    const [semesters, setSemesters] = useState([]);
    const [attendanceRecords, setAttendanceRecords] = useState([]);
    const [attendanceFilterStatus, setAttendanceFilterStatus] = useState('ALL');
    const [submissions, setSubmissions] = useState([]);
    const [faculties, setFaculties] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [activeSection, setActiveSection] = useState('overview');
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    // Department Modal State
    const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
    const [deptForm, setDeptForm] = useState({ faculty: '', code: '', name: '' });
    // Course Unit Modal State
    const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
    const [courseForm, setCourseForm] = useState({
        department: '',
        code: '',
        title: '',
        credit_units: 3,
        recommended_year: 1,
        recommended_semester: 1,
    });
    // Enrol Student Modal State
    const [isEnrolModalOpen, setIsEnrolModalOpen] = useState(false);
    const [enrolForm, setEnrolForm] = useState({
        student: '',
        course_unit: '',
        academic_year: '',
        semester: '',
    });
    // Assign Lecturer to Course Unit Modal State
    const [isAssignLecModalOpen, setIsAssignLecModalOpen] = useState(false);
    const [assignLecForm, setAssignLecForm] = useState({
        lecturer: '',
        course_unit: '',
        academic_year: '',
        semester: '',
        cohort_group: 'Year 1 - Day',
    });
    // Faculty Modal State
    const [isFacultyModalOpen, setIsFacultyModalOpen] = useState(false);
    const [facultyForm, setFacultyForm] = useState({ code: '', name: '', description: '' });
    // Programme Modal State
    const [isProgModalOpen, setIsProgModalOpen] = useState(false);
    const [progForm, setProgForm] = useState({ faculty: '', department: '', code: '', name: '', total_years: 3 });
    // Selected Faculty filters for Student, Lecturer & Course Modals
    const [studentSelectedFaculty, setStudentSelectedFaculty] = useState('');
    const [lecturerSelectedFaculty, setLecturerSelectedFaculty] = useState('');
    const [courseSelectedFaculty, setCourseSelectedFaculty] = useState('');
    // Student Modal State
    const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
    const [editingStudent, setEditingStudent] = useState(null);
    const [studentForm, setStudentForm] = useState({
        student_number: '',
        registration_number: '',
        first_name: '',
        last_name: '',
        email: '',
        programme: '',
        current_study_year: 1,
        alternative_attendance_track: false,
    });
    // Lecturer Modal State
    const [isLecturerModalOpen, setIsLecturerModalOpen] = useState(false);
    const [editingLecturer, setEditingLecturer] = useState(null);
    const [lecturerForm, setLecturerForm] = useState({
        staff_id: '',
        title: 'Mr.',
        first_name: '',
        last_name: '',
        email: '',
        department: '',
    });
    // Student Profile & Enlarged Image Preview Modal State
    const [viewingStudent, setViewingStudent] = useState(null);
    const [zoomedFaceUrl, setZoomedFaceUrl] = useState(null);
    // Bulk Excel Import Modal State
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [bulkType, setBulkType] = useState('students');
    const [bulkFile, setBulkFile] = useState(null);
    const [bulkResult, setBulkResult] = useState(null);
    const [isUploadingBulk, setIsUploadingBulk] = useState(false);
    // Review Modal State
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [selectedSubmission, setSelectedSubmission] = useState(null);
    const [reviewComments, setReviewComments] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const loadData = async () => {
        try {
            const [statsRes, stuRes, lecRes, progRes, deptRes, courseRes, enrolRes, lecAssignRes, yearRes, semRes, recRes, subRes, facRes, auditRes] = await Promise.all([
                reportsApi.getDashboardStats(),
                usersApi.getStudents(),
                usersApi.getLecturers(),
                academicApi.getProgrammes(),
                academicApi.getDepartments(),
                academicApi.getCourseUnits(),
                academicApi.getEnrolments(),
                academicApi.getLecturerAssignments(),
                academicApi.getAcademicYears(),
                academicApi.getSemesters(),
                attendanceApi.getRecords(),
                attendanceApi.getSubmissions(),
                academicApi.getFaculties(),
                apiClient.get('/audit/logs/'),
            ]);
            if (statsRes.success)
                setStats(statsRes.data);
            setStudents(stuRes.results || (Array.isArray(stuRes) ? stuRes : []));
            setLecturers(lecRes.results || (Array.isArray(lecRes) ? lecRes : []));
            setProgrammes(progRes.results || (Array.isArray(progRes) ? progRes : []));
            setDepartments(deptRes.results || (Array.isArray(deptRes) ? deptRes : []));
            setCourseUnits(courseRes.results || (Array.isArray(courseRes) ? courseRes : []));
            setEnrolments(enrolRes.results || (Array.isArray(enrolRes) ? enrolRes : []));
            setLecturerAssignments(lecAssignRes.results || (Array.isArray(lecAssignRes) ? lecAssignRes : []));
            setAcademicYears(yearRes.results || (Array.isArray(yearRes) ? yearRes : []));
            setSemesters(semRes.results || (Array.isArray(semRes) ? semRes : []));
            setAttendanceRecords(recRes.results || (Array.isArray(recRes) ? recRes : []));
            setSubmissions(subRes.results || (Array.isArray(subRes) ? subRes : []));
            setFaculties(facRes.results || (Array.isArray(facRes) ? facRes : []));
            setAuditLogs(auditRes.data?.results || (Array.isArray(auditRes.data) ? auditRes.data : []));
        }
        catch (err) {
            console.error(err);
            showToast('Error loading administrative records.', 'error');
        }
        finally {
            setIsLoading(false);
        }
    };
    useEffect(() => {
        loadData();
        // Restore any unsaved registration draft after page refresh / hard refresh
        try {
            const rawDraft = localStorage.getItem('ku_admin_form_draft');
            if (rawDraft) {
                const draft = JSON.parse(rawDraft);
                if (draft?.modal === 'student' && draft.form) {
                    setStudentForm(draft.form);
                    setIsStudentModalOpen(true);
                    showToast('Unsaved student registration draft restored.', 'info');
                }
                else if (draft?.modal === 'lecturer' && draft.form) {
                    setLecturerForm(draft.form);
                    setIsLecturerModalOpen(true);
                    showToast('Unsaved lecturer registration draft restored.', 'info');
                }
                else if (draft?.modal === 'faculty' && draft.form) {
                    setFacultyForm(draft.form);
                    setIsFacultyModalOpen(true);
                    showToast('Unsaved faculty draft restored.', 'info');
                }
                else if (draft?.modal === 'department' && draft.form) {
                    setDeptForm(draft.form);
                    setIsDeptModalOpen(true);
                    showToast('Unsaved department draft restored.', 'info');
                }
                else if (draft?.modal === 'programme' && draft.form) {
                    setProgForm(draft.form);
                    setIsProgModalOpen(true);
                    showToast('Unsaved programme draft restored.', 'info');
                }
                else if (draft?.modal === 'course' && draft.form) {
                    setCourseForm(draft.form);
                    setIsCourseModalOpen(true);
                    showToast('Unsaved course unit draft restored.', 'info');
                }
            }
        }
        catch {
            localStorage.removeItem('ku_admin_form_draft');
        }
    }, []);
    // Auto-save active registration form draft continuously so refresh never loses work
    useEffect(() => {
        try {
            if (isStudentModalOpen && !editingStudent) {
                localStorage.setItem('ku_admin_form_draft', JSON.stringify({ modal: 'student', form: studentForm }));
            }
            else if (isLecturerModalOpen && !editingLecturer) {
                localStorage.setItem('ku_admin_form_draft', JSON.stringify({ modal: 'lecturer', form: lecturerForm }));
            }
            else if (isFacultyModalOpen) {
                localStorage.setItem('ku_admin_form_draft', JSON.stringify({ modal: 'faculty', form: facultyForm }));
            }
            else if (isDeptModalOpen) {
                localStorage.setItem('ku_admin_form_draft', JSON.stringify({ modal: 'department', form: deptForm }));
            }
            else if (isProgModalOpen) {
                localStorage.setItem('ku_admin_form_draft', JSON.stringify({ modal: 'programme', form: progForm }));
            }
            else if (isCourseModalOpen) {
                localStorage.setItem('ku_admin_form_draft', JSON.stringify({ modal: 'course', form: courseForm }));
            }
            else {
                localStorage.removeItem('ku_admin_form_draft');
            }
        }
        catch {
            // ignore quota errors
        }
    }, [
        isStudentModalOpen, editingStudent, studentForm,
        isLecturerModalOpen, editingLecturer, lecturerForm,
        isFacultyModalOpen, facultyForm,
        isDeptModalOpen, deptForm,
        isProgModalOpen, progForm,
        isCourseModalOpen, courseForm
    ]);
    // Sync active section strictly with URL path (SideNav navigation)
    useEffect(() => {
        const path = location.pathname;
        if (path.startsWith('/admin/students'))
            setActiveSection('students');
        else if (path.startsWith('/admin/lecturers'))
            setActiveSection('lecturers');
        else if (path.startsWith('/admin/academic'))
            setActiveSection('academic');
        else if (path.startsWith('/admin/attendance'))
            setActiveSection('attendance');
        else if (path.startsWith('/admin/submissions'))
            setActiveSection('submissions');
        else if (path.startsWith('/admin/audit'))
            setActiveSection('audit');
        else
            setActiveSection('overview');
    }, [location.pathname]);
    // --- BULK EXCEL IMPORT HANDLERS ---
    const openBulkImport = (type) => {
        setBulkType(type);
        setBulkFile(null);
        setBulkResult(null);
        setIsBulkModalOpen(true);
    };
    const handleBulkUpload = async (e) => {
        e.preventDefault();
        if (!bulkFile) {
            showToast('Please select an Excel (.xlsx) workbook first.', 'warning');
            return;
        }
        setIsUploadingBulk(true);
        setBulkResult(null);
        try {
            const res = await academicApi.bulkImportExcel(bulkType, bulkFile);
            setBulkResult(res);
            showToast(res.message || 'Excel import completed!', 'success');
            loadData();
        }
        catch (err) {
            const msg = err.response?.data?.error || 'Bulk Excel import failed.';
            showToast(msg, 'error');
        }
        finally {
            setIsUploadingBulk(false);
        }
    };
    // --- FACULTY & PROGRAMME HANDLERS ---
    const openCreateFaculty = () => {
        setFacultyForm({ code: '', name: '', description: '' });
        setIsFacultyModalOpen(true);
    };
    const handleSaveFaculty = async (e) => {
        e.preventDefault();
        if (!facultyForm.code.trim() || !facultyForm.name.trim()) {
            showToast('Faculty Code and Name are required.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            await academicApi.createFaculty({
                code: facultyForm.code.trim().toUpperCase(),
                name: facultyForm.name.trim(),
                description: facultyForm.description.trim(),
            });
            showToast(`Faculty ${facultyForm.code.trim().toUpperCase()} created successfully.`, 'success');
            setIsFacultyModalOpen(false);
            loadData();
        }
        catch (err) {
            showToast(err.response?.data?.code?.[0] || err.response?.data?.error || 'Failed to create faculty.', 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleDeleteFaculty = async (fac) => {
        if (!window.confirm(`Delete faculty ${fac.code} (${fac.name})?`))
            return;
        try {
            await academicApi.deleteFaculty(fac.id);
            showToast(`Faculty ${fac.code} deleted.`, 'success');
            loadData();
        }
        catch {
            showToast('Cannot delete faculty that still has departments.', 'error');
        }
    };
    const openCreateProgramme = () => {
        const defaultFac = faculties[0]?.id || '';
        const matchingDepts = defaultFac ? departments.filter((d) => String(d.faculty) === String(defaultFac)) : departments;
        setProgForm({
            faculty: defaultFac,
            department: matchingDepts[0]?.id || departments[0]?.id || '',
            code: '',
            name: '',
            total_years: 3,
        });
        setIsProgModalOpen(true);
    };
    const handleSaveProgramme = async (e) => {
        e.preventDefault();
        if (!progForm.department || !progForm.code.trim() || !progForm.name.trim()) {
            showToast('Department, Programme Code, and Name are required.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            await academicApi.createProgramme({
                department: progForm.department,
                code: progForm.code.trim().toUpperCase(),
                name: progForm.name.trim(),
                total_years: Number(progForm.total_years || 3),
            });
            showToast(`Programme ${progForm.code.trim().toUpperCase()} created successfully.`, 'success');
            setIsProgModalOpen(false);
            loadData();
        }
        catch (err) {
            showToast(err.response?.data?.code?.[0] || err.response?.data?.error || 'Failed to create programme.', 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleDeleteProgramme = async (prog) => {
        if (!window.confirm(`Delete programme ${prog.code} (${prog.name})?`))
            return;
        try {
            await academicApi.deleteProgramme(prog.id);
            showToast(`Programme ${prog.code} deleted.`, 'success');
            loadData();
        }
        catch {
            showToast('Cannot delete programme that has enrolled students.', 'error');
        }
    };
    // --- DEPARTMENT, COURSE UNIT & ENROLMENT HANDLERS ---
    const openCreateDept = () => {
        setDeptForm({ faculty: faculties[0]?.id || '', code: '', name: '' });
        setIsDeptModalOpen(true);
    };
    const handleSaveDepartment = async (e) => {
        e.preventDefault();
        if (!deptForm.faculty || !deptForm.code || !deptForm.name) {
            showToast('Faculty, Department Code, and Name are required.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            await academicApi.createDepartment({
                faculty: deptForm.faculty,
                code: deptForm.code.trim().toUpperCase(),
                name: deptForm.name.trim(),
            });
            showToast(`Department ${deptForm.code.toUpperCase()} created successfully.`, 'success');
            setIsDeptModalOpen(false);
            loadData();
        }
        catch (err) {
            showToast(err.response?.data?.code?.[0] || err.response?.data?.error || 'Failed to create department.', 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleDeleteDepartment = async (dept) => {
        if (!window.confirm(`Delete department ${dept.code} (${dept.name})?`))
            return;
        try {
            await academicApi.deleteDepartment(dept.id);
            showToast(`Department ${dept.code} deleted.`, 'success');
            loadData();
        }
        catch {
            showToast('Cannot delete department that has active programmes or lecturers.', 'error');
        }
    };
    const openCreateCourse = () => {
        setCourseForm({
            department: departments[0]?.id || '',
            code: '',
            title: '',
            credit_units: 3,
            recommended_year: 1,
            recommended_semester: 1,
        });
        setIsCourseModalOpen(true);
    };
    const handleSaveCourse = async (e) => {
        e.preventDefault();
        if (!courseForm.department || !courseForm.code || !courseForm.title) {
            showToast('Department, Course Code, and Title are required.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            await academicApi.createCourseUnit({
                ...courseForm,
                code: courseForm.code.trim().toUpperCase(),
                title: courseForm.title.trim(),
            });
            showToast(`Course Unit ${courseForm.code.toUpperCase()} created successfully.`, 'success');
            setIsCourseModalOpen(false);
            loadData();
        }
        catch (err) {
            showToast(err.response?.data?.code?.[0] || err.response?.data?.error || 'Failed to create course unit.', 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleDeleteCourse = async (course) => {
        if (!window.confirm(`Delete course unit ${course.code} (${course.title})?`))
            return;
        try {
            await academicApi.deleteCourseUnit(course.id);
            showToast(`Course unit ${course.code} deleted.`, 'success');
            loadData();
        }
        catch {
            showToast('Cannot delete course unit with active enrolments.', 'error');
        }
    };
    const openEnrolStudent = () => {
        const activeYear = academicYears.find((y) => y.is_current) || academicYears[0];
        const activeSem = semesters.find((s) => s.is_active) || semesters[0];
        setEnrolForm({
            student: students[0]?.id || '',
            course_unit: courseUnits[0]?.id || '',
            academic_year: activeYear?.id || '',
            semester: activeSem?.id || '',
        });
        setIsEnrolModalOpen(true);
    };
    const handleSaveEnrolment = async (e) => {
        e.preventDefault();
        if (!enrolForm.student || !enrolForm.course_unit || !enrolForm.academic_year || !enrolForm.semester) {
            showToast('Student, Course Unit, Academic Year, and Semester are required.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            await academicApi.createEnrolment({ ...enrolForm, status: 'ACTIVE' });
            showToast('Student signed into course unit successfully!', 'success');
            setIsEnrolModalOpen(false);
            loadData();
        }
        catch (err) {
            showToast(err.response?.data?.non_field_errors?.[0] || 'Student is already enrolled in this course unit.', 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleDeleteEnrolment = async (enr) => {
        if (!window.confirm(`Remove ${enr.student_number} from ${enr.course_code}?`))
            return;
        try {
            await academicApi.deleteEnrolment(enr.id);
            showToast('Student enrolment removed.', 'info');
            loadData();
        }
        catch {
            showToast('Failed to remove enrolment.', 'error');
        }
    };
    const openAssignLecturer = () => {
        const activeYear = academicYears.find((y) => y.is_current) || academicYears[0];
        const activeSem = semesters.find((s) => s.is_active) || semesters[0];
        setAssignLecForm({
            lecturer: lecturers[0]?.id || '',
            course_unit: courseUnits[0]?.id || '',
            academic_year: activeYear?.id || '',
            semester: activeSem?.id || '',
            cohort_group: 'Year 1 - Day',
        });
        setIsAssignLecModalOpen(true);
    };
    const handleSaveLecturerAssignment = async (e) => {
        e.preventDefault();
        if (!assignLecForm.lecturer || !assignLecForm.course_unit || !assignLecForm.academic_year || !assignLecForm.semester || !assignLecForm.cohort_group.trim()) {
            showToast('Lecturer, Course Unit, Class/Cohort, Academic Year, and Semester are required.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            await academicApi.createLecturerAssignment({
                ...assignLecForm,
                cohort_group: assignLecForm.cohort_group.trim(),
            });
            showToast('Lecturer assigned to course unit & class successfully!', 'success');
            setIsAssignLecModalOpen(false);
            loadData();
        }
        catch (err) {
            showToast(err.response?.data?.non_field_errors?.[0] || 'This lecturer is already assigned to this exact course & class cohort.', 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleDeleteLecturerAssignment = async (asg) => {
        if (!window.confirm(`Remove ${asg.lecturer_name} from ${asg.course_code} (${asg.cohort_group})?`))
            return;
        try {
            await academicApi.deleteLecturerAssignment(asg.id);
            showToast('Lecturer course assignment removed.', 'info');
            loadData();
        }
        catch {
            showToast('Failed to remove lecturer assignment.', 'error');
        }
    };
    // --- STUDENT HANDLERS ---
    const openCreateStudent = () => {
        setEditingStudent(null);
        setStudentForm({
            student_number: '',
            registration_number: '',
            first_name: '',
            last_name: '',
            email: '',
            programme: programmes[0]?.id || '',
            current_study_year: 1,
            alternative_attendance_track: false,
        });
        setIsStudentModalOpen(true);
    };
    const openEditStudent = (stu) => {
        setEditingStudent(stu);
        setStudentForm({
            student_number: stu.student_number || '',
            registration_number: stu.registration_number || '',
            first_name: stu.first_name || '',
            last_name: stu.last_name || '',
            email: stu.email || '',
            programme: stu.programme || programmes[0]?.id || '',
            current_study_year: stu.current_study_year || 1,
            alternative_attendance_track: !!stu.alternative_attendance_track,
        });
        setIsStudentModalOpen(true);
    };
    const handleSaveStudent = async (e) => {
        e.preventDefault();
        if (!studentForm.student_number || !studentForm.first_name || !studentForm.last_name) {
            showToast('Student Number, First Name, and Last Name are required.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            if (editingStudent) {
                await usersApi.updateStudent(editingStudent.id, studentForm);
                showToast(`Student ${studentForm.student_number} updated successfully.`, 'success');
            }
            else {
                await usersApi.createStudent(studentForm);
                showToast(`Student ${studentForm.student_number} registered! Default password: student12345`, 'success');
            }
            setIsStudentModalOpen(false);
            loadData();
        }
        catch (err) {
            const msg = err.response?.data?.error || 'Failed to save student record.';
            showToast(msg, 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleToggleStudent = async (stu) => {
        try {
            const res = await usersApi.toggleStudentActive(stu.id);
            showToast(res.message, 'info');
            loadData();
        }
        catch {
            showToast('Failed to update student account status.', 'error');
        }
    };
    const handleResetStudentPassword = async (stu) => {
        if (!window.confirm(`Reset password for ${stu.student_number} back to default 'student12345'?`))
            return;
        try {
            const res = await usersApi.resetStudentPassword(stu.id);
            showToast(res.message, 'success');
        }
        catch {
            showToast('Failed to reset student password.', 'error');
        }
    };
    const handleDeleteStudent = async (stu) => {
        if (!window.confirm(`Permanently delete student ${stu.student_number} (${stu.full_name})? This cannot be undone.`))
            return;
        try {
            await usersApi.deleteStudent(stu.id);
            showToast(`Student ${stu.student_number} deleted.`, 'success');
            loadData();
        }
        catch {
            showToast('Failed to delete student.', 'error');
        }
    };
    // --- LECTURER HANDLERS ---
    const openCreateLecturer = () => {
        setEditingLecturer(null);
        setLecturerForm({
            staff_id: '',
            title: 'Mr.',
            first_name: '',
            last_name: '',
            email: '',
            department: departments[0]?.id || '',
        });
        setIsLecturerModalOpen(true);
    };
    const openEditLecturer = (lec) => {
        setEditingLecturer(lec);
        setLecturerForm({
            staff_id: lec.staff_id || '',
            title: lec.title || 'Mr.',
            first_name: lec.first_name || '',
            last_name: lec.last_name || '',
            email: lec.email || '',
            department: lec.department || departments[0]?.id || '',
        });
        setIsLecturerModalOpen(true);
    };
    const handleSaveLecturer = async (e) => {
        e.preventDefault();
        if (!lecturerForm.staff_id || !lecturerForm.first_name || !lecturerForm.last_name) {
            showToast('Staff ID, First Name, and Last Name are required.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            if (editingLecturer) {
                await usersApi.updateLecturer(editingLecturer.id, lecturerForm);
                showToast(`Lecturer ${lecturerForm.staff_id} updated successfully.`, 'success');
            }
            else {
                await usersApi.createLecturer(lecturerForm);
                showToast(`Lecturer ${lecturerForm.staff_id} registered! Default password: Staff2026`, 'success');
            }
            setIsLecturerModalOpen(false);
            loadData();
        }
        catch (err) {
            const msg = err.response?.data?.error || 'Failed to save lecturer record.';
            showToast(msg, 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleToggleLecturer = async (lec) => {
        try {
            const res = await usersApi.toggleLecturerActive(lec.id);
            showToast(res.message, 'info');
            loadData();
        }
        catch {
            showToast('Failed to update lecturer account status.', 'error');
        }
    };
    const handleResetLecturerPassword = async (lec) => {
        if (!window.confirm(`Reset password for ${lec.staff_id} back to default 'Staff2026'?`))
            return;
        try {
            const res = await usersApi.resetLecturerPassword(lec.id);
            showToast(res.message, 'success');
        }
        catch {
            showToast('Failed to reset lecturer password.', 'error');
        }
    };
    const handleDeleteLecturer = async (lec) => {
        if (!window.confirm(`Permanently delete lecturer ${lec.staff_id} (${lec.full_name})? This cannot be undone.`))
            return;
        try {
            await usersApi.deleteLecturer(lec.id);
            showToast(`Lecturer ${lec.staff_id} deleted.`, 'success');
            loadData();
        }
        catch {
            showToast('Failed to delete lecturer.', 'error');
        }
    };
    // --- SUBMISSION REVIEW HANDLERS ---
    const handleApprove = async () => {
        if (!selectedSubmission)
            return;
        setIsSubmitting(true);
        try {
            await attendanceApi.approveSubmission(selectedSubmission.id, reviewComments || 'Approved by System Administrator');
            showToast('Attendance submission APPROVED and records locked.', 'success');
            setIsReviewModalOpen(false);
            setReviewComments('');
            loadData();
        }
        catch {
            showToast('Failed to approve submission.', 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleRequestCorrection = async () => {
        if (!selectedSubmission)
            return;
        if (!reviewComments) {
            showToast('Administrative correction comments are mandatory.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            await attendanceApi.requestCorrection(selectedSubmission.id, reviewComments);
            showToast('Correction requested. Session reopened for lecturer review.', 'success');
            setIsReviewModalOpen(false);
            setReviewComments('');
            loadData();
        }
        catch {
            showToast('Failed to request correction.', 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const filteredStudents = students.filter((s) => `${s.student_number} ${s.full_name} ${s.programme_name}`.toLowerCase().includes(searchQuery.toLowerCase()));
    const filteredLecturers = lecturers.filter((l) => `${l.staff_id} ${l.full_name} ${l.department_name}`.toLowerCase().includes(searchQuery.toLowerCase()));
    return (<div className="app-container">
      <Navbar />
      <div className="main-layout">
        <Sidebar />
        <main className="content-area page-fade-in">
          {/* Header Banner */}
          <div className="hero-banner">
            <div>
              <div className="hero-eyebrow header-green">
                <Shield size={17}/>
                <span>Kampala University Biometric Student Management System</span>
              </div>
              <h1 className="hero-title">
                {activeSection === 'students' && 'Student Accounts Management'}
                {activeSection === 'lecturers' && 'Lecturer Accounts Management'}
                {activeSection === 'academic' && 'Departments, Course Units & Student Enrolments'}
                {activeSection === 'attendance' && 'Live Attendance Records Monitor'}
                {activeSection === 'submissions' && 'Attendance Submissions Review'}
                {activeSection === 'audit' && 'Immutable Security Audit Log'}
                {activeSection === 'overview' && 'Institution-Wide Attendance Oversight'}
              </h1>
              <p className="hero-subtitle">
                Academic Year 2026/2027 &bull; Semester 1 &bull; Admin: {user?.username}
              </p>
            </div>
          </div>

          {/* Prompt Admin to personalize default username if still on ADMIN01 */}
          {activeSection === 'overview' && user?.username === 'ADMIN01' && (<div className="card" style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                backgroundColor: 'var(--color-info-bg)',
                color: 'var(--color-info-text)',
                padding: '14px 18px'
            }}>
              <div style={{ fontSize: 13.5 }}>
                <strong>Personalize Your Admin Username:</strong> You can change your default username (<strong>ADMIN01</strong>) to a preferred login username in Profile &amp; Settings.
              </div>
              <button className="btn btn-green btn-sm" onClick={() => navigate('/settings')}>
                Change Username
              </button>
            </div>)}

          {/* Stats Grid (Shown on Overview) */}
          {activeSection === 'overview' && (<div className="stats-grid">
              <StatCard label="Total Registered Students" value={stats?.total_students ?? students.length} icon={GraduationCap} subtext={`${stats?.biometric_enrolled_count ?? 0} Biometrically Enrolled`}/>
              <StatCard label="Academic Staff" value={stats?.total_lecturers ?? lecturers.length} icon={Users} subtext="Active Lecturers"/>
              <StatCard label="Pending Submissions" value={stats?.pending_submissions ?? 0} icon={FileCheck} subtext="Awaiting Admin Approval"/>
              <StatCard label="Institution Attendance Rate" value={`${stats?.attendance_rate ?? 0}%`} icon={CalendarCheck} subtext="Across all faculties"/>
            </div>)}

          {/* Desktop-Only Quick Section Tabs (Removed on Smartphones; smartphones use SideNav Menu) */}
          <div className="admin-tabs-desktop">
            <button className={`btn ${activeSection === 'students' ? 'btn-green' : 'btn-outline'}`} onClick={() => navigate('/admin/students')}>
              <GraduationCap size={16}/>
              <span>Students ({students.length})</span>
            </button>
            <button className={`btn ${activeSection === 'lecturers' ? 'btn-green' : 'btn-outline'}`} onClick={() => navigate('/admin/lecturers')}>
              <Users size={16}/>
              <span>Lecturers ({lecturers.length})</span>
            </button>
            <button className={`btn ${activeSection === 'submissions' ? 'btn-green' : 'btn-outline'}`} onClick={() => navigate('/admin/submissions')}>
              <FileCheck size={16}/>
              <span>Submissions ({submissions.length})</span>
            </button>
            <button className={`btn ${activeSection === 'academic' ? 'btn-green' : 'btn-outline'}`} onClick={() => navigate('/admin/academic')}>
              <Building size={16}/>
              <span>Depts & Courses ({courseUnits.length})</span>
            </button>
            <button className={`btn ${activeSection === 'attendance' ? 'btn-green' : 'btn-outline'}`} onClick={() => navigate('/admin/attendance')}>
              <ClipboardList size={16}/>
              <span>Attendance ({attendanceRecords.length})</span>
            </button>
            <button className={`btn ${activeSection === 'audit' ? 'btn-green' : 'btn-outline'}`} onClick={() => navigate('/admin/audit')}>
              <History size={16}/>
              <span>Audit Log</span>
            </button>
          </div>

          {/* SECTION: MANAGE STUDENTS */}
          {(activeSection === 'students' || activeSection === 'overview') && (<div className="card">
              <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                <h2 className="card-title">
                  <GraduationCap size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                  <span>Registered Students ({students.length})</span>
                </h2>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ position: 'relative' }}>
                    <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}/>
                    <input type="text" className="form-input" placeholder="Search Student No. or Name..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ padding: '7px 10px 7px 30px', fontSize: 12.5, width: 200 }}/>
                  </div>
                  <button className="btn btn-outline btn-sm" onClick={() => openBulkImport('students')}>
                    <span>Import Excel</span>
                  </button>
                  <button className="btn btn-green btn-sm" onClick={openCreateStudent}>
                    <Plus size={15}/>
                    <span>Add Student</span>
                  </button>
                </div>
              </div>

              <div className="table-responsive">
                <table className="ku-table">
                  <thead>
                    <tr>
                      <th>Face</th>
                      <th>Student No.</th>
                      <th>Full Name</th>
                      <th>Programme & Year</th>
                      <th>Biometric</th>
                      <th>Account Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((stu) => (<tr key={stu.id}>
                        <td>
                          <button type="button" onClick={() => setViewingStudent(stu)} title="Click to view student profile & photo" style={{ padding: 0, background: 'none', border: 'none', cursor: 'pointer' }}>
                            {stu.enrolled_face_image ? (<img src={stu.enrolled_face_image} alt={stu.full_name} style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--ku-green-primary)' }}/>) : (<div style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: 'var(--bg-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>{(stu.first_name || stu.student_number || '?').charAt(0)}</div>)}
                          </button>
                        </td>
                        <td><strong>{stu.student_number}</strong></td>
                        <td>
                          {stu.full_name}
                          {stu.email && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{stu.email}</div>}
                        </td>
                        <td>
                          {stu.programme_name || 'N/A'}
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Year {stu.current_study_year}</div>
                        </td>
                        <td>
                          <span className={`badge ${stu.is_biometric_enrolled ? 'badge-success' : 'badge-warning'}`}>
                            {stu.is_biometric_enrolled ? 'Enrolled' : 'Pending'}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${stu.is_active ? 'badge-success' : 'badge-danger'}`}>
                            {stu.is_active ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                            <button className="btn btn-outline btn-sm" onClick={() => openEditStudent(stu)} title="Edit Student">
                              <Edit2 size={13}/>
                            </button>
                            <button className="btn btn-outline btn-sm" onClick={() => handleToggleStudent(stu)} title={stu.is_active ? 'Deactivate Account' : 'Activate Account'} style={{ color: stu.is_active ? 'var(--color-warning)' : 'var(--ku-green-primary)' }}>
                              <Power size={13}/>
                            </button>
                            <button className="btn btn-outline btn-sm" onClick={() => handleResetStudentPassword(stu)} title="Reset Password to student12345">
                              <KeyRound size={13}/>
                            </button>
                            <button className="btn btn-outline btn-sm" onClick={() => handleDeleteStudent(stu)} title="Delete Student" style={{ color: 'var(--color-danger)' }}>
                              <Trash2 size={13}/>
                            </button>
                          </div>
                        </td>
                      </tr>))}
                    {filteredStudents.length === 0 && (<tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          No students registered yet. Click <strong>"Add Student"</strong> to register a student (Default password: <code>student12345</code>).
                        </td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
            </div>)}

          {/* SECTION: MANAGE LECTURERS */}
          {(activeSection === 'lecturers' || activeSection === 'overview') && (<div className="card">
              <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                <h2 className="card-title">
                  <Users size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                  <span>Academic Lecturers ({lecturers.length})</span>
                </h2>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => openBulkImport('lecturers')}>
                    <span>Import Excel</span>
                  </button>
                  <button className="btn btn-green btn-sm" onClick={openCreateLecturer}>
                    <Plus size={15}/>
                    <span>Add Lecturer</span>
                  </button>
                </div>
              </div>

              <div className="table-responsive">
                <table className="ku-table">
                  <thead>
                    <tr>
                      <th>Staff ID</th>
                      <th>Full Name</th>
                      <th>Department</th>
                      <th>Account Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLecturers.map((lec) => (<tr key={lec.id}>
                        <td><strong>{lec.staff_id}</strong></td>
                        <td>
                          {lec.full_name}
                          {lec.email && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{lec.email}</div>}
                        </td>
                        <td>{lec.department_name || 'N/A'}</td>
                        <td>
                          <span className={`badge ${lec.is_active ? 'badge-success' : 'badge-danger'}`}>
                            {lec.is_active ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                            <button className="btn btn-outline btn-sm" onClick={() => openEditLecturer(lec)} title="Edit Lecturer">
                              <Edit2 size={13}/>
                            </button>
                            <button className="btn btn-outline btn-sm" onClick={() => handleToggleLecturer(lec)} title={lec.is_active ? 'Deactivate Account' : 'Activate Account'} style={{ color: lec.is_active ? 'var(--color-warning)' : 'var(--ku-green-primary)' }}>
                              <Power size={13}/>
                            </button>
                            <button className="btn btn-outline btn-sm" onClick={() => handleResetLecturerPassword(lec)} title="Reset Password to Staff2026">
                              <KeyRound size={13}/>
                            </button>
                            <button className="btn btn-outline btn-sm" onClick={() => handleDeleteLecturer(lec)} title="Delete Lecturer" style={{ color: 'var(--color-danger)' }}>
                              <Trash2 size={13}/>
                            </button>
                          </div>
                        </td>
                      </tr>))}
                    {filteredLecturers.length === 0 && (<tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          No lecturers registered yet. Click <strong>"Add Lecturer"</strong> to register a lecturer (Default password: <code>Staff2026</code>).
                        </td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
            </div>)}

          {/* SECTION: SUBMISSIONS */}
          {activeSection === 'submissions' && (<div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <FileCheck size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                  <span>Lecturer Attendance Submissions for Verification</span>
                </h2>
              </div>

              <div className="table-responsive">
                <table className="ku-table">
                  <thead>
                    <tr>
                      <th>Course Unit</th>
                      <th>Lecturer</th>
                      <th>Session Date</th>
                      <th>Enrolled / Present / Absent</th>
                      <th>Exceptions</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((sub) => (<tr key={sub.id}>
                        <td>
                          <strong>{sub.course_code}</strong>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sub.course_title}</div>
                        </td>
                        <td>{sub.lecturer_name}</td>
                        <td>{sub.session_date}</td>
                        <td>
                          <span style={{ color: 'var(--color-success-text)', fontWeight: 600 }}>{sub.total_present}P</span> /{' '}
                          <span style={{ color: 'var(--color-danger-text)', fontWeight: 600 }}>{sub.total_absent}A</span>{' '}
                          (of {sub.total_enrolled})
                        </td>
                        <td>
                          {sub.total_exceptions > 0 ? (<span className="badge badge-warning">{sub.total_exceptions} Overrides</span>) : (<span style={{ color: 'var(--text-muted)', fontSize: 12 }}>0</span>)}
                        </td>
                        <td><StatusBadge status={sub.current_status}/></td>
                        <td>
                          <button className="btn btn-outline btn-sm" onClick={() => {
                    setSelectedSubmission(sub);
                    setIsReviewModalOpen(true);
                }}>
                            <span>Review</span>
                          </button>
                        </td>
                      </tr>))}
                    {submissions.length === 0 && (<tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          No attendance rosters currently submitted for review.
                        </td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
            </div>)}

          {/* SECTION: ACADEMIC STRUCTURE (FACULTIES, DEPARTMENTS, PROGRAMMES, COURSE UNITS & ENROLMENTS) */}
          {activeSection === 'academic' && (<>
              {/* Faculties Management */}
              <div className="card">
                <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <h2 className="card-title">
                    <Building size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>Faculties ({faculties.length})</span>
                  </h2>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => openBulkImport('faculties')}>
                      <span>Import Excel</span>
                    </button>
                    <button className="btn btn-green btn-sm" onClick={openCreateFaculty}>
                      <Plus size={15}/>
                      <span>Create Faculty</span>
                    </button>
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="ku-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Faculty Name</th>
                        <th>Description</th>
                        <th>Departments</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {faculties.map((fac) => (<tr key={fac.id}>
                          <td><strong>{fac.code}</strong></td>
                          <td>{fac.name}</td>
                          <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{fac.description || '-'}</td>
                          <td>{fac.departments_count ?? 0}</td>
                          <td>
                            <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => handleDeleteFaculty(fac)} title="Delete Faculty">
                              <Trash2 size={14}/>
                            </button>
                          </td>
                        </tr>))}
                      {faculties.length === 0 && (<tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                            No faculties created yet. Click <strong>Create Faculty</strong> first.
                          </td>
                        </tr>)}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Departments Management */}
              <div className="card">
                <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <h2 className="card-title">
                    <Building size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>Departments ({departments.length})</span>
                  </h2>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => openBulkImport('departments')}>
                      <span>Import Excel</span>
                    </button>
                    <button className="btn btn-green btn-sm" onClick={openCreateDept}>
                      <Plus size={15}/>
                      <span>Create Department</span>
                    </button>
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="ku-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Department Name</th>
                        <th>Faculty</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {departments.map((dept) => (<tr key={dept.id}>
                          <td><strong>{dept.code}</strong></td>
                          <td>{dept.name}</td>
                          <td>{dept.faculty_name}</td>
                          <td>
                            <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => handleDeleteDepartment(dept)} title="Delete Department">
                              <Trash2 size={14}/>
                            </button>
                          </td>
                        </tr>))}
                      {departments.length === 0 && (<tr>
                          <td colSpan={4} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                            No departments created yet. Click <strong>Create Department</strong> to add one.
                          </td>
                        </tr>)}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Programmes Management */}
              <div className="card">
                <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <h2 className="card-title">
                    <GraduationCap size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>Academic Programmes ({programmes.length})</span>
                  </h2>
                  <button className="btn btn-green btn-sm" onClick={openCreateProgramme}>
                    <Plus size={15}/>
                    <span>Create Programme</span>
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="ku-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Programme Name</th>
                        <th>Department</th>
                        <th>Faculty</th>
                        <th>Duration</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {programmes.map((prog) => (<tr key={prog.id}>
                          <td><strong>{prog.code}</strong></td>
                          <td>{prog.name}</td>
                          <td>{prog.department_name}</td>
                          <td>{prog.faculty_name}</td>
                          <td>{prog.total_years} Years</td>
                          <td>
                            <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => handleDeleteProgramme(prog)} title="Delete Programme">
                              <Trash2 size={14}/>
                            </button>
                          </td>
                        </tr>))}
                      {programmes.length === 0 && (<tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                            No programmes created yet. Click <strong>Create Programme</strong> so students can be registered.
                          </td>
                        </tr>)}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Course Units Management */}
              <div className="card">
                <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <h2 className="card-title">
                    <BookOpen size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>Course Units ({courseUnits.length})</span>
                  </h2>
                  <button className="btn btn-green btn-sm" onClick={openCreateCourse}>
                    <Plus size={15}/>
                    <span>Create Course Unit</span>
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="ku-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Course Title</th>
                        <th>Department</th>
                        <th>CU / Year / Sem</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courseUnits.map((c) => (<tr key={c.id}>
                          <td><strong>{c.code}</strong></td>
                          <td>{c.title}</td>
                          <td>{c.department_name}</td>
                          <td>{c.credit_units} CU &bull; Yr {c.recommended_year} Sem {c.recommended_semester}</td>
                          <td>
                            <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => handleDeleteCourse(c)} title="Delete Course Unit">
                              <Trash2 size={14}/>
                            </button>
                          </td>
                        </tr>))}
                      {courseUnits.length === 0 && (<tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                            No course units created yet. Click <strong>Create Course Unit</strong> to add one.
                          </td>
                        </tr>)}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Student Course Unit Sign-ups (Enrolments) */}
              <div className="card">
                <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <h2 className="card-title">
                    <UserPlus size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>Students Signed into Course Units ({enrolments.length})</span>
                  </h2>
                  <button className="btn btn-green btn-sm" onClick={openEnrolStudent}>
                    <UserPlus size={15}/>
                    <span>Enrol Student</span>
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="ku-table">
                    <thead>
                      <tr>
                        <th>Student No.</th>
                        <th>Student Name</th>
                        <th>Course Unit</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrolments.map((enr) => (<tr key={enr.id}>
                          <td><strong>{enr.student_number}</strong></td>
                          <td>{enr.student_name}</td>
                          <td><strong>{enr.course_code}</strong> - {enr.course_title}</td>
                          <td><StatusBadge status={enr.status}/></td>
                          <td>
                            <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => handleDeleteEnrolment(enr)} title="Remove Enrolment">
                              <Trash2 size={14}/>
                            </button>
                          </td>
                        </tr>))}
                      {enrolments.length === 0 && (<tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                            No students enrolled in course units yet. Click <strong>Enrol Student</strong> to assign a student.
                          </td>
                        </tr>)}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Lecturer Course Unit & Multi-Class Assignments */}
              <div className="card">
                <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <h2 className="card-title">
                    <Users size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>Lecturers Assigned to Course Units ({lecturerAssignments.length})</span>
                  </h2>
                  <button className="btn btn-green btn-sm" onClick={openAssignLecturer}>
                    <Plus size={15}/>
                    <span>Assign Lecturer</span>
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="ku-table">
                    <thead>
                      <tr>
                        <th>Lecturer</th>
                        <th>Course Unit</th>
                        <th>Class / Cohort</th>
                        <th>Academic Period</th>
                        <th>Students</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lecturerAssignments.map((asg) => (<tr key={asg.id}>
                          <td>
                            <strong>{asg.lecturer_name}</strong>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{asg.lecturer_staff_id}</div>
                          </td>
                          <td>
                            <strong>{asg.course_code}</strong> - {asg.course_title}
                          </td>
                          <td><span className="badge badge-info">{asg.cohort_group}</span></td>
                          <td>{asg.academic_year_code} &bull; Sem {asg.semester_number}</td>
                          <td>{asg.enrolled_students_count ?? 0}</td>
                          <td>
                            <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => handleDeleteLecturerAssignment(asg)} title="Remove Assignment">
                              <Trash2 size={14}/>
                            </button>
                          </td>
                        </tr>))}
                      {lecturerAssignments.length === 0 && (<tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                            No lecturer assignments yet. One lecturer can be assigned to unlimited course units across different classes and years.
                          </td>
                        </tr>)}
                    </tbody>
                  </table>
                </div>
              </div>
            </>)}

          {/* SECTION: MONITOR ATTENDANCE RECORDS */}
          {activeSection === 'attendance' && (<div className="card">
              <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                <h2 className="card-title">
                  <ClipboardList size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                  <span>Attendance Records Monitor ({attendanceRecords.length})</span>
                </h2>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select className="form-select" style={{ width: 'auto', minWidth: 130, padding: '7px 10px', fontSize: 12.5 }} value={attendanceFilterStatus} onChange={(e) => setAttendanceFilterStatus(e.target.value)}>
                    <option value="ALL">All Statuses</option>
                    <option value="PRESENT">Present</option>
                    <option value="LATE">Late</option>
                    <option value="ABSENT">Absent</option>
                    <option value="EXCUSED">Excused</option>
                  </select>
                  <button className="btn btn-outline btn-sm" onClick={loadData}>
                    <RefreshCw size={14}/>
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {/* Separate Condition PDF Exports for Admin */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                <button className="btn btn-green btn-sm" onClick={() => reportsApi.downloadAdminAttendancePdf('PRESENT')}>
                  <span>Download Present PDF (with Faces)</span>
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => reportsApi.downloadAdminAttendancePdf('ABSENT')}>
                  <span>Download Absent PDF</span>
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => reportsApi.downloadAdminAttendancePdf('LATE')}>
                  <span>Download Late PDF</span>
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => reportsApi.downloadAdminAttendancePdf('EXCUSED')}>
                  <span>Download Excused PDF</span>
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => reportsApi.downloadAdminAttendancePdf('ALL')}>
                  <span>Download All PDF</span>
                </button>
              </div>

              <div className="table-responsive">
                <table className="ku-table">
                  <thead>
                    <tr>
                      <th>Face</th>
                      <th>Student</th>
                      <th>Course Unit</th>
                      <th>Lecturer</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Match %</th>
                      <th>Verified At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceRecords
                .filter((r) => attendanceFilterStatus === 'ALL' || r.status === attendanceFilterStatus)
                .map((rec) => (<tr key={rec.id}>
                          <td>
                            <button type="button" onClick={() => {
                    const matched = students.find((s) => s.student_number === rec.student_number);
                    setViewingStudent(matched || {
                        student_number: rec.student_number,
                        full_name: rec.student_name,
                        enrolled_face_image: rec.enrolled_face_image,
                        is_biometric_enrolled: Boolean(rec.enrolled_face_image),
                        is_active: true,
                    });
                }} title="Click to view student profile & photo" style={{ padding: 0, background: 'none', border: 'none', cursor: 'pointer' }}>
                              {rec.enrolled_face_image ? (<img src={rec.enrolled_face_image} alt={rec.student_name} style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--ku-green-primary)' }}/>) : (<span style={{ fontSize: 11, color: 'var(--text-muted)' }}>—</span>)}
                            </button>
                          </td>
                          <td>
                            <strong>{rec.student_number}</strong>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{rec.student_name}</div>
                          </td>
                          <td>
                            <strong>{rec.course_code}</strong>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{rec.course_title}</div>
                          </td>
                          <td>{rec.lecturer_name}</td>
                          <td>{rec.session_date}</td>
                          <td><StatusBadge status={rec.status}/></td>
                          <td>
                            {rec.match_percentage ? (<strong style={{ color: 'var(--ku-green-primary)' }}>{rec.match_percentage}%</strong>) : '-'}
                          </td>
                          <td style={{ fontSize: 12 }}>
                            {rec.verified_at ? new Date(rec.verified_at).toLocaleString() : '-'}
                          </td>
                        </tr>))}
                    {attendanceRecords.length === 0 && (<tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          No attendance records captured yet. Records appear live as students scan in lectures.
                        </td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
            </div>)}

          {/* SECTION: SECURITY AUDIT TRAIL */}
          {activeSection === 'audit' && (<div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <History size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                  <span>Immutable Security Audit Log</span>
                </h2>
              </div>

              <div className="table-responsive">
                <table className="ku-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Target Entity</th>
                      <th>IP Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (<tr key={log.id}>
                        <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td>
                          <strong>{log.actor_username || 'SYSTEM'}</strong>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{log.actor_role}</div>
                        </td>
                        <td><span className="badge badge-info">{log.action_type}</span></td>
                        <td>{log.target_entity}</td>
                        <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{log.ip_address || '127.0.0.1'}</td>
                      </tr>))}
                    {auditLogs.length === 0 && (<tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: 20 }}>No audit events logged yet.</td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
            </div>)}
        </main>
      </div>

      <BottomNav />

      {/* CREATE / EDIT STUDENT MODAL */}
      <Modal isOpen={isStudentModalOpen} onClose={() => setIsStudentModalOpen(false)} title={editingStudent ? `Edit Student: ${editingStudent.student_number}` : 'Register New Student'}>
        <form onSubmit={handleSaveStudent}>
          {!editingStudent && (<div style={{
                backgroundColor: 'var(--color-info-bg)',
                color: 'var(--color-info-text)',
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                fontSize: 12,
                marginBottom: 14
            }}>
              Username will be the Student Number. Initial default password is <strong>student12345</strong> (student will be prompted to change it on first login).
            </div>)}

          <div className="form-group">
            <label className="form-label">Student Number (Username) *</label>
            <input type="text" className="form-input" placeholder="e.g. KU0049912026" value={studentForm.student_number} onChange={(e) => setStudentForm({ ...studentForm, student_number: e.target.value })} required/>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input type="text" className="form-input" placeholder="First Name" value={studentForm.first_name} onChange={(e) => setStudentForm({ ...studentForm, first_name: e.target.value })} required/>
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input type="text" className="form-input" placeholder="Last Name" value={studentForm.last_name} onChange={(e) => setStudentForm({ ...studentForm, last_name: e.target.value })} required/>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Registration No. (Optional)</label>
              <input type="text" className="form-input" placeholder="e.g. KU/REG/2026/001" value={studentForm.registration_number} onChange={(e) => setStudentForm({ ...studentForm, registration_number: e.target.value })}/>
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" placeholder="student@ku.ac.ug" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}/>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Faculty</label>
            <select className="form-select" value={studentSelectedFaculty} onChange={(e) => {
                const facId = e.target.value;
                setStudentSelectedFaculty(facId);
                const filtered = facId ? programmes.filter((p) => String(p.faculty_id) === String(facId)) : programmes;
                setStudentForm({ ...studentForm, programme: filtered[0]?.id || '' });
            }}>
              <option value="">-- All Faculties --</option>
              {faculties.map((f) => (<option key={f.id} value={f.id}>{f.code} - {f.name}</option>))}
            </select>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Academic Programme *</label>
              <select className="form-select" value={studentForm.programme} onChange={(e) => setStudentForm({ ...studentForm, programme: e.target.value })} required>
                <option value="">-- Select Programme --</option>
                {(studentSelectedFaculty ? programmes.filter((p) => String(p.faculty_id) === String(studentSelectedFaculty)) : programmes).map((p) => (<option key={p.id} value={p.id}>{p.code} - {p.name}</option>))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Study Year</label>
              <select className="form-select" value={studentForm.current_study_year} onChange={(e) => setStudentForm({ ...studentForm, current_study_year: Number(e.target.value) })}>
                <option value={1}>Year 1</option>
                <option value={2}>Year 2</option>
                <option value={3}>Year 3</option>
                <option value={4}>Year 4</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-green" disabled={isSubmitting} style={{ width: '100%', padding: 12 }}>
            {isSubmitting ? 'Saving...' : editingStudent ? 'Update Student Record' : 'Register Student'}
          </button>
        </form>
      </Modal>

      {/* CREATE / EDIT LECTURER MODAL */}
      <Modal isOpen={isLecturerModalOpen} onClose={() => setIsLecturerModalOpen(false)} title={editingLecturer ? `Edit Lecturer: ${editingLecturer.staff_id}` : 'Register New Lecturer'}>
        <form onSubmit={handleSaveLecturer}>
          {!editingLecturer && (<div style={{
                backgroundColor: 'var(--color-info-bg)',
                color: 'var(--color-info-text)',
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                fontSize: 12,
                marginBottom: 14
            }}>
              Username will be the Staff ID (e.g. <strong>KUSTAFF01</strong>). Initial default password is <strong>Staff2026</strong> (lecturer can change it on first login or in Settings).
            </div>)}

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Staff ID (Username) *</label>
              <input type="text" className="form-input" placeholder="e.g. KUSTAFF01" value={lecturerForm.staff_id} onChange={(e) => setLecturerForm({ ...lecturerForm, staff_id: e.target.value })} required/>
            </div>
            <div className="form-group">
              <label className="form-label">Title</label>
              <select className="form-select" value={lecturerForm.title} onChange={(e) => setLecturerForm({ ...lecturerForm, title: e.target.value })}>
                <option value="Mr.">Mr.</option>
                <option value="Ms.">Ms.</option>
                <option value="Mrs.">Mrs.</option>
                <option value="Dr.">Dr.</option>
                <option value="Prof.">Prof.</option>
                <option value="Assoc. Prof.">Assoc. Prof.</option>
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input type="text" className="form-input" placeholder="First Name" value={lecturerForm.first_name} onChange={(e) => setLecturerForm({ ...lecturerForm, first_name: e.target.value })} required/>
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input type="text" className="form-input" placeholder="Last Name" value={lecturerForm.last_name} onChange={(e) => setLecturerForm({ ...lecturerForm, last_name: e.target.value })} required/>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-input" placeholder="lecturer@ku.ac.ug" value={lecturerForm.email} onChange={(e) => setLecturerForm({ ...lecturerForm, email: e.target.value })}/>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Faculty</label>
              <select className="form-select" value={lecturerSelectedFaculty} onChange={(e) => {
                  const facId = e.target.value;
                  setLecturerSelectedFaculty(facId);
                  const filtered = facId ? departments.filter((d) => String(d.faculty) === String(facId)) : departments;
                  setLecturerForm({ ...lecturerForm, department: filtered[0]?.id || '' });
              }}>
                <option value="">-- All Faculties --</option>
                {faculties.map((f) => (<option key={f.id} value={f.id}>{f.code} - {f.name}</option>))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Academic Department *</label>
              <select className="form-select" value={lecturerForm.department} onChange={(e) => setLecturerForm({ ...lecturerForm, department: e.target.value })} required>
                <option value="">-- Select Department --</option>
                {(lecturerSelectedFaculty ? departments.filter((d) => String(d.faculty) === String(lecturerSelectedFaculty)) : departments).map((d) => (<option key={d.id} value={d.id}>{d.code} - {d.name}</option>))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-green" disabled={isSubmitting} style={{ width: '100%', padding: 12 }}>
            {isSubmitting ? 'Saving...' : editingLecturer ? 'Update Lecturer Record' : 'Register Lecturer'}
          </button>
        </form>
      </Modal>

      {/* SUBMISSION REVIEW MODAL */}
      <Modal isOpen={isReviewModalOpen} onClose={() => setIsReviewModalOpen(false)} title={`Review Attendance Submission: ${selectedSubmission?.course_code || ''}`} footer={(<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-danger" onClick={handleRequestCorrection} disabled={isSubmitting}>
              <AlertTriangle size={15}/>
              <span>Request Correction</span>
            </button>
            <button className="btn btn-green" onClick={handleApprove} disabled={isSubmitting}>
              <CheckCircle2 size={15}/>
              <span>Approve Attendance</span>
            </button>
          </div>)}>
        {selectedSubmission && (<div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
            <div style={{
                backgroundColor: 'var(--bg-subtle)',
                padding: 16,
                borderRadius: 'var(--radius-md)',
                marginBottom: 16
            }}>
              <p><strong>Course Unit:</strong> {selectedSubmission.course_code} - {selectedSubmission.course_title}</p>
              <p><strong>Lecturer:</strong> {selectedSubmission.lecturer_name}</p>
              <p><strong>Lecture Date:</strong> {selectedSubmission.session_date}</p>
              <p style={{ marginTop: 8 }}>
                <strong>Attendance Breakdown:</strong> {selectedSubmission.total_present} Present, {selectedSubmission.total_absent} Absent ({selectedSubmission.total_enrolled} Total Enrolled)
              </p>
              <p><strong>Manual Overrides:</strong> {selectedSubmission.total_exceptions}</p>
            </div>

            <div className="form-group">
              <label className="form-label">Administrative Remarks / Audit Notes</label>
              <textarea className="form-textarea" rows={3} placeholder="Enter remarks for approval or required corrections..." value={reviewComments} onChange={(e) => setReviewComments(e.target.value)}/>
            </div>
          </div>)}
      </Modal>

      {/* STUDENT PROFILE & ENLARGED FACE VIEW MODAL */}
      <Modal isOpen={!!viewingStudent} onClose={() => { setViewingStudent(null); setZoomedFaceUrl(null); }} title={`Student Profile: ${viewingStudent?.student_number || ''}`} footer={(<button className="btn btn-outline" onClick={() => { setViewingStudent(null); setZoomedFaceUrl(null); }}>Close</button>)}>
        {viewingStudent && (<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            {viewingStudent.enrolled_face_image ? (<div style={{ textAlign: 'center' }}>
                <img src={viewingStudent.enrolled_face_image} alt={viewingStudent.full_name} onClick={() => setZoomedFaceUrl(viewingStudent.enrolled_face_image)} title="Click image for full-size view" style={{
                    width: 150,
                    height: 150,
                    borderRadius: 16,
                    objectFit: 'cover',
                    border: '3px solid var(--ku-green-primary)',
                    cursor: 'zoom-in',
                    boxShadow: 'var(--shadow-md)'
                }}/>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 6 }}>
                  Click image to view full size
                </div>
              </div>) : (<div style={{ width: 100, height: 100, borderRadius: '50%', backgroundColor: 'var(--bg-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 700, color: 'var(--text-muted)' }}>
                {(viewingStudent.full_name || viewingStudent.student_number || '?').charAt(0)}
              </div>)}

            <div style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, backgroundColor: 'var(--bg-subtle)', padding: 14, borderRadius: 'var(--radius-md)', fontSize: 13.5 }}>
              <div><span className="form-label">Full Name</span><strong>{viewingStudent.full_name || '-'}</strong></div>
              <div><span className="form-label">Student Number</span><strong>{viewingStudent.student_number || '-'}</strong></div>
              {viewingStudent.registration_number && (<div><span className="form-label">Reg. Number</span><strong>{viewingStudent.registration_number}</strong></div>)}
              {viewingStudent.email && (<div><span className="form-label">Email</span><strong>{viewingStudent.email}</strong></div>)}
              {viewingStudent.programme_name && (<div><span className="form-label">Programme</span><strong>{viewingStudent.programme_name}</strong></div>)}
              {viewingStudent.department_name && (<div><span className="form-label">Department</span><strong>{viewingStudent.department_name}</strong></div>)}
              {viewingStudent.current_study_year && (<div><span className="form-label">Study Year</span><strong>Year {viewingStudent.current_study_year}</strong></div>)}
              <div>
                <span className="form-label">Biometric Status</span>
                <span className={`badge ${viewingStudent.is_biometric_enrolled ? 'badge-success' : 'badge-warning'}`}>
                  {viewingStudent.is_biometric_enrolled ? 'Enrolled' : 'Pending'}
                </span>
              </div>
            </div>
          </div>)}
      </Modal>

      {/* FULL-SIZE ZOOMED FACE LIGHTBOX */}
      {zoomedFaceUrl && (<div onClick={() => setZoomedFaceUrl(null)} style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.88)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: 20,
            cursor: 'zoom-out'
        }}>
          <img src={zoomedFaceUrl} alt="Full size enrolled face" style={{ maxWidth: '90vw', maxHeight: '80vh', borderRadius: 16, border: '3px solid var(--ku-green-primary)', objectFit: 'contain' }}/>
          <span style={{ color: '#FFFFFF', fontSize: 13, marginTop: 12, opacity: 0.85 }}>Click anywhere to close</span>
        </div>)}

      {/* BULK EXCEL IMPORT MODAL */}
      <Modal isOpen={isBulkModalOpen} onClose={() => setIsBulkModalOpen(false)} title="Bulk Excel (.xlsx) Import">
        <form onSubmit={handleBulkUpload}>
          <div className="form-group">
            <label className="form-label">Record Type to Import *</label>
            <select className="form-select" value={bulkType} onChange={(e) => { setBulkType(e.target.value); setBulkResult(null); }}>
              <option value="students">Students (requires: student_number, faculty, department, course_unit)</option>
              <option value="lecturers">Lecturers (requires: staff_id, department)</option>
              <option value="departments">Departments (requires: code, name, faculty)</option>
              <option value="faculties">Faculties (requires: code, name)</option>
            </select>
          </div>

          <div style={{
              backgroundColor: 'var(--color-info-bg)',
              color: 'var(--color-info-text)',
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              fontSize: 12.5,
              marginBottom: 14
          }}>
            {bulkType === 'students' && (<>
              <strong>Required columns:</strong> <code>student_number</code>, <code>faculty</code>, <code>department</code>, <code>course_unit</code> (comma-separated for multiple courses). Default password: <strong>student12345</strong>.
            </>)}
            {bulkType === 'lecturers' && (<>
              <strong>Required columns:</strong> <code>staff_id</code> (Username) and <code>department</code>. Default password: <strong>Staff2026</strong>. Lecturers can be assigned to course units across different years &amp; semesters afterwards.
            </>)}
            {bulkType === 'departments' && (<>
              <strong>Required columns:</strong> <code>code</code>, <code>name</code>, <code>faculty</code>.
            </>)}
            {bulkType === 'faculties' && (<>
              <strong>Required columns:</strong> <code>code</code>, <code>name</code> (optional: <code>description</code>).
            </>)}
          </div>

          <div style={{ marginBottom: 14 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => academicApi.downloadBulkTemplate(bulkType)}>
              <span>Download Sample {bulkType.charAt(0).toUpperCase() + bulkType.slice(1)} Excel Template (.xlsx)</span>
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Select Excel Workbook (.xlsx) *</label>
            <input type="file" accept=".xlsx,.xlsm" className="form-input" onChange={(e) => setBulkFile(e.target.files?.[0] || null)} required/>
          </div>

          {bulkResult && (<div style={{
              backgroundColor: 'var(--color-success-bg)',
              color: 'var(--color-success-text)',
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              fontSize: 12.5,
              marginBottom: 14
          }}>
              <strong>{bulkResult.message}</strong>
              {bulkResult.errors && bulkResult.errors.length > 0 && (<ul style={{ marginTop: 6, paddingLeft: 18, color: 'var(--color-danger-text)' }}>
                  {bulkResult.errors.slice(0, 8).map((err, i) => (<li key={i}>{err}</li>))}
                </ul>)}
            </div>)}

          <button type="submit" className="btn btn-green" disabled={isUploadingBulk} style={{ width: '100%' }}>
            {isUploadingBulk ? 'Importing Excel...' : `Upload & Import ${bulkType.charAt(0).toUpperCase() + bulkType.slice(1)}`}
          </button>
        </form>
      </Modal>

      {/* CREATE FACULTY MODAL */}
      <Modal isOpen={isFacultyModalOpen} onClose={() => setIsFacultyModalOpen(false)} title="Create New Faculty">
        <form onSubmit={handleSaveFaculty}>
          <div className="form-group">
            <label className="form-label">Faculty Code *</label>
            <input type="text" className="form-input" placeholder="e.g. FST" value={facultyForm.code} onChange={(e) => setFacultyForm({ ...facultyForm, code: e.target.value })} required/>
          </div>
          <div className="form-group">
            <label className="form-label">Faculty Name *</label>
            <input type="text" className="form-input" placeholder="e.g. Faculty of Science & Technology" value={facultyForm.name} onChange={(e) => setFacultyForm({ ...facultyForm, name: e.target.value })} required/>
          </div>
          <div className="form-group">
            <label className="form-label">Description (Optional)</label>
            <textarea className="form-textarea" rows={2} placeholder="Brief faculty description..." value={facultyForm.description} onChange={(e) => setFacultyForm({ ...facultyForm, description: e.target.value })}/>
          </div>
          <button type="submit" className="btn btn-green" disabled={isSubmitting} style={{ width: '100%' }}>
            {isSubmitting ? 'Saving...' : 'Create Faculty'}
          </button>
        </form>
      </Modal>

      {/* CREATE PROGRAMME MODAL */}
      <Modal isOpen={isProgModalOpen} onClose={() => setIsProgModalOpen(false)} title="Create New Academic Programme">
        <form onSubmit={handleSaveProgramme}>
          <div className="form-group">
            <label className="form-label">Faculty</label>
            <select className="form-select" value={progForm.faculty} onChange={(e) => {
                const facId = e.target.value;
                const filtered = facId ? departments.filter((d) => String(d.faculty) === String(facId)) : departments;
                setProgForm({ ...progForm, faculty: facId, department: filtered[0]?.id || '' });
            }}>
              <option value="">-- All Faculties --</option>
              {faculties.map((f) => (<option key={f.id} value={f.id}>{f.code} - {f.name}</option>))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Department *</label>
            <select className="form-select" value={progForm.department} onChange={(e) => setProgForm({ ...progForm, department: e.target.value })} required>
              <option value="">-- Select Department --</option>
              {(progForm.faculty ? departments.filter((d) => String(d.faculty) === String(progForm.faculty)) : departments).map((d) => (<option key={d.id} value={d.id}>{d.code} - {d.name}</option>))}
            </select>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Programme Code *</label>
              <input type="text" className="form-input" placeholder="e.g. BIT" value={progForm.code} onChange={(e) => setProgForm({ ...progForm, code: e.target.value })} required/>
            </div>
            <div className="form-group">
              <label className="form-label">Duration (Years)</label>
              <input type="number" className="form-input" min={1} max={6} value={progForm.total_years} onChange={(e) => setProgForm({ ...progForm, total_years: Number(e.target.value) })}/>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Programme Name *</label>
            <input type="text" className="form-input" placeholder="e.g. Bachelor of Information Technology" value={progForm.name} onChange={(e) => setProgForm({ ...progForm, name: e.target.value })} required/>
          </div>
          <button type="submit" className="btn btn-green" disabled={isSubmitting} style={{ width: '100%' }}>
            {isSubmitting ? 'Saving...' : 'Create Programme'}
          </button>
        </form>
      </Modal>

      {/* CREATE DEPARTMENT MODAL */}
      <Modal isOpen={isDeptModalOpen} onClose={() => setIsDeptModalOpen(false)} title="Create New Department">
        <form onSubmit={handleSaveDepartment}>
          <div className="form-group">
            <label className="form-label">Faculty *</label>
            <select className="form-select" value={deptForm.faculty} onChange={(e) => setDeptForm({ ...deptForm, faculty: e.target.value })} required>
              <option value="">-- Select Faculty --</option>
              {faculties.map((f) => (<option key={f.id} value={f.id}>{f.code} - {f.name}</option>))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Department Code *</label>
            <input type="text" className="form-input" placeholder="e.g. CSIT" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} required/>
          </div>
          <div className="form-group">
            <label className="form-label">Department Name *</label>
            <input type="text" className="form-input" placeholder="e.g. Department of Computer Science & IT" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} required/>
          </div>
          <button type="submit" className="btn btn-green" disabled={isSubmitting} style={{ width: '100%' }}>
            {isSubmitting ? 'Saving...' : 'Create Department'}
          </button>
        </form>
      </Modal>

      {/* CREATE COURSE UNIT MODAL */}
      <Modal isOpen={isCourseModalOpen} onClose={() => setIsCourseModalOpen(false)} title="Create New Course Unit">
        <form onSubmit={handleSaveCourse}>
          <div className="form-group">
            <label className="form-label">Faculty</label>
            <select className="form-select" value={courseSelectedFaculty} onChange={(e) => {
                const facId = e.target.value;
                setCourseSelectedFaculty(facId);
                const filtered = facId ? departments.filter((d) => String(d.faculty) === String(facId)) : departments;
                setCourseForm({ ...courseForm, department: filtered[0]?.id || '' });
            }}>
              <option value="">-- All Faculties --</option>
              {faculties.map((f) => (<option key={f.id} value={f.id}>{f.code} - {f.name}</option>))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Department *</label>
            <select className="form-select" value={courseForm.department} onChange={(e) => setCourseForm({ ...courseForm, department: e.target.value })} required>
              <option value="">-- Select Department --</option>
              {(courseSelectedFaculty ? departments.filter((d) => String(d.faculty) === String(courseSelectedFaculty)) : departments).map((d) => (<option key={d.id} value={d.id}>{d.code} - {d.name}</option>))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Course Unit Code *</label>
            <input type="text" className="form-input" placeholder="e.g. BIT2101" value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} required/>
          </div>
          <div className="form-group">
            <label className="form-label">Course Unit Title *</label>
            <input type="text" className="form-input" placeholder="e.g. Software Engineering" value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} required/>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Credit Units</label>
              <input type="number" className="form-input" min={1} max={6} value={courseForm.credit_units} onChange={(e) => setCourseForm({ ...courseForm, credit_units: Number(e.target.value) })}/>
            </div>
            <div className="form-group">
              <label className="form-label">Study Year</label>
              <input type="number" className="form-input" min={1} max={5} value={courseForm.recommended_year} onChange={(e) => setCourseForm({ ...courseForm, recommended_year: Number(e.target.value) })}/>
            </div>
            <div className="form-group">
              <label className="form-label">Semester</label>
              <select className="form-select" value={courseForm.recommended_semester} onChange={(e) => setCourseForm({ ...courseForm, recommended_semester: Number(e.target.value) })}>
                <option value={1}>Sem 1</option>
                <option value={2}>Sem 2</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-green" disabled={isSubmitting} style={{ width: '100%' }}>
            {isSubmitting ? 'Saving...' : 'Create Course Unit'}
          </button>
        </form>
      </Modal>

      {/* ENROL (SIGN) STUDENT INTO COURSE UNIT MODAL */}
      <Modal isOpen={isEnrolModalOpen} onClose={() => setIsEnrolModalOpen(false)} title="Sign Student into Course Unit">
        <form onSubmit={handleSaveEnrolment}>
          <div className="form-group">
            <label className="form-label">Student *</label>
            <select className="form-select" value={enrolForm.student} onChange={(e) => setEnrolForm({ ...enrolForm, student: e.target.value })} required>
              <option value="">-- Select Student --</option>
              {students.map((s) => (<option key={s.id} value={s.id}>{s.student_number} - {s.full_name}</option>))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Course Unit *</label>
            <select className="form-select" value={enrolForm.course_unit} onChange={(e) => setEnrolForm({ ...enrolForm, course_unit: e.target.value })} required>
              <option value="">-- Select Course Unit --</option>
              {courseUnits.map((c) => (<option key={c.id} value={c.id}>{c.code} - {c.title}</option>))}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Academic Year *</label>
              <select className="form-select" value={enrolForm.academic_year} onChange={(e) => setEnrolForm({ ...enrolForm, academic_year: e.target.value })} required>
                {academicYears.map((y) => (<option key={y.id} value={y.id}>{y.code}</option>))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Semester *</label>
              <select className="form-select" value={enrolForm.semester} onChange={(e) => setEnrolForm({ ...enrolForm, semester: e.target.value })} required>
                {semesters.map((sem) => (<option key={sem.id} value={sem.id}>Semester {sem.semester_number}</option>))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-green" disabled={isSubmitting} style={{ width: '100%' }}>
            {isSubmitting ? 'Enrolling...' : 'Enrol Student in Course Unit'}
          </button>
        </form>
      </Modal>

      {/* ASSIGN LECTURER TO COURSE UNIT & CLASS MODAL */}
      <Modal isOpen={isAssignLecModalOpen} onClose={() => setIsAssignLecModalOpen(false)} title="Assign Lecturer to Course Unit">
        <form onSubmit={handleSaveLecturerAssignment}>
          <div style={{
            backgroundColor: 'var(--color-info-bg)',
            color: 'var(--color-info-text)',
            padding: '10px 12px',
            borderRadius: 'var(--radius-md)',
            fontSize: 12,
            marginBottom: 14
        }}>
            A single lecturer can be assigned to multiple course units across different classes, cohorts, and study years.
          </div>

          <div className="form-group">
            <label className="form-label">Lecturer (Staff ID & Department) *</label>
            <select className="form-select" value={assignLecForm.lecturer} onChange={(e) => setAssignLecForm({ ...assignLecForm, lecturer: e.target.value })} required>
              <option value="">-- Select Lecturer --</option>
              {lecturers.map((l) => (<option key={l.id} value={l.id}>
                  {l.staff_id} - {l.full_name} ({l.department_name})
                </option>))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Course Unit *</label>
            <select className="form-select" value={assignLecForm.course_unit} onChange={(e) => setAssignLecForm({ ...assignLecForm, course_unit: e.target.value })} required>
              <option value="">-- Select Course Unit --</option>
              {courseUnits.map((c) => (<option key={c.id} value={c.id}>
                  {c.code} - {c.title} ({c.department_code})
                </option>))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Class / Study Year / Cohort *</label>
            <input type="text" className="form-input" placeholder="e.g. Year 1 - Day, Year 2 - Evening, Year 3 - Weekend" value={assignLecForm.cohort_group} onChange={(e) => setAssignLecForm({ ...assignLecForm, cohort_group: e.target.value })} required/>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Academic Year *</label>
              <select className="form-select" value={assignLecForm.academic_year} onChange={(e) => setAssignLecForm({ ...assignLecForm, academic_year: e.target.value })} required>
                {academicYears.map((y) => (<option key={y.id} value={y.id}>{y.code}</option>))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Semester *</label>
              <select className="form-select" value={assignLecForm.semester} onChange={(e) => setAssignLecForm({ ...assignLecForm, semester: e.target.value })} required>
                {semesters.map((sem) => (<option key={sem.id} value={sem.id}>Semester {sem.semester_number}</option>))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-green" disabled={isSubmitting} style={{ width: '100%' }}>
            {isSubmitting ? 'Assigning...' : 'Assign Lecturer to Course Unit'}
          </button>
        </form>
      </Modal>
    </div>);
};
