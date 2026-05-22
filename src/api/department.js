import request from '@/utils/request'

// 查询所有部门（树形结构）
export function getDepartmentList() {
  return request({
    url: '/api/system/departments',
    method: 'get'
  })
}

// 查询部门详情
export function getDepartmentDetail(id) {
  return request({
    url: `/api/system/departments/${id}`,
    method: 'get'
  })
}

// 根据父级ID查询子部门
export function getChildrenByParentId(parentId) {
  return request({
    url: `/api/system/departments/children/${parentId}`,
    method: 'get'
  })
}

// 创建部门
export function createDepartment(data) {
  return request({
    url: '/api/system/departments',
    method: 'post',
    data
  })
}

// 更新部门
export function updateDepartment(id, data) {
  return request({
    url: `/api/system/departments/${id}`,
    method: 'put',
    data
  })
}

// 删除部门
export function deleteDepartment(id) {
  return request({
    url: `/api/system/departments/${id}`,
    method: 'delete'
  })
}

// 检查部门编码是否存在
export function checkDepartmentCode(code) {
  return request({
    url: '/api/system/departments/check-code',
    method: 'get',
    params: { code }
  })
}
