<!--
  GhostTable 公共组件 + GhostTableSearch 检索栏使用示例（企业级）
  ============================================================
  本页面演示：
  1. 声明式检索栏（searchItems 配置）替代手写检索 UI
  2. useTable + useTableSearch 双 composable 协作
  3. 多种字段类型：input / select / daterange / number / cascader
  4. 折叠/展开能力
  5. 权限集成（action.permission / item.permission）
  6. 多选 + 批量删除
  7. 独立使用 GhostTableSearch（不嵌入 GhostTable）
-->
<template>
  <div class="table-demo">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>GhostTable + GhostTableSearch 企业级示例</span>
          <div>
            <el-button size="small" @click="goIndependentSearch">独立使用检索栏</el-button>
            <el-button type="info" size="small" @click="loadData">
              <el-icon><Refresh /></el-icon> 刷新
            </el-button>
          </div>
        </div>
      </template>

      <!-- 模式一：检索栏与表格分离，均为全局组件 -->
      <ghost-table-search
        v-model="searchParams"
        :items="searchItems"
        :collapsible="true"
        :visible-count="3"
        :default-expanded="true"
        @search="onSearch"
        @reset="onSearchReset"
        @change="onSearchChange"
      >
        <!-- 自定义检索字段插槽：示例覆盖 username 字段 -->
        <template #item-username="{ value, setValue }">
          <el-input
            :model-value="value"
            placeholder="请输入用户名（自定义插槽）"
            clearable
            style="width: 220px"
            @update:model-value="setValue"
            @keyup.enter="onSearch"
          >
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-input>
        </template>

        <!-- 检索栏右侧额外按钮 -->
        <template #buttons>
          <el-button :icon="Search" plain @click="handleAdvancedSearch">高级搜索</el-button>
        </template>
      </ghost-table-search>

      <ghost-table
        :data="tableData"
        :columns="columns"
        :loading="loading"
        :total="total"
        :page-num="queryParams.pageNum"
        :page-size="queryParams.pageSize"
        :selection="true"
        :index="true"
        :row-key="'id'"
        @page-change="handlePageChange"
        @size-change="handleSizeChange"
        @selection-change="handleSelectionChange"
        @action-click="onActionClick"
        @switch-change="onSwitchChange"
      >
        <template #toolbar>
          <el-button type="primary" :icon="Plus" @click="handleAdd">新增用户</el-button>
          <el-button
            type="danger"
            :disabled="selectedRows.length === 0"
            :icon="Delete"
            @click="onBatchDelete"
          >
            批量删除（{{ selectedRows.length }}）
          </el-button>
          <el-button type="success" :icon="Download" @click="handleExport">导出</el-button>
        </template>

        <!-- 自定义邮箱列：覆盖默认渲染 -->
        <template #column-email="{ row }">
          <el-link type="primary" :href="`mailto:${row.email}`">{{ row.email }}</el-link>
        </template>

        <!-- 自定义操作列：覆盖默认 -->
        <template #column-actions="{ row }">
          <el-button link type="primary" size="small" @click="onActionClick({ action: 'edit', row })">
            编辑
          </el-button>
          <el-button
            link
            type="warning"
            size="small"
            v-permission="'user:resetPwd'"
            @click="onActionClick({ action: 'resetPwd', row })"
          >
            重置密码
          </el-button>
          <el-button
            link
            type="danger"
            size="small"
            v-permission="'user:delete'"
            @click="onActionClick({ action: 'delete', row })"
          >
            删除
          </el-button>
        </template>
      </ghost-table>
    </el-card>

    <!-- 模式二：独立使用 GhostTableSearch -->
    <el-card v-if="showIndependent" style="margin-top: 20px">
      <template #header>
        <div class="card-header">
          <span>独立检索栏演示（不依赖 GhostTable）</span>
          <el-button size="small" @click="showIndependent = false">关闭</el-button>
        </div>
      </template>

      <ghost-table-search
        v-model="independentSearchParams"
        :items="independentSearchItems"
        :loading="loading"
        :collapsible="true"
        :visible-count="2"
        query-text="搜索"
        reset-text="清空"
        @search="onIndependentSearch"
        @reset="onIndependentReset"
      >
        <template #buttons>
          <el-button type="success" :icon="Download" @click="handleExport">导出当前</el-button>
        </template>

        <!-- 自定义完全自定义字段 -->
        <template #item-keyword="{ value, setValue }">
          <el-input
            :model-value="value"
            placeholder="关键词（自定义 slot）"
            clearable
            style="width: 260px"
            @update:model-value="setValue"
          >
            <template #append>
              <el-button :icon="Search" @click="onIndependentSearch" />
            </template>
          </el-input>
        </template>
      </ghost-table-search>

      <div class="independent-result">
        <pre>{{ JSON.stringify(independentSearchParams, null, 2) }}</pre>
      </div>
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="formData" label-width="80px">
        <el-form-item label="用户名">
          <el-input v-model="formData.username" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="formData.email" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="dialogVisible = false">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Delete, Download, Refresh, Search, User } from '@element-plus/icons-vue'
