<template>
  <div class="audit-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>审计日志</span>
          <el-button type="warning" @click="handleClean">
            <el-icon><Delete /></el-icon>
            清理日志
          </el-button>
        </div>
      </template>

      <!-- 检索栏（独立）与表格分离 -->
      <ghost-table-search
        v-model="searchParams"
        :items="searchItems"
        :collapsible="false"
        :visible-count="2"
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
        @page-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </el-card>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'
import { getAuditList, cleanAuditLogs } from '@/api/job'
import { useTable } from '@/composables/useTable'
import { useTableSearch } from '@/composables/useTableSearch'

// ==================== 检索栏（声明式） ====================
const searchParams = reactive({
  jobId: null,
  operateType: null
})

const operateTypes = [
  { value: 'ADD', label: '创建' },
  { value: 'UPDATE', label: '更新' },
  { value: 'DELETE', label: '删除' },
  { value: 'START', label: '启动' },
  { value: 'STOP', label: '停止' },
  { value: 'TRIGGER', label: '手动触发' },
  { value: 'PAUSE', label: '暂停' }
]

const operateTypeTagMap = operateTypes.reduce((acc, t) => {
  acc[t.value] = { text: t.label }
  return acc
}, {})

// 给 tagMap 加上 type（颜色）
const typeColors = {
  ADD: 'success',
  UPDATE: 'warning',
  DELETE: 'danger',
  START: '',
  STOP: 'info',
  TRIGGER: 'primary',
  PAUSE: 'info'
}
Object.keys(operateTypeTagMap).forEach((k) => {
  operateTypeTagMap[k].type = typeColors[k] || ''
})

const searchItems = [
  {
    key: 'jobId',
    label: '任务ID',
    type: 'number',
    placeholder: '任务ID',
    clearable: true,
    width: 140
  },
  {
    key: 'operateType',
    label: '操作类型',
    type: 'select',
    placeholder: '全部',
    clearable: true,
    width: 160,
    options: operateTypes
  }
]

// ==================== useTable 分页/加载 ====================
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
})

const { loading, tableData, total } = useTable({
  fetchApi: getAuditList,
  defaultQueryParams: { pageNum: 1, pageSize: 10 },
  autoLoad: false
})

// ==================== useTableSearch 检索逻辑 ====================
async function fetchPage() {
  const res = await getAuditList({
    ...search.getCleanPayload(),
    ...queryParams
  })
  tableData.value = res.records || []
  total.value = res.total || 0
}

const search = useTableSearch({
  searchParams,
  items: searchItems,
  defaults: { jobId: null, operateType: null },
  onSearch: async () => {
    queryParams.pageNum = 1
    await fetchPage()
  },
  onReset: async () => {
    queryParams.pageNum = 1
    await fetchPage()
  }
})

search.handleSearch()

// ==================== 列定义（声明式） ====================
const columns = [
  { prop: 'id', label: 'ID', width: 70, align: 'center' },
  { prop: 'jobId', label: '任务ID', width: 80, align: 'center' },
  {
    prop: 'jobDesc',
    label: '任务描述',
    width: 150,
    showOverflowTooltip: true
  },
  {
    prop: 'operateType',
    label: '操作类型',
    width: 110,
    align: 'center',
    type: 'tag',
    tagMap: operateTypeTagMap
  },
  {
    prop: 'operateUser',
    label: '操作人',
    width: 120,
    align: 'center'
  },
  {
    prop: 'operateDetail',
    label: '操作详情',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'operateResult',
    label: '操作结果',
    width: 90,
    align: 'center',
    type: 'tag',
    tagMap: {
      SUCCESS: { type: 'success', text: '成功' },
      FAIL: { type: 'danger', text: '失败' }
    }
  },
  {
    prop: 'createdAt',
    label: '操作时间',
    width: 170,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  }
]

// ==================== 事件处理 ====================
async function handlePageChange(page) {
  queryParams.pageNum = page
  await fetchPage()
}

async function handleSizeChange(size) {
  queryParams.pageSize = size
  queryParams.pageNum = 1
  await fetchPage()
}

function onSearch() {
  /* useTableSearch 已触发 onSearch */
}

function onSearchReset() {
  /* useTableSearch 已触发 onReset */
}

// ==================== 操作 ====================
async function handleClean() {
  try {
    await ElMessageBox.confirm('确定清理 90 天前的审计日志？', '提示', {
      type: 'warning'
    })
    const res = await cleanAuditLogs(90)
    ElMessage.success(`清理完成，共删除 ${res.deleted || 0} 条审计日志`)
    search.handleSearch()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '清理失败')
  }
}
</script>

<style scoped>
.audit-container {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>