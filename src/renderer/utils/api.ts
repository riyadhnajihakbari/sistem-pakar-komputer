import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';

const API_URL = 'http://localhost:3001/api';

// Create axios instance
export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const message = error.response?.data?.message || error.message || 'Terjadi kesalahan';

    // Handle specific error codes
    if (error.response?.status === 401) {
      // Unauthorized - clear auth and redirect
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // Only redirect if not already on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
        toast.error('Sesi Anda telah berakhir. Silakan login kembali.');
      }
    } else if (error.response?.status === 403) {
      toast.error('Anda tidak memiliki akses ke resource ini');
    } else if (error.response?.status === 404) {
      // Don't show toast for 404, let the component handle it
    } else if (error.response?.status === 500) {
      toast.error('Terjadi kesalahan server. Silakan coba lagi.');
    } else if (error.code === 'ECONNABORTED') {
      toast.error('Request timeout. Silakan coba lagi.');
    } else if (!error.response) {
      toast.error('Tidak dapat terhubung ke server');
    }

    return Promise.reject(error);
  }
);

// Helper functions for common API calls
export const apiHelper = {
  // GET request
  async get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
    const response = await api.get(url, { params });
    return response.data;
  },

  // POST request
  async post<T>(url: string, data?: Record<string, unknown>): Promise<T> {
    const response = await api.post(url, data);
    return response.data;
  },

  // PUT request
  async put<T>(url: string, data?: Record<string, unknown>): Promise<T> {
    const response = await api.put(url, data);
    return response.data;
  },

  // PATCH request
  async patch<T>(url: string, data?: Record<string, unknown>): Promise<T> {
    const response = await api.patch(url, data);
    return response.data;
  },

  // DELETE request
  async delete<T>(url: string): Promise<T> {
    const response = await api.delete(url);
    return response.data;
  },
};

// Type definitions for API responses
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface PaginatedResponse<T = unknown> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default api;
