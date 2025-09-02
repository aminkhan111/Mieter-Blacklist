import { AuthResponse, ApiResponse } from '@/types';

// Token management
export const tokenManager = {
  setToken: (token: string) => {
    localStorage.setItem('token', token);
    // Set cookie with explicit attributes for middleware
    const maxAge = 7 * 24 * 60 * 60; // 7 days
    document.cookie = `token=${token}; path=/; max-age=${maxAge}; SameSite=Lax; Secure=${window.location.protocol === 'https:'}`;
  },

  getToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  },

  removeToken: () => {
    localStorage.removeItem('token');
    // Remove cookie
    document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT';
  },

  getAuthHeaders: (): Record<string, string> => {
    const token = tokenManager.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
};

// API client functions
export const authAPI = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();
    
    if (data.success && data.token) {
      tokenManager.setToken(data.token);
    }
    
    return data;
  },

  register: async (userData: {
    email: string;
    companyName: string;
    role: string;
  }): Promise<AuthResponse> => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...tokenManager.getAuthHeaders(),
        },
        body: JSON.stringify(userData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return errorData;
      }

      return response.json();
    } catch (error) {
      console.error('Registration request failed:', error);
      return {
        success: false,
        message: 'Netzwerkfehler beim Erstellen des Benutzers'
      };
    }
  },

  getMe: async (): Promise<AuthResponse> => {
    const response = await fetch('/api/auth/me', {
      headers: tokenManager.getAuthHeaders(),
    });

    return response.json();
  },

  logout: () => {
    tokenManager.removeToken();
    window.location.href = '/login';
  }
};

export const customerAPI = {
  add: async (formData: FormData): Promise<ApiResponse> => {
    const response = await fetch('/api/customers/add', {
      method: 'POST',
      headers: tokenManager.getAuthHeaders(),
      body: formData,
    });

    return response.json();
  },

  search: async (params: {
    query?: string;
    searchType?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse> => {
    const searchParams = new URLSearchParams();
    
    if (params.query) searchParams.append('query', params.query);
    if (params.searchType) searchParams.append('searchType', params.searchType);
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());

    const response = await fetch(`/api/customers/search?${searchParams}`, {
      headers: tokenManager.getAuthHeaders(),
    });

    return response.json();
  },

  delete: async (customerId: string): Promise<ApiResponse> => {
    const response = await fetch('/api/customers/delete', {
      method: 'DELETE',
      headers: {
        ...tokenManager.getAuthHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ customerId }),
    });

    return response.json();
  },

  getPending: async (params: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<ApiResponse> => {
    const searchParams = new URLSearchParams();

    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.status) searchParams.append('status', params.status);

    const response = await fetch(`/api/customers/pending?${searchParams}`, {
      headers: tokenManager.getAuthHeaders(),
    });

    return response.json();
  },

  approve: async (customerId: string, action: 'approve' | 'reject', rejectionReason?: string): Promise<ApiResponse> => {
    const response = await fetch('/api/customers/approve', {
      method: 'POST',
      headers: {
        ...tokenManager.getAuthHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customerId,
        action,
        rejectionReason,
      }),
    });

    return response.json();
  }
};

export const userAPI = {
  getAll: async (params: {
    page?: number;
    limit?: number;
    role?: string;
  }): Promise<ApiResponse> => {
    const searchParams = new URLSearchParams();
    
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.role) searchParams.append('role', params.role);

    const response = await fetch(`/api/users?${searchParams}`, {
      headers: tokenManager.getAuthHeaders(),
    });

    return response.json();
  },

  delete: async (userId: string): Promise<ApiResponse> => {
    const response = await fetch('/api/users', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...tokenManager.getAuthHeaders(),
      },
      body: JSON.stringify({ userId }),
    });

    return response.json();
  }
};

export const shareableLinkAPI = {
  create: async (data: {
    name: string;
    description?: string;
    expiresAt?: string;
    permissions?: {
      canSearch?: boolean;
      canAdd?: boolean;
    };
  }): Promise<ApiResponse> => {
    const response = await fetch('/api/shareable-links', {
      method: 'POST',
      headers: {
        ...tokenManager.getAuthHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    return response.json();
  },

  getAll: async (params: {
    page?: number;
    limit?: number;
  }): Promise<ApiResponse> => {
    const searchParams = new URLSearchParams();

    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());

    const response = await fetch(`/api/shareable-links?${searchParams}`, {
      headers: tokenManager.getAuthHeaders(),
    });

    return response.json();
  },

  validate: async (linkId: string): Promise<ApiResponse> => {
    const response = await fetch(`/api/shareable-links/${linkId}`);
    return response.json();
  }
};
