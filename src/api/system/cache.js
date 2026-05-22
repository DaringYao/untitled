import request from '@/utils/request'

/**
 * 缓存管理 API
 */

// 获取缓存统计
export function getCacheStats() {
  return request({
    url: '/system/cache/stats',
    method: 'get'
  })
}

// 获取缓存列表
export function getCacheList(params) {
  return request({
    url: '/system/cache/list',
    method: 'get',
    params
  })
}

// 清理指定缓存
export function clearCache(cacheKey) {
  return request({
    url: `/system/cache/${cacheKey}`,
    method: 'delete'
  })
}

// 批量清理缓存
export function batchClearCache(cacheKeys) {
  return request({
    url: '/system/cache/batch',
    method: 'delete',
    data: cacheKeys
  })
}

// 清理所有缓存
export function clearAllCache() {
  return request({
    url: '/system/cache/clearAll',
    method: 'delete'
  })
}

// 刷新缓存
export function refreshCache() {
  return request({
    url: '/system/cache/refresh',
    method: 'post'
  })
}
