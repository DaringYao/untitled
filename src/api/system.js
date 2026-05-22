import request from '@/utils/request'

/**
 * 系统设置 API
 */

// 获取系统设置
export function getSystemSettings() {
  return request({
    url: '/api/system/config/settings',
    method: 'get'
  })
}

// 保存系统设置
export function saveSystemSettings(data) {
  return request({
    url: '/api/system/config/settings',
    method: 'put',
    data
  })
}

// 根据分组获取配置
export function getSettingsByGroup(group) {
  return request({
    url: `/api/system/config/group/${group}`,
    method: 'get'
  })
}

// 保存分组配置
export function saveSettingsByGroup(group, data) {
  return request({
    url: `/api/system/config/group/${group}`,
    method: 'put',
    data
  })
}

// 根据配置键获取配置值
export function getConfigValue(key) {
  return request({
    url: `/api/system/config/value/${key}`,
    method: 'get'
  })
}

// 更新配置值
export function updateConfigValue(key, value) {
  return request({
    url: `/api/system/config/value/${key}`,
    method: 'put',
    data: { value }
  })
}