import { useTable, createPageParams } from '@/composables/useTable'
import { useTableSearch, createSearchParams } from '@/composables/useTableSearch'

// ===== 模拟接口（替换成真实 API 即可） =====
function mockFetchUserList(params) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const all = Array.from({ length: 86 }).map((_, i) => ({
        id: i + 1,
        username: `user_${String(i + 1).padStart(3, '0')}`,
        email: `user${i + 1}@example.com`,
        phone: `138${String(10000000 + i).padStart(8, '0')}`,
        department: ['研发部', '产品部', '设计部', '运营部'][i % 4],
        status: i % 4 === 0 ? 0 : 1,
        createdAt: new Date(Date.now() - i * 86400000).toISOString()
      }))
      let filtered = all

      // 服务端过滤模拟（按 useTableSearch 提供的 payload）
      if (params.username) {
        filtered = filtered.filter(u => u.username.includes(params.username))
      }
      if (params.status !== null && params.status !== undefined && params.status !== '') {
        filtered = filtered.filter(u => u.status === params.status)
      }
      if (params.department) {
        filtered = filtered.filter(u => u.department === params.department)
      }
      if (params.startDate && params.endDate) {
        const start = new Date(params.startDate).getTime()
        const end = new Date(params.endDate).getTime()
        filtered = filtered.filter(u => {
          const t = new Date(u.createdAt).getTime()
          return t >= start && t <= end
        })
      }
      if (params.keyword) {
        const kw = params.keyword.toLowerCase()
        filtered = filtered.filter(u =>
          u.username.toLowerCase().includes(kw) ||
          u.email.toLowerCase().includes(kw)
        )
      }

      const startIdx = (params.pageNum - 1) * params.pageSize
      resolve({
        records: filtered.slice(startIdx, startIdx + params.pageSize),
        total: filtered.length
      })
    }, 300)
  })
}

function mockDeleteUser(id) {
  return new Promise(resolve => setTimeout(() => resolve({ ok: true }), 300))
}

// ===== 检索参数（独立于 queryParams） =====
const searchParams = createSearchParams({
  username: '',
  status: null,
  department: null,
  startDate: null,
  endDate: null,
  ageMin: null,
  ageMax: null,
  region: null
})

