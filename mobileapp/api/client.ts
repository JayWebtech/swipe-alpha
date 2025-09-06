import { getCurrentConfig } from '@/config/extendedApi';
import { ApiResponse, ApiError } from './types';

class ApiClient {
  private baseURL: string;
  private timeout: number;

  constructor() {
    const config = getCurrentConfig();
    this.baseURL = config.baseURL;
    this.timeout = config.timeout;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add auth token if available
    // const token = getAuthToken(); // Implement this based on your auth system
    // if (token) {
    //   headers.Authorization = `Bearer ${token}`;
    // }

    return headers;
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    console.log(`🌐 API Request: ${options.method || 'GET'} ${url}`);

    try {
      // Create timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), this.timeout);
      });

      // Make the request with timeout
      const response = await Promise.race([
        fetch(url, {
          ...options,
          headers: {
            ...this.getHeaders(),
            ...options.headers,
          },
        }),
        timeoutPromise
      ]);

      // Handle HTTP errors
      if (!response.ok) {
        let errorData: any = {};
        try {
          errorData = await response.json();
        } catch {
          // Ignore JSON parse errors for error responses
        }

        const error: ApiError = {
          message: errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`,
          status: response.status,
          code: errorData.code,
        };

        console.error('🔴 API Error:', error);
        throw error;
      }

      // Parse response
      const data: ApiResponse<T> = await response.json();

      // Handle API-level errors
      if (!data.success) {
        const error: ApiError = {
          message: data.error || 'API request failed',
        };
        console.error('🔴 API Error:', error);
        throw error;
      }

      console.log('✅ API Success:', endpoint);
      return data.data;

    } catch (error) {
      // Handle network and other errors
      if (error instanceof Error) {
        if (error.message === 'Request timeout') {
          const timeoutError: ApiError = {
            message: 'Request timed out. Please check your connection.',
            code: 'TIMEOUT',
          };
          throw timeoutError;
        }
        if (error.message === 'Network request failed') {
          const networkError: ApiError = {
            message: 'Network error. Please check your connection.',
            code: 'NETWORK_ERROR',
          };
          throw networkError;
        }
      }

      // Re-throw API errors as-is
      if ((error as any).status || (error as any).code) {
        throw error;
      }

      // Handle unknown errors
      const unknownError: ApiError = {
        message: error instanceof Error ? error.message : 'Unknown error occurred',
        code: 'UNKNOWN_ERROR',
      };
      throw unknownError;
    }
  }

  // HTTP Methods
  async get<T>(endpoint: string, params?: Record<string, any>): Promise<T> {
    let url = endpoint;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, value.toString());
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    return this.makeRequest<T>(url, { method: 'GET' });
  }

  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.makeRequest<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.makeRequest<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(endpoint: string, data?: any): Promise<T> {
    return this.makeRequest<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.makeRequest<T>(endpoint, { method: 'DELETE' });
  }
}

// Create and export singleton instance
export const apiClient = new ApiClient();
