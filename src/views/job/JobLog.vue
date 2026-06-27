<template>
  <div class="log-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>
            执行日志
            <el-tag
              v-if="jobId"
              type="info"
              size="small"
              style="margin-left: 8px"
            >
              任务 #{{ jobId }}
            </el-tag>
          </span>
          <div>
            <el-button type="warning" @click="handleClean">
              <el-icon><Delete /></el-icon>
              清理日志
            </el-button>
            <el-button @click="$router.push('/job/manage')">返回任务</el-button>
          </div>
        </div>
      </template>

      <!-- 统计卡片 -->
      <el-row
        :gutter="20"
        style="margin-bottom: 20px"
        v-if="statistics.totalCount > 0"
      >
        <el-col :span="6">
          <el-statistic title="总调度次数" :value="statistics.totalCount" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="成功次数" :value="statistics.successCount">
            <template #suffix>
              <span style="color: #67c23a; font-size: 14px">次</span>
            </template>
          </el-statistic>
        </el-col>
        <el-col :span="6">
          <el-statistic title="失败次数" :value="statistics.failCount">
            <template #suffix>
              <span style="color: #f56c6c; font-size: 14px">次</span>
            </template>
          </el-statistic>
        </el-col>
        <el-col :span="6">
          <el-statistic title="成功率">
            <template #default>
              <span style="font-size: 20px">{{ statistics.successRate || 0 }}%</span>
            </template>
          </el-statistic>
        </el-col>
      </el-row>

      <!-- 检索栏（独立）与表格分离 -->
      <ghost-table-search
        v-model="searchParams"
        :items="searchItems"
        :collapsible="true"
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
        @action-click="onActionClick"
      >
        <template #column-triggerMsg="{ row }">
          <span style="white-space: pre-line; font-size: 12px; line-height: 1.4;">
            {{ row.triggerMsg || '-' }}
          </span>
        </template>

        <template #column-handleMsg="{ row }">
          <span
            v-if="row.handleMsg"
            style="white-space: pre-line; font-size: 12px; line-height: 1.4;"
            :style="{ color: row.handleCode === 500 ? '#f56c6c' : '' }"
          >
            {{
              row.handleMsg.length > 200
                ? row.handleMsg.substring(0, 200) + '...'
                : row.handleMsg
            }}
          </span>
          <span v-else>-</span>
        </template>
      </ghost-table>

      <!-- 详情对话框 -->
      <el-dialog v-model="detailVisible" title="日志详情" width="750px">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="日志ID">
            {{ detailData.id }}
          </el-descriptions-item>
          <el-descriptions-item label="任务ID">
            {{ detailData.jobId }}
          </el-descriptions-item>
          <el-descriptions-item label="Handler">
            {{ detailData.executorHandler }}
          </el-descriptions-item>
          <el-descriptions-item label="执行参数">
            {{ detailData.executorParam || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="重试次数">
            {{ detailData.executorFailRetryCount || 0 }}
          </el-descriptions-item>
          <el-descriptions-item label="调度时间">
            {{ formatTime(detailData.triggerTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="调度结果">
            <el-tag
              :type="detailData.triggerCode === 200 ? 'success' : 'danger'"
              size="small"
            >
              {{ detailData.triggerCode === 200 ? '成功' : '失败' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="调度信息" :span="2">
            {{ detailData.triggerMsg || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="执行时间">
            {{ detailData.handleTime ? formatTime(detailData.handleTime) : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="执行结果">
            <el-tag
              v-if="detailData.handleCode === 200"
              type="success"
              size="small"
            >成功</el-tag>
            <el-tag
              v-else-if="detailData.handleCode === 500"
              type="danger"
              size="small"
            >失败</el-tag>
            <el-tag v-else type="info" size="small">未执行</el-tag>
          </el-descriptions-item>
          <el-descriptions-item
            label="执行信息"
            :span="2"
            v-if="detailData.handleMsg"
          >
            <pre
              style="
                white-space: pre-wrap;
                margin: 0;
                font-size: 12px;
                max-height: 300px;
                overflow-y: auto;
              "
              :style="{
                color: detailData.handleCode === 500 ? '#f56c6c' : '#303133'
              }"
            >{{ detailData.handleMsg }}</pre>
          </el-descriptions-item>
        </el-descriptions>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'
import {
  getJobLogList,
  getJobLogDetail,
  cleanJobLogs,
  getJobStatistics,
  getAllGroups
} from '@/api/job'
import { useTable } from '@/composables/useTable'
import { useTableSearch } from '@/composables/useTableSearch'

const route = useRoute()
const jobId = route.query.jobId ? Number(route.query.jobId) : null
const groups = ref([])

// ==================== 检索栏（声明式） ====================
const searchParams = reactive({
  jobId,
  jobGroup: null,
  triggerTimeFrom: null,
  triggerTimeTo: null,
  handleCode: null
})

const searchItems = computed(() => [
  {
    key: 'jobGroup',
    label: '执行器分组',
    type: 'select',
    placeholder: '全部',
    clearable: true,
    width: 180,
    options: groups.value.map((g) => ({ value: g.id, label: g.title }))
  },
  {
    key: 'handleCode',
    label: '执行结果',
    type: 'select',
    placeholder: '全部',
    clearable: true,
    width: 140,
    options: [
      { value: 200, label: '成功' },
      { value: 500, label: '失败' },
      { value: 0, label: '未执行' }
    ]
  },
  {
    key: 'triggerTime',
    label: '调度时间',
    type: 'daterange',
    startKey: 'triggerTimeFrom',
    endKey: 'triggerTimeTo',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期',
    valueFormat: 'YYYY-MM-DD',
    width: 360
  }
])

// ==================== useTable 分页/加载 ====================
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
})

const { loading, tableData, total } = useTable({
  fetchApi: getJobLogList,
  defaultQueryParams: { pageNum: 1, pageSize: 10 },
  autoLoad: false
})

// ==================== useTableSearch 检索逻辑 ====================
async function fetchPage() {
  const res = await getJobLogList({
    ...search.getCleanPayload(),
    ...queryParams
  })
  tableData.value = res.records || []
  total.value = res.total || 0
}

const search = useTableSearch({
  searchParams,
  items: searchItems.value,
  defaults: {
    jobId,
    jobGroup: null,
    triggerTimeFrom: null,
    triggerTimeTo: null,
    handleCode: null
  },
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

// ==================== 统计 ====================
const statistics = ref({ totalCount: 0, successCount: 0, failCount: 0, successRate: 0 })

async function loadStatistics() {
  if (!jobId) return
  try {
    statistics.value = await getJobStatistics(jobId)
  } catch (e) {
    /* interceptor */
  }
}

async function loadGroups() {
  try {
    groups.value = await getAllGroups()
  } catch (e) {
    /* interceptor */
  }
}

// ==================== 工具方法 ====================
function formatTime(t) {
  if (!t) return '-'
  if (typeof t === 'string') return t.replace('T', ' ').substring(0, 19)
  return String(t)
}

// ==================== 列定义（声明式） ====================
const columns = [
  { prop: 'id', label: 'ID', width: 70, align: 'center' },
  { prop: 'jobId', label: '任务ID', width: 80, align: 'center' },
  { prop: 'executorHandler', label: 'Handler', width: 150, showOverflowTooltip: true },
  {
    prop: 'triggerTime',
    label: '调度时间',
    width: 170,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  {
    prop: 'triggerCode',
    label: '调度结果',
    width: 90,
    align: 'center',
    type: 'tag',
    tagMap: {
      200: { type: 'success', text: '成功' },
      500: { type: 'danger', text: '失败' }
    }
  },
  {
    prop: 'handleTime',
    label: '执行时间',
    width: 170,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  {
    prop: 'handleCode',
    label: '执行结果',
    width: 90,
    align: 'center',
    type: 'tag',
    tagMap: {
      200: { type: 'success', text: '成功' },
      500: { type: 'danger', text: '失败' },
      0: { type: 'info', text: '未执行' }
    }
  },
  { prop: 'triggerMsg', label: '调度信息', minWidth: 150 },
  { prop: 'handleMsg', label: '执行信息', minWidth: 180 },
  {
    label: '操作',
    width: 90,
    fixed: 'right',
    align: 'center',
    type: 'actions',
    actions: [{ key: 'detail', text: '详情', type: 'primary' }]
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

function onActionClick({ action, row }) {
  if (action === 'detail') handleDetail(row)
}

// ==================== 操作 ====================
const detailVisible = ref(false)
const detailData = ref({})

async function handleDetail(row) {
  try {
    detailData.value = await getJobLogDetail(row.id)
    detailVisible.value = true
  } catch (e) {
    ElMessage.error('加载详情失败')
  }
}

async function handleClean() {
  try {
    await ElMessageBox.confirm('确定清理 30 天前的执行日志？', '提示', {
      type: 'warning'
    })
    const res = await cleanJobLogs(30)
    ElMessage.success(`清理完成，共删除 ${res.deleted || 0} 条日志`)
    search.handleSearch()
    loadStatistics()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '清理失败')
  }
}

// ==================== 初始化 ====================
onMounted(() => {
  loadGroups()
  loadStatistics()
})
</script>

<style scoped>
.log-container {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>