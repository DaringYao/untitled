<template>
  <div class="log-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>
            执行日志
            <el-tag v-if="jobId" type="info" size="small" style="margin-left: 8px">任务 #{{ jobId }}</el-tag>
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
      <el-row :gutter="20" style="margin-bottom: 20px" v-if="statistics.totalCount > 0">
        <el-col :span="6">
          <el-statistic title="总调度次数" :value="statistics.totalCount" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="成功次数" :value="statistics.successCount">
            <template #suffix><span style="color: #67C23A; font-size: 14px">次</span></template>
          </el-statistic>
        </el-col>
        <el-col :span="6">
          <el-statistic title="失败次数" :value="statistics.failCount">
            <template #suffix><span style="color: #F56C6C; font-size: 14px">次</span></template>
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

      <!-- 搜索栏 -->
      <el-form :inline="true" :model="queryParams" class="search-form">
        <el-form-item label="执行器分组">
          <el-select v-model="queryParams.jobGroup" placeholder="全部" clearable>
            <el-option v-for="g in groups" :key="g.id" :label="g.title" :value="g.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="执行结果">
          <el-select v-model="queryParams.handleCode" placeholder="全部" clearable>
            <el-option label="成功" :value="200" />
            <el-option label="失败" :value="500" />
            <el-option label="未执行" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="调度时间">
          <el-date-picker v-model="timeRange" type="daterange" range-separator="至"
                          start-placeholder="开始日期" end-placeholder="结束日期"
                          value-format="YYYY-MM-DD" @change="handleTimeChange" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 日志表格 -->
      <el-table :data="tableData" border style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="jobId" label="任务ID" width="70" align="center" />
        <el-table-column prop="executorHandler" label="Handler" width="150" show-overflow-tooltip />
        <el-table-column label="调度时间" width="170">
          <template #default="scope">
            {{ formatTime(scope.row.triggerTime) }}
          </template>
        </el-table-column>
        <el-table-column label="调度结果" width="90" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.triggerCode === 200 ? 'success' : 'danger'" size="small">
              {{ scope.row.triggerCode === 200 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="执行时间" width="170">
          <template #default="scope">
            {{ scope.row.handleTime ? formatTime(scope.row.handleTime) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="执行结果" width="90" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.handleCode === 200" type="success" size="small">成功</el-tag>
            <el-tag v-else-if="scope.row.handleCode === 500" type="danger" size="small">失败</el-tag>
            <el-tag v-else type="info" size="small">未执行</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="告警状态" width="90" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.alarmStatus === 0" type="info" size="small">默认</el-tag>
            <el-tag v-else-if="scope.row.alarmStatus === 1" type="info" size="small">无需告警</el-tag>
            <el-tag v-else-if="scope.row.alarmStatus === 2" type="success" size="small">告警成功</el-tag>
            <el-tag v-else-if="scope.row.alarmStatus === 3" type="danger" size="small">告警失败</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="triggerMsg" label="调度信息" min-width="150">
          <template #default="scope">
            <span style="white-space: pre-line; font-size: 12px; line-height: 1.4;">{{ scope.row.triggerMsg || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="handleMsg" label="执行信息" min-width="180">
          <template #default="scope">
            <span v-if="scope.row.handleMsg"
                  style="white-space: pre-line; font-size: 12px; line-height: 1.4;"
                  :style="{ color: scope.row.handleCode === 500 ? '#F56C6C' : '' }">
              {{ scope.row.handleMsg.length > 200 ? scope.row.handleMsg.substring(0, 200) + '...' : scope.row.handleMsg }}
            </span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center" fixed="right">
          <template #default="scope">
            <el-button link type="primary" @click="handleDetail(scope.row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        v-model:current-page="queryParams.pageNum"
        v-model:page-size="queryParams.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadData"
        @current-change="loadData"
        class="pagination"
      />
    </el-card>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailVisible" title="日志详情" width="750px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="日志ID">{{ detailData.id }}</el-descriptions-item>
        <el-descriptions-item label="任务ID">{{ detailData.jobId }}</el-descriptions-item>
        <el-descriptions-item label="Handler">{{ detailData.executorHandler }}</el-descriptions-item>
        <el-descriptions-item label="执行参数">{{ detailData.executorParam || '-' }}</el-descriptions-item>
        <el-descriptions-item label="重试次数">{{ detailData.executorFailRetryCount || 0 }}</el-descriptions-item>
        <el-descriptions-item label="告警状态">
          <el-tag v-if="detailData.alarmStatus === 0" type="info" size="small">默认</el-tag>
          <el-tag v-else-if="detailData.alarmStatus === 1" type="info" size="small">无需告警</el-tag>
          <el-tag v-else-if="detailData.alarmStatus === 2" type="success" size="small">告警成功</el-tag>
          <el-tag v-else-if="detailData.alarmStatus === 3" type="danger" size="small">告警失败</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="调度时间">{{ formatTime(detailData.triggerTime) }}</el-descriptions-item>
        <el-descriptions-item label="调度结果">
          <el-tag :type="detailData.triggerCode === 200 ? 'success' : 'danger'" size="small">
            {{ detailData.triggerCode === 200 ? '成功' : '失败' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="调度信息" :span="2">{{ detailData.triggerMsg || '-' }}</el-descriptions-item>
        <el-descriptions-item label="执行时间">{{ detailData.handleTime ? formatTime(detailData.handleTime) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="执行结果">
          <el-tag v-if="detailData.handleCode === 200" type="success" size="small">成功</el-tag>
          <el-tag v-else-if="detailData.handleCode === 500" type="danger" size="small">失败</el-tag>
          <el-tag v-else type="info" size="small">未执行</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="执行信息" :span="2" v-if="detailData.handleMsg">
          <pre style="white-space: pre-wrap; margin: 0; font-size: 12px; max-height: 300px; overflow-y: auto;"
               :style="{ color: detailData.handleCode === 500 ? '#F56C6C' : '#303133' }">{{ detailData.handleMsg }}</pre>
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'
import { getJobLogList, getJobLogDetail, cleanJobLogs, getJobStatistics, getAllGroups } from '@/api/job'

const route = useRoute()

const jobId = route.query.jobId ? Number(route.query.jobId) : null
const groups = ref([])
const timeRange = ref(null)

const queryParams = reactive({
  jobId,
  jobGroup: null,
  triggerTimeFrom: null,
  triggerTimeTo: null,
  handleCode: null,
  pageNum: 1,
  pageSize: 10
})
const tableData = ref([])
const total = ref(0)
const loading = ref(false)
const statistics = ref({ totalCount: 0, successCount: 0, failCount: 0, successRate: 0 })

const detailVisible = ref(false)
const detailData = ref({})

const formatTime = (t) => {
  if (!t) return '-'
  if (typeof t === 'string') return t.replace('T', ' ').substring(0, 19)
  return String(t)
}

const handleTimeChange = (val) => {
  if (val) {
    queryParams.triggerTimeFrom = val[0]
    queryParams.triggerTimeTo = val[1]
  } else {
    queryParams.triggerTimeFrom = null
    queryParams.triggerTimeTo = null
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getJobLogList(queryParams)
    tableData.value = res.records || []
    total.value = res.total || 0
  } catch (e) { /* handled by interceptor */ } finally {
    loading.value = false
  }
}

const loadStatistics = async () => {
  if (!jobId) return
  try {
    statistics.value = await getJobStatistics(jobId)
  } catch (e) { /* handled by interceptor */ }
}

const loadGroups = async () => {
  try {
    groups.value = await getAllGroups()
  } catch (e) { /* handled by interceptor */ }
}

const handleQuery = () => { queryParams.pageNum = 1; loadData() }
const handleReset = () => {
  queryParams.jobGroup = null
  queryParams.handleCode = null
  queryParams.triggerTimeFrom = null
  queryParams.triggerTimeTo = null
  timeRange.value = null
  handleQuery()
}

const handleDetail = async (row) => {
  try {
    detailData.value = await getJobLogDetail(row.id)
    detailVisible.value = true
  } catch (e) {
    ElMessage.error('加载详情失败')
  }
}

const handleClean = async () => {
  try {
    await ElMessageBox.confirm('确定清理 30 天前的执行日志？', '提示', { type: 'warning' })
    const res = await cleanJobLogs(30)
    ElMessage.success(`清理完成，共删除 ${res.deleted || 0} 条日志`)
    loadData()
    loadStatistics()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '清理失败')
  }
}

onMounted(() => {
  loadGroups()
  loadData()
  loadStatistics()
})
</script>

<style scoped>
.log-container { padding: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.search-form { margin-bottom: 20px; }
.pagination { margin-top: 20px; justify-content: flex-end; }
</style>
