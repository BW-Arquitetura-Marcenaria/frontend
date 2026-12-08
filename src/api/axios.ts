import axios from "axios";

function getAuthToken(): string | null {
  try {
    // Prefer in-memory / sessionStorage, fallback to localStorage
    return localStorage.getItem("authToken") || sessionStorage.getItem("authToken") || null;
  } catch {
    return null;
  }
}

const axiosInstance = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE_URL as string) ?? "http://localhost:8081",
  withCredentials: true,
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token && config && config.headers) {
      // attach Authorization only when token is available (backend may prefer HttpOnly cookie)
      (config.headers as any)["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  response => response,
  error => {
    // The client chat can still load the human conversation when only the AI
    // history endpoint is unavailable, so let that view handle this response.
    if (error.response?.status === 401 && error.config?.url !== "/v1/chat/assistente" && typeof window !== "undefined") {
      window.dispatchEvent(new Event("bw:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
