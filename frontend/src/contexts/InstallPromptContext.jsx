import React, { createContext, useContext, useState, useEffect } from 'react';
const InstallPromptContext = createContext(undefined);
export const InstallPromptProvider = ({ children }) => {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [isInstalled, setIsInstalled] = useState(false);
    const [isGuideOpen, setIsGuideOpen] = useState(false);
    const detectPlatform = () => {
        const ua = navigator.userAgent.toLowerCase();
        if (/iphone|ipad|ipod/.test(ua))
            return 'ios';
        if (/android/.test(ua))
            return 'android';
        if (/macintosh|mac os x/.test(ua))
            return 'macos';
        if (/windows/.test(ua))
            return 'windows';
        return 'other';
    };
    const platform = detectPlatform();
    useEffect(() => {
        // Check if running in standalone installed mode
        const standalone = window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true;
        setIsInstalled(standalone);
        const handleBeforeInstallPrompt = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };
        const handleAppInstalled = () => {
            setIsInstalled(true);
            setDeferredPrompt(null);
        };
        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.addEventListener('appinstalled', handleAppInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            window.removeEventListener('appinstalled', handleAppInstalled);
        };
    }, []);
    const triggerInstall = async () => {
        if (deferredPrompt) {
            await deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice.outcome === 'accepted') {
                setDeferredPrompt(null);
                return true;
            }
            return false;
        }
        // If browser doesn't fire native prompt (e.g. iOS Safari or macOS Safari), show install guide
        setIsGuideOpen(true);
        return false;
    };
    return (<InstallPromptContext.Provider value={{
            canInstallNative: !!deferredPrompt,
            isInstalled,
            platform,
            triggerInstall,
            isGuideOpen,
            openInstallGuide: () => setIsGuideOpen(true),
            closeInstallGuide: () => setIsGuideOpen(false),
        }}>
    {children}
    </InstallPromptContext.Provider>);
};
export const useInstallPrompt = () => {
    const ctx = useContext(InstallPromptContext);
    if (!ctx)
        throw new Error('useInstallPrompt must be used within InstallPromptProvider');
    return ctx;
};