// ===== 检索项声明式配置 =====
const searchItems = [
  {
    key: 'username',
    label: '用户名',
    type: 'input',
    placeholder: '请输入用户名',
    width: 220,
    permission: 'user:search',
    clearable: true,
    onClear: () => console.log('[demo] username cleared')
  },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    placeholder: '请选择状态',
    options: [
      { value: 1, label: '启用', type: 'success' },
      { value: 0, label: '禁用', type: 'danger' }
    ]
  },
  {
    key: 'department',
    label: '部门',
    type: 'select',
    placeholder: '请选择部门',
    options: [
      { value: '研发部', label: '研发部' },
      { value: '产品部', label: '产品部' },
      { value: '设计部', label: '设计部' },
      { value: '运营部', label: '运营部' }
    ],
    filterable: true
  },
  {
    key: 'createdAt',
    label: '创建时间',
    type: 'daterange',
    startKey: 'startDate',
    endKey: 'endDate',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    width: 260,
    shortcuts: [
      { text: '最近一周', value: () => {
        const end = new Date()
        const start = new Date()
        start.setTime(start.getTime() - 3600 * 1000 * 24 * 7)
        return [start, end]
      }},
      { text: '最近一个月', value: () => {
        const end = new Date()
        const start = new Date()
        start.setTime(start.getTime() - 3600 * 1000 * 24 * 30)
        return [start, end]
      }},
      { text: '最近三个月', value: () => {
        const end = new Date()
        const start = new Date()
        start.setTime(start.getTime() - 3600 * 1000 * 24 * 90)
        return [start, end]
      }}
    ]
  },
  {
    key: 'ageMin',
    label: '最小年龄',
    type: 'number',
    placeholder: '请输入最小年龄',
    min: 0,
    max: 150,
    width: 130
  },
  {
    key: 'ageMax',
    label: '最大年龄',
    type: 'number',
    placeholder: '请输入最大年龄',
    min: 0,
    max: 150,
    width: 130,
    show: (model) => model.ageMin !== null && model.ageMin !== undefined && model.ageMin !== ''
  },
  {
    key: 'region',
    label: '地区',
    type: 'cascader',
    placeholder: '请选择地区',
    width: 220,
    options: [
      {
        value: 'guangdong',
        label: '广东省',
        children: [
          { value: 'shenzhen', label: '深圳市' },
          { value: 'guangzhou', label: '广州市' }
        ]
      },
      {
        value: 'beijing',
        label: '北京市'
      },
      {
        value: 'shanghai',
        label: '上海市'
      }
    ],
    props: { value: 'value', label: 'label', children: 'children' }
  }
]

// ===== useTable 接入：分页 + 加载 + 删除 =====
const queryParams = createPageParams()

const {
  loading,
  tableData,
  total,
  selectedRows,
  loadData,
  handleDelete,
  handleBatchDelete,
  refresh
} = useTable({
  fetchApi: mockFetchUserList,
  deleteApi: mockDeleteUser,
  defaultQueryParams: {
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  },
  autoLoad: false  // 关闭自动加载，由 onSearch 统一触发
})

// ===== useTableSearch 接入：检索栏状态管理 =====
const search = useTableSearch({
  searchParams,
  items: searchItems,
  defaults: {
    username: '',
    status: null,
    department: null,
    startDate: null,
    endDate: null,
    ageMin: null,
    ageMax: null,
    region: null
  },
  onSearch: async (payload) => {
    // 重置到第一页 + 触发加载
    queryParams.pageNum = 1
    queryParams.pageSize = 10
    const fullPayload = {
      ...payload,
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    }
    try {
      const res = await mockFetchUserList(fullPayload)
      tableData.value = res.records
      total.value = res.total
      ElMessage.success(`查询成功，共 ${res.total} 条数据`)
    } catch (err) {
      ElMessage.error('查询失败：' + err.message)
    }
  },
  onReset: async (payload) => {
    // 重置后自动重新查询全部数据
    queryParams.pageNum = 1
    queryParams.pageSize = 10
    const res = await mockFetchUserList({ pageNum: 1, pageSize: 10 })
    tableData.value = res.records
    total.value = res.total
    ElMessage.info('已重置检索条件')
  }
})

// ===== 列定义（声明式配置） =====
const columns = [
  { prop: 'username', label: '用户名', width: 140, fixed: 'left' },
  { prop: 'email', label: '邮箱', minWidth: 200, showOverflowTooltip: true },
  { prop: 'phone', label: '手机号', width: 140 },
  { prop: 'department', label: '部门', width: 100 },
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
    format: 'YYYY-MM-DD HH:mm'
  },
  {
    prop: 'avatar',
    label: '头像',
    width: 80,
    align: 'center',
    type: 'image',
    imageWidth: 36,
    imageHeight: 36,
    preview: true
  },
  {
    prop: 'status',
    label: '启停',
    width: 70,
    align: 'center',
    type: 'switch',
    activeValue: 1,
    inactiveValue: 0
  },
  {
    label: '操作',
    width: 240,
    fixed: 'right',
    type: 'actions',
    actions: [
      { key: 'view', text: '查看', type: 'primary', link: true, size: 'small' },
      { key: 'edit', text: '编辑', type: 'primary', link: true, size: 'small', permission: 'user:edit' },
      { key: 'delete', text: '删除', type: 'danger', link: true, size: 'small', permission: 'user:delete' }
    ]
  }
]

