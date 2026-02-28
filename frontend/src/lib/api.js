const API_URL = 'http://127.0.0.1:8002/api';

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
                if (response.status === 422 && data.errors) {
                    const errorStrings = Object.values(data.errors).flat().join('\n');
                    throw new Error(errorStrings);
                }
                throw new Error(data.message || 'Something went wrong');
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
    }
};
