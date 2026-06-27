<template>
  <div class="job-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>任务管理</span>
          <div>
            <el-button type="info" @click="handleRefreshStatus">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
            <el-button
              v-permission="'job:add'"
              type="primary"
              @click="handleAdd"
            >
              <el-icon><Plus /></el-icon>
              新增任务
            </el-button>
          </div>
        </div>
      </template>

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
      />

      <!-- 新增/编辑对话框 -->
      <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="700px"
        @close="handleDialogClose"
      >
        <el-form
          ref="formRef"
          :model="formData"
          :rules="formRules"
          label-width="120px"
        >
          <el-form-item label="执行器/分组" prop="jobGroup">
            <el-select
              v-model="formData.jobGroup"
              placeholder="请选择分组"
              style="width: 100%"
            >
              <el-option
                v-for="g in groupList"
                :key="g.id"
                :label="g.title"
                :value="g.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="任务描述" prop="jobDesc">
            <el-input v-model="formData.jobDesc" placeholder="请输入任务描述" />
          </el-form-item>
          <el-form-item label="负责人">
            <el-input v-model="formData.author" placeholder="请输入负责人" />
          </el-form-item>
          <el-divider content-position="left">调度配置</el-divider>
          <el-form-item label="调度类型" prop="scheduleType">
            <el-select v-model="formData.scheduleType" style="width: 100%">
              <el-option label="Cron 表达式" value="CRON" />
              <el-option label="固定速度（秒）" value="FIX_RATE" />
              <el-option label="固定延迟（秒）" value="FIX_DELAY" />
              <el-option label="API 触发" value="API" />
              <el-option label="人工触发" value="MANUAL" />
              <el-option label="父子任务" value="PARENT_CHILD" />
            </el-select>
          </el-form-item>
          <el-form-item
            label="调度配置"
            prop="scheduleConf"
            v-if="['CRON', 'FIX_RATE', 'FIX_DELAY'].includes(formData.scheduleType)"
          >
            <el-input
              v-model="formData.scheduleConf"
              :placeholder="formData.scheduleType === 'CRON' ? '0 0/5 * * * ?' : '间隔秒数，如 60'"
            >
              <template #append v-if="formData.scheduleType === 'CRON'">
                <el-tooltip content="标准 6 位 Cron 表达式">
                  <el-icon><QuestionFilled /></el-icon>
                </el-tooltip>
              </template>
            </el-input>
          </el-form-item>
          <el-form-item label="过期策略">
            <el-select v-model="formData.misfireStrategy" style="width: 100%">
              <el-option label="忽略" value="DO_NOTHING" />
              <el-option label="立即补偿一次" value="FIRE_ONCE_NOW" />
            </el-select>
          </el-form-item>
          <el-divider content-position="left">任务配置</el-divider>
          <el-form-item label="Handler" prop="executorHandler">
            <el-select
              v-model="formData.executorHandler"
              placeholder="请选择"
              filterable
              style="width: 100%"
            >
              <el-option
                v-for="(name, key) in handlerMap"
                :key="key"
                :label="`${name} (${key})`"
                :value="key"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="任务参数">
            <el-input
              v-model="formData.executorParam"
              type="textarea"
              :rows="3"
              placeholder='{"key": "value"}（JSON，可选）'
            />
          </el-form-item>
          <el-form-item label="阻塞策略">
            <el-select v-model="formData.executorBlockStrategy" style="width: 100%">
              <el-option label="单机串行" value="SERIAL_EXECUTION" />
              <el-option label="丢弃后续调度" value="DISCARD_LATER" />
              <el-option label="覆盖之前调度" value="COVER_EARLY" />
            </el-select>
          </el-form-item>
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="超时(秒)">
                <el-input-number
                  v-model="formData.executorTimeout"
                  :min="0"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="重试次数">
                <el-input-number
                  v-model="formData.executorFailRetryCount"
                  :min="0"
                  :max="10"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="子任务ID">
            <el-input
              v-model="formData.childJobIds"
              placeholder="多个逗号分隔，如 1,2,3"
            />
          </el-form-item>
          <el-form-item label="初始状态">
            <el-radio-group v-model="formData.triggerStatus">
              <el-radio :value="1">启动</el-radio>
              <el-radio :value="0">停止</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh, QuestionFilled } from '@element-plus/icons-vue'
