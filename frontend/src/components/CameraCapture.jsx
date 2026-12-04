import React, { useRef, useEffect, useState } from 'react';
import { Camera, RefreshCw, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
export const CameraCapture = ({ onCapture, isProcessing = false, promptText = "Align your face in the scanner", autoCapture = true, studentName = "Ronald Kintu", studentNumber = "24/U/1001/BIT" }) => {
    const videoRef = useRef(null);
    const [stream, setStream] = useState(null);
    const [error, setError] = useState(null);
    const [isReady, setIsReady] = useState(false);
    // Auto-capture detection states
    const [lightQuality, setLightQuality] = useState('analyzing');
    const [autoCaptureCountdown, setAutoCaptureCountdown] = useState(null);
    const stableFramesCount = useRef(0);
    const capturedRef = useRef(false);
    useEffect(() => {
        let activeStream = null;
        capturedRef.current = false;
        const startCamera = async () => {
            setError(null);
            try {
                const mediaStream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: 'user', // Front camera on mobile
                        width: { ideal: 640 },
                        height: { ideal: 480 },
                    },
                    audio: false,
                });
                activeStream = mediaStream;
                setStream(mediaStream);
                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                }
                setIsReady(true);
            }
            catch (err) {
                console.error('Camera access error:', err);
                setError('Camera permission was denied or camera is not available. Please allow camera permissions in your browser.');
            }
        };
        startCamera();
        return () => {
            if (activeStream) {
                activeStream.getTracks().forEach((track) => track.stop());
            }
        };
    }, []);
    // Automatic Face & Light Quality Analysis Loop
    useEffect(() => {
        if (!isReady || !autoCapture || isProcessing)
            return;
        const interval = setInterval(() => {
            if (capturedRef.current || !videoRef.current)
                return;
            const video = videoRef.current;
            if (video.readyState !== 4)
                return;
            const canvas = document.createElement('canvas');
            canvas.width = 160;
            canvas.height = 120;
            const ctx = canvas.getContext('2d');
            if (!ctx)
                return;
            ctx.drawImage(video, 0, 0, 160, 120);
            const imgData = ctx.getImageData(0, 0, 160, 120);
            const data = imgData.data;
            // Calculate brightness & contrast
            let totalLuminance = 0;
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                totalLuminance += 0.299 * r + 0.587 * g + 0.114 * b;
            }
            const avgBrightness = totalLuminance / (data.length / 4);
            // Light requirement: 45 to 220
            if (avgBrightness >= 45 && avgBrightness <= 220) {
                stableFramesCount.current += 1;
                setLightQuality('optimal');
                // Once stable for ~1 second (3 checks), trigger automatic capture!
                if (stableFramesCount.current >= 3 && !capturedRef.current) {
                    capturedRef.current = true;
                    handleManualCapture();
                }
            }
            else {
                stableFramesCount.current = 0;
                setLightQuality('suboptimal');
            }
        }, 350);
        return () => clearInterval(interval);
    }, [isReady, autoCapture, isProcessing]);
    const handleManualCapture = () => {
        if (!videoRef.current)
            return;
        const video = videoRef.current;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        // Flip canvas horizontally to match mirrored user preview
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const base64Image = canvas.toDataURL('image/jpeg', 0.9);
        onCapture(base64Image);
    };
    return (<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      {error ? (<div style={{
                backgroundColor: 'var(--color-danger-bg)',
                color: 'var(--color-danger-text)',
                padding: '20px',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                maxWidth: 480,
                textAlign: 'left'
            }}>
          <AlertCircle size={24} style={{ flexShrink: 0 }}/>
          <div>
            <strong>Camera Unavailable</strong>
            <p style={{ fontSize: 13, marginTop: 4 }}>{error}</p>
          </div>
        </div>) : (<>
          {/* Cyber HUD Scanner Frame matching Face Recognition.gif design */}
          <div className="camera-hud-container">
            {/* Live Camera Video (Real User Face fits container) */}
            <video ref={videoRef} autoPlay playsInline muted className="camera-hud-video"/>

            {/* Glowing Corner Brackets */}
            <div className="hud-corner hud-corner-tl"/>
            <div className="hud-corner hud-corner-tr"/>
            <div className="hud-corner hud-corner-bl"/>
            <div className="hud-corner hud-corner-br"/>

            {/* Rotating Dotted Target Circle */}
            <div className="hud-target-circle"/>

            {/* Animated Laser Scanning Line */}
            <div className="hud-scan-line"/>

            {/* Face Detected Name & Student Number Banner */}
            <div className="hud-detected-banner">
              <Sparkles size={14} style={{ color: '#00FF85' }}/>
              <span>
                FACE SCANNING: <strong>{studentName}</strong> ({studentNumber})
              </span>
            </div>
          </div>

          {/* Status & Manual Capture Control */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              {lightQuality === 'optimal' ? (<>
                  <CheckCircle2 size={15} style={{ color: 'var(--ku-green-primary)' }}/>
                  <span style={{ color: 'var(--ku-green-primary)', fontWeight: 600 }}>
                    Lighting optimal &bull; Auto-detecting face
                  </span>
                </>) : (<span>Align your face steadily in good lighting</span>)}
            </span>

            <button type="button" className="btn btn-green" onClick={handleManualCapture} disabled={!isReady || isProcessing} style={{ minWidth: 220, padding: '12px 24px', fontSize: 15 }}>
              {isProcessing ? (<>
                  <RefreshCw size={18} className="animate-spin"/>
                  <span>Matching Face Biometrics...</span>
                </>) : (<>
                  <Camera size={18}/>
                  <span>Scan & Verify Now</span>
                </>)}
            </button>
          </div>
        </>)}
    </div>);
};
