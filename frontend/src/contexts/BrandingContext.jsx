import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/auth';

const BrandingContext = createContext(undefined);

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const applyHeadIcons = (logoDataUri, version) => {
    if (!logoDataUri)
        return;

    // 1. Update browser favicon
    let favicon = document.querySelector("link[rel='icon']");
    if (!favicon) {
        favicon = document.createElement('link');
        favicon.setAttribute('rel', 'icon');
        document.head.appendChild(favicon);
    }
    favicon.setAttribute('href', logoDataUri);

    // 2. Update Apple iOS Home Screen icon
    let appleIcon = document.querySelector("link[rel='apple-touch-icon']");
    if (!appleIcon) {
        appleIcon = document.createElement('link');
        appleIcon.setAttribute('rel', 'apple-touch-icon');
        document.head.appendChild(appleIcon);
    }
    appleIcon.setAttribute('href', logoDataUri);

    // 3. Point PWA manifest to live dynamic backend manifest with cache-busting version
    let manifestLink = document.querySelector("link[rel='manifest']");
    if (manifestLink) {
        manifestLink.setAttribute('href', `${API_BASE_URL}/auth/branding/manifest.json?v=${version || Date.now()}`);
    }
};

export const BrandingProvider = ({ children }) => {
    const [branding, setBranding] = useState(() => {
        try {
            const cached = localStorage.getItem('ku_system_branding');
            if (cached)
                return JSON.parse(cached);
        }
        catch {
            // ignore
        }
        return {
            institution_name: 'Kampala University',
            logo_image: null,
            version: 1,
        };
    });

    const refreshBranding = async () => {
        try {
            const res = await authApi.getBranding();
            if (res.success && res.data) {
                setBranding(res.data);
                localStorage.setItem('ku_system_branding', JSON.stringify(res.data));
                if (res.data.logo_image) {
                    applyHeadIcons(res.data.logo_image, res.data.version);
                }
            }
        }
        catch {
            // Fallback silently to cached or default logo
        }
    };

    useEffect(() => {
        if (branding?.logo_image) {
            applyHeadIcons(branding.logo_image, branding.version);
        }
        refreshBranding();
    }, []);

    const updateBranding = (newData) => {
        setBranding(newData);
        localStorage.setItem('ku_system_branding', JSON.stringify(newData));
        if (newData?.logo_image) {
            applyHeadIcons(newData.logo_image, newData.version);
        }
    };

    const logoUrl = branding?.logo_image || '/ku_logo.png';
    const defaultSlides = ['/Luwero.png', '/Kampala Imgae.webp'];
    const customSlides = [
        branding?.login_bg_slide_1,
        branding?.login_bg_slide_2,
        branding?.login_bg_slide_3,
    ].filter(Boolean);
    const loginSlides = customSlides.length > 0 ? customSlides : defaultSlides;

    return (<BrandingContext.Provider value={{ branding, logoUrl, loginSlides, updateBranding, refreshBranding }}>
      {children}
    </BrandingContext.Provider>);
};

export const useBranding = () => {
    const ctx = useContext(BrandingContext);
    if (!ctx)
        throw new Error('useBranding must be used within BrandingProvider');
    return ctx;
};