import {
  getJobList,
  createJob,
  updateJob,
  deleteJob,
  startJob,
  stopJob,
  triggerJob,
  getHandlers,
  getAllGroups
} from '@/api/job'
import { useTable } from '@/composables/useTable'
import { useTableSearch } from '@/composables/useTableSearch'

const router = useRouter()

// ==================== 外部数据 ====================
const handlerMap = ref({})
const groupList = ref([])

// ==================== 检索栏（声明式） ====================
const searchParams = reactive({
  jobGroup: null,
  triggerStatus: null,
  jobDesc: '',
  executorHandler: ''
})

// 分组下拉（动态加载，渲染时通过 groupList 转换为 options）
const searchItems = computed(() => [
  {
    key: 'jobGroup',
    label: '分组',
    type: 'select',
    placeholder: '全部',
    clearable: true,
    width: 180,
    options: groupList.value.map((g) => ({ value: g.id, label: g.title }))
  },
  {
    key: 'triggerStatus',
    label: '状态',
    type: 'select',
    placeholder: '全部',
    clearable: true,
    width: 140,
    options: [
      { value: 1, label: '运行中' },
      { value: 0, label: '停止' }
    ]
  },
  {
    key: 'jobDesc',
    label: '任务描述',
    type: 'input',
    placeholder: '请输入',
    clearable: true,
    width: 200
  },
  {
    key: 'executorHandler',
    label: 'Handler',
    type: 'input',
    placeholder: '请输入',
    clearable: true,
    width: 200
  }
])

// ==================== useTable 分页/加载 ====================
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
})

const { loading, tableData, total, refresh } = useTable({
  fetchApi: getJobList,
  defaultQueryParams: { pageNum: 1, pageSize: 10 },
  autoLoad: false
})

// ==================== useTableSearch 检索逻辑 ====================
async function fetchPage() {
  const res = await getJobList({
    ...search.getCleanPayload(),
    ...queryParams
  })
  tableData.value = res.records || []
  total.value = res.total || 0
}

const search = useTableSearch({
  searchParams,
  items: searchItems.value,
  defaults: { jobGroup: null, triggerStatus: null, jobDesc: '', executorHandler: '' },
  onSearch: async () => {
    queryParams.pageNum = 1
    await fetchPage()
  },
  onReset: async () => {
    queryParams.pageNum = 1
    await fetchPage()
  }
})

// 首次加载
search.handleSearch()

// ==================== 工具方法 ====================
function getGroupName(groupId) {
  const g = groupList.value.find((item) => item.id === groupId)
  return g ? g.title : groupId
}

const scheduleTypeMap = {
  CRON: { type: 'primary', text: 'CRON' },
  FIX_RATE: { type: 'success', text: '固定速度' },
  FIX_DELAY: { type: 'warning', text: '固定延迟' },
  API: { type: 'info', text: 'API' },
  MANUAL: { type: 'info', text: '人工' },
  PARENT_CHILD: { type: 'info', text: '父子' }
}

function getScheduleTypeTag(type) {
  return scheduleTypeMap[type] || { type: '', text: type }
}

// ==================== 列定义（声明式） ====================
const columns = [
  { prop: 'id', label: 'ID', width: 60, align: 'center' },
  {
    prop: 'jobGroup',
    label: '分组',
    width: 110,
    type: 'tag',
    tagFormatter: (row) => getGroupName(row.jobGroup)
  },
  { prop: 'jobDesc', label: '任务描述', minWidth: 150, showOverflowTooltip: true },
  {
    prop: 'scheduleType',
    label: '调度类型',
    width: 110,
    align: 'center',
    type: 'tag',
    tagMap: scheduleTypeMap
  },
  { prop: 'scheduleConf', label: '调度配置', width: 140, showOverflowTooltip: true },
  {
    prop: 'executorHandler',
    label: 'Handler',
    width: 150,
    showOverflowTooltip: true
  },
  {
    prop: 'triggerStatus',
    label: '状态',
    width: 90,
    align: 'center',
    type: 'tag',
    tagMap: {
      1: { type: 'success', text: '运行中' },
      0: { type: 'info', text: '停止' }
    }
  },
  { prop: 'author', label: '负责人', width: 90, align: 'center' },
  {
    label: '操作',
    width: 300,
    fixed: 'right',
    align: 'center',
    type: 'actions',
    actions: [
      { key: 'edit', text: '编辑', type: 'primary', permission: 'job:edit' },
      { key: 'trigger', text: '执行', type: 'success', permission: 'job:trigger' },
      {
        key: 'toggleStatus',
        text: '启动/停止',
        type: 'warning',
        permission: 'job:edit'
      },
      { key: 'log', text: '日志', type: 'info', permission: 'job:log' },
      { key: 'delete', text: '删除', type: 'danger', permission: 'job:delete' }
    ]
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
  // useTableSearch 已触发 onSearch
}

function onSearchReset() {
  // useTableSearch 已触发 onReset
}

async function onActionClick({ action, row }) {
  switch (action) {
    case 'edit':
      handleEdit(row)
      break
    case 'trigger':
      await handleTrigger(row)
      break
    case 'toggleStatus':
      await handleToggleStatus(row)
      break
    case 'log':
      handleViewLog(row)
      break
    case 'delete':
      await handleDelete(row)
      break
  }
}

// ==================== 操作 ====================
async function handleRefreshStatus() {
  await Promise.all([fetchPage(), loadHandlers(), loadGroups()])
}

async function loadHandlers() {
  try {
    handlerMap.value = await getHandlers()
  } catch (e) {
    /* interceptor */
  }
}

async function loadGroups() {
  try {
    groupList.value = await getAllGroups()
  } catch (e) {
    /* interceptor */
  }
}

// ==================== 对话框逻辑 ====================
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)
const formData = reactive({
  id: null,
  jobGroup: null,
  jobDesc: '',
  author: '',
  scheduleType: 'CRON',
  scheduleConf: '',
  misfireStrategy: 'DO_NOTHING',
  executorHandler: '',
  executorParam: '',
  executorBlockStrategy: 'SERIAL_EXECUTION',
  executorTimeout: 0,
  executorFailRetryCount: 0,
  childJobIds: '',
  triggerStatus: 0
})
const formRules = {
  jobGroup: [{ required: true, message: '请选择分组', trigger: 'change' }],
  jobDesc: [{ required: true, message: '请输入任务描述', trigger: 'blur' }],
  executorHandler: [{ required: true, message: '请选择Handler', trigger: 'change' }],
  scheduleType: [{ required: true, message: '请选择调度类型', trigger: 'change' }]
}

function handleAdd() {
  dialogTitle.value = '新增任务'
  dialogVisible.value = true
}

function handleEdit(row) {
  dialogTitle.value = '编辑任务'
  Object.assign(formData, row)
  dialogVisible.value = true
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `确定删除任务「${row.jobDesc}」？`,
      '提示',
      { type: 'warning' }
    )
    await deleteJob(row.id)
    ElMessage.success('删除成功')
    search.handleSearch()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '删除失败')
  }
}

async function handleToggleStatus(row) {
  const action = row.triggerStatus === 1 ? '停止' : '启动'
  try {
    await ElMessageBox.confirm(
      `确定${action}任务「${row.jobDesc}」？`,
      '提示',
      { type: 'warning' }
    )
    if (row.triggerStatus === 1) {
      await stopJob(row.id)
    } else {
      await startJob(row.id)
    }
    ElMessage.success(`${action}成功`)
    search.handleSearch()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || `${action}失败`)
  }
}

async function handleTrigger(row) {
  try {
    await ElMessageBox.confirm(
      `确定立即执行任务「${row.jobDesc}」？`,
      '提示',
      { type: 'warning' }
    )
    await triggerJob(row.id)
    ElMessage.success('已提交执行')
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '执行失败')
  }
}

function handleViewLog(row) {
  router.push({ path: '/job/log', query: { jobId: row.id, jobDesc: row.jobDesc } })
}

async function handleSubmit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (formData.id) {
          await updateJob(formData.id, formData)
          ElMessage.success('更新成功')
        } else {
          await createJob(formData)
          ElMessage.success('创建成功')
        }
        dialogVisible.value = false
        search.handleSearch()
      } catch (e) {
        ElMessage.error(e.message || '操作失败')
      }
    }
  })
}

function handleDialogClose() {
  Object.assign(formData, {
    id: null,
    jobGroup: null,
    jobDesc: '',
    author: '',
    scheduleType: 'CRON',
    scheduleConf: '',
    misfireStrategy: 'DO_NOTHING',
    executorHandler: '',
    executorParam: '',
    executorBlockStrategy: 'SERIAL_EXECUTION',
    executorTimeout: 0,
    executorFailRetryCount: 0,
    childJobIds: '',
    triggerStatus: 0
  })
  formRef.value?.clearValidate()
}

// ==================== 初始化 ====================
loadHandlers()
loadGroups()
</script>

<style scoped>
.job-container {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>