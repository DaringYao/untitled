<template>
  <div class="redis-panel panel">
    <h1>Redis 实例列表</h1>
    <el-table :data="instancesWithMetrics" border style="width: 100%" @row-click="handleRowClick" highlight-current-row>
      <el-table-column prop="id" label="ID" width="80" align="center" fixed></el-table-column>
      <el-table-column prop="host" label="主机地址" min-width="150"></el-table-column>
      <el-table-column prop="port" label="端口" width="100" align="center"></el-table-column>
      <el-table-column prop="mode" label="模式" width="120" align="center"></el-table-column>

      <el-table-column label="内存 (%)" width="140" align="center">
        <template #default="scope">
          <MiniChart :data="scope.row.memoryHistory" :current="scope.row.memoryUsage" color="#E6A23C" />
        </template>
      </el-table-column>
      <el-table-column label="命中率 (%)" width="140" align="center">
        <template #default="scope">
          <MiniChart :data="scope.row.hitRateHistory" :current="scope.row.hitRate" color="#67C23A" />
        </template>
      </el-table-column>
      <el-table-column label="QPS" width="140" align="center">
        <template #default="scope">
          <MiniChart :data="scope.row.qpsHistory" :current="scope.row.qps" color="#409EFF" />
        </template>
      </el-table-column>
    </el-table>

    <el-collapse v-model="activeCollapse" class="mt-4">
      <el-collapse-item title="详细信息" name="details">
        <div v-if="selectedInstance" class="instance-details">
          <p><strong>ID:</strong> {{ selectedInstance.id }}</p>
          <p><strong>主机地址:</strong> {{ selectedInstance.host }}</p>
          <p><strong>端口:</strong> {{ selectedInstance.port }}</p>
          <p><strong>模式:</strong> {{ selectedInstance.mode }}</p>

          <div v-if="metricsLoading" class="loading">加载中...</div>
          <div v-else-if="metrics[selectedInstance.id]" class="metrics">
            <p><i class="el-icon-box"></i> 内存使用率：{{ metrics[selectedInstance.id].memory.toFixed(2) }}%</p>
            <p><i class="el-icon-check"></i> 命中率：{{ metrics[selectedInstance.id].hitRate.toFixed(2) }}%</p>
            <p><i class="el-icon-s-data"></i> QPS：{{ metrics[selectedInstance.id].qps.toFixed(0) }}</p>
            <p><i class="el-icon-connection"></i> 连接数：{{ metrics[selectedInstance.id].connections }}</p>
            <p><i class="el-icon-document"></i> Key 数量：{{ metrics[selectedInstance.id].keys }}</p>
          </div>
          <div v-else class="no-metrics">无法加载监控数据。</div>
        </div>
        <div v-else class="no-selection">请选择一个实例查看详细信息。</div>
      </el-collapse-item>
    </el-collapse>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import MiniChart from '@/components/Chart/MiniChart.vue';

const instances = ref([]);
const metrics = ref({});
const histories = ref({});
const selectedInstance = ref(null);
const activeCollapse = ref('');
const metricsLoading = ref(false);

const instancesWithMetrics = computed(() => {
  return instances.value.map(instance => {
    const metric = metrics.value[instance.id];
    const history = histories.value[instance.id] || { memory: [], hitRate: [], qps: [] };

    return {
      ...instance,
      memoryUsage: metric?.memory || null,
      hitRate: metric?.hitRate || null,
      qps: metric?.qps || null,
      memoryHistory: [...history.memory],
      hitRateHistory: [...history.hitRate],
      qpsHistory: [...history.qps]
    };
  });
});

const generateRandomInstances = (count) => {
  const modes = ['standalone', 'sentinel', 'cluster', 'cluster'];
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    host: `redis-${(i + 1).toString().padStart(2, '0')}.example.com`,
    port: 6379 + i,
    mode: modes[Math.floor(Math.random() * modes.length)]
  }));
};

const generateRandomMetrics = () => ({
  memory: Math.random() * 60 + 30,
  hitRate: Math.random() * 20 + 75,
  qps: Math.random() * 10000 + 2000,
  connections: Math.floor(Math.random() * 500 + 100),
  keys: Math.floor(Math.random() * 100000 + 10000)
});

let updateInterval = null;
const HISTORY_LENGTH = 10;

const initializeHistories = () => {
  instances.value.forEach(instance => {
    const initialMetric = generateRandomMetrics();
    metrics.value[instance.id] = initialMetric;
    histories.value[instance.id] = {
      memory: Array(HISTORY_LENGTH).fill(initialMetric.memory),
      hitRate: Array(HISTORY_LENGTH).fill(initialMetric.hitRate),
      qps: Array(HISTORY_LENGTH).fill(initialMetric.qps)
    };
  });
};

const updateAllMetrics = () => {
  instances.value.forEach(instance => {
    const newMetric = generateRandomMetrics();
    metrics.value[instance.id] = {
      memory: parseFloat(newMetric.memory.toFixed(2)),
      hitRate: parseFloat(newMetric.hitRate.toFixed(2)),
      qps: parseFloat(newMetric.qps.toFixed(0)),
      connections: newMetric.connections,
      keys: newMetric.keys
    };

    const history = histories.value[instance.id];
    history.memory.push(metrics.value[instance.id].memory);
    history.hitRate.push(metrics.value[instance.id].hitRate);
    history.qps.push(metrics.value[instance.id].qps);

    if (history.memory.length > HISTORY_LENGTH) history.memory.shift();
    if (history.hitRate.length > HISTORY_LENGTH) history.hitRate.shift();
    if (history.qps.length > HISTORY_LENGTH) history.qps.shift();
  });
};

onMounted(() => {
  setTimeout(() => {
    instances.value = generateRandomInstances(4);
    initializeHistories();
    updateInterval = setInterval(updateAllMetrics, 3000);
  }, 500);
});

onBeforeUnmount(() => {
  if (updateInterval) clearInterval(updateInterval);
});

function handleRowClick(row) {
  selectedInstance.value = row;
  activeCollapse.value = 'details';
}
</script>

<style scoped>
.redis-panel {
  padding: 20px;
  max-width: 100%;
  margin: 0 auto;
}

.redis-panel h1 {
  margin-bottom: 20px;
  color: #333;
}

:deep(.el-table__cell) {
  padding: 4px 0;
}

:deep(.el-table .cell) {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.instance-details {
  padding: 10px 0;
}

.instance-details p {
  margin: 8px 0;
}

.loading, .no-selection, .no-metrics {
  color: #999;
  text-align: center;
  padding: 20px 0;
}

.metrics p {
  margin: 10px 0;
  font-size: 1.05em;
}
</style>
