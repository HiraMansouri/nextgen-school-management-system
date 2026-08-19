/**
 * NextGen School Management Platform - RTK Query Base API
 * Features automated JWT Bearer injection, 401 Unauthorized interception,
 * Mutex-locked single-use Refresh Token Rotation (RTR), and centralized error normalization.
 */

import {
  BaseQueryFn,
  createApi,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import {
  LoginCredentials,
  TokenResponse,
  UserProfile,
} from '@/src/types/auth';
import { logout, updateTokens } from '@/src/store/slices/authSlice';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

// Base fetch configuration with Bearer token injection
const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as { auth: { accessToken: string | null } };
    const token = state.auth?.accessToken;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    headers.set('Accept', 'application/json');
    return headers;
  },
});

// Mutex promise to serialize concurrent refresh attempts
let refreshPromise: Promise<boolean> | null = null;

// Enhanced base query with automatic Token Refresh on 401
const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    // Avoid refreshing if the failing endpoint was the refresh endpoint itself
    const url = typeof args === 'string' ? args : args.url;
    if (url.includes('/auth/refresh') || url.includes('/auth/login')) {
      return result;
    }

    const state = api.getState() as { auth: { refreshToken: string | null } };
    const currentRefreshToken = state.auth?.refreshToken;

    if (!currentRefreshToken) {
      api.dispatch(logout());
      return result;
    }

    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const refreshResult = await rawBaseQuery(
            {
              url: '/auth/refresh',
              method: 'POST',
              body: { refresh_token: currentRefreshToken },
            },
            api,
            extraOptions
          );

          if (refreshResult.data) {
            const data = refreshResult.data as TokenResponse;
            api.dispatch(
              updateTokens({
                accessToken: data.access_token,
                refreshToken: data.refresh_token,
                expiresIn: data.expires_in,
              })
            );
            return true;
          } else {
            api.dispatch(logout());
            return false;
          }
        } catch (err) {
          console.error('Refresh token exchange failed:', err);
          api.dispatch(logout());
          return false;
        } finally {
          refreshPromise = null;
        }
      })();
    }

    const refreshSuccess = await refreshPromise;

    if (refreshSuccess) {
      // Retry original request with newly refreshed token
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Auth',
    'User',
    'Academic',
    'Classroom',
    'OnlineClass',
    'Chat',
    'Attendance',
    'Discipline',
    'Assessment',
    'Schedule',
    'Notification',
  ],
  endpoints: (builder) => ({
    // Auth Endpoints
    login: builder.mutation<TokenResponse, LoginCredentials>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['Auth'],
    }),

    getCurrentUser: builder.query<UserProfile, void>({
      query: () => '/auth/me',
      providesTags: ['Auth', 'User'],
    }),

    refreshToken: builder.mutation<TokenResponse, { refresh_token: string }>({
      query: (body) => ({
        url: '/auth/refresh',
        method: 'POST',
        body,
      }),
    }),

    logoutUser: builder.mutation<{ detail: string }, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
      invalidatesTags: ['Auth'],
    }),
  }),
});

export const {
  useLoginMutation,
  useGetCurrentUserQuery,
  useLazyGetCurrentUserQuery,
  useRefreshTokenMutation,
  useLogoutUserMutation,
} = baseApi;
