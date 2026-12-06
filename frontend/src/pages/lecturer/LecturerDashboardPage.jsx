import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Navbar } from '../../components/Navbar';
import { Sidebar } from '../../components/Sidebar';
import { BottomNav } from '../../components/BottomNav';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { academicApi } from '../../api/academic';
import { attendanceApi } from '../../api/attendance';
import { reportsApi } from '../../api/reports';
import { BookOpen, CalendarCheck, Users, Play, Square, FileCheck, FileText, FileSpreadsheet, AlertCircle, RefreshCw, Plus } from 'lucide-react';
export const LecturerDashboardPage = () => {
    const { user } = useAuth();
    const { showToast } = useToast();
    const location = useLocation();
    const [assignments, setAssignments] = useState([]);
    const [allCourseUnits, setAllCourseUnits] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [stats, setStats] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    // Start Session Modal
    const [isStartModalOpen, setIsStartModalOpen] = useState(false);
    const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
    const [sessionTopic, setSessionTopic] = useState('');
    const [startTime, setStartTime] = useState('09:00');
    const [endTime, setEndTime] = useState('11:00');
    const [gracePeriod, setGracePeriod] = useState(15);
    // Live Roster Modal
    const [isRosterModalOpen, setIsRosterModalOpen] = useState(false);
    const [activeSession, setActiveSession] = useState(null);
    const [rosterData, setRosterData] = useState([]);
    const [isRefreshingRoster, setIsRefreshingRoster] = useState(false);
    // Manual Exception Modal
    const [isExceptionModalOpen, setIsExceptionModalOpen] = useState(false);
    const [exceptionStudentId, setExceptionStudentId] = useState('');
    const [exceptionReason, setExceptionReason] = useState('CAMERA_FAILURE');
    const [exceptionNote, setExceptionNote] = useState('');
    const [exceptionStatus, setExceptionStatus] = useState('PRESENT');
    const loadData = async () => {
        try {
            const [coursesRes, allCoursesRes, sessRes, statsRes] = await Promise.all([
                academicApi.getMyCourses(),
                academicApi.getCourseUnits(),
                attendanceApi.getSessions(),
                reportsApi.getDashboardStats(),
            ]);
            const assignedList = coursesRes?.success ? (coursesRes.data || []) : [];
            const courseList = allCoursesRes?.results || (Array.isArray(allCoursesRes) ? allCoursesRes : []);
            setAssignments(assignedList);
            setAllCourseUnits(courseList);
            if (!selectedAssignmentId) {
                if (assignedList.length > 0) {
                    setSelectedAssignmentId(String(assignedList[0].id));
                }
                else if (courseList.length > 0) {
                    setSelectedAssignmentId(`course:${courseList[0].id}`);
                }
            }
            if (sessRes.results || Array.isArray(sessRes)) {
                setSessions(sessRes.results || sessRes);
            }
            if (statsRes.success)
                setStats(statsRes.data);
        }
        catch (err) {
            console.error(err);
            showToast('Error loading lecturer courses.', 'error');
        }
        finally {
            setIsLoading(false);
        }
    };
    useEffect(() => {
        loadData();
    }, []);
    // If navigated to /lecturer/session-manager, auto open the schedule modal if no sessions
    useEffect(() => {
        if (location.pathname === '/lecturer/session-manager' && (assignments.length > 0 || allCourseUnits.length > 0) && sessions.length === 0) {
            setIsStartModalOpen(true);
        }
    }, [location.pathname, assignments, allCourseUnits, sessions]);
    const handleStartSession = async (e) => {
        e.preventDefault();
        if (!selectedAssignmentId) {
            showToast('Please select a course unit', 'warning');
            return;
        }
        try {
            const today = new Date().toISOString().split('T')[0];
            const payload = {
                session_date: today,
                start_time: startTime,
                end_time: endTime,
                grace_period_minutes: Number(gracePeriod),
                session_topic: sessionTopic || 'General Lecture',
            };
            if (String(selectedAssignmentId).startsWith('course:')) {
                payload.course_unit = String(selectedAssignmentId).replace('course:', '');
            }
            else {
                payload.assignment = selectedAssignmentId;
            }
            await attendanceApi.createSession(payload);
            showToast('Lecture session created successfully.', 'success');
            setIsStartModalOpen(false);
            loadData();
        }
        catch (err) {
            showToast('Failed to create attendance session.', 'error');
        }
    };
    const handleOpenSession = async (sessionId) => {
        try {
            await attendanceApi.openSession(sessionId);
            showToast('Session is now OPEN. Students can scan their faces to check in.', 'success');
            loadData();
        }
        catch (err) {
            showToast('Failed to open session.', 'error');
        }
    };
    const handleCloseSession = async (sessionId) => {
        try {
            await attendanceApi.closeSession(sessionId);
            showToast('Session CLOSED. Absent students marked automatically.', 'success');
            loadData();
        }
        catch (err) {
            showToast('Failed to close session.', 'error');
        }
    };
    const openLiveRoster = async (sess) => {
        setActiveSession(sess);
        setIsRosterModalOpen(true);
        fetchRoster(sess.id);
    };
    const fetchRoster = async (sessionId) => {
        setIsRefreshingRoster(true);
        try {
            const res = await attendanceApi.getLiveRoster(sessionId);
            if (res.success)
                setRosterData(res.data);
        }
        catch (err) {
            showToast('Error fetching live roster.', 'error');
        }
        finally {
            setIsRefreshingRoster(false);
        }
    };
    const handleRecordException = async (e) => {
        e.preventDefault();
        if (!exceptionStudentId || !exceptionNote) {
            showToast('Please select a student and provide a detailed reason note.', 'warning');
            return;
        }
        try {
            await attendanceApi.recordException({
                session_id: activeSession.id,
                student_id: exceptionStudentId,
                exception_reason: exceptionReason,
                detailed_note: exceptionNote,
                status: exceptionStatus,
            });
            showToast('Manual attendance exception recorded.', 'success');
            setIsExceptionModalOpen(false);
            setExceptionNote('');
            fetchRoster(activeSession.id);
            loadData();
        }
        catch (err) {
            showToast('Error recording manual exception.', 'error');
        }
    };
    const handleSubmitToAdmin = async (sessionId) => {
        if (!window.confirm('Submit this final attendance roster to the System Administrator for verification and approval?'))
            return;
        try {
            await attendanceApi.submitSession(sessionId);
            showToast('Attendance list formally submitted to Administration.', 'success');
            loadData();
        }
        catch (err) {
            const msg = err.response?.data?.error || 'Submission failed.';
            showToast(msg, 'error');
        }
    };
    const lecturerProfile = user?.profile;
    return (<div className="app-container">
      <Navbar />
      <div className="main-layout">
        <Sidebar />
        <main className="content-area page-fade-in">
          {/* Header */}
          <div style={{
            backgroundColor: 'var(--ku-navy-primary)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-xl)',
            padding: '24px 28px',
            marginBottom: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16
        }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }} className="header-green">
                <BookOpen size={18}/>
                <span>Kampala University student portal &bull; Lecturer Portal</span>
              </div>
              <h1 style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
                {lecturerProfile?.full_name || user?.username}
              </h1>
              <p style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>
                Staff ID: <strong>{user?.username}</strong> &bull; {lecturerProfile?.department_name || 'Academic Department'}
              </p>
            </div>

            <button className="btn btn-green" onClick={() => setIsStartModalOpen(true)}>
              <Plus size={16}/>
              <span>Schedule / Start Lecture</span>
            </button>
          </div>

          {/* Stats Grid */}
          <div className="stats-grid">
            <StatCard label="Assigned Course Units" value={stats?.assigned_courses ?? assignments.length} icon={BookOpen} subtext="Semester 1 &bull; 2026/2027"/>
            <StatCard label="Today's Active Sessions" value={stats?.today_sessions ?? 0} icon={CalendarCheck} subtext="Live Attendance Active"/>
            <StatCard label="Pending Submissions" value={stats?.pending_submissions ?? 0} icon={FileCheck} subtext="Awaiting Submission to Admin"/>
          </div>

          {/* Assigned Courses Section */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <BookOpen size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                <span>Assigned Course Units & Cohorts</span>
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
              {assignments.map((asg) => (<div key={asg.id} style={{
                padding: '18px',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--bg-subtle)'
            }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--ku-green-primary)' }}>
                      {asg.course_code}
                    </span>
                    <span className="badge badge-info">{asg.cohort_group} Cohort</span>
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginTop: 4 }}>
                    {asg.course_title}
                  </h3>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                    {asg.academic_year_code} &bull; Semester {asg.semester_number}
                  </p>

                  <div style={{
                marginTop: 16,
                paddingTop: 12,
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
            }}>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      <Users size={14} style={{ display: 'inline', marginRight: 4 }}/>
                      <strong>{asg.enrolled_students_count}</strong> Enrolled Students
                    </span>

                    <button className="btn btn-outline btn-sm" onClick={() => reportsApi.downloadCourseExcel(asg.id)} title="Download complete semester Excel attendance register">
                      <FileSpreadsheet size={14} style={{ color: 'var(--ku-green-primary)' }}/>
                      <span>Excel Register</span>
                    </button>
                  </div>
                </div>))}
              {assignments.length === 0 && (<div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', gridColumn: '1 / -1' }}>
                  No courses currently assigned. Please contact the Academic Registrar.
                </div>)}
            </div>
          </div>

          {/* Attendance Sessions Table */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <CalendarCheck size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                <span>Attendance Sessions Management</span>
              </h2>
            </div>

            <div className="table-responsive">
              <table className="ku-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Date & Time</th>
                    <th>Topic</th>
                    <th>Status</th>
                    <th>Enrolled / Present</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((sess) => (<tr key={sess.id}>
                      <td>
                        <strong>{sess.course_code}</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sess.cohort_group}</div>
                      </td>
                      <td>
                        {sess.session_date}
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sess.start_time} - {sess.end_time}</div>
                      </td>
                      <td>{sess.session_topic || 'General Lecture'}</td>
                      <td><StatusBadge status={sess.status}/></td>
                      <td>
                        <strong>{sess.present_count}</strong> / {sess.total_enrolled}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {sess.status === 'SCHEDULED' && (<button className="btn btn-green btn-sm" onClick={() => handleOpenSession(sess.id)}>
                              <Play size={13}/>
                              <span>Open</span>
                            </button>)}

                          {sess.status === 'OPEN' && (<>
                              <button className="btn btn-primary btn-sm" onClick={() => openLiveRoster(sess)}>
                                <Users size={13}/>
                                <span>Live Roster</span>
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleCloseSession(sess.id)}>
                                <Square size={13}/>
                                <span>Close</span>
                              </button>
                            </>)}

                          {(sess.status === 'CLOSED' || sess.status === 'REOPENED') && (<>
                              <button className="btn btn-outline btn-sm" onClick={() => openLiveRoster(sess)}>
                                <Users size={13}/>
                                <span>Review Roster</span>
                              </button>
                              <button className="btn btn-green btn-sm" onClick={() => handleSubmitToAdmin(sess.id)}>
                                <FileCheck size={13}/>
                                <span>Submit to Admin</span>
                              </button>
                            </>)}

                          <button className="btn btn-outline btn-sm" onClick={() => reportsApi.downloadSessionPdf(sess.id)} title="Official PDF Dossier">
                            <FileText size={13}/>
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>))}
                  {sessions.length === 0 && (<tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                        No lecture sessions scheduled yet. Click <strong>"Schedule / Start Lecture"</strong> to begin.
                      </td>
                    </tr>)}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      <BottomNav />

      {/* Start Session Modal */}
      <Modal isOpen={isStartModalOpen} onClose={() => setIsStartModalOpen(false)} title="Schedule / Start Attendance Session">
        <form onSubmit={handleStartSession}>
          <div className="form-group">
            <label className="form-label">Course Unit *</label>
            <select className="form-select" value={selectedAssignmentId} onChange={(e) => setSelectedAssignmentId(e.target.value)} required>
              <option value="">-- Select Course Unit --</option>
              {assignments.map((asg) => (<option key={asg.id} value={asg.id}>
                  {asg.course_code} - {asg.course_title} ({asg.cohort_group})
                </option>))}
              {allCourseUnits
                .filter((c) => !assignments.some((a) => String(a.course_unit) === String(c.id)))
                .map((c) => (<option key={`course:${c.id}`} value={`course:${c.id}`}>
                    {c.code} - {c.title}
                  </option>))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Session Topic / Learning Unit</label>
            <input type="text" className="form-input" placeholder="e.g. Introduction to Object-Oriented Design" value={sessionTopic} onChange={(e) => setSessionTopic(e.target.value)}/>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Start Time</label>
              <input type="time" className="form-input" value={startTime} onChange={(e) => setStartTime(e.target.value)} required/>
            </div>
            <div className="form-group">
              <label className="form-label">End Time</label>
              <input type="time" className="form-input" value={endTime} onChange={(e) => setEndTime(e.target.value)} required/>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Grace Period (Minutes before marking LATE)</label>
            <input type="number" className="form-input" value={gracePeriod} onChange={(e) => setGracePeriod(Number(e.target.value))} min={0} max={60}/>
          </div>

          <button type="submit" className="btn btn-green" style={{ width: '100%', padding: '12px', marginTop: 8 }}>
            Create Session
          </button>
        </form>
      </Modal>

      {/* Live Roster Modal */}
      <Modal isOpen={isRosterModalOpen} onClose={() => setIsRosterModalOpen(false)} title={`Attendance Roster: ${activeSession?.course_code || ''} (${activeSession?.session_date || ''})`} footer={(<div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <button className="btn btn-outline btn-sm" onClick={() => setIsExceptionModalOpen(true)}>
              <AlertCircle size={14} style={{ color: 'var(--color-warning)' }}/>
              <span>Manual Exception</span>
            </button>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-green btn-sm" onClick={() => reportsApi.downloadSessionPdf(activeSession?.id, 'ALL')}>
                <FileText size={14}/>
                <span>Download PDF</span>
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => fetchRoster(activeSession?.id)} disabled={isRefreshingRoster}>
                <RefreshCw size={14} className={isRefreshingRoster ? "animate-spin" : ""}/>
                <span>Refresh</span>
              </button>
            </div>
          </div>)}>
        <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Complete course unit student roster ({rosterData.length} enrolled)
          </span>
          <StatusBadge status={activeSession?.status || ''}/>
        </div>

        <div className="table-responsive" style={{ maxHeight: 380 }}>
          <table className="ku-table">
            <thead>
              <tr>
                <th>Face</th>
                <th>Student No.</th>
                <th>Full Name</th>
                <th>Status</th>
                <th>Match %</th>
                <th>Method / Time</th>
              </tr>
            </thead>
            <tbody>
              {rosterData.map((item) => (<tr key={item.student_id}>
                  <td>
                    {item.enrolled_face_image ? (<img src={item.enrolled_face_image} alt={item.full_name} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }}/>) : (<span style={{ fontSize: 11, color: 'var(--text-muted)' }}>—</span>)}
                  </td>
                  <td><strong>{item.student_number}</strong></td>
                  <td>{item.full_name}</td>
                  <td><StatusBadge status={item.status}/></td>
                  <td>
                    {item.match_percentage ? (<strong style={{ color: 'var(--ku-green-primary)' }}>{item.match_percentage}%</strong>) : '-'}
                  </td>
                  <td style={{ fontSize: 12 }}>
                    {item.has_exception ? (<span style={{ color: 'var(--color-warning-text)', fontWeight: 600 }}>
                        Override ({item.exception_reason})
                      </span>) : (item.verification_method || '-')}
                    {item.verified_at && (<div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {new Date(item.verified_at).toLocaleTimeString()}
                      </div>)}
                  </td>
                </tr>))}
              {rosterData.length === 0 && (<tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 20 }}>No students registered in this roster.</td>
                </tr>)}
            </tbody>
          </table>
        </div>
      </Modal>

      {/* Manual Exception Modal */}
      <Modal isOpen={isExceptionModalOpen} onClose={() => setIsExceptionModalOpen(false)} title="Record Manual Attendance Exception">
        <form onSubmit={handleRecordException}>
          <div className="form-group">
            <label className="form-label">Student</label>
            <select className="form-select" value={exceptionStudentId} onChange={(e) => setExceptionStudentId(e.target.value)} required>
              <option value="">-- Select Enrolled Student --</option>
              {rosterData.map((s) => (<option key={s.student_id} value={s.student_id}>
                  {s.student_number} - {s.full_name} ({s.status})
                </option>))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Exception Reason (Mandatory)</label>
            <select className="form-select" value={exceptionReason} onChange={(e) => setExceptionReason(e.target.value)}>
              <option value="CAMERA_FAILURE">Camera / Hardware Failure</option>
              <option value="CONNECTIVITY_ISSUE">Network Disconnection</option>
              <option value="ACCESSIBILITY_DISPENSATION">Approved Accessibility Dispensation</option>
              <option value="MEDICAL_EXCUSE">Medical / Compassionate Excuse</option>
              <option value="OTHER">Other Authorized Reason</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Approved Status</label>
            <select className="form-select" value={exceptionStatus} onChange={(e) => setExceptionStatus(e.target.value)}>
              <option value="PRESENT">Present</option>
              <option value="LATE">Late</option>
              <option value="EXCUSED">Excused</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Detailed Justification Note</label>
            <textarea className="form-textarea" rows={3} placeholder="State the verifiable reason for manually overriding this attendance entry..." value={exceptionNote} onChange={(e) => setExceptionNote(e.target.value)} required/>
          </div>

          <button type="submit" className="btn btn-green" style={{ width: '100%', padding: '12px' }}>
            Authorize Manual Exception
          </button>
        </form>
      </Modal>
    </div>);
};
