import request from '@/utils/request'

// 查询登录日志列表
export function getLoginLogList(params) {
  return request({
    url: '/api/system/login-log/page',
    method: 'get',
    params: params || {}
  })
}
