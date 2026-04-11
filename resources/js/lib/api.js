// Same-origin API calls — Laravel serves both the SPA and the API
const API_URL = '/api';

import { compressImage } from '../utils/compressImage';

export const apiClient = {
    async request(endpoint, options = {}) {
        const token = localStorage.getItem('auth-token');

        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...options.headers,
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        // Build query params if provided
        let url = `${API_URL}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
        if (options.params && typeof options.params === 'object') {
            const searchParams = new URLSearchParams();
            Object.entries(options.params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    searchParams.append(key, value);
                }
            });
            const queryString = searchParams.toString();
            if (queryString) {
                url += `?${queryString}`;
            }
        }

        const { params, ...fetchOptions } = options; // Remove params from fetch options
        const config = {
            ...fetchOptions,
            headers,
            credentials: 'include', // Send cookies for SPA auth alongside bearer token
        };

        try {
            const response = await fetch(url, config);

            if (response.status === 401) {
                if (!endpoint.includes('/login')) {
                    localStorage.removeItem('auth-token');
                    localStorage.removeItem('auth-user');
                    if (!window.location.pathname.includes('/login')) {
                        window.location.href = '/login';
                    }
                }
            }

            // Safely parse JSON — if response is not JSON, handle gracefully
            let data;
            const contentType = response.headers.get('content-type') || '';
            const text = await response.text();
            
            if (text && contentType.includes('application/json')) {
                try {
                    data = JSON.parse(text);
                } catch {
                    console.error('API: Invalid JSON response:', text.substring(0, 200));
                    data = { success: false, message: text.substring(0, 200) || 'Invalid server response' };
                }
            } else if (text) {
                // Non-JSON response (HTML error page, plain text, etc.)
                console.error('API: Non-JSON response:', response.status, text.substring(0, 200));
                data = { success: false, message: `Server error (${response.status})` };
            } else {
                data = { success: false, message: `Empty response (${response.status})` };
            }

            if (!response.ok) {
                const err = new Error(data.message || `Request failed with status ${response.status}`);
                err.status = response.status;
                err.response = { status: response.status, data };
                throw err;
            }

            return data;
        } catch (error) {
            // If it's already our structured error, re-throw as-is
            if (error.status && error.response) {
                throw error;
            }
            // Network errors (no response at all)
            console.error('API Network Error:', error);
            const networkErr = new Error(
                error.message === 'Failed to fetch'
                    ? 'Cannot connect to server — check if the backend is running'
                    : (error.message || 'Network error')
            );
            networkErr.status = 0;
            networkErr.response = { status: 0, data: { success: false, message: networkErr.message } };
            throw networkErr;
        }
    },

    get(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'GET' });
    },

    post(endpoint, body, options = {}) {
        return this.request(endpoint, { ...options, method: 'POST', body: JSON.stringify(body) });
    },

    put(endpoint, body, options = {}) {
        return this.request(endpoint, { ...options, method: 'PUT', body: JSON.stringify(body) });
    },

    delete(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'DELETE' });
    },

    /**
     * Upload a single image file via multipart/form-data.
     * Returns the public URL string.
     */
    async uploadImage(file) {
        // Compress and strip ALL metadata (GPS, date, camera info) before upload
        const compressed = await compressImage(file, { maxWidth: 1920, maxHeight: 1920, quality: 0.82 });

        const token = localStorage.getItem('auth-token');
        const formData = new FormData();
        formData.append('image', compressed);

        const url = `${API_URL}/upload`;
        const headers = { 'Accept': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const response = await fetch(url, {
            method: 'POST',
            headers,
            body: formData,
            credentials: 'include', // Send cookies for SPA auth alongside bearer token
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.message || 'Image upload failed');
        }

        const data = await response.json();
        return data.url;
    }
};
