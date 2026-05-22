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
            <el-button type="warning" @click="handleRefreshCache">刷新缓存</el-button>
            <el-button type="danger" @click="handleClearAllCache">清空所有缓存</el-button>
          </div>
        </div>
      </template>

      <el-table v-loading="loading" :data="tableData" border>
        <el-table-column prop="cacheKey" label="缓存键" />
        <el-table-column prop="cacheName" label="缓存名称" />
        <el-table-column prop="size" label="大小" width="100" />
        <el-table-column prop="hitCount" label="命中次数" width="100" />
        <el-table-column prop="expireTime" label="过期时间" width="180" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="danger" @click="handleClearCache(row)">清理</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="queryParams.pageNum"
        v-model:page-size="queryParams.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadData"
        @current-change="loadData"
        class="mt-4"
      />
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCacheStats, getCacheList, clearCache, clearAllCache, refreshCache } from '@/api/system/cache'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)

const stats = reactive({
  cacheEnabled: false,
  totalKeys: 0,
  usedMemory: '0',
  hitRate: '0',
  missRate: '0'
})

const queryParams = reactive({
  pageNum: 1,
  pageSize: 20
})

const loadStats = async () => {
  try {
    const response = await getCacheStats()
    Object.assign(stats, response.data)
  } catch (error) {
    console.error('获取缓存统计失败:', error)
  }
}

const loadData = async () => {
  try {
    loading.value = true
    const response = await getCacheList(queryParams)
    tableData.value = response.data.records || []
    total.value = response.data.total || 0
  } catch (error) {
    ElMessage.error('加载缓存列表失败')
  } finally {
    loading.value = false
  }
}

const handleClearCache = (row) => {
  ElMessageBox.confirm(`确定要清理缓存 "${row.cacheKey}" 吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await clearCache(row.cacheKey)
      ElMessage.success('缓存清理成功')
      loadData()
      loadStats()
    } catch (error) {
      ElMessage.error('缓存清理失败')
    }
  }).catch(() => {})
}

const handleClearAllCache = () => {
  ElMessageBox.confirm('确定要清空所有缓存吗？这可能导致系统性能暂时下降！', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      loading.value = true
      await clearAllCache()
      ElMessage.success('所有缓存已清空')
      loadData()
      loadStats()
    } catch (error) {
      ElMessage.error('清空缓存失败')
    } finally {
      loading.value = false
    }
  }).catch(() => {})
}

const handleRefreshCache = async () => {
  try {
    loading.value = true
    await refreshCache()
    ElMessage.success('缓存刷新成功')
    loadData()
    loadStats()
  } catch (error) {
    ElMessage.error('刷新缓存失败')
  } finally {
    loading.value = false
  }
}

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

.mt-4 {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>
