<template>
  <div class="alert-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>告警台账（精简模式：仅入库不外发，UI 列表展示 + 人工处理）</span>
          <el-button type="warning" @click="handleClean">
            <el-icon><Delete /></el-icon>
            清理 90 天前
          </el-button>
        </div>
      </template>

      <!-- 检索栏 -->
      <ghost-table-search
        v-model="searchParams"
        :items="searchItems"
        :collapsible="false"
        :visible-count="3"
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
      >
        <!-- alertContent 自定义列：折叠展示 -->
        <template #column-alertContent="{ row }">
          <el-tooltip :content="row.alertContent || '-'" placement="top" :show-after="300">
            <span class="content-cell">{{ row.alertContent || '-' }}</span>
          </el-tooltip>
        </template>
      </ghost-table>
    </el-card>

    <!-- 处理告警对话框 -->
    <el-dialog
      v-model="handleDialogVisible"
      title="处理告警"
      width="520px"
      :close-on-click-modal="false"
    >
      <el-form :model="handleForm" label-width="90px">
        <el-form-item label="告警ID">
          <span>{{ handleForm.id }}</span>
        </el-form-item>
        <el-form-item label="告警标题">
          <span>{{ handleForm.alertTitle }}</span>
        </el-form-item>
        <el-form-item label="处理动作">
          <el-radio-group v-model="handleForm.alertStatus">
            <el-radio value="HANDLED">标记已处理</el-radio>
            <el-radio value="IGNORED">标记忽略</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="处理人">
          <el-input v-model="handleForm.handleUser" placeholder="请输入处理人" maxlength="64" />
        </el-form-item>
        <el-form-item label="处理备注">
          <el-input
            v-model="handleForm.handleRemark"
            type="textarea"
            :rows="3"
            placeholder="请输入处理备注（可选）"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="handleSubmitting" @click="submitHandle">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, View } from '@element-plus/icons-vue'
import { getAlertList, handleAlert, cleanAlerts } from '@/api/job'
import { useTable } from '@/composables/useTable'
import { useTableSearch } from '@/composables/useTableSearch'

// ==================== 字典 ====================

const alertTypes = [
  { value: 'TASK_FAIL', label: '任务失败' },
  { value: 'TASK_LOST', label: '任务丢失' },
  { value: 'TASK_TIMEOUT', label: '任务超时' }
]

const alertStatuses = [
  { value: 'UNHANDLED', label: '未处理' },
  { value: 'HANDLED', label: '已处理' },
  { value: 'IGNORED', label: '已忽略' }
]

const alertLevels = [
  { value: 'INFO', label: '信息' },
  { value: 'WARN', label: '警告' },
  { value: 'ERROR', label: '错误' }
]

// ==================== 检索 ====================

const searchParams = reactive({
  jobId: null,
  alertType: null,
  alertStatus: null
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
    key: 'alertType',
    label: '告警类型',
    type: 'select',
    placeholder: '全部',
    clearable: true,
    width: 160,
    options: alertTypes
  },
  {
    key: 'alertStatus',
    label: '处理状态',
    type: 'select',
    placeholder: '全部',
    clearable: true,
    width: 160,
    options: alertStatuses
  }
]

// ==================== 分页 ====================

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
})

const { loading, tableData, total } = useTable({
  fetchApi: getAlertList,
  defaultQueryParams: { pageNum: 1, pageSize: 10 },
  autoLoad: false
})

async function fetchPage() {
  const res = await getAlertList({
    ...search.getCleanPayload(),
    ...queryParams
  })
  tableData.value = res.records || []
  total.value = res.total || 0
}

