import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

// Expose the native geolocation bridge to the existing lightweight app script.
// Browser/PWA mode continues to use navigator.geolocation as a fallback.
window.YaqeenIsNative = Capacitor.isNativePlatform();
window.YaqeenGeolocation = Geolocation;

void import('../app.js');
