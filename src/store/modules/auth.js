import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/**
 * 用户认证 Store
 * 管理登录状态、token、用户信息、权限等
 */
export const useAuthStore = defineStore('auth', () => {
  // ==================== 状态 ====================
  const token = ref(localStorage.getItem('token') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('userInfo') || 'null'))
  const permissions = ref(JSON.parse(localStorage.getItem('permissions') || '[]'))
  
  // ==================== 计算属性 ====================
  
  /**
   * 是否已登录
   */
  const isLoggedIn = computed(() => !!token.value)
  
  /**
   * 用户名
   */
  const username = computed(() => userInfo.value?.username || '')
  
  /**
   * 用户角色列表
   */
  const roles = computed(() => userInfo.value?.roles || [])
  
  /**
   * 是否是管理员
   */
  const isAdmin = computed(() => roles.value.includes('admin') || roles.value.includes('ROLE_ADMIN'))
  
  /**
   * 用户显示名称
   */
  const displayName = computed(() => {
    if (userInfo.value?.name) return userInfo.value.name
    if (userInfo.value?.username) return userInfo.value.username
    return '访客'
  })
  
  /**
   * 用户头像
   */
  const avatar = computed(() => userInfo.value?.avatar || '')
  
  // ==================== 权限检查方法 ====================
  
  /**
   * 检查是否拥有指定角色
   * @param {string|string[]} role - 角色名称或角色数组
   * @param {boolean} [matchAll=false] - 是否需要匹配所有角色
   * @returns {boolean}
   */
  function hasRole(role, matchAll = false) {
    if (!role) return false
    
    // 管理员拥有所有权限
    if (isAdmin.value) return true
    
    const roleArray = Array.isArray(role) ? role : [role]
    
    if (matchAll) {
      // 需要匹配所有角色
      return roleArray.every(r => roles.value.includes(r))
    } else {
      // 匹配任意一个角色即可
      return roleArray.some(r => roles.value.includes(r))
    }
  }
  
  /**
   * 检查是否拥有指定权限
   * @param {string|string[]} permission - 权限标识或权限数组
   * @param {boolean} [matchAll=false] - 是否需要匹配所有权限
   * @returns {boolean}
   */
  function hasPermission(permission, matchAll = false) {
    if (!permission) return false
    
    // 管理员拥有所有权限
    if (isAdmin.value) return true
    
    const permArray = Array.isArray(permission) ? permission : [permission]
    
    if (matchAll) {
      // 需要匹配所有权限
      return permArray.every(p => permissions.value.includes(p))
    } else {
      // 匹配任意一个权限即可
      return permArray.some(p => permissions.value.includes(p))
    }
  }
  
  /**
   * 检查是否拥有任意一个权限
   * @param {string|string[]} permission - 权限标识或权限数组
   * @returns {boolean}
   */
  function hasAnyPermission(permission) {
    return hasPermission(permission, false)
  }
  
  /**
   * 检查是否拥有所有权限
   * @param {string|string[]} permission - 权限标识或权限数组
   * @returns {boolean}
   */
  function hasAllPermissions(permission) {
    return hasPermission(permission, true)
  }
  
  // ==================== 认证方法 ====================
  
  /**
   * 登录成功后的状态更新
   * @param {Object} data - 认证数据 { token, userInfo, permissions }
   */
  function setAuth(data) {
    token.value = data.token
    userInfo.value = data.userInfo
    permissions.value = data.permissions || []
    
    // 持久化到 localStorage
    localStorage.setItem('token', data.token)
    localStorage.setItem('userInfo', JSON.stringify(data.userInfo))
    localStorage.setItem('permissions', JSON.stringify(permissions.value))
  }
  
  /**
   * 更新用户信息
   * @param {Object} info - 用户信息
   */
  function updateUserInfo(info) {
    userInfo.value = { ...userInfo.value, ...info }
    localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
  }
  
  /**
   * 更新权限列表
   * @param {string[]} perms - 权限列表
   */
  function updatePermissions(perms) {
    permissions.value = perms
    localStorage.setItem('permissions', JSON.stringify(perms))
  }
  
  /**
   * 加载用户权限（从服务器获取）
   */
  async function loadPermissions() {
    try {
      // 这里可以调用 API 获取用户权限
      // const response = await getUserPermissions()
      // permissions.value = response.permissions
      
      // 暂时从 userInfo 中获取
      if (userInfo.value?.permissions) {
        permissions.value = userInfo.value.permissions
        localStorage.setItem('permissions', JSON.stringify(permissions.value))
      }
    } catch (error) {
      console.error('加载权限失败:', error)
    }
  }
  
  /**
   * 登出 - 清除所有认证状态
   */
  function logout() {
    token.value = ''
    userInfo.value = null
    permissions.value = []
    
    // 清除本地存储
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    localStorage.removeItem('permissions')
  }
  
  /**
   * 清除认证状态（不跳转）
   */
  function clearAuth() {
    logout()
  }
  
  return {
    // 状态
    token,
    userInfo,
    permissions,
    // 计算属性
    isLoggedIn,
    username,
    roles,
    isAdmin,
    displayName,
    avatar,
    // 权限检查
    hasRole,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    // 认证方法
    setAuth,
    updateUserInfo,
    updatePermissions,
    loadPermissions,
    logout,
    clearAuth
  }
})
