import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  console.log('API Request:', {
    url: config.url,
    method: config.method,
    hasToken: !!token,
    token: token ? token.substring(0, 20) + '...' : 'No token'
  })

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    console.log('API Response:', {
      url: response.config.url,
      status: response.status,
      success: response.data?.success
    })
    return response
  },
  (error) => {
    console.error('API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
      requestData: error.config?.data
    })
    
    // Log chi tiết hơn cho lỗi 400
    if (error.response?.status === 400) {
      console.error('400 Bad Request Details:', {
        url: error.config?.url,
        requestBody: error.config?.data ? JSON.parse(error.config.data) : null,
        responseData: error.response?.data
      })
    }
    
    return Promise.reject(error)
  }
)

export default api