const search = useTableSearch({
  searchParams,
  items: searchItems,
  defaults: { jobId: null, alertType: null, alertStatus: null },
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

// ==================== 列定义 ====================

const levelTagMap = {
  INFO: { type: 'info', text: '信息' },
  WARN: { type: 'warning', text: '警告' },
  ERROR: { type: 'danger', text: '错误' }
}

const statusTagMap = {
  UNHANDLED: { type: 'danger', text: '未处理' },
  HANDLED: { type: 'success', text: '已处理' },
  IGNORED: { type: 'info', text: '已忽略' }
}

const columns = [
  { prop: 'id', label: 'ID', width: 70, align: 'center' },
  { prop: 'jobId', label: '任务ID', width: 80, align: 'center' },
  { prop: 'jobDesc', label: 'Handler', width: 150, showOverflowTooltip: true },
  {
    prop: 'alertType',
    label: '告警类型',
    width: 110,
    align: 'center',
    type: 'tag',
    tagMap: alertTypes.reduce((acc, t) => {
      acc[t.value] = { type: '', text: t.label }
      return acc
    }, {})
  },
  {
    prop: 'alertLevel',
    label: '级别',
    width: 80,
    align: 'center',
    type: 'tag',
    tagMap: levelTagMap
  },
  { prop: 'alertTitle', label: '告警标题', width: 180, showOverflowTooltip: true },
  {
    prop: 'alertContent',
    label: '告警内容',
    minWidth: 280
  },
  { prop: 'jobLogId', label: '日志ID', width: 80, align: 'center' },
  {
    prop: 'alertStatus',
    label: '状态',
    width: 90,
    align: 'center',
    type: 'tag',
    tagMap: statusTagMap
  },
  { prop: 'handleUser', label: '处理人', width: 100, align: 'center' },
  {
    prop: 'handleRemark',
    label: '处理备注',
    width: 180,
    showOverflowTooltip: true
  },
  {
    prop: 'handleTime',
    label: '处理时间',
    width: 170,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  {
    prop: 'createdAt',
    label: '告警时间',
    width: 170,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  {
    label: '操作',
    width: 160,
    align: 'center',
    fixed: 'right',
    type: 'actions',
    actions: [
      {
        key: 'handle',
        text: '处理',
        type: 'primary',
        show: (row) => row.alertStatus === 'UNHANDLED',
        onClick: (row) => openHandleDialog(row)
      },
      {
        key: 'view',
        text: '查看',
        type: 'info',
        icon: View,
        onClick: (row) => viewDetail(row)
      }
    ]
  }
]

// ==================== 事件 ====================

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

// ==================== 处理告警 ====================

const handleDialogVisible = ref(false)
const handleSubmitting = ref(false)
const handleForm = reactive({
  id: null,
  alertTitle: '',
  alertStatus: 'HANDLED',
  handleUser: '',
  handleRemark: ''
})

function openHandleDialog(row) {
  handleForm.id = row.id
  handleForm.alertTitle = row.alertTitle
  handleForm.alertStatus = 'HANDLED'
  handleForm.handleUser = ''
  handleForm.handleRemark = ''
  handleDialogVisible.value = true
}

async function submitHandle() {
  if (!handleForm.handleUser || !handleForm.handleUser.trim()) {
    ElMessage.warning('请填写处理人')
    return
  }
  handleSubmitting.value = true
  try {
    await handleAlert(
      handleForm.id,
      handleForm.alertStatus,
      handleForm.handleUser.trim(),
      handleForm.handleRemark
    )
    ElMessage.success('处理成功')
    handleDialogVisible.value = false
    await fetchPage()
  } catch (e) {
    ElMessage.error(e.message || '处理失败')
  } finally {
    handleSubmitting.value = false
  }
}

// ==================== 查看详情 ====================

async function viewDetail(row) {
  const lines = [
    `告警ID：${row.id}`,
    `任务ID：${row.jobId || '-'}`,
    `Handler：${row.jobDesc || '-'}`,
    `类型：${alertTypes.find(t => t.value === row.alertType)?.label || row.alertType}`,
    `级别：${alertLevels.find(l => l.value === row.alertLevel)?.label || row.alertLevel}`,
    `状态：${alertStatuses.find(s => s.value === row.alertStatus)?.label || row.alertStatus}`,
    `告警标题：${row.alertTitle || '-'}`,
    `日志ID：${row.jobLogId || '-'}`,
    `处理人：${row.handleUser || '-'}`,
    `处理时间：${row.handleTime || '-'}`,
    `处理备注：${row.handleRemark || '-'}`,
    `告警时间：${row.createdAt || '-'}`,
    '',
    '告警内容：',
    row.alertContent || '-'
  ]
  try {
    await ElMessageBox.alert(lines.join('\n'), '告警详情', { type: 'info' })
  } catch {
    /* 用户关闭 */
  }
}

// ==================== 清理 ====================

async function handleClean() {
  try {
    await ElMessageBox.confirm('确定清理 90 天前的告警记录？此操作不可恢复。', '提示', {
      type: 'warning'
    })
    const res = await cleanAlerts(90)
    ElMessage.success(`清理完成，共删除 ${res.deleted || 0} 条告警`)
    search.handleSearch()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '清理失败')
  }
}
</script>

<style scoped>
.alert-container {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.content-cell {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
  color: #606266;
  font-size: 13px;
}
</style>
