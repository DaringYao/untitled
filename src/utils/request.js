import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

const service = axios.create({
    baseURL: '',  // 使用Vite代理，无需配置baseURL
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json;charset=utf-8'
    }
})

// 是否正在刷新token
let isRefreshing = false
// 重试队列
let retryQueue = []

// 刷新token
const refreshToken = async () => {
    const refreshTokenStr = localStorage.getItem('refreshToken')
    if (!refreshTokenStr) {
        return null
    }
    
    try {
        const response = await axios.post(
            '/api/auth/refresh',
            null,
            {
                headers: {
                    'Authorization': `Bearer ${refreshTokenStr}`
                }
            }
        )
        return response.data
    } catch (error) {
        return null
    }
}

// 请求拦截器
service.interceptors.request.use(
    config => {
        // 从 localStorage 获取 token
        const token = localStorage.getItem('token')
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`
        }
        return config
    },
    error => {
        console.error('请求错误:', error)
        return Promise.reject(error)
    }
)

// 响应拦截器
service.interceptors.response.use(
    response => {
        return response
    },
    async error => {
        console.error('响应错误:', error)
        
        const originalRequest = error.config
        
        if (error.response) {
            // 401处理：尝试刷新token
            if (error.response.status === 401 && !originalRequest._retry) {
                // 如果是登录或刷新接口，直接返回错误
                if (originalRequest.url.includes('/api/auth/login') || 
                    originalRequest.url.includes('/api/auth/refresh')) {
                    return Promise.reject(error)
                }
                
                if (isRefreshing) {
                    // 如果正在刷新，将请求加入队列
                    return new Promise((resolve, reject) => {
                        retryQueue.push({ resolve, reject, config: originalRequest })
                    })
                }
                
                originalRequest._retry = true
                isRefreshing = true
                
                try {
                    const result = await refreshToken()
                    
                    if (result && result.accessToken) {
                        // 刷新成功，更新token
                        localStorage.setItem('token', result.accessToken)
                        
                        // 重试队列中的请求
                        retryQueue.forEach(({ resolve, config }) => {
                            config.headers['Authorization'] = `Bearer ${result.accessToken}`
                            resolve(service(config))
                        })
                        retryQueue = []
                        
                        // 重试当前请求
                        originalRequest.headers['Authorization'] = `Bearer ${result.accessToken}`
                        return service(originalRequest)
                    } else {
                        throw new Error('刷新token失败')
                    }
                } catch (refreshError) {
                    // 刷新失败，清除登录状态
                    retryQueue.forEach(({ reject }) => reject(refreshError))
                    retryQueue = []
                    
                    ElMessage.error('登录已过期，请重新登录')
                    localStorage.removeItem('token')
                    localStorage.removeItem('refreshToken')
                    localStorage.removeItem('userInfo')
                    router.push('/login')
                    return Promise.reject(refreshError)
                } finally {
                    isRefreshing = false
                }
            }
            
            switch (error.response.status) {
                case 403:
                    ElMessage.error('没有权限访问')
                    break
                case 404:
                    ElMessage.error('请求的资源不存在')
                    break
                case 423:  // LOCKED
                    ElMessage.error(error.response.data.message || '账号已被锁定')
                    break
                case 500:
                    ElMessage.error('服务器错误')
                    break
                default:
                    // 不在这里显示错误，让调用方处理
                    break
            }
        } else {
            ElMessage.error('网络错误，请检查网络连接')
        }
        
        return Promise.reject(error)
    }
)

export default {
    get(url, params = {}) {
        return service.get(url, { params }).then(res => res.data)
    },
    post(url, data = {}, config = {}) {
        return service.post(url, data, config).then(res => res.data)
    },
    put(url, data = {}) {
        return service.put(url, data).then(res => res.data)
    },
    delete(url) {
        return service.delete(url).then(res => res.data)
    }
}