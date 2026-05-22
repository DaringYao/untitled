# 权限系统使用文档

## 📚 目录结构

```
src/
├── store/modules/auth.js           # 认证 Store（包含权限管理）
├── directives/permission.js        # 权限指令
├── composables/usePermission.js    # 权限 Composable
├── constants/permissions.js        # 权限常量定义
└── views/examples/PermissionDemo.vue # 使用示例
```

## 🎯 核心功能

### 1. 权限 Store (auth.js)

管理用户认证状态和权限信息。

**状态：**
- `token` - 访问令牌
- `userInfo` - 用户信息
- `permissions` - 权限列表
- `isLoggedIn` - 是否登录
- `isAdmin` - 是否管理员

**方法：**
```javascript
import { useAuthStore } from '@/store/modules/auth'

const authStore = useAuthStore()

// 登录成功后设置状态
authStore.setAuth({
  token: 'xxx',
  userInfo: { ... },
  permissions: ['user:view', 'user:add']
})

// 检查权限
authStore.hasPermission('user:add')                    // 单个权限
authStore.hasPermission(['user:add', 'user:edit'])     // 任意一个
authStore.hasPermission(['user:add', 'user:edit'], true) // 所有权限

// 检查角色
authStore.hasRole('admin')
authStore.hasRole(['admin', 'editor'], true) // 需要同时拥有
```

### 2. v-permission 指令

用于按钮级别的权限控制。

**使用方式：**

```vue
<template>
  <!-- 检查单个权限 -->
  <el-button v-permission="'user:add'">
    添加用户
  </el-button>
  
  <!-- 检查任意一个权限 -->
  <el-button v-permission="['user:delete', 'user:edit']">
    删除或编辑
  </el-button>
  
  <!-- 检查所有权限 -->
  <el-button v-permission.all="['user:export', 'user:import']">
    导入导出
  </el-button>
  
  <!-- 检查角色 -->
  <el-button v-permission.role="'admin'">
    管理员功能
  </el-button>
  
  <!-- 检查所有角色 -->
  <el-button v-permission.role.all="['admin', 'editor']">
    需要管理员和编辑者角色
  </el-button>
</template>
```

**原理：** 如果没有权限，元素会从 DOM 中移除。

### 3. usePermission Composable

在 setup 中使用权限检查。

```vue
<script setup>
import { computed } from 'vue'
import { usePermission, useRole, useAuth } from '@/composables/usePermission'

// 权限检查
const { hasPermission, hasRole, isAdmin } = usePermission()

// 角色检查
const { isAdmin: isAdm, isUser, isEditor } = useRole()

// 认证状态
const { isLoggedIn, username, displayName } = useAuth()

// 在模板中使用
const canAdd = computed(() => hasPermission('user:add').value)
const canDelete = computed(() => hasPermission('user:delete').value)
</script>

<template>
  <el-button v-if="canAdd">添加</el-button>
  <div v-if="isAdmin">管理员内容</div>
</template>
```

### 4. 权限常量

定义所有权限标识。

```javascript
import { 
  USER_PERMISSIONS, 
  KNOWLEDGE_PERMISSIONS,
  ROLES 
} from '@/constants/permissions'

// 使用常量
authStore.hasPermission(USER_PERMISSIONS.ADD)
authStore.hasRole(ROLES.ADMIN)
```

**命名规范：** `模块:操作`
- `user:add` - 添加用户
- `user:edit` - 编辑用户
- `user:delete` - 删除用户
- `knowledge:publish` - 发布知识

## 📋 路由权限控制

在路由 meta 中配置权限：

```javascript
const routes = [
  {
    path: '/system/users',
    component: () => import('@/views/system/Users.vue'),
    meta: { 
      title: '用户管理',
      requiresAuth: true,
      permissions: 'user:view',  // 需要此权限
      matchAll: false             // false=任意一个，true=所有
    }
  },
  {
    path: '/system/roles',
    meta: { 
      permissions: ['role:view', 'role:edit'],
      matchAll: true  // 需要同时拥有两个权限
    }
  }
]
```

**路由守卫自动检查权限**，没有权限会跳转到 `/403` 页面。

## 🔧 实际使用场景

### 场景 1: 按钮权限控制

```vue
<template>
  <el-table :data="users">
    <el-table-column label="操作">
      <template #default="{ row }">
        <!-- 使用指令 -->
        <el-button v-permission="'user:edit'" @click="editUser(row)">
          编辑
        </el-button>
        
        <el-button v-permission="'user:delete'" @click="deleteUser(row)">
          删除
        </el-button>
        
        <!-- 使用 Composable -->
        <el-button v-if="canResetPwd" @click="resetPwd(row)">
          重置密码
        </el-button>
      </template>
    </el-table-column>
  </el-table>
</template>

<script setup>
import { computed } from 'vue'
import { usePermission } from '@/composables/usePermission'
import { USER_PERMISSIONS } from '@/constants/permissions'

const { hasPermission } = usePermission()

const canResetPwd = computed(() => 
  hasPermission(USER_PERMISSIONS.RESET_PWD).value
)
</script>
```

### 场景 2: 菜单权限控制

```vue
<template>
  <el-menu>
    <el-menu-item 
      v-permission="'knowledge:view'"
      index="/knowledge"
    >
      知识管理
    </el-menu-item>
    
    <el-menu-item 
      v-permission="'user:view'"
      index="/system/users"
    >
      用户管理
    </el-menu-item>
  </el-menu>
</template>
```

### 场景 3: 页面内容权限

```vue
<template>
  <div>
    <!-- 管理员专属内容 -->
    <div v-if="isAdmin">
      <el-alert type="danger">管理员面板</el-alert>
    </div>
    
    <!-- 有审核权限的用户可见 -->
    <div v-if="hasAuditPermission">
      <el-badge :value="pendingCount">
        <el-button>待审核</el-button>
      </el-badge>
    </div>
    
    <!-- 使用指令控制整块内容 -->
    <div v-permission="'knowledge:audit'">
      <h3>审核队列</h3>
      <!-- 审核列表 -->
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { usePermission } from '@/composables/usePermission'

const { hasPermission, isAdmin } = usePermission()

const hasAuditPermission = computed(() =>
  hasPermission(['knowledge:audit', 'comment:audit']).value
)
</script>
```

### 场景 4: 编程式权限检查

```javascript
import { useAuthStore } from '@/store/modules/auth'
import { ElMessage } from 'element-plus'

const authStore = useAuthStore()

function deleteUser(userId) {
  if (!authStore.hasPermission('user:delete')) {
    ElMessage.error('您没有删除用户的权限')
    return
  }
  
  // 执行删除操作
  // ...
}
```

## 🎨 角色系统

预定义角色：
- `admin` - 管理员（拥有所有权限）
- `user` - 普通用户
- `editor` - 编辑者
- `auditor` - 审核者

```javascript
const { hasRole, isAdmin } = usePermission()

// 检查角色
if (isAdmin.value) {
  // 管理员逻辑
}

if (hasRole('editor').value) {
  // 编辑者逻辑
}
```

**注意：** 管理员角色（admin/ROLE_ADMIN）自动拥有所有权限。

## 🔐 权限数据格式

后端返回的用户信息格式：

```json
{
  "userId": 1,
  "username": "admin",
  "roles": ["admin"],
  "permissions": [
    "user:view",
    "user:add",
    "user:edit",
    "user:delete",
    "knowledge:view",
    "knowledge:add"
  ]
}
```

登录时自动保存：

```javascript
authStore.setAuth({
  token: response.accessToken,
  userInfo: response.userInfo,
  permissions: response.permissions || []
})
```

## 📝 最佳实践

1. **使用常量**：权限标识使用常量，避免硬编码
2. **指令优先**：按钮级权限优先使用 `v-permission` 指令
3. **Composable**：复杂逻辑使用 `usePermission()`
4. **管理员特权**：管理员自动拥有所有权限，无需特殊处理
5. **路由配置**：敏感页面在路由 meta 中配置权限
6. **权限粒度**：根据业务需求合理划分权限粒度

## 🚀 扩展权限

添加新的权限模块：

```javascript
// constants/permissions.js
export const ORDER_PERMISSIONS = {
  VIEW: 'order:view',
  ADD: 'order:add',
  EDIT: 'order:edit',
  DELETE: 'order:delete',
  EXPORT: 'order:export'
}

// 添加到 ALL_PERMISSIONS
export const ALL_PERMISSIONS = {
  // ...existing
  ...ORDER_PERMISSIONS
}
```

## ⚠️ 注意事项

1. 权限检查只在**前端 UI 层**，**后端必须进行权限验证**
2. 管理员角色（admin）自动通过所有权限检查
3. 权限数据在登录时从服务器获取并缓存
4. 登出时会自动清除所有权限信息

## 📖 完整示例

查看完整示例：`src/views/examples/PermissionDemo.vue`

---

**有问题？** 查看代码注释或联系开发团队。
