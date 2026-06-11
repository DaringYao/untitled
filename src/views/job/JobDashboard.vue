<template>
  <div class="dashboard-container">
    <!-- 顶部任务状态卡片 -->
    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="任务总数" :value="dashboard.jobCount || 0">
            <template #prefix><el-icon><Timer /></el-icon></template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="运行中" :value="dashboard.runningCount || 0">
            <template #prefix><el-icon><VideoPlay /></el-icon></template>
            <template #suffix><span style="color: #67C23A; font-size: 14px">个</span></template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="已停止" :value="dashboard.stopCount || 0">
            <template #prefix><el-icon><VideoPause /></el-icon></template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="注册处理器" :value="dashboard.registeredHandlers || 0" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 30天调度统计卡片 -->
    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="30天总调度" :value="chart.totalTrigger || 0">
            <template #suffix><span style="font-size: 14px">次</span></template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="成功次数" :value="chart.totalSuc || 0">
            <template #suffix><span style="color: #67C23A; font-size: 14px">次</span></template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="失败次数" :value="chart.totalFail || 0">
            <template #suffix><span style="color: #F56C6C; font-size: 14px">次</span></template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="成功率">
            <template #default>
              <span :style="{ fontSize: '20px', color: (chart.totalSucRate||0) >= 80 ? '#67C23A' : (chart.totalSucRate||0) >= 50 ? '#E6A23C' : '#F56C6C' }">
                {{ chart.totalSucRate || 0 }}%
              </span>
            </template>
          </el-statistic>
        </el-card>
      </el-col>
    </el-row>

    <!-- 调度趋势图表 -->
    <el-card style="margin-bottom: 20px">
      <template #header>
        <div class="card-header">
          <span>调度趋势（近 30 天）</span>
          <el-button type="info" @click="loadData"><el-icon><Refresh /></el-icon> 刷新</el-button>
        </div>
      </template>
      <div ref="chartRef" style="width: 100%; height: 320px"></div>
    </el-card>

    <el-row :gutter="20">
      <!-- 调度器状态 -->
      <el-col :span="12">
        <el-card>
          <template #header><span>调度器状态</span></template>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="调度任务数">{{ dashboard.scheduledJobs || 0 }}</el-descriptions-item>
            <el-descriptions-item label="运行时长">{{ status.uptime || '-' }}</el-descriptions-item>
            <el-descriptions-item label="线程数">{{ status.threadCount || '-' }}</el-descriptions-item>
            <el-descriptions-item label="注册处理器">{{ dashboard.registeredHandlers || 0 }}</el-descriptions-item>
            <el-descriptions-item label="堆内存使用">{{ status.heapUsed || '-' }}</el-descriptions-item>
            <el-descriptions-item label="堆内存上限">{{ status.heapMax || '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <!-- 调度报表 -->
      <el-col :span="12">
        <el-card>
          <template #header><span>调度报表（最近 7 天）</span></template>
          <el-table :data="reportData" border style="width: 100%" max-height="240">
            <el-table-column prop="triggerDay" label="日期" width="110" />
            <el-table-column prop="runningCount" label="运行中" width="70" align="center" />
            <el-table-column prop="sucCount" label="成功" width="70" align="center">
              <template #default="scope">
                <span style="color: #67C23A">{{ scope.row.sucCount }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="failCount" label="失败" width="70" align="center">
              <template #default="scope">
                <span style="color: #F56C6C">{{ scope.row.failCount }}</span>
              </template>
            </el-table-column>
            <el-table-column label="成功率" align="center">
              <template #default="scope">
                <el-progress
                  :percentage="getSuccessRate(scope.row)"
                  :color="getSuccessRate(scope.row) > 80 ? '#67C23A' : getSuccessRate(scope.row) > 50 ? '#E6A23C' : '#F56C6C'"
                  :stroke-width="14"
                />
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { Timer, VideoPlay, VideoPause, Refresh } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { getDashboard, getSchedulerStatus, getLogReport, getChartInfo } from '@/api/job'

const dashboard = ref({})
const status = ref({})
const reportData = ref([])
const chart = ref({})
const chartRef = ref(null)
let chartInstance = null

const loadData = async () => {
  try { dashboard.value = await getDashboard() } catch (e) {}
  try { status.value = await getSchedulerStatus() } catch (e) {}
  try { reportData.value = await getLogReport(7) } catch (e) {}
  try {
    chart.value = await getChartInfo()
    await nextTick()
    renderChart(chart.value.reportList || [])
  } catch (e) {}
}

const renderChart = (reportList) => {
  if (!chartRef.value) return
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  }
  const days    = reportList.map(r => r.triggerDay)
  const sucData = reportList.map(r => r.sucCount || 0)
  const failData= reportList.map(r => r.failCount || 0)
  const runData = reportList.map(r => r.runningCount || 0)

  chartInstance.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['成功', '失败', '运行中'], bottom: 0 },
    grid: { left: '3%', right: '3%', bottom: '15%', top: '10%', containLabel: true },
    xAxis: { type: 'category', data: days, axisLabel: { rotate: 45, fontSize: 11 } },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      { name: '成功',   type: 'bar', stack: 'total', data: sucData,  itemStyle: { color: '#67C23A' } },
      { name: '失败',   type: 'bar', stack: 'total', data: failData, itemStyle: { color: '#F56C6C' } },
      { name: '运行中', type: 'bar', stack: 'total', data: runData,  itemStyle: { color: '#E6A23C' } }
    ]
  })
}

const getSuccessRate = (row) => {
  const total = (row.sucCount || 0) + (row.failCount || 0)
  return total > 0 ? Math.round((row.sucCount / total) * 100) : 0
}

const handleResize = () => chartInstance?.resize()

onMounted(() => {
  loadData()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})
</script>

<style scoped>
.dashboard-container { padding: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
</style>
