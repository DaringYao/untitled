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
        // 使用 service 实例，会经过响应拦截器处理
        const response = await service.post(
            '/api/auth/refresh',
            null,
            {
                headers: {
                    'Authorization': `Bearer ${refreshTokenStr}`
                }
            }
        )
        // 响应拦截器已经返回了 data
        return response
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
        // 后端返回格式：{ code: 200, message: 'success', data: {...} }
        const res = response.data
        
        // 判断业务状态码
        if (res.code === 200) {
            // 成功，返回 data 字段
            return res.data
        } else {
            // 业务错误
            // 登录接口不在这里显示错误，让登录页面自己处理
            const isLoginRequest = response.config.url.includes('/api/auth/login')
            
            if (!isLoginRequest) {
                ElMessage.error(res.message || '请求失败')
            }
            
            return Promise.reject(new Error(res.message || '请求失败'))
        }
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
            
            // 尝试提取后端 GhostResult 中的错误消息
            const resData = error.response.data
            const backendMsg = (resData && resData.code && resData.message) ? resData.message : null
            
            switch (error.response.status) {
                case 400:
                    ElMessage.error(backendMsg || '请求参数错误')
                    break
                case 403:
                    ElMessage.error('没有权限访问')
                    break
                case 404:
                    ElMessage.error(backendMsg || '请求的资源不存在')
                    break
                case 423:  // LOCKED
                    // 由登录页面处理锁定信息
                    break
                case 500:
                    ElMessage.error(backendMsg || '服务器错误')
                    break
                default:
                    if (backendMsg) {
                        ElMessage.error(backendMsg)
                    }
                    break
            }
        } else {
            ElMessage.error('网络错误，请检查网络连接')
        }
        
        return Promise.reject(error)
    }
)

// 创建一个可以直接调用的函数
const request = (config) => {
    return service(config)
}

// 添加便捷方法
// 注意：响应拦截器已经返回了 res.data，这里直接返回即可
request.get = (url, params = {}) => {
    return service.get(url, { params })
}

request.post = (url, data = {}, cfg = {}) => {
    return service.post(url, data, cfg)
}

request.put = (url, data = {}, cfg = {}) => {
    return service.put(url, data, cfg)
}

request.delete = (url) => {
    return service.delete(url)
}

export default request