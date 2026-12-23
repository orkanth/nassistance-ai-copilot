export const environment = {
  production: true,
  apiUrl: 'https://api.nedassist.ai/api',
  appName: 'NedAssist',
  version: '1.0.0',
  features: {
    aiAssistant: true,
    reports: true,
    knowledgeCenter: true,
  },
  auth: {
    tokenKey: 'access_token',
    refreshTokenKey: 'refresh_token',
  },
  pagination: {
    defaultPageSize: 10,
    maxPageSize: 100,
  },
  chart: {
    colors: {
      primary: '#6366f1',
      success: '#10b981',
      warning: '#f59e0b',
      danger: '#ef4444',
      info: '#06b6d4',
      purple: '#8b5cf6',
    },
  },
};