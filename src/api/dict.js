import request from '@/utils/request'

// 查询字典列表
export function getDictList(params) {
  return request({
    url: '/api/system/dict/page',
    method: 'get',
    params: params || {}
  })
}

// 查询字典详情
export function getDictDetail(id) {
  return request({
    url: `/api/system/dict/${id}`,
    method: 'get'
  })
}

// 创建字典
export function createDict(data) {
  return request({
    url: '/api/system/dict',
    method: 'post',
    data
  })
}

// 更新字典
export function updateDict(id, data) {
  return request({
    url: `/api/system/dict/${id}`,
    method: 'put',
    data
  })
}

// 删除字典
export function deleteDict(id) {
  return request({
    url: `/api/system/dict/${id}`,
    method: 'delete'
  })
}

// 根据字典类型查询
export function getDictByType(dictType) {
  return request({
    url: `/api/system/dict/type/${dictType}`,
    method: 'get'
  })
}

// 检查字典键是否存在
export function checkDictKey(dictType, dictKey) {
  return request({
    url: '/api/system/dict/check-key',
    method: 'get',
    params: { dictType, dictKey }
  })
}

// 刷新指定字典类型的缓存
export function refreshDictCache(dictType) {
  return request({
    url: `/api/system/dict/refresh-cache/${dictType}`,
    method: 'post'
  })
}

// 刷新所有字典缓存
export function refreshAllDictCache() {
  return request({
    url: '/api/system/dict/refresh-all-cache',
    method: 'post'
  })
}
