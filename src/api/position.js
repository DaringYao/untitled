import request from '@/utils/request'

// 查询岗位列表
export function getPositionList(params) {
  return request({
    url: '/api/system/positions/page',
    method: 'get',
    params: params || {}
  })
}

// 获取所有岗位
export function getAllPositions() {
  return request({
    url: '/api/system/positions',
    method: 'get'
  })
}

// 根据部门ID查询岗位
export function getPositionsByDept(deptId) {
  return request({
    url: `/api/system/positions/dept/${deptId}`,
    method: 'get'
  })
}

// 查询岗位详情
export function getPosition(id) {
  return request({
    url: `/api/system/positions/${id}`,
    method: 'get'
  })
}

// 新增岗位
export function addPosition(data) {
  return request({
    url: '/api/system/positions',
    method: 'post',
    data
  })
}

// 修改岗位
export function updatePosition(id, data) {
  return request({
    url: `/api/system/positions/${id}`,
    method: 'put',
    data
  })
}

// 删除岗位
export function deletePosition(id) {
  return request({
    url: `/api/system/positions/${id}`,
    method: 'delete'
  })
}
