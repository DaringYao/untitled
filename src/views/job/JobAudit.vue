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

      <!-- 搜索栏 -->
      <el-form :inline="true" :model="queryParams" class="search-form">
        <el-form-item label="任务ID">
          <el-input v-model.number="queryParams.jobId" placeholder="任务ID" clearable style="width: 120px" />
        </el-form-item>
        <el-form-item label="操作类型">
          <el-select v-model="queryParams.operateType" placeholder="全部" clearable>
            <el-option v-for="t in operateTypes" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 审计表格 -->
      <el-table :data="tableData" border style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="jobId" label="任务ID" width="80" align="center" />
        <el-table-column prop="jobDesc" label="任务描述" width="150" show-overflow-tooltip />
        <el-table-column label="操作类型" width="110" align="center">
          <template #default="scope">
            <el-tag :type="getOperateTagType(scope.row.operateType)" size="small">
              {{ getOperateLabel(scope.row.operateType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="operateUser" label="操作人" width="120" align="center" />
        <el-table-column prop="operateDetail" label="操作详情" min-width="200" show-overflow-tooltip />
        <el-table-column label="操作结果" width="90" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.operateResult === 'SUCCESS' ? 'success' : 'danger'" size="small">
              {{ scope.row.operateResult === 'SUCCESS' ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作时间" width="170">
          <template #default="scope">
            {{ formatTime(scope.row.createdAt) }}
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'
import { getAuditList, cleanAuditLogs } from '@/api/job'

const operateTypes = [
  { value: 'ADD', label: '创建' },
  { value: 'UPDATE', label: '更新' },
  { value: 'DELETE', label: '删除' },
  { value: 'START', label: '启动' },
  { value: 'STOP', label: '停止' },
  { value: 'TRIGGER', label: '手动触发' },
  { value: 'PAUSE', label: '暂停' }
]

const getOperateLabel = (type) => {
  const found = operateTypes.find(t => t.value === type)
  return found ? found.label : type
}

const getOperateTagType = (type) => {
  const map = { ADD: 'success', UPDATE: 'warning', DELETE: 'danger', START: '', STOP: 'info', TRIGGER: 'primary', PAUSE: 'info' }
  return map[type] || ''
}

const formatTime = (t) => {
  if (!t) return '-'
  if (typeof t === 'string') return t.replace('T', ' ').substring(0, 19)
  return String(t)
}

const queryParams = reactive({ jobId: null, operateType: null, pageNum: 1, pageSize: 10 })
const tableData = ref([])
const total = ref(0)
const loading = ref(false)

const loadData = async () => {
  loading.value = true
  try {
    const res = await getAuditList(queryParams)
    tableData.value = res.records || []
    total.value = res.total || 0
  } catch (e) { /* handled by interceptor */ } finally {
    loading.value = false
  }
}

const handleQuery = () => { queryParams.pageNum = 1; loadData() }
const handleReset = () => {
  queryParams.jobId = null
  queryParams.operateType = null
  handleQuery()
}

const handleClean = async () => {
  try {
    await ElMessageBox.confirm('确定清理 90 天前的审计日志？', '提示', { type: 'warning' })
    const res = await cleanAuditLogs(90)
    ElMessage.success(`清理完成，共删除 ${res.deleted || 0} 条审计日志`)
    loadData()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '清理失败')
  }
}

onMounted(() => loadData())
</script>

<style scoped>
.audit-container { padding: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.search-form { margin-bottom: 20px; }
.pagination { margin-top: 20px; justify-content: flex-end; }
</style>
