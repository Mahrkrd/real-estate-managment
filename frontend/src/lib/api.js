const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://real-estate-managment.test/api';

export const apiClient = {
    async request(endpoint, options = {}) {
        const token = typeof window !== 'undefined' ? localStorage.getItem('auth-token') : null;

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
        };

        try {
            const response = await fetch(url, config);

            if (response.status === 401) {
                // Clear state on unauthorized
                if (typeof window !== 'undefined') {
                    localStorage.removeItem('auth-token');
                    localStorage.removeItem('auth-user');
                }
            }

            const data = await response.json();

            if (!response.ok) {
                // Attach full response data to the error so callers can read errors/message
                const err = new Error(data.message || `Request failed with status ${response.status}`);
                err.status = response.status;
                err.response = { status: response.status, data };
                throw err;
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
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
        const token = typeof window !== 'undefined' ? localStorage.getItem('auth-token') : null;
        const formData = new FormData();
        formData.append('image', file);

        const url = `${API_URL}/upload`;
        const headers = { 'Accept': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const response = await fetch(url, {
            method: 'POST',
            headers,
            body: formData,
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.message || 'Image upload failed');
        }

        const data = await response.json();
        return data.url;
    }
};
