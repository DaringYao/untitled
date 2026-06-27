<template>
  <div class="user-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>用户管理</span>
          <el-button
            v-permission="'user:add'"
            type="primary"
            :icon="Plus"
            @click="handleAdd"
          >
            新增用户
          </el-button>
        </div>
      </template>

      <!-- 检索栏与表格分离 -->
      <ghost-table-search
        v-model="searchParams"
        :items="searchItems"
        @search="onSearch"
        @reset="onSearchReset"
      />

      <ghost-table
        :data="tableData"
        :columns="columns"
        :loading="loading"
        :total="total"
        :page-num="queryParams.pageNum"
        :page-size="queryParams.pageSize"
        :selection="true"
        :row-key="'id'"
        @page-change="handlePageChange"
        @size-change="handleSizeChange"
        @selection-change="(rows) => (selectedRows = rows)"
        @action-click="onActionClick"
      >
        <template #toolbar>
          <el-button
            v-permission="'user:delete'"
            type="danger"
            :icon="Delete"
            :disabled="!selectedRows.length"
            @click="onBatchDelete"
          >
            批量删除（{{ selectedRows.length }}）
          </el-button>
          <el-button
            v-permission="'user:export'"
            type="success"
            :icon="Download"
            @click="handleExport"
          >
            导出
          </el-button>
        </template>

        <template #column-email="{ row }">
          <el-link type="primary" :href="`mailto:${row.email}`">{{ row.email }}</el-link>
        </template>

        <template #column-actions="{ row }">
          <el-button
            v-permission="'user:edit'"
            link
            type="primary"
            size="small"
            @click="onActionClick({ action: 'edit', row })"
          >
            编辑
          </el-button>
          <el-button
            v-permission="'user:resetPwd'"
            link
            type="warning"
            size="small"
            @click="onActionClick({ action: 'resetPwd', row })"
          >
            重置密码
          </el-button>
          <el-button
            v-permission="'user:edit'"
            link
            :type="row.status === 1 ? 'warning' : 'success'"
            size="small"
            @click="onActionClick({ action: 'toggleStatus', row })"
          >
            {{ row.status === 1 ? '禁用' : '启用' }}
          </el-button>
          <el-button
            v-permission="'user:delete'"
            link
            type="danger"
            size="small"
            @click="onActionClick({ action: 'delete', row })"
          >
            删除
          </el-button>
        </template>
      </ghost-table>
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @close="handleDialogClose"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="formData.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item v-if="!formData.id" label="密码" prop="password">
          <el-input
            v-model="formData.password"
            type="password"
            placeholder="请输入密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="formData.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="formData.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码对话框 -->
    <el-dialog v-model="resetPwdVisible" title="重置密码" width="500px">
      <el-form :model="resetPwdForm" label-width="100px">
        <el-form-item label="新密码">
          <el-input
            v-model="resetPwdForm.newPassword"
            type="password"
            placeholder="请输入新密码"
            show-password
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resetPwdVisible = false">取消</el-button>
        <el-button type="primary" @click="handleResetPwdSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Delete, Download } from '@element-plus/icons-vue'
import {
  getUserList,
  createUser,
  updateUser,
  deleteUser,
  batchDeleteUsers,
  resetPassword,
  updateUserStatus
} from '@/api/user'
import { useTable } from '@/composables/useTable'
import { useTableSearch } from '@/composables/useTableSearch'

// ==================== 检索栏（声明式） ====================
const searchParams = reactive({
  username: '',
  status: null
})

const searchItems = [
  {
    key: 'username',
    label: '用户名',
    type: 'input',
    placeholder: '请输入用户名',
    width: 200
  },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    placeholder: '请选择状态',
    width: 160,
    options: [
      { value: 1, label: '启用' },
      { value: 0, label: '禁用' }
    ]
  }
]

// ==================== useTable 分页/加载 ====================
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
})

const {
  loading,
  tableData,
  total,
  selectedRows,
  refresh
} = useTable({
  fetchApi: getUserList,
  deleteApi: deleteUser,
  batchDeleteApi: batchDeleteUsers,
  defaultQueryParams: { pageNum: 1, pageSize: 10 },
  autoLoad: false  // 由 useTableSearch 触发首次加载
})

// ==================== useTableSearch 检索逻辑 ====================
const search = useTableSearch({
  searchParams,
  items: searchItems,
  defaults: { username: '', status: null },
  onSearch: async (payload) => {
    queryParams.pageNum = 1
    const res = await getUserList({ ...payload, ...queryParams })
    tableData.value = res.records || []
    total.value = res.total || 0
  },
  onReset: async () => {
    queryParams.pageNum = 1
    queryParams.pageSize = 10
    const res = await getUserList({ pageNum: 1, pageSize: 10 })
    tableData.value = res.records || []
    total.value = res.total || 0
  }
})

// 触发首次加载
search.handleSearch()

