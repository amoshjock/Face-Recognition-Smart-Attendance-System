import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useBranding } from '../../contexts/BrandingContext';
import { useToast } from '../../contexts/ToastContext';
import { Mail, Lock, Maximize2, Radio, LogIn, Eye, EyeOff } from 'lucide-react';
const SLIDE_IMAGES = [
    '/Luwero.png',
    '/Kampala Imgae.webp',
];
export const LoginPage = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentSlide, setCurrentSlide] = useState(0);
    const { login } = useAuth();
    const { logoUrl } = useBranding();
    const { showToast } = useToast();
    const navigate = useNavigate();
    // Background Slide Carousel timer
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % SLIDE_IMAGES.length);
        }, 6000);
        return () => clearInterval(timer);
    }, []);
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!username || !password) {
            showToast('Please enter your Student Number / Staff ID and password', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            const user = await login(username, password);
            showToast(`Welcome back, ${user.username}!`, 'success');
            if (user.must_change_password) {
                navigate('/change-password');
            }
            else if (user.role === 'SYSTEM_ADMIN') {
                navigate('/admin');
            }
            else if (user.role === 'LECTURER') {
                navigate('/lecturer');
            }
            else {
                navigate('/student');
            }
        }
        catch (err) {
            const errorMsg = err.response?.data?.detail ||
                err.response?.data?.error ||
                'Authentication failed. Please verify your username and password.';
            showToast(errorMsg, 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    return (<div style={{
            position: 'relative',
            minHeight: '100vh',
            width: '100vw',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            fontFamily: 'var(--font-base)',
            padding: '20px 16px',
            boxSizing: 'border-box'
        }}>
      {/* Background Slideshow with Smooth Cross-Fade */}
      {SLIDE_IMAGES.map((imgSrc, idx) => (<div key={imgSrc} style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `url('${imgSrc}')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                opacity: currentSlide === idx ? 1 : 0,
                transform: currentSlide === idx ? 'scale(1.02)' : 'scale(1.0)',
                transition: 'opacity 1.6s ease-in-out, transform 8s ease-out',
                zIndex: 1
            }}/>))}

      {/* Subtle Dark Vignette Overlay for Contrast */}
      <div style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.38)',
            zIndex: 2,
            backdropFilter: 'blur(1.5px)'
        }}/>

      {/* Centered Glassmorphic Login Card (Exact duplicate of loginFaceRegnition.jpe) */}
      <div style={{
            position: 'relative',
            zIndex: 10,
            maxWidth: 440,
            width: '100%',
            backgroundColor: 'rgba(18, 28, 42, 0.82)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRadius: 24,
            padding: '30px 28px 24px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.12)',
            textAlign: 'center',
            color: '#FFFFFF'
        }}>
        {/* Dynamic System Logo */}
        <div style={{ marginBottom: 12 }}>
          <img src={logoUrl} alt="System Logo" style={{
            maxHeight: 64,
            maxWidth: '85%',
            objectFit: 'contain',
            margin: '0 auto',
            display: 'block',
            filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.4))'
        }}/>
        </div>

        {/* Card Title */}
        <h1 style={{
            fontSize: 21,
            fontWeight: 800,
            letterSpacing: 1.2,
            margin: '10px 0 0',
            textTransform: 'uppercase',
            color: '#FFFFFF',
            textShadow: '0 2px 4px rgba(0,0,0,0.5)'
        }}>
          FACIAL RECOGNITION
        </h1>
        <h2 style={{
            fontSize: 19,
            fontWeight: 800,
            letterSpacing: 1.2,
            margin: '2px 0 18px',
            textTransform: 'uppercase',
            color: '#E5A83B',
            textShadow: '0 2px 4px rgba(0,0,0,0.5)'
        }}>
          ATTENDANCE
        </h2>

        {/* Login Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Email / Username Input with Visible Placeholder */}
          <div style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            borderRadius: 10,
            border: '1px solid rgba(255, 255, 255, 0.22)',
            padding: '0 14px',
            transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
        }}>
            <Mail size={17} style={{ color: 'rgba(255, 255, 255, 0.75)', flexShrink: 0 }}/>
            <input type="text" placeholder="Email / Username" value={username} onChange={(e) => setUsername(e.target.value)} style={{
            width: '100%',
            padding: '12px 10px',
            background: 'transparent',
            border: 'none',
            color: '#FFFFFF',
            fontSize: 14,
            outline: 'none'
        }} required/>
          </div>

          {/* Password Input with Visible Placeholder */}
          <div style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            borderRadius: 10,
            border: '1px solid rgba(255, 255, 255, 0.22)',
            padding: '0 14px',
            transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
        }}>
            <Lock size={17} style={{ color: 'rgba(255, 255, 255, 0.75)', flexShrink: 0 }}/>
            <input type={showPassword ? 'text' : 'password'} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={{
            width: '100%',
            padding: '12px 10px',
            background: 'transparent',
            border: 'none',
            color: '#FFFFFF',
            fontSize: 14,
            outline: 'none'
        }} required/>
            <button type="button" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? 'Hide password' : 'Show password'} style={{
            background: 'transparent',
            border: 'none',
            color: 'rgba(255, 255, 255, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 4,
            cursor: 'pointer',
            flexShrink: 0
        }}>
              {showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}
            </button>
          </div>

          {/* OR Divider */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            margin: '4px 0',
            color: 'rgba(255, 255, 255, 0.65)',
            fontSize: 11,
            fontWeight: 600
        }}>
            <div style={{ flex: 1, height: 1, backgroundColor: 'rgba(255, 255, 255, 0.18)' }}/>
            <span>OR</span>
            <div style={{ flex: 1, height: 1, backgroundColor: 'rgba(255, 255, 255, 0.18)' }}/>
          </div>

          {/* Sign In Button: Vibrant GREEN Color as requested */}
          <button type="submit" disabled={isSubmitting} style={{
            width: '100%',
            padding: '12px',
            backgroundColor: '#00C853',
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 700,
            borderRadius: 10,
            border: 'none',
            cursor: isSubmitting ? 'not-allowed' : 'pointer',
            boxShadow: '0 6px 18px rgba(0, 200, 83, 0.4)',
            transition: 'all 0.18s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8
        }}>
            {isSubmitting ? (<span>Authenticating...</span>) : (<>
                <LogIn size={18}/>
                <span>Sign In</span>
              </>)}
          </button>
        </form>

        {/* Biometrics Face Attendance Section */}
        <div style={{
            marginTop: 20,
            paddingTop: 16,
            borderTop: '1px solid rgba(255, 255, 255, 0.14)'
        }}>
          <h3 style={{ fontSize: 14.5, fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
            Biometrics Face Attendance
          </h3>
          <p style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.7)', margin: '3px 0 14px' }}>
            After sign / Scan face to take attendance
          </p>

          {/* Graphic Face Scan Frame with Avatar for a Black Person */}
          <div style={{
            position: 'relative',
            width: 140,
            height: 140,
            margin: '0 auto',
            borderRadius: 12,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
        }}>
            {/* Cropped Black Student Face Avatar */}
            <img src="/avatar_black_student.png" alt="Biometric Face Scanner" style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            borderRadius: 10
        }}/>

            {/* Glowing Corner Brackets */}
            <div style={{
            position: 'absolute',
            top: 4,
            left: 4,
            width: 18,
            height: 18,
            borderTop: '2.5px solid #00E676',
            borderLeft: '2.5px solid #00E676',
            borderTopLeftRadius: 4
        }}/>
            <div style={{
            position: 'absolute',
            top: 4,
            right: 4,
            width: 18,
            height: 18,
            borderTop: '2.5px solid #00E676',
            borderRight: '2.5px solid #00E676',
            borderTopRightRadius: 4
        }}/>
            <div style={{
            position: 'absolute',
            bottom: 4,
            left: 4,
            width: 18,
            height: 18,
            borderBottom: '2.5px solid #00E676',
            borderLeft: '2.5px solid #00E676',
            borderBottomLeftRadius: 4
        }}/>
            <div style={{
            position: 'absolute',
            bottom: 4,
            right: 4,
            width: 18,
            height: 18,
            borderBottom: '2.5px solid #00E676',
            borderRight: '2.5px solid #00E676',
            borderBottomRightRadius: 4
        }}/>
          </div>

          <span style={{
            display: 'block',
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: 0.8,
            color: '#00E676',
            marginTop: 8,
            textTransform: 'uppercase'
        }}>
            FACIAL RECOGNITION
          </span>

          {/* Lower Icons on Bottom Corners of Card */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 6,
            padding: '0 4px',
            color: 'rgba(255, 255, 255, 0.6)'
        }}>
            <Maximize2 size={16}/>
            <Radio size={16}/>
          </div>
        </div>
      </div>

      {/* Carousel Indicator Dots at the bottom of the screen */}
      <div style={{
            position: 'absolute',
            bottom: 14,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 6,
            zIndex: 10
        }}>
        {[0, 1, 2, 3, 4, 5].map((dotIdx) => (<div key={dotIdx} style={{
                width: dotIdx === currentSlide ? 8 : 6,
                height: dotIdx === currentSlide ? 8 : 6,
                borderRadius: '50%',
                backgroundColor: dotIdx === currentSlide ? '#FFFFFF' : 'rgba(255, 255, 255, 0.4)',
                transition: 'all 0.3s ease'
            }}/>))}
      </div>
    </div>);
};
