import request from '@/utils/request'

/**
 * 用户登录
 * @param {Object} data - 登录数据 { username, password }
 * @returns {Promise}
 */
export function login(data) {
    return request.post('/api/auth/login', data)
}

/**
 * 刷新Token
 * @param {string} refreshToken - 刷新令牌
 * @returns {Promise}
 */
export function refreshToken(refreshToken) {
    return request.post('/api/auth/refresh', null, {
        headers: {
            'Authorization': `Bearer ${refreshToken}`
        }
    })
}

/**
 * 验证 token
 * @returns {Promise}
 */
export function validateToken() {
    return request.get('/api/auth/validate')
}

/**
 * 获取用户信息
 * @returns {Promise}
 */
export function getUserInfo() {
    return request.get('/api/auth/userinfo')
}

/**
 * 用户登出
 * @returns {Promise}
 */
export function logout() {
    return request.post('/api/auth/logout')
}

/**
 * 清除本地登录状态
 */
export function clearAuthState() {
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('userInfo')
}