// ==================== 列定义（声明式） ====================
const columns = [
  { prop: 'username', label: '用户名', width: 150, fixed: 'left' },
  { prop: 'email', label: '邮箱', minWidth: 200 },
  { prop: 'phone', label: '手机号', width: 150 },
  {
    prop: 'status',
    label: '状态',
    width: 90,
    align: 'center',
    type: 'tag',
    tagMap: {
      1: { type: 'success', text: '启用' },
      0: { type: 'danger', text: '禁用' }
    }
  },
  {
    prop: 'createdAt',
    label: '创建时间',
    width: 180,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  {
    label: '操作',
    width: 280,
    fixed: 'right',
    type: 'actions',
    actions: [
      { key: 'edit', text: '编辑', permission: 'user:edit' },
      { key: 'resetPwd', text: '重置密码', permission: 'user:resetPwd' },
      { key: 'toggleStatus', text: '切换状态', permission: 'user:edit' },
      { key: 'delete', text: '删除', permission: 'user:delete' }
    ]
  }
]

// ==================== 事件处理 ====================
async function handlePageChange(page) {
  queryParams.pageNum = page
  const res = await getUserList({ ...search.getCleanPayload(), ...queryParams })
  tableData.value = res.records || []
  total.value = res.total || 0
}

async function handleSizeChange(size) {
  queryParams.pageSize = size
  queryParams.pageNum = 1
  const res = await getUserList({ ...search.getCleanPayload(), ...queryParams })
  tableData.value = res.records || []
  total.value = res.total || 0
}

function onSearch(payload) {
  // useTableSearch 已经触发了 loadData
}

function onSearchReset() {
  // useTableSearch 已经触发了 reset 逻辑
}

async function onActionClick({ action, row }) {
  switch (action) {
    case 'edit':
      handleEdit(row)
      break
    case 'resetPwd':
      handleResetPwd(row)
      break
    case 'toggleStatus':
      await handleToggleStatus(row)
      break
    case 'delete':
      await handleDelete(row)
      break
  }
}

async function onBatchDelete() {
  if (!selectedRows.value.length) {
    ElMessage.warning('请选择要删除的记录')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确定删除选中的 ${selectedRows.value.length} 个用户吗？`,
      '提示',
      { type: 'warning' }
    )
    const ids = selectedRows.value.map(r => r.id)
    await batchDeleteUsers(ids)
    ElMessage.success('批量删除成功')
    selectedRows.value = []
    await refresh()
    // 触发检索刷新
    search.handleSearch()
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error(err.message || '批量删除失败')
    }
  }
}

function handleExport() {
  ElMessage.success(`导出 ${total.value} 条数据`)
}

// ==================== 新增/编辑对话框 ====================
const dialogVisible = ref(false)
const dialogTitle = ref('')
const submitLoading = ref(false)
const formRef = ref(null)
const formData = reactive({
  id: null,
  username: '',
  password: '',
  email: '',
  phone: '',
  status: 1
})

const formRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }]
}

function handleAdd() {
  dialogTitle.value = '新增用户'
  Object.assign(formData, { id: null, username: '', password: '', email: '', phone: '', status: 1 })
  dialogVisible.value = true
}

function handleEdit(row) {
  dialogTitle.value = '编辑用户'
  Object.assign(formData, row)
  dialogVisible.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      if (formData.id) {
        await updateUser(formData.id, formData)
        ElMessage.success('更新成功')
      } else {
        await createUser(formData)
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      search.handleSearch()
    } catch (err) {
      ElMessage.error(err.message || '操作失败')
    } finally {
      submitLoading.value = false
    }
  })
}

function handleDialogClose() {
  Object.assign(formData, {
    id: null,
    username: '',
    password: '',
    email: '',
    phone: '',
    status: 1
  })
  formRef.value?.clearValidate()
}

// ==================== 重置密码对话框 ====================
const resetPwdVisible = ref(false)
const resetPwdForm = reactive({ id: null, newPassword: '' })

function handleResetPwd(row) {
  resetPwdForm.id = row.id
  resetPwdForm.newPassword = ''
  resetPwdVisible.value = true
}

async function handleResetPwdSubmit() {
  if (!resetPwdForm.newPassword) {
    ElMessage.warning('请输入新密码')
    return
  }
  try {
    await resetPassword(resetPwdForm.id, resetPwdForm.newPassword)
    ElMessage.success('重置密码成功')
    resetPwdVisible.value = false
  } catch (err) {
    ElMessage.error(err.message || '重置密码失败')
  }
}

// ==================== 删除 ====================
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除用户 "${row.username}" 吗？`, '提示', { type: 'warning' })
    await deleteUser(row.id)
    ElMessage.success('删除成功')
    search.handleSearch()
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error(err.message || '删除失败')
    }
  }
}

// ==================== 状态切换 ====================
async function handleToggleStatus(row) {
  const newStatus = row.status === 1 ? 0 : 1
  const action = newStatus === 1 ? '启用' : '禁用'
  try {
    await ElMessageBox.confirm(`确定${action}用户 "${row.username}" 吗？`, '提示', { type: 'warning' })
    await updateUserStatus(row.id, newStatus)
    ElMessage.success(`${action}成功`)
    search.handleSearch()
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error(err.message || `${action}失败`)
    }
  }
}
</script>

<style scoped>
.user-container {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>