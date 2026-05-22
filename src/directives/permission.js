import { useAuthStore } from '../store/modules/auth'

/**
 * 权限检查指令
 * 
 * 使用方式:
 * v-permission="'user:add'"           - 检查单个权限
 * v-permission="['user:add', 'user:edit']"  - 检查任意一个权限
 * v-permission.all="['user:add', 'user:edit']" - 检查所有权限
 * v-permission.role="'admin'"         - 检查角色
 */
export default {
  /**
   * 指令挂载时
   */
  mounted(el, binding) {
    checkPermission(el, binding)
  },
  
  /**
   * 组件更新时
   */
  updated(el, binding) {
    checkPermission(el, binding)
  }
}

/**
 * 检查权限
 */
function checkPermission(el, binding) {
  const authStore = useAuthStore()
  
  // 获取修饰符
  const modifiers = binding.modifiers
  const { value } = binding
  
  if (!value) {
    console.warn('v-permission 需要提供权限值')
    el.parentNode?.removeChild(el)
    return
  }
  
  let hasAccess = false
  
  // 检查是否是角色检查
  if (modifiers.role) {
    // v-permission.role="'admin'"
    const matchAll = modifiers.all
    hasAccess = authStore.hasRole(value, matchAll)
  } else {
    // v-permission="'user:add'" 或 v-permission="['user:add', 'user:edit']"
    const matchAll = modifiers.all
    hasAccess = authStore.hasPermission(value, matchAll)
  }
  
  // 如果没有权限，移除元素
  if (!hasAccess) {
    el.parentNode?.removeChild(el)
  }
}
