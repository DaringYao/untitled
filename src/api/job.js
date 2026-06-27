import request from '@/utils/request'

// ==================== 任务管理 ====================

export function getJobList(params) {
  return request.get('/api/job', params)
}

export function getJobDetail(id) {
  return request.get(`/api/job/${id}`)
}

export function createJob(data) {
  return request.post('/api/job', data)
}

export function updateJob(id, data) {
  return request.put(`/api/job/${id}`, data)
}

export function deleteJob(id) {
  return request.delete(`/api/job/${id}`)
}

export function startJob(id) {
  return request.put(`/api/job/${id}/start`)
}

export function stopJob(id) {
  return request.put(`/api/job/${id}/stop`)
}

export function triggerJob(id) {
  return request.post(`/api/job/${id}/trigger`)
}

// ==================== 处理器 & Dashboard ====================

export function getHandlers() {
  return request.get('/api/job/handlers')
}

export function getDashboard() {
  return request.get('/api/job/dashboard')
}

export function getChartInfo() {
  return request.get('/api/job/chart')
}

export function getSchedulerStatus() {
  return request.get('/api/job/status')
}

// ==================== 执行日志 ====================

export function getJobLogList(params) {
  return request.get('/api/job/log', params)
}

export function getJobLogDetail(id) {
  return request.get(`/api/job/log/${id}`)
}

export function cleanJobLogs(days) {
  return request.delete(`/api/job/log/clean?days=${days}`)
}

export function getJobStatistics(jobId) {
  return request.get(`/api/job/log/statistics/${jobId}`)
}

export function getLogReport(days) {
  return request.get('/api/job/log/report', { days })
}

export function refreshLogReport() {
  return request.post('/api/job/log/report/refresh')
}

// ==================== 分组管理 ====================

export function getAllGroups() {
  return request.get('/api/job/group/all')
}

export function getGroupList(params) {
  return request.get('/api/job/group', params)
}

export function getGroupDetail(id) {
  return request.get(`/api/job/group/${id}`)
}

export function createGroup(data) {
  return request.post('/api/job/group', data)
}

export function updateGroup(id, data) {
  return request.put(`/api/job/group/${id}`, data)
}

export function deleteGroup(id) {
  return request.delete(`/api/job/group/${id}`)
}

// ==================== 审计日志 ====================

export function getAuditList(params) {
  return request.get('/api/job/audit', params)
}

export function cleanAuditLogs(days) {
  return request.delete(`/api/job/audit/clean?days=${days}`)
}

// ==================== 告警台账 ====================

export function getAlertList(params) {
  return request.get('/api/job/alert', params)
}

export function getAlertDetail(id) {
  return request.get(`/api/job/alert/${id}`)
}

export function handleAlert(id, alertStatus, handleUser, handleRemark) {
  return request.put(`/api/job/alert/${id}/handle`, null, {
    params: { alertStatus, handleUser, handleRemark }
  })
}

export function cleanAlerts(days) {
  return request.delete(`/api/job/alert/clean?days=${days}`)
}
