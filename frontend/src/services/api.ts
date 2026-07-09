import axios from 'axios';

// Default to backend server running on port 8000
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject Groq API key dynamically if saved in localStorage
apiClient.interceptors.request.use((config) => {
  const customKey = localStorage.getItem('groq_api_key');
  if (customKey) {
    config.headers['X-Groq-Api-Key'] = customKey;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const apiService = {
  // Interactions REST CRUD
  getInteractions: async (params?: { doctor_name?: string; hospital?: string; specialization?: string }) => {
    const response = await apiClient.get('/api/interactions', { params });
    return response.data;
  },
  
  createInteraction: async (data: any) => {
    const response = await apiClient.post('/api/interactions', data);
    return response.data;
  },
  
  updateInteraction: async (id: number, data: any) => {
    const response = await apiClient.put(`/api/interactions/${id}`, data);
    return response.data;
  },
  
  deleteInteraction: async (id: number) => {
    const response = await apiClient.delete(`/api/interactions/${id}`);
    return response.data;
  },
  
  // AI Chat Extraction (Form assistant)
  extractChat: async (message: string, history: any[] = []) => {
    const response = await apiClient.post('/api/chat', { message, history });
    return response.data;
  },
  
  // LangGraph Chat Agent
  runAgent: async (message: string, sessionId: string, history: any[] = []) => {
    const response = await apiClient.post('/api/agent', { message, session_id: sessionId, history });
    return response.data;
  },
  
  // Follow-ups Recommendations
  getFollowups: async () => {
    const response = await apiClient.get('/api/followups');
    return response.data;
  },
  
  // Doctor Insights Dashboard
  getDoctorInsights: async (doctorName: string) => {
    const response = await apiClient.get(`/api/insights/${encodeURIComponent(doctorName)}`);
    return response.data;
  },
  
  // System Health Connections Check
  getHealth: async () => {
    const response = await apiClient.get('/api/health');
    return response.data;
  }
};

export default apiService;
