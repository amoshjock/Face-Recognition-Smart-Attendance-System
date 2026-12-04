import React from 'react';
import { useInstallPrompt } from '../contexts/InstallPromptContext';
import { Modal } from './Modal';
import { Smartphone, Laptop, Share, PlusSquare, Download, CheckCircle2 } from 'lucide-react';
export const InstallAppModal = () => {
    const { isGuideOpen, closeInstallGuide, platform, isInstalled, canInstallNative, triggerInstall } = useInstallPrompt();
    if (!isGuideOpen)
        return null;
    return (<Modal isOpen={isGuideOpen} onClose={closeInstallGuide} title="Install Biometric Attendance App" footer={(<div style={{ display: 'flex', gap: 10 }}>
          {canInstallNative && !isInstalled && (<button className="btn btn-green" onClick={triggerInstall}>
              <Download size={15}/>
              <span>Install Now</span>
            </button>)}
          <button className="btn btn-outline" onClick={closeInstallGuide}>Close</button>
        </div>)}>
      {isInstalled ? (<div style={{ textAlign: 'center', padding: '16px 8px' }}>
          <CheckCircle2 size={40} style={{ color: 'var(--ku-green-primary)', margin: '0 auto 10px' }}/>
          <h4 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
            Application Already Installed
          </h4>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>
            You are running Kampala University Face Recognition Attendance as an installed app.
          </p>
        </div>) : (<div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13, color: 'var(--text-secondary)' }}>
          <p>
            Install this Progressive Web App (PWA) on your smartphone or laptop for full-screen camera attendance access and quick launch from your home screen or desktop.
          </p>

          {/* iOS Instructions */}
          <div style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                backgroundColor: platform === 'ios' ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-subtle)'
            }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
              <Smartphone size={16} style={{ color: 'var(--ku-green-primary)' }}/>
              <span>iPhone & iPad (iOS Safari)</span>
            </div>
            <ol style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <li>Open this site in <strong>Safari</strong>.</li>
              <li>Tap the <strong>Share</strong> icon <Share size={13} style={{ display: 'inline' }}/> at the bottom of the screen.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong> <PlusSquare size={13} style={{ display: 'inline' }}/>.</li>
              <li>Tap <strong>Add</strong> in the top-right corner.</li>
            </ol>
          </div>

          {/* Android Instructions */}
          <div style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                backgroundColor: platform === 'android' ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-subtle)'
            }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
              <Smartphone size={16} style={{ color: 'var(--ku-green-primary)' }}/>
              <span>Android Smartphones & Tablets (Chrome / Edge)</span>
            </div>
            <ol style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <li>Tap the <strong>Install Now</strong> button (when available) or open the browser menu (<strong>⋮</strong>).</li>
              <li>Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
              <li>Confirm by tapping <strong>Install</strong>.</li>
            </ol>
          </div>

          {/* Windows & macOS Instructions */}
          <div style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                backgroundColor: (platform === 'windows' || platform === 'macos') ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-subtle)'
            }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
              <Laptop size={16} style={{ color: 'var(--ku-green-primary)' }}/>
              <span>Windows & macOS Laptops</span>
            </div>
            <ul style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <li><strong>Chrome / Edge (Windows & macOS):</strong> Click the <strong>Install icon</strong> in the right side of the address bar, or open menu → <strong>Cast, save, and share → Install page as app</strong>.</li>
              <li><strong>Safari (macOS Sonoma+):</strong> Click <strong>File → Add to Dock</strong> in the top macOS menu bar.</li>
            </ul>
          </div>
        </div>)}
    </Modal>);
};
