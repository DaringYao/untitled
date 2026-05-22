import request from '@/utils/request'

/**
 * 岗位管理 API
 */

// 获取岗位列表
export function getPostList(params) {
  return request({
    url: '/system/post/list',
    method: 'get',
    params
  })
}

// 创建岗位
export function createPost(data) {
  return request({
    url: '/system/post',
    method: 'post',
    data
  })
}

// 更新岗位
export function updatePost(id, data) {
  return request({
    url: `/system/post/${id}`,
    method: 'put',
    data
  })
}

// 删除岗位
export function deletePost(id) {
  return request({
    url: `/system/post/${id}`,
    method: 'delete'
  })
}
