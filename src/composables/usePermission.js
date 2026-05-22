import { computed } from 'vue'
import { useAuthStore } from '../store/modules/auth'

/**
 * 权限检查 Composable
 * 
 * 使用方式:
 * const { hasPermission, hasRole, isAdmin } = usePermission()
 */
export function usePermission() {
  const authStore = useAuthStore()
  
  /**
   * 检查是否拥有指定权限
   * @param {string|string[]} permission - 权限标识或权限数组
   * @param {boolean} [matchAll=false] - 是否需要匹配所有权限
   * @returns {import('vue').ComputedRef<boolean>}
   */
  const hasPermission = (permission, matchAll = false) => {
    return computed(() => authStore.hasPermission(permission, matchAll))
  }
  
  /**
   * 检查是否拥有指定角色
   * @param {string|string[]} role - 角色名称或角色数组
   * @param {boolean} [matchAll=false] - 是否需要匹配所有角色
   * @returns {import('vue').ComputedRef<boolean>}
   */
  const hasRole = (role, matchAll = false) => {
    return computed(() => authStore.hasRole(role, matchAll))
  }
  
  /**
   * 检查是否拥有任意一个权限
   * @param {string|string[]} permission
   * @returns {import('vue').ComputedRef<boolean>}
   */
  const hasAnyPermission = (permission) => {
    return computed(() => authStore.hasAnyPermission(permission))
  }
  
  /**
   * 检查是否拥有所有权限
   * @param {string|string[]} permission
   * @returns {import('vue').ComputedRef<boolean>}
   */
  const hasAllPermissions = (permission) => {
    return computed(() => authStore.hasAllPermissions(permission))
  }
  
  return {
    hasPermission,
    hasRole,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin: computed(() => authStore.isAdmin),
    roles: computed(() => authStore.roles),
    permissions: computed(() => authStore.permissions)
  }
}

/**
 * 角色检查 Composable
 * 
 * 使用方式:
 * const { isAdmin, isEditor, hasRole } = useRole()
 */
export function useRole() {
  const authStore = useAuthStore()
  
  /**
   * 检查是否是指定角色
   * @param {string} role - 角色名称
   * @returns {import('vue').ComputedRef<boolean>}
   */
  const isRole = (role) => {
    return computed(() => authStore.roles.includes(role))
  }
  
  return {
    isAdmin: computed(() => authStore.isAdmin),
    isUser: computed(() => authStore.roles.includes('user')),
    isVip: computed(() => authStore.roles.includes('vip')),
    isEditor: computed(() => authStore.roles.includes('editor')),
    isAuditor: computed(() => authStore.roles.includes('auditor')),
    isRole,
    roles: computed(() => authStore.roles)
  }
}

/**
 * 认证状态 Composable
 * 
 * 使用方式:
 * const { isLoggedIn, username, displayName } = useAuth()
 */
export function useAuth() {
  const authStore = useAuthStore()
  
  return {
    isLoggedIn: computed(() => authStore.isLoggedIn),
    username: computed(() => authStore.username),
    displayName: computed(() => authStore.displayName),
    avatar: computed(() => authStore.avatar),
    userInfo: computed(() => authStore.userInfo),
    token: computed(() => authStore.token)
  }
}
