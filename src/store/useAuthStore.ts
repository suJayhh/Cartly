'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserProfile {
  userId: string;
  deviceId: string;
  primaryStoreId?: string;
  homeLocation?: string;
  createdAt: Date;
}

interface AuthState {
  // Auth status
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // User profile
  user: UserProfile | null;
  
  // Device ID (persisted locally)
  deviceId: string | null;
  
  // Actions
  initializeDevice: () => Promise<void>;
  login: () => Promise<boolean>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  updateSettings: (settings: { primaryStoreId?: string; homeLocation?: string }) => Promise<boolean>;
}

// Generate a device ID (persisted)
function generateDeviceId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      isLoading: true,
      user: null,
      deviceId: null,
      
      initializeDevice: async () => {
        const { deviceId } = get();
        
        // Generate new device ID if not exists
        if (!deviceId) {
          const newDeviceId = generateDeviceId();
          set({ deviceId: newDeviceId });
          // Trigger auto-login
          await get().login();
        } else {
          // Try to authenticate with existing device ID
          await get().login();
        }
      },
      
      login: async () => {
        const { deviceId } = get();
        
        if (!deviceId) {
          console.error('No device ID for login');
          set({ isLoading: false });
          return false;
        }
        
        try {
          const response = await fetch('/api/auth/device-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deviceId }),
          });
          
          if (response.ok) {
            const data = await response.json();
            set({
              isAuthenticated: true,
              isLoading: false,
              user: data.user,
            });
            return true;
          } else {
            set({ isLoading: false });
            return false;
          }
        } catch (error) {
          console.error('Login failed:', error);
          set({ isLoading: false });
          return false;
        }
      },
      
      logout: () => {
        set({
          isAuthenticated: false,
          user: null,
        });
        // Clear auth cookie
        document.cookie = 'auth_token=; Max-Age=0; path=/';
      },
      
      refreshProfile: async () => {
        try {
          const response = await fetch('/api/user/profile');
          
          if (response.ok) {
            const data = await response.json();
            set({ user: data.user });
          }
        } catch (error) {
          console.error('Failed to refresh profile:', error);
        }
      },
      
      updateSettings: async (settings) => {
        try {
          const response = await fetch('/api/user/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(settings),
          });
          
          if (response.ok) {
            const data = await response.json();
            set({ user: data.user });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Failed to update settings:', error);
          return false;
        }
      },
    }),
    {
      name: 'cartly-auth-v1',
      partialize: (state) => ({
        deviceId: state.deviceId,
      }),
    }
  )
);
