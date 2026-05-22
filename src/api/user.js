import request from '@/utils/request'

/**
 * 用户管理 API
 */

// 分页查询用户列表
export function getUserList(params) {
  return request.get('/api/system/users', { params })
}

// 查询所有用户
export function getAllUsers() {
  return request.get('/api/system/users/all')
}

// 查询用户详情
export function getUserDetail(id) {
  return request.get(`/api/system/users/${id}`)
}

// 创建用户
export function createUser(data) {
  return request.post('/api/system/users', data)
}

// 更新用户
export function updateUser(id, data) {
  return request.put(`/api/system/users/${id}`, data)
}

// 删除用户
export function deleteUser(id) {
  return request.delete(`/api/system/users/${id}`)
}

// 批量删除用户
export function batchDeleteUsers(ids) {
  return request.delete('/api/system/users/batch', { data: ids })
}

// 重置密码
export function resetPassword(id, newPassword) {
  return request.put(`/api/system/users/${id}/password`, null, {
    params: { newPassword }
  })
}

// 更新用户状态
export function updateUserStatus(id, status) {
  return request.put(`/api/system/users/${id}/status`, null, {
    params: { status }
  })
}
