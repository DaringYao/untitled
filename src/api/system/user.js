import request from '@/utils/request'

/**
 * 用户管理 API
 */

// 获取用户列表
export function getUserList(params) {
  return request({
    url: '/system/user/list',
    method: 'get',
    params
  })
}

// 获取用户详情
export function getUserDetail(id) {
  return request({
    url: `/system/user/${id}`,
    method: 'get'
  })
}

// 创建用户
export function createUser(data) {
  return request({
    url: '/system/user',
    method: 'post',
    data
  })
}

// 更新用户
export function updateUser(id, data) {
  return request({
    url: `/system/user/${id}`,
    method: 'put',
    data
  })
}

// 删除用户
export function deleteUser(id) {
  return request({
    url: `/system/user/${id}`,
    method: 'delete'
  })
}

// 批量删除用户
export function batchDeleteUser(ids) {
  return request({
    url: '/system/user/batch',
    method: 'delete',
    data: { ids }
  })
}

// 重置密码
export function resetPassword(id, password) {
  return request({
    url: `/system/user/${id}/reset-password`,
    method: 'put',
    data: { password }
  })
}

// 更新用户状态
export function updateUserStatus(id, status) {
  return request({
    url: `/system/user/${id}/status`,
    method: 'put',
    data: { status }
  })
}
