import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Navbar } from '../../components/Navbar';
import { Sidebar } from '../../components/Sidebar';
import { BottomNav } from '../../components/BottomNav';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { CameraCapture } from '../../components/CameraCapture';
import { academicApi } from '../../api/academic';
import { attendanceApi } from '../../api/attendance';
import { biometricsApi } from '../../api/biometrics';
import { reportsApi } from '../../api/reports';
import { GraduationCap, CalendarCheck, CheckCircle2, Camera, BookOpen, ShieldCheck, Sparkles, History } from 'lucide-react';
export const StudentDashboardPage = () => {
    const { user } = useAuth();
    const { showToast } = useToast();
    const location = useLocation();
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [enrolments, setEnrolments] = useState([]);
    const [activeSessions, setActiveSessions] = useState([]);
    const [biometricStatus, setBiometricStatus] = useState(null);
    const [attendanceRecords, setAttendanceRecords] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    // Modals
    const [isConsentModalOpen, setIsConsentModalOpen] = useState(false);
    const [isEnrolCameraOpen, setIsEnrolCameraOpen] = useState(false);
    const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
    const [selectedSession, setSelectedSession] = useState(null);
    const [isProcessingFace, setIsProcessingFace] = useState(false);
    const [checkInSuccess, setCheckInSuccess] = useState(null);
    // Consent checkboxes
    const [agreeTerms, setAgreeTerms] = useState(false);
    const [understandUse, setUnderstandUse] = useState(false);
    const loadData = async () => {
        try {
            const [sRes, eRes, sessRes, bRes] = await Promise.all([
                reportsApi.getDashboardStats(),
                academicApi.getMyEnrolments(),
                attendanceApi.getActiveForStudent(),
                biometricsApi.getStatus(),
            ]);
            if (sRes.success)
                setStats(sRes.data);
            if (eRes.success)
                setEnrolments(eRes.data);
            if (sessRes.success) {
                setActiveSessions(sessRes.data);
                // If there's an open session, default to the first one for quick check-in
                if (sessRes.data.length > 0) {
                    setSelectedSession(sessRes.data[0]);
                }
            }
            if (bRes.success)
                setBiometricStatus(bRes.data);
        }
        catch (err) {
            console.error(err);
            showToast('Error loading student dashboard records.', 'error');
        }
        finally {
            setIsLoading(false);
        }
    };
    useEffect(() => {
        loadData();
    }, []);
    // Handle direct navigation to subroutes (/student/enrol, /student/check-in, /student/history)
    useEffect(() => {
        if (location.pathname === '/student/enrol') {
            setIsConsentModalOpen(true);
        }
        else if (location.pathname === '/student/check-in') {
            setIsCheckInModalOpen(true);
        }
    }, [location.pathname]);
    const handleConsentSubmit = async () => {
        if (!agreeTerms || !understandUse) {
            showToast('Please check both consent acknowledgments before proceeding.', 'warning');
            return;
        }
        try {
            await biometricsApi.recordConsent(agreeTerms, understandUse);
            setIsConsentModalOpen(false);
            setIsEnrolCameraOpen(true);
        }
        catch (err) {
            showToast('Error recording statutory consent.', 'error');
        }
    };
    const handleEnrolCapture = async (base64Image) => {
        setIsProcessingFace(true);
        try {
            const res = await biometricsApi.enrolBiometric(base64Image);
            showToast(res.message || 'Facial template enrolled and encrypted successfully!', 'success');
            setIsEnrolCameraOpen(false);
            loadData();
        }
        catch (err) {
            const msg = err.response?.data?.error || 'Biometric enrollment failed. Please check lighting.';
            showToast(msg, 'error');
        }
        finally {
            setIsProcessingFace(false);
        }
    };
    const handleCheckInCapture = async (base64Image) => {
        if (!selectedSession && activeSessions.length > 0) {
            setSelectedSession(activeSessions[0]);
        }
        const sessionToUse = selectedSession || (activeSessions.length > 0 ? activeSessions[0] : null);
        if (!sessionToUse) {
            showToast('No active session selected.', 'warning');
            return;
        }
        setIsProcessingFace(true);
        try {
            const res = await attendanceApi.recognizeAttendance(sessionToUse.id, base64Image);
            setCheckInSuccess(res.data);
            confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
            showToast('Attendance successfully recorded!', 'success');
            loadData();
        }
        catch (err) {
            const msg = err.response?.data?.error || 'Face verification failed. Please try again.';
            showToast(msg, 'error');
        }
        finally {
            setIsProcessingFace(false);
        }
    };
    const studentProfile = user?.profile;
    const isHistoryView = location.pathname === '/student/history';
    return (<div className="app-container">
      <Navbar />
      <div className="main-layout">
        <Sidebar />
        <main className="content-area page-fade-in">
          {/* Welcome Banner */}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ku-green-primary)', fontSize: 13, fontWeight: 600 }}>
                <GraduationCap size={18}/>
                <span className="header-green">Kampala University student portal</span>
              </div>
              <h1 style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
                {studentProfile?.full_name || user?.username}
              </h1>
              <p style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>
                Student No: <strong>{user?.username}</strong> &bull; {studentProfile?.programme_name || 'Bachelor of Information Technology'} &bull; Year {studentProfile?.current_study_year || 1}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {biometricStatus?.enrolled ? (<div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                backgroundColor: 'rgba(16, 185, 129, 0.22)',
                border: 'none',
                padding: '9px 16px',
                borderRadius: 'var(--radius-full)',
                fontSize: 13,
                color: '#FFFFFF'
            }}>
                  <ShieldCheck size={18} style={{ color: 'var(--ku-green-primary)' }}/>
                  <span>Face Biometrics Enrolled</span>
                </div>) : (<button className="btn btn-green" onClick={() => setIsConsentModalOpen(true)}>
                  <Camera size={16}/>
                  <span>Enroll Face Biometric</span>
                </button>)}

              {activeSessions.length > 0 && (<button className="btn btn-primary" onClick={() => {
                setSelectedSession(activeSessions[0]);
                setCheckInSuccess(null);
                setIsCheckInModalOpen(true);
            }}>
                  <CalendarCheck size={16}/>
                  <span>Mark Attendance</span>
                </button>)}
            </div>
          </div>

          {/* Metric Stats */}
          <div className="stats-grid">
            <StatCard label="Overall Attendance Rate" value={`${stats?.attendance_rate ?? 0}%`} icon={CalendarCheck} subtext={stats?.exam_eligible ? "Eligible for final exams (>= 75%)" : "At risk (< 75% required)"}/>
            <StatCard label="Enrolled Course Units" value={stats?.enrolled_courses ?? enrolments.length} icon={BookOpen} subtext="Semester 1 &bull; 2026/2027"/>
            <StatCard label="Sessions Attended" value={`${stats?.present_count ?? 0} / ${stats?.total_sessions ?? 0}`} icon={CheckCircle2} subtext="Verified Attendance"/>
          </div>

          {/* Active Attendance Sessions Card */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <CalendarCheck size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                <span>Active Lecture Attendance Sessions</span>
              </h2>
              <span className="badge badge-info">{activeSessions.length} Available</span>
            </div>

            {activeSessions.length === 0 ? (<div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
                <p>No active lecture attendance windows currently open for your courses.</p>
                <span style={{ fontSize: 12 }}>Your lecturer will open the attendance window at the start of class.</span>
              </div>) : (<div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {activeSessions.map((sess) => (<div key={sess.id} style={{
                    padding: '18px',
                    borderRadius: 'var(--radius-lg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                    backgroundColor: sess.already_attended ? 'var(--color-success-bg)' : 'var(--bg-subtle)'
                }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 16, color: 'var(--text-primary)' }}>
                          {sess.course_code}: {sess.course_title}
                        </strong>
                        <StatusBadge status={sess.status}/>
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                        Lecturer: {sess.lecturer_name} &bull; Time: {sess.start_time} - {sess.end_time}
                      </p>
                      {sess.session_topic && (<span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          Topic: {sess.session_topic}
                        </span>)}
                    </div>

                    <div>
                      {sess.already_attended ? (<div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-success-text)', fontWeight: 600, fontSize: 14 }}>
                          <CheckCircle2 size={18}/>
                          <span>Attendance Recorded</span>
                        </div>) : (<button className="btn btn-green" onClick={() => {
                        setSelectedSession(sess);
                        setCheckInSuccess(null);
                        setIsCheckInModalOpen(true);
                    }}>
                          <Camera size={16}/>
                          <span>Check-In Now</span>
                        </button>)}
                    </div>
                  </div>))}
              </div>)}
          </div>

          {/* Enrolled Courses / Attendance History Table */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                {isHistoryView ? (<>
                    <History size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>Complete Academic Attendance History</span>
                  </>) : (<>
                    <BookOpen size={20} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>My Registered Course Units</span>
                  </>)}
              </h2>
            </div>

            <div className="table-responsive">
              <table className="ku-table">
                <thead>
                  <tr>
                    <th>Course Code</th>
                    <th>Course Title</th>
                    <th>Academic Period</th>
                    <th>Enrolment Status</th>
                  </tr>
                </thead>
                <tbody>
                  {enrolments.map((enr) => (<tr key={enr.id}>
                      <td><strong>{enr.course_code}</strong></td>
                      <td>{enr.course_title}</td>
                      <td>
                        {enr.academic_year_code ? `${enr.academic_year_code} • ` : ''}Semester {enr.semester_number ?? '-'}
                      </td>
                      <td><StatusBadge status={enr.status}/></td>
                    </tr>))}
                  {enrolments.length === 0 && (<tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                        No courses currently enrolled. Please contact your Department Administrator.
                      </td>
                    </tr>)}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      <BottomNav onCaptureClick={() => setIsCheckInModalOpen(true)}/>

      {/* Statutory Consent Modal (Uganda DPPA 2019) */}
      <Modal isOpen={isConsentModalOpen} onClose={() => setIsConsentModalOpen(false)} title="Biometric Data Processing Notice & Consent" footer={(<div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-outline" onClick={() => setIsConsentModalOpen(false)}>Cancel</button>
            <button className="btn btn-green" onClick={handleConsentSubmit}>Accept Terms & Proceed</button>
          </div>)}>
        <div style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          <p style={{ marginBottom: 12 }}>
            In accordance with the <strong>Uganda Data Protection and Privacy Act, 2019</strong> and <strong>Data Protection and Privacy Regulations, 2021</strong>, Kampala University requests your explicit informed authorization to process your facial biometric template.
          </p>

          <div style={{ backgroundColor: 'var(--bg-subtle)', padding: 14, borderRadius: 'var(--radius-md)', marginBottom: 16 }}>
            <h4 style={{ color: 'var(--text-primary)', marginBottom: 6, fontSize: 13, fontWeight: 700 }}>Privacy Safeguards:</h4>
            <ul style={{ paddingLeft: 18, fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <li><strong>Zero Image Retention:</strong> Your raw photographic images are never stored on server storage disks.</li>
              <li><strong>Cryptographic Envelope:</strong> Mathematical 512-D vectors are encrypted at rest using <strong>AES-256-GCM</strong>.</li>
              <li><strong>Purpose Limitation:</strong> Templates are exclusively used to record attendance in authorized Kampala University lectures.</li>
              <li><strong>Right to Alternative:</strong> Students with medical or accessibility dispensations may request manual lecturer verification without penalty.</li>
            </ul>
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', marginBottom: 10 }}>
            <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} style={{ marginTop: 3 }}/>
            <span>I explicitly consent to the collection and processing of my facial biometric template for academic attendance verification.</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer' }}>
            <input type="checkbox" checked={understandUse} onChange={(e) => setUnderstandUse(e.target.checked)} style={{ marginTop: 3 }}/>
            <span>I acknowledge that my template is encrypted under AES-256-GCM and will be deleted upon graduation.</span>
          </label>
        </div>
      </Modal>

      {/* Biometric Enrolment Camera Modal */}
      <Modal isOpen={isEnrolCameraOpen} onClose={() => setIsEnrolCameraOpen(false)} title="Facial Biometric Enrolment">
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
            Position your face within the cyber scanner. Ensure good lighting and look directly into the camera.
          </p>
          <CameraCapture onCapture={handleEnrolCapture} isProcessing={isProcessingFace} promptText="Look directly at the camera & hold still" studentName={studentProfile?.full_name || user?.username} studentNumber={user?.username}/>
        </div>
      </Modal>

      {/* Check-In Modal */}
      <Modal isOpen={isCheckInModalOpen} onClose={() => setIsCheckInModalOpen(false)} title={`Face Attendance Check-In: ${selectedSession?.course_code || 'Lecture'}`}>
        {checkInSuccess ? (<div style={{ textAlign: 'center', padding: '24px 16px' }}>
            <div style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                backgroundColor: 'var(--color-success-bg)',
                color: 'var(--ku-green-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px'
            }}>
              <Sparkles size={32}/>
            </div>
            <h3 style={{ fontSize: 20, color: 'var(--text-primary)', fontWeight: 700 }}>
              Attendance Confirmed!
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6 }}>
              Status: <strong>{checkInSuccess.status}</strong> &bull; {checkInSuccess.course_unit}
            </p>
            {checkInSuccess.match_percentage !== undefined && (<div style={{
                    display: 'inline-block',
                    marginTop: 8,
                    padding: '6px 14px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--color-success-bg)',
                    color: 'var(--color-success-text)',
                    fontSize: 13,
                    fontWeight: 700
                }}>
                Face Match: {checkInSuccess.match_percentage}% &bull; {checkInSuccess.match_range}
              </div>)}
            <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginTop: 6 }}>
              Timestamp: {new Date(checkInSuccess.verified_at).toLocaleTimeString()}
            </span>
            <button className="btn btn-green" onClick={() => setIsCheckInModalOpen(false)} style={{ marginTop: 20 }}>
              Done
            </button>
          </div>) : (<div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
              Align your face in the scanner frame. The system will auto-capture when lighting is optimal.
            </p>
            <CameraCapture onCapture={handleCheckInCapture} isProcessing={isProcessingFace} promptText="Align face steadily in good lighting" studentName={studentProfile?.full_name || user?.username} studentNumber={user?.username}/>
          </div>)}
      </Modal>
    </div>);
};
