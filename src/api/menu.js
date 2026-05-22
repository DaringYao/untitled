import request from '@/utils/request'

/**
 * 菜单管理 API
 */

// 查询所有菜单
export function getMenuList() {
  return request.get('/api/system/menus')
}

// 查询菜单详情
export function getMenuDetail(id) {
  return request.get(`/api/system/menus/${id}`)
}

// 根据父级ID查询子菜单
export function getMenuChildren(parentId) {
  return request.get(`/api/system/menus/children/${parentId}`)
}

// 创建菜单
export function createMenu(data) {
  return request.post('/api/system/menus', data)
}

// 更新菜单
export function updateMenu(id, data) {
  return request.put(`/api/system/menus/${id}`, data)
}

// 删除菜单
export function deleteMenu(id) {
  return request.delete(`/api/system/menus/${id}`)
}

// 检查菜单编码是否存在
export function checkMenuCode(code) {
  return request.get('/api/system/menus/check-code', { params: { code } })
}
