/**
 * NextGen School Management Platform - Redux Auth Slice
 * Manages user identity, JWT tokens, RBAC state, and parent persona child selection.
 * Synchronizes with secure localStorage persistence across browser sessions.
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AuthState, ChildStudentProfile, TokenResponse, UserProfile } from '@/src/types/auth';

const AUTH_STORAGE_KEY = 'nextgen_auth_state_v1';

// Safe localStorage helper for SSR hydration
const loadPersistedState = (): Partial<AuthState> => {
  if (typeof window === 'undefined') {
    return {};
  }
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return {
      user: parsed.user || null,
      accessToken: parsed.accessToken || null,
      refreshToken: parsed.refreshToken || null,
      tokenType: parsed.tokenType || 'Bearer',
      expiresIn: parsed.expiresIn || null,
      isAuthenticated: Boolean(parsed.accessToken && parsed.user),
      activeChild: parsed.activeChild || null,
    };
  } catch (err) {
    console.error('Failed to parse persisted auth state:', err);
    return {};
  }
};

const savePersistedState = (state: AuthState): void => {
  if (typeof window === 'undefined') return;
  try {
    if (state.isAuthenticated && state.accessToken) {
      const dataToPersist = {
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        tokenType: state.tokenType,
        expiresIn: state.expiresIn,
        activeChild: state.activeChild,
      };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(dataToPersist));
      // Also store cookie for Next.js edge middleware
      document.cookie = `nextgen_auth_token=${state.accessToken}; path=/; max-age=${(state.expiresIn || 7200)}; SameSite=Lax`;
      if (state.user?.role) {
        document.cookie = `nextgen_user_role=${state.user.role}; path=/; max-age=${(state.expiresIn || 7200)}; SameSite=Lax`;
      }
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      document.cookie = 'nextgen_auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = 'nextgen_user_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    }
  } catch (err) {
    console.error('Failed to save auth state to storage:', err);
  }
};

const persisted = loadPersistedState();

const initialState: AuthState = {
  user: persisted.user || null,
  accessToken: persisted.accessToken || null,
  refreshToken: persisted.refreshToken || null,
  tokenType: persisted.tokenType || 'Bearer',
  expiresIn: persisted.expiresIn || null,
  isAuthenticated: Boolean(persisted.isAuthenticated),
  isLoading: false,
  error: null,
  activeChild: persisted.activeChild || null,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setCredentials: (
      state,
      action: PayloadAction<{
        tokens: TokenResponse;
        user?: UserProfile;
      }>
    ) => {
      const { tokens, user } = action.payload;
      state.accessToken = tokens.access_token;
      state.refreshToken = tokens.refresh_token;
      state.tokenType = tokens.token_type || 'Bearer';
      state.expiresIn = tokens.expires_in;
      if (user) {
        state.user = user;
        if (user.role === 'PARENT' && user.children && user.children.length > 0) {
          state.activeChild = user.children[0];
        }
      }
      state.isAuthenticated = true;
      state.error = null;
      state.isLoading = false;
      savePersistedState(state);
    },
    updateTokens: (
      state,
      action: PayloadAction<{
        accessToken: string;
        refreshToken?: string;
        expiresIn?: number;
      }>
    ) => {
      state.accessToken = action.payload.accessToken;
      if (action.payload.refreshToken) {
        state.refreshToken = action.payload.refreshToken;
      }
      if (action.payload.expiresIn) {
        state.expiresIn = action.payload.expiresIn;
      }
      savePersistedState(state);
    },
    setUserProfile: (state, action: PayloadAction<UserProfile>) => {
      state.user = action.payload;
      if (action.payload.role === 'PARENT' && action.payload.children && action.payload.children.length > 0) {
        if (!state.activeChild || !action.payload.children.some(c => c.id === state.activeChild?.id)) {
          state.activeChild = action.payload.children[0];
        }
      }
      savePersistedState(state);
    },
    setActiveChild: (state, action: PayloadAction<ChildStudentProfile>) => {
      state.activeChild = action.payload;
      savePersistedState(state);
    },
    setAuthError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    clearAuthError: (state) => {
      state.error = null;
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.tokenType = 'Bearer';
      state.expiresIn = null;
      state.isAuthenticated = false;
      state.activeChild = null;
      state.error = null;
      state.isLoading = false;
      savePersistedState(state);
    },
  },
});

export const {
  setLoading,
  setCredentials,
  updateTokens,
  setUserProfile,
  setActiveChild,
  setAuthError,
  clearAuthError,
  logout,
} = authSlice.actions;

export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) => state.auth.isAuthenticated;
export const selectUserRole = (state: { auth: AuthState }) => state.auth.user?.role;
export const selectActiveChild = (state: { auth: AuthState }) => state.auth.activeChild;
export const selectAuthLoading = (state: { auth: AuthState }) => state.auth.isLoading;
export const selectAuthError = (state: { auth: AuthState }) => state.auth.error;

export default authSlice.reducer;
