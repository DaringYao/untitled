/**
 * 权限常量定义
 * 
 * 命名规范: 模块:操作
 * 例如: user:add, user:edit, user:delete, user:view
 */

// ==================== 用户管理权限 ====================
export const USER_PERMISSIONS = {
  VIEW: 'user:view',           // 查看用户
  ADD: 'user:add',             // 添加用户
  EDIT: 'user:edit',           // 编辑用户
  DELETE: 'user:delete',       // 删除用户
  EXPORT: 'user:export',       // 导出用户
  IMPORT: 'user:import',       // 导入用户
  RESET_PWD: 'user:resetPwd'   // 重置密码
}

// ==================== 角色管理权限 ====================
export const ROLE_PERMISSIONS = {
  VIEW: 'role:view',           // 查看角色
  ADD: 'role:add',             // 添加角色
  EDIT: 'role:edit',           // 编辑角色
  DELETE: 'role:delete',       // 删除角色
  ASSIGN_PERM: 'role:assignPerm' // 分配权限
}

// ==================== 菜单管理权限 ====================
export const MENU_PERMISSIONS = {
  VIEW: 'menu:view',           // 查看菜单
  ADD: 'menu:add',             // 添加菜单
  EDIT: 'menu:edit',           // 编辑菜单
  DELETE: 'menu:delete'        // 删除菜单
}

// ==================== 知识管理权限 ====================
export const KNOWLEDGE_PERMISSIONS = {
  VIEW: 'knowledge:view',           // 查看知识
  ADD: 'knowledge:add',             // 添加知识
  EDIT: 'knowledge:edit',           // 编辑知识
  DELETE: 'knowledge:delete',       // 删除知识
  PUBLISH: 'knowledge:publish',     // 发布知识
  AUDIT: 'knowledge:audit',         // 审核知识
  EXPORT: 'knowledge:export',       // 导出知识
  IMPORT: 'knowledge:import'        // 导入知识
}

// ==================== 分类管理权限 ====================
export const CATEGORY_PERMISSIONS = {
  VIEW: 'category:view',       // 查看分类
  ADD: 'category:add',         // 添加分类
  EDIT: 'category:edit',       // 编辑分类
  DELETE: 'category:delete'    // 删除分类
}

// ==================== 标签管理权限 ====================
export const TAG_PERMISSIONS = {
  VIEW: 'tag:view',            // 查看标签
  ADD: 'tag:add',              // 添加标签
  EDIT: 'tag:edit',            // 编辑标签
  DELETE: 'tag:delete'         // 删除标签
}

// ==================== 评论管理权限 ====================
export const COMMENT_PERMISSIONS = {
  VIEW: 'comment:view',        // 查看评论
  DELETE: 'comment:delete',    // 删除评论
  AUDIT: 'comment:audit',      // 审核评论
  TOP: 'comment:top',          // 置顶评论
}

// ==================== 系统设置权限 ====================
export const SYSTEM_PERMISSIONS = {
  VIEW: 'system:view',         // 查看系统设置
  CONFIG: 'system:config',     // 配置系统
  MONITOR: 'system:monitor'    // 系统监控
}

// ==================== 监测管理权限 ====================
export const MONITOR_PERMISSIONS = {
  VIEW_TRACE: 'monitor:trace:view',     // 查看服务追踪
  VIEW_METRICS: 'monitor:metrics:view'  // 查看基础资源
}

// ==================== 所有权限汇总 ====================
export const ALL_PERMISSIONS = {
  ...USER_PERMISSIONS,
  ...ROLE_PERMISSIONS,
  ...MENU_PERMISSIONS,
  ...KNOWLEDGE_PERMISSIONS,
  ...CATEGORY_PERMISSIONS,
  ...TAG_PERMISSIONS,
  ...COMMENT_PERMISSIONS,
  ...SYSTEM_PERMISSIONS,
  ...MONITOR_PERMISSIONS
}

// ==================== 角色常量 ====================
export const ROLES = {
  ADMIN: 'admin',              // 管理员
  USER: 'user',                // 普通用户
  VIP: 'vip',                  // VIP用户
  EDITOR: 'editor',            // 编辑者
  AUDITOR: 'auditor'           // 审核者
}

/**
 * 根据模块获取权限列表
 * @param {string} module - 模块名称 (user, role, menu, knowledge, etc.)
 * @returns {string[]} 权限数组
 */
export function getPermissionsByModule(module) {
  const moduleMap = {
    user: USER_PERMISSIONS,
    role: ROLE_PERMISSIONS,
    menu: MENU_PERMISSIONS,
    knowledge: KNOWLEDGE_PERMISSIONS,
    category: CATEGORY_PERMISSIONS,
    tag: TAG_PERMISSIONS,
    comment: COMMENT_PERMISSIONS,
    system: SYSTEM_PERMISSIONS,
    monitor: MONITOR_PERMISSIONS
  }
  
  const permissions = moduleMap[module]
  if (!permissions) {
    console.warn(`未找到模块: ${module}`)
    return []
  }
  
  return Object.values(permissions)
}

/**
 * 检查权限是否有效
 * @param {string} permission - 权限标识
 * @returns {boolean}
 */
export function isValidPermission(permission) {
  return Object.values(ALL_PERMISSIONS).includes(permission)
}
