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
    return request.get('/system/api/user/info')
}
