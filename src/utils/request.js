import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

const service = axios.create({
    baseURL: import.meta.env.VITE_APP_API_BASE_URL || 'http://127.0.0.1:18080/',
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json;charset=utf-8'
    }
})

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
    error => {
        console.error('响应错误:', error)
        
        if (error.response) {
            switch (error.response.status) {
                case 401:
                    // token 过期或无效，清除本地存储并跳转到登录页
                    ElMessage.error('认证失败，请重新登录')
                    localStorage.removeItem('token')
                    localStorage.removeItem('userInfo')
                    router.push('/login')
                    break
                case 403:
                    ElMessage.error('没有权限访问')
                    break
                case 404:
                    ElMessage.error('请求的资源不存在')
                    break
                case 500:
                    ElMessage.error('服务器错误')
                    break
                default:
                    ElMessage.error(error.response.data.message || '请求失败')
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
    post(url, data = {}) {
        return service.post(url, data).then(res => res.data)
    },
    put(url, data = {}) {
        return service.put(url, data).then(res => res.data)
    },
    delete(url) {
        return service.delete(url).then(res => res.data)
    }
}