<template>
  <div class="job-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>任务管理</span>
          <div>
            <el-button type="info" @click="handleRefreshStatus"><el-icon><Refresh /></el-icon> 刷新</el-button>
            <el-button type="primary" @click="handleAdd"><el-icon><Plus /></el-icon> 新增任务</el-button>
          </div>
        </div>
      </template>

      <!-- 搜索栏 -->
      <el-form :inline="true" :model="queryParams" class="search-form">
        <el-form-item label="分组">
          <el-select v-model="queryParams.jobGroup" placeholder="全部" clearable>
            <el-option v-for="g in groupList" :key="g.id" :label="g.title" :value="g.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.triggerStatus" placeholder="全部" clearable>
            <el-option label="运行中" :value="1" />
            <el-option label="停止" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="任务描述">
          <el-input v-model="queryParams.jobDesc" placeholder="请输入" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="Handler">
          <el-input v-model="queryParams.executorHandler" placeholder="请输入" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 任务表格 -->
      <el-table :data="tableData" border style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column label="分组" width="100">
          <template #default="scope">{{ getGroupName(scope.row.jobGroup) }}</template>
        </el-table-column>
        <el-table-column prop="jobDesc" label="任务描述" min-width="150" show-overflow-tooltip />
        <el-table-column prop="scheduleType" label="调度类型" width="100" align="center">
          <template #default="scope">
            <el-tag size="small">{{ getScheduleTypeLabel(scope.row.scheduleType) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="scheduleConf" label="调度配置" width="140" show-overflow-tooltip />
        <el-table-column prop="executorHandler" label="Handler" width="150" show-overflow-tooltip />
        <el-table-column label="状态" width="80" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.triggerStatus === 1 ? 'success' : 'info'">
              {{ scope.row.triggerStatus === 1 ? '运行中' : '停止' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="author" label="负责人" width="80" />
        <el-table-column label="操作" width="280" align="center" fixed="right">
          <template #default="scope">
            <el-button link type="primary" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button link type="success" @click="handleTrigger(scope.row)">执行</el-button>
            <el-button link :type="scope.row.triggerStatus === 1 ? 'warning' : 'success'"
              @click="handleToggleStatus(scope.row)">
              {{ scope.row.triggerStatus === 1 ? '停止' : '启动' }}
            </el-button>
            <el-button link type="info" @click="handleViewLog(scope.row)">日志</el-button>
            <el-button link type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination v-model:current-page="queryParams.pageNum" v-model:page-size="queryParams.pageSize"
        :total="total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadData" @current-change="loadData" class="pagination" />
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="700px" @close="handleDialogClose">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="120px">
        <el-form-item label="执行器/分组" prop="jobGroup">
          <el-select v-model="formData.jobGroup" placeholder="请选择分组" style="width: 100%">
            <el-option v-for="g in groupList" :key="g.id" :label="g.title" :value="g.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="任务描述" prop="jobDesc">
          <el-input v-model="formData.jobDesc" placeholder="请输入任务描述" />
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="formData.author" placeholder="请输入负责人" />
        </el-form-item>
        <el-form-item label="报警邮件">
          <el-input v-model="formData.alarmEmail" placeholder="多个逗号分隔" />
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
        <el-form-item label="调度配置" prop="scheduleConf" v-if="['CRON','FIX_RATE','FIX_DELAY'].includes(formData.scheduleType)">
          <el-input v-model="formData.scheduleConf"
            :placeholder="formData.scheduleType === 'CRON' ? '0 0/5 * * * ?' : '间隔秒数，如 60'">
            <template #append v-if="formData.scheduleType === 'CRON'">
              <el-tooltip content="标准 6 位 Cron 表达式"><el-icon><QuestionFilled /></el-icon></el-tooltip>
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
          <el-select v-model="formData.executorHandler" placeholder="请选择" filterable style="width: 100%">
            <el-option v-for="(name, key) in handlerMap" :key="key" :label="`${name} (${key})`" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="任务参数">
          <el-input v-model="formData.executorParam" type="textarea" :rows="3" placeholder='{"key": "value"}（JSON，可选）' />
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
              <el-input-number v-model="formData.executorTimeout" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="重试次数">
              <el-input-number v-model="formData.executorFailRetryCount" :min="0" :max="10" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="子任务ID">
          <el-input v-model="formData.childJobIds" placeholder="多个逗号分隔，如 1,2,3" />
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh, QuestionFilled } from '@element-plus/icons-vue'
import { getJobList, createJob, updateJob, deleteJob, startJob, stopJob, triggerJob, getHandlers, getAllGroups } from '@/api/job'

const router = useRouter()
const queryParams = reactive({ jobGroup: null, triggerStatus: null, jobDesc: '', executorHandler: '', pageNum: 1, pageSize: 10 })
const tableData = ref([])
const total = ref(0)
const loading = ref(false)
const handlerMap = ref({})
const groupList = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)
const formData = reactive({
  id: null, jobGroup: null, jobDesc: '', author: '', alarmEmail: '',
  scheduleType: 'CRON', scheduleConf: '', misfireStrategy: 'DO_NOTHING',
  executorHandler: '', executorParam: '', executorBlockStrategy: 'SERIAL_EXECUTION',
  executorTimeout: 0, executorFailRetryCount: 0, childJobIds: '', triggerStatus: 0
})
const formRules = {
  jobGroup: [{ required: true, message: '请选择分组', trigger: 'change' }],
  jobDesc: [{ required: true, message: '请输入任务描述', trigger: 'blur' }],
  executorHandler: [{ required: true, message: '请选择Handler', trigger: 'change' }],
  scheduleType: [{ required: true, message: '请选择调度类型', trigger: 'change' }]
}

const getGroupName = (groupId) => {
  const g = groupList.value.find(item => item.id === groupId)
  return g ? g.title : groupId
}
const getScheduleTypeLabel = (type) => {
  const map = { CRON: 'CRON', FIX_RATE: '固定速度', FIX_DELAY: '固定延迟', API: 'API', MANUAL: '人工', PARENT_CHILD: '父子' }
  return map[type] || type
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getJobList(queryParams)
    tableData.value = res.records || []
    total.value = res.total || 0
  } catch (e) {} finally { loading.value = false }
}
const loadHandlers = async () => { try { handlerMap.value = await getHandlers() } catch (e) {} }
const loadGroups = async () => { try { groupList.value = await getAllGroups() } catch (e) {} }
const handleQuery = () => { queryParams.pageNum = 1; loadData() }
const handleReset = () => { queryParams.jobGroup = null; queryParams.triggerStatus = null; queryParams.jobDesc = ''; queryParams.executorHandler = ''; handleQuery() }
const handleRefreshStatus = () => { loadData(); loadHandlers(); loadGroups() }
const handleAdd = () => { dialogTitle.value = '新增任务'; dialogVisible.value = true }
const handleEdit = (row) => { dialogTitle.value = '编辑任务'; Object.assign(formData, row); dialogVisible.value = true }
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除任务「${row.jobDesc}」？`, '提示', { type: 'warning' })
    await deleteJob(row.id); ElMessage.success('删除成功'); loadData()
  } catch (e) { if (e !== 'cancel') ElMessage.error(e.message || '删除失败') }
}
const handleToggleStatus = async (row) => {
  const action = row.triggerStatus === 1 ? '停止' : '启动'
  try {
    await ElMessageBox.confirm(`确定${action}任务「${row.jobDesc}」？`, '提示', { type: 'warning' })
    if (row.triggerStatus === 1) await stopJob(row.id); else await startJob(row.id)
    ElMessage.success(`${action}成功`); loadData()
  } catch (e) { if (e !== 'cancel') ElMessage.error(e.message || `${action}失败`) }
}
const handleTrigger = async (row) => {
  try {
    await ElMessageBox.confirm(`确定立即执行任务「${row.jobDesc}」？`, '提示', { type: 'warning' })
    await triggerJob(row.id); ElMessage.success('已提交执行')
  } catch (e) { if (e !== 'cancel') ElMessage.error(e.message || '执行失败') }
}
const handleViewLog = (row) => { router.push({ path: '/job/log', query: { jobId: row.id, jobDesc: row.jobDesc } }) }
const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (formData.id) { await updateJob(formData.id, formData); ElMessage.success('更新成功') }
        else { await createJob(formData); ElMessage.success('创建成功') }
        dialogVisible.value = false; loadData()
      } catch (e) { ElMessage.error(e.message || '操作失败') }
    }
  })
}
const handleDialogClose = () => {
  Object.assign(formData, { id: null, jobGroup: null, jobDesc: '', author: '', alarmEmail: '',
    scheduleType: 'CRON', scheduleConf: '', misfireStrategy: 'DO_NOTHING',
    executorHandler: '', executorParam: '', executorBlockStrategy: 'SERIAL_EXECUTION',
    executorTimeout: 0, executorFailRetryCount: 0, childJobIds: '', triggerStatus: 0 })
  formRef.value?.clearValidate()
}
onMounted(() => { loadData(); loadHandlers(); loadGroups() })
</script>

<style scoped>
.job-container { padding: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.search-form { margin-bottom: 20px; }
.pagination { margin-top: 20px; justify-content: flex-end; }
</style>
