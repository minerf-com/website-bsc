interface RequestOptions {
  url: string;
  method: 'get' | 'post' | 'put' | 'delete' | 'patch';
  data?: any;
  headers?: Record<string, string>;
}

interface RequestResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
}

const request = async <T = any>(options: RequestOptions): Promise<RequestResponse<T>> => {
  const { url, method, data, headers = {} } = options;

  // Get token from localStorage if available
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  headers['Content-Type'] = 'application/json';

  const config: RequestInit = {
    method: method.toUpperCase(),
    headers,
  };

  if (data && method !== 'get') {
    config.body = JSON.stringify(data);
  }

  try {
    const response = await fetch(url, config);
    
    let responseData;
    try {
      responseData = await response.json();
    } catch {
      responseData = null;
    }

    if (!response.ok) {
      throw new Error(responseData?.message || `HTTP error! status: ${response.status}`);
    }

    return {
      data: responseData,
      status: response.status,
      statusText: response.statusText,
    };
  } catch (error) {
    console.error('Request failed:', error);
    throw error;
  }
};

export default request; 