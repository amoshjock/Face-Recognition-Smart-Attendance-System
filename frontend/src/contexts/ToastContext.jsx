import React, { createContext, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
const ToastContext = createContext(undefined);
export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const showToast = (message, type = 'info') => {
        const id = Math.random().toString(36).substring(2, 9);
        setToasts((prev) => [...prev, { id, type, message }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 4500);
    };
    const removeToast = (id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };
    return (<ToastContext.Provider value={{ showToast }}>
      {children}
      <div style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            maxWidth: 380
        }}>
        {toasts.map((toast) => {
            let bg = 'var(--ku-navy-primary)';
            let Icon = Info;
            if (toast.type === 'success') {
                bg = '#198754';
                Icon = CheckCircle2;
            }
            if (toast.type === 'error') {
                bg = '#DC3545';
                Icon = XCircle;
            }
            if (toast.type === 'warning') {
                bg = '#D97706';
                Icon = AlertTriangle;
            }
            return (<div key={toast.id} style={{
                    backgroundColor: bg,
                    color: '#FFFFFF',
                    padding: '12px 16px',
                    borderRadius: 8,
                    boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 13.5,
                    animation: 'modalIn 0.2s ease-out'
                }}>
              <Icon size={18} style={{ flexShrink: 0 }}/>
              <span style={{ flex: 1 }}>{toast.message}</span>
              <button onClick={() => removeToast(toast.id)} style={{ color: 'rgba(255,255,255,0.7)', padding: 2 }}>
                <X size={15}/>
              </button>
            </div>);
        })}
      </div>
    </ToastContext.Provider>);
};
export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context)
        throw new Error('useToast must be used within ToastProvider');
    return context;
};
