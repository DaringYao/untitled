<template>
  <div class="cache-management">
    <el-row :gutter="20" class="mb-4">
      <el-col :span="6">
        <el-card>
          <el-statistic title="缓存键总数" :value="stats.totalKeys">
            <template #suffix>个</template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card>
          <el-statistic title="占用内存" :value="parseFloat(stats.usedMemory)" :precision="1">
            <template #suffix>MB</template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card>
          <el-statistic title="缓存命中率" :value="parseFloat(stats.hitRate)" :precision="1">
            <template #suffix>%</template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card>
          <el-statistic title="缓存状态">
            <template #value>
              <el-tag :type="stats.cacheEnabled ? 'success' : 'danger'">
                {{ stats.cacheEnabled ? '运行中' : '已停止' }}
              </el-tag>
            </template>
          </el-statistic>
        </el-card>
      </el-col>
    </el-row>

    <el-card>
      <template #header>
        <div class="card-header">
          <span>缓存列表</span>
          <div>
            <el-button v-permission="'cache:refresh'" type="warning" @click="handleRefreshCache">
              刷新缓存
            </el-button>
            <el-button v-permission="'cache:clearAll'" type="danger" @click="handleClearAllCache">
              清空所有缓存
            </el-button>
          </div>
        </div>
      </template>

      <ghost-table
        :data="tableData"
        :columns="columns"
        :loading="loading"
        :total="total"
        :page-num="queryParams.pageNum"
        :page-size="queryParams.pageSize"
        :row-key="'cacheKey'"
        :border="true"
        :pagination="true"
        :page-sizes="[10, 20, 50]"
        @page-change="loadData"
        @size-change="loadData"
        @action-click="onActionClick"
      >
        <template #column-actions="{ row }">
          <el-button
            v-permission="'cache:clear'"
            link
            type="danger"
            size="small"
            @click="onActionClick({ action: 'clear', row })"
          >
            清理
          </el-button>
        </template>
      </ghost-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getCacheStats,
  getCacheList,
  clearCache,
  clearAllCache,
  refreshCache
} from '@/api/system/cache'
import { useTable } from '@/composables/useTable'

const { loading, tableData, total, loadData } = useTable({
  fetchApi: async (params) => {
    const res = await getCacheList(params)
    return { records: res.data.records || [], total: res.data.total || 0 }
  },
  defaultQueryParams: { pageNum: 1, pageSize: 20 }
})

const queryParams = reactive({ pageNum: 1, pageSize: 20 })

const stats = reactive({
  cacheEnabled: false,
  totalKeys: 0,
  usedMemory: '0',
  hitRate: '0',
  missRate: '0'
})

const loadStats = async () => {
  try {
    const response = await getCacheStats()
    Object.assign(stats, response.data)
  } catch (err) {
    console.error('获取缓存统计失败:', err)
  }
}

async function onActionClick({ action, row }) {
  if (action === 'clear') {
    try {
      await ElMessageBox.confirm(`确定要清理缓存 "${row.cacheKey}" 吗？`, '提示', { type: 'warning' })
      await clearCache(row.cacheKey)
      ElMessage.success('缓存清理成功')
      loadData()
      loadStats()
    } catch (err) {
      if (err !== 'cancel') ElMessage.error('缓存清理失败')
    }
  }
}

async function handleClearAllCache() {
  try {
    await ElMessageBox.confirm('确定要清空所有缓存吗？这可能导致系统性能暂时下降！', '警告', { type: 'warning' })
    await clearAllCache()
    ElMessage.success('所有缓存已清空')
    loadData()
    loadStats()
  } catch (err) {
    if (err !== 'cancel') ElMessage.error('清空缓存失败')
  }
}

async function handleRefreshCache() {
  try {
    await refreshCache()
    ElMessage.success('缓存刷新成功')
    loadData()
    loadStats()
  } catch (err) {
    ElMessage.error('刷新缓存失败')
  }
}

const columns = [
  { prop: 'cacheKey', label: '缓存键', minWidth: 200 },
  { prop: 'cacheName', label: '缓存名称', minWidth: 200 },
  { prop: 'size', label: '大小', width: 100 },
  { prop: 'hitCount', label: '命中次数', width: 100 },
  { prop: 'expireTime', label: '过期时间', width: 180 },
  {
    label: '操作',
    width: 120,
    fixed: 'right',
    type: 'actions',
    actions: [
      { key: 'clear', text: '清理', type: 'danger', permission: 'cache:clear' }
    ]
  }
]

onMounted(() => {
  loadStats()
  loadData()
})
</script>

<style scoped>
.cache-management {
  padding: 20px;
}
.mb-4 {
  margin-bottom: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>