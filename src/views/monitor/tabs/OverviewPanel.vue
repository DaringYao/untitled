<template>
  <div class="overview-panel panel">
    <h2>资源健康概览</h2>

    <el-row :gutter="20" style="margin-bottom: 20px;">
      <el-col :span="6" v-for="item in summaryData" :key="item.resourceType">
        <el-card shadow="hover" class="resource-card">
          <div class="card-header">
            <span>{{ item.resourceType }}</span>
            <el-tag type="info">{{ item.instanceCount }} 个实例</el-tag>
          </div>

          <!-- CPU 异常 -->
          <div class="metric-item">
            <i class="el-icon-cpu icon-cpu"></i>
            <span class="label">CPU >80%</span>
            <el-badge :value="item.cpuHigh" class="badge" type="danger" />
          </div>

          <!-- 内存异常 -->
          <div class="metric-item" >
            <i class="el-icon-memory icon-memory"></i>
            <span class="label">内存 >80%</span>
            <el-badge :value="item.memoryHigh" class="badge" type="warning" />
          </div>

          <!-- 存储异常 -->
          <div class="metric-item">
            <i class="el-icon-box icon-storage"></i>
            <span class="label">存储 >80%</span>
            <el-badge :value="item.storageHigh" class="badge" type="success" />
          </div>

          <!-- 无异常 -->
          <div class="metric-item no-issue" v-if="item.cpuHigh === 0 && item.memoryHigh === 0 && item.storageHigh === 0">
            <i class="el-icon-success icon-ok"></i>
            <span>一切正常</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-button type="primary" @click="refresh" icon="el-icon-refresh">刷新数据</el-button>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';

// 📦 数据源（可切换）
const summaryData = ref([]);

// ✅ 测试数据（本地调试时使用）
const mockData = [
  {
    resourceType: '虚拟机',
    instanceCount: 5,
    cpuHigh: 1,
    memoryHigh: 2,
    storageHigh: 0
  },
  {
    resourceType: 'MySQL',
    instanceCount: 3,
    cpuHigh: 0,
    memoryHigh: 1,
    storageHigh: 1
  },
  {
    resourceType: 'MariaDB',
    instanceCount: 2,
    cpuHigh: 1,
    memoryHigh: 0,
    storageHigh: 0
  },
  {
    resourceType: 'Kafka',
    instanceCount: 4,
    cpuHigh: 0,
    memoryHigh: 0,
    storageHigh: 1
  },
  {
    resourceType: 'Redis',
    instanceCount: 2,
    cpuHigh: 0,
    memoryHigh: 0,
    storageHigh: 0
  }
];

// 🔁 刷新逻辑（可切换来源）
async function fetchData() {
  try {
    // 示例：使用真实 API 请求
    // const res = await axios.get('/api/monitor/overview');
    // summaryData.value = res.data;

    // ✅ 替换为测试数据（取消上面注释即可对接后端）
    summaryData.value = [...mockData];
  } catch (err) {
    console.error('获取概览数据失败', err);
    summaryData.value = [...mockData]; // 出错回退到测试数据
  }
}

function refresh() {
  fetchData();
}

onMounted(() => {
  fetchData();
});
</script>

<style scoped>
.overview-panel {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  font-weight: bold;
}

.resource-card {
  border-radius: 8px;
  transition: all 0.3s ease-in-out;
  margin-bottom: 15px;
}

.resource-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.1);
}

.metric-item {
  display: flex;
  align-items: center;
  margin: 8px 0;
  padding: 6px 10px;
  background-color: #f9f9f9;
  border-radius: 6px;
}

.metric-item.no-issue {
  background-color: #f0f9eb;
  color: #67c23a;
  justify-content: center;
  font-size: 13px;
}

.icon-cpu {
  color: #f56c6c;
  margin-right: 8px;
}

.icon-memory {
  color: #e6a23c;
  margin-right: 8px;
}

.icon-storage {
  color: #409EFF;
  margin-right: 8px;
}

.icon-ok {
  color: #67c23a;
  margin-right: 8px;
}

.label {
  flex: 1;
  font-size: 13px;
}

.badge {
  margin-left: auto;
}
</style>