// ===== 事件处理 =====
function handlePageChange(page) {
  queryParams.pageNum = page
  // 重新查询（保留 searchParams）
  mockFetchUserList({
    ...search.getCleanPayload(),
    pageNum: page,
    pageSize: queryParams.pageSize
  }).then(res => {
    tableData.value = res.records
    total.value = res.total
  })
}

function handleSizeChange(size) {
  queryParams.pageSize = size
  queryParams.pageNum = 1
  mockFetchUserList({
    ...search.getCleanPayload(),
    pageNum: 1,
    pageSize: size
  }).then(res => {
    tableData.value = res.records
    total.value = res.total
  })
}

function handleSelectionChange(selection) {
  selectedRows.value = selection
}

function onActionClick({ action, row }) {
  if (action === 'edit') {
    dialogTitle.value = '编辑用户'
    Object.assign(formData, row)
    dialogVisible.value = true
  } else if (action === 'view') {
    ElMessage.info(`查看用户：${row.username}`)
  } else if (action === 'delete') {
    handleDelete(row, {
      confirmMessage: `确定删除用户 "${row.username}" 吗？`,
      successMsg: '删除成功'
    })
  } else if (action === 'resetPwd') {
    ElMessage.success('密码已重置')
  }
}

async function onBatchDelete() {
  await handleBatchDelete({
    confirmMessage: `确定删除选中的 ${selectedRows.value.length} 个用户吗？`
  })
}

async function onSwitchChange({ row, value }) {
  try {
    await ElMessageBox.confirm(
      `确定${value === 1 ? '启用' : '禁用'}用户 "${row.username}"？`,
      '提示',
      { type: 'warning' }
    )
    row.status = value
    ElMessage.success('状态已更新')
  } catch {
    /* 用户取消 */
  }
}

function onSearch(payload) {
  console.log('[demo] onSearch payload:', payload)
}

function onSearchReset(payload) {
  console.log('[demo] onSearchReset payload:', payload)
}

function onSearchChange({ key, value, item }) {
  console.log('[demo] search field changed:', key, value)
}

function handleAdd() {
  dialogTitle.value = '新增用户'
  Object.assign(formData, { id: null, username: '', email: '' })
  dialogVisible.value = true
}

function handleExport() {
  ElMessage.success(`导出 ${tableData.value.length} 条数据`)
}

function handleAdvancedSearch() {
  ElMessage.info('打开高级搜索面板（演示）')
}

// ===== 独立检索栏演示 =====
const showIndependent = ref(false)
const independentSearchParams = createSearchParams({
  keyword: '',
  type: null,
  dateRange: null
})

const independentSearchItems = [
  {
    key: 'keyword',
    label: '关键词',
    type: 'slot'  // 标记为 slot 类型，使用 #item-keyword 自定义
  },
  {
    key: 'type',
    label: '类型',
    type: 'select',
    options: [
      { value: 'order', label: '订单' },
      { value: 'refund', label: '退款' },
      { value: 'aftersale', label: '售后' }
    ]
  },
  {
    key: 'dateRange',
    label: '日期',
    type: 'daterange',
    startKey: 'startDate',
    endKey: 'endDate',
    width: 240
  },
  {
    key: 'amount',
    label: '金额',
    type: 'number',
    min: 0,
    precision: 2,
    width: 130
  }
]

function goIndependentSearch() {
  showIndependent.value = true
}

function onIndependentSearch(payload) {
  console.log('[independent] search:', payload)
  ElMessage.success('独立检索已触发，查看控制台')
}

function onIndependentReset(payload) {
  console.log('[independent] reset:', payload)
  ElMessage.info('独立检索已重置')
}

// ===== 对话框 =====
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formData = reactive({ id: null, username: '', email: '' })
</script>

<style scoped>
.table-demo {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}
.independent-result {
  margin-top: 16px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 12px;
}
.independent-result pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>