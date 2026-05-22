<!-- 权限系统使用示例 -->
<template>
  <div class="permission-demo">
    <h2>权限系统使用示例</h2>

    <!-- ==================== 1. 指令方式 ==================== -->
    <section>
      <h3>1. v-permission 指令</h3>
      
      <!-- 检查单个权限 -->
      <el-button v-permission="'user:add'" type="primary">
        添加用户 (需要 user:add 权限)
      </el-button>
      
      <el-button v-permission="'user:edit'" type="success">
        编辑用户 (需要 user:edit 权限)
      </el-button>
      
      <!-- 检查任意一个权限 -->
      <el-button v-permission="['user:delete', 'user:resetPwd']" type="danger">
        删除或重置密码 (需要任一权限)
      </el-button>
      
      <!-- 检查所有权限 -->
      <el-button v-permission.all="['user:export', 'user:import']" type="warning">
        导入导出 (需要所有权限)
      </el-button>
      
      <!-- 检查角色 -->
      <el-button v-permission.role="'admin'" type="info">
        管理员功能 (需要 admin 角色)
      </el-button>
    </section>

    <!-- ==================== 2. Composable 方式 ==================== -->
    <section>
      <h3>2. usePermission Composable</h3>
      
      <!-- 按钮显示控制 -->
      <el-button v-if="canAddUser" type="primary">
        添加用户
      </el-button>
      
      <el-button v-if="canDeleteUser" type="danger">
        删除用户
      </el-button>
      
      <!-- 条件渲染 -->
      <div v-if="isAdmin">
        <el-tag type="danger">管理员专属内容</el-tag>
      </div>
      
      <div v-if="hasAuditPermission">
        <el-tag type="success">审核功能</el-tag>
      </div>
    </section>

    <!-- ==================== 3. 路由元信息 ==================== -->
    <section>
      <h3>3. 路由权限控制</h3>
      <p>在路由配置中使用 meta.permissions</p>
      <el-button @click="navigateToUserManage" type="primary">
        进入用户管理
      </el-button>
    </section>

    <!-- ==================== 4. 权限状态展示 ==================== -->
    <section>
      <h3>4. 当前用户权限信息</h3>
      <el-descriptions :column="1" border>
        <el-descriptions-item label="用户名">{{ username }}</el-descriptions-item>
        <el-descriptions-item label="是否登录">{{ isLoggedIn ? '是' : '否' }}</el-descriptions-item>
        <el-descriptions-item label="是否管理员">{{ isAdmin ? '是' : '否' }}</el-descriptions-item>
        <el-descriptions-item label="角色列表">
          <el-tag v-for="role in roles" :key="role" style="margin-right: 5px;">
            {{ role }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="权限列表">
          <el-tag v-for="perm in permissions" :key="perm" type="success" style="margin-right: 5px;">
            {{ perm }}
          </el-tag>
        </el-descriptions-item>
      </el-descriptions>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePermission, useRole, useAuth } from '@/composables/usePermission'
import { USER_PERMISSIONS, KNOWLEDGE_PERMISSIONS, ROLES } from '@/constants/permissions'

const router = useRouter()

// ==================== 使用 Composable ====================

// 权限检查
const { hasPermission, hasRole, hasAnyPermission, isAdmin } = usePermission()

// 角色检查
const { isRole, roles } = useRole()

// 认证状态
const { isLoggedIn, username, permissions } = useAuth()

// ==================== 计算属性 ====================

// 按钮权限控制
const canAddUser = computed(() => hasPermission(USER_PERMISSIONS.ADD).value)
const canDeleteUser = computed(() => hasPermission(USER_PERMISSIONS.DELETE).value)
const hasAuditPermission = computed(() => hasAnyPermission([
  KNOWLEDGE_PERMISSIONS.AUDIT,
  'comment:audit'
]).value)

// ==================== 方法 ====================

const navigateToUserManage = () => {
  if (hasRole(ROLES.ADMIN).value) {
    router.push('/system/users')
  } else {
    ElMessage.warning('您没有权限访问此页面')
  }
}
</script>

<style scoped>
.permission-demo {
  padding: 20px;
}

section {
  margin-bottom: 30px;
  padding: 20px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
}

h3 {
  margin-bottom: 15px;
  color: #303133;
}

.el-button {
  margin: 5px;
}
</style>
