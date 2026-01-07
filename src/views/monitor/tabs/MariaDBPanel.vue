<template>
  <div class="mariadb-panel panel">
    <h1>MariaDB 实例列表</h1>
    <el-table :data="instancesWithMetrics" border style="width: 100%" @row-click="handleRowClick" highlight-current-row>
      <el-table-column prop="id" label="ID" width="80" align="center" fixed></el-table-column>
      <el-table-column prop="host" label="主机地址" min-width="150"></el-table-column>
      <el-table-column prop="port" label="端口" width="100" align="center"></el-table-column>
      <el-table-column prop="version" label="版本号" width="150"></el-table-column>

      <el-table-column label="CPU (%)" width="140" align="center">
        <template #default="scope">
          <MiniChart :data="scope.row.cpuHistory" :current="scope.row.cpuUsage" color="#409EFF" />
        </template>
      </el-table-column>
      <el-table-column label="内存 (%)" width="140" align="center">
        <template #default="scope">
          <MiniChart :data="scope.row.memoryHistory" :current="scope.row.memoryUsage" color="#E6A23C" />
        </template>
      </el-table-column>
      <el-table-column label="QPS" width="140" align="center">
        <template #default="scope">
          <MiniChart :data="scope.row.qpsHistory" :current="scope.row.qps" color="#67C23A" />
        </template>
      </el-table-column>
    </el-table>

    <el-collapse v-model="activeCollapse" class="mt-4">
      <el-collapse-item title="详细信息" name="details">
        <div v-if="selectedInstance" class="instance-details">
          <p><strong>ID:</strong> {{ selectedInstance.id }}</p>
          <p><strong>主机地址:</strong> {{ selectedInstance.host }}</p>
          <p><strong>端口:</strong> {{ selectedInstance.port }}</p>
          <p><strong>版本号:</strong> {{ selectedInstance.version }}</p>

          <div v-if="metricsLoading" class="loading">加载中...</div>
          <div v-else-if="metrics[selectedInstance.id]" class="metrics">
            <p><i class="el-icon-cpu"></i> CPU 使用率：{{ metrics[selectedInstance.id].cpu.toFixed(2) }}%</p>
            <p><i class="el-icon-box"></i> 内存使用率：{{ metrics[selectedInstance.id].memory.toFixed(2) }}%</p>
            <p><i class="el-icon-s-data"></i> QPS：{{ metrics[selectedInstance.id].qps.toFixed(0) }}</p>
            <p><i class="el-icon-connection"></i> 连接数：{{ metrics[selectedInstance.id].connections }}</p>
            <p><i class="el-icon-timer"></i> 慢查询数：{{ metrics[selectedInstance.id].slowQueries }}</p>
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
    const history = histories.value[instance.id] || { cpu: [], memory: [], qps: [] };

    return {
      ...instance,
      cpuUsage: metric?.cpu || null,
      memoryUsage: metric?.memory || null,
      qps: metric?.qps || null,
      cpuHistory: [...history.cpu],
      memoryHistory: [...history.memory],
      qpsHistory: [...history.qps]
    };
  });
});

const generateRandomInstances = (count) => {
  const versions = ['10.11.6', '10.6.16', '10.5.23', '11.2.2'];
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    host: `mariadb-${(i + 1).toString().padStart(2, '0')}.example.com`,
    port: 3306,
    version: versions[Math.floor(Math.random() * versions.length)]
  }));
};

const generateRandomMetrics = () => ({
  cpu: Math.random() * 75 + 15,
  memory: Math.random() * 65 + 25,
  qps: Math.random() * 4000 + 600,
  connections: Math.floor(Math.random() * 180 + 40),
  slowQueries: Math.floor(Math.random() * 15)
});

let updateInterval = null;
const HISTORY_LENGTH = 10;

const initializeHistories = () => {
  instances.value.forEach(instance => {
    const initialMetric = generateRandomMetrics();
    metrics.value[instance.id] = initialMetric;
    histories.value[instance.id] = {
      cpu: Array(HISTORY_LENGTH).fill(initialMetric.cpu),
      memory: Array(HISTORY_LENGTH).fill(initialMetric.memory),
      qps: Array(HISTORY_LENGTH).fill(initialMetric.qps)
    };
  });
};

const updateAllMetrics = () => {
  instances.value.forEach(instance => {
    const newMetric = generateRandomMetrics();
    metrics.value[instance.id] = {
      cpu: parseFloat(newMetric.cpu.toFixed(2)),
      memory: parseFloat(newMetric.memory.toFixed(2)),
      qps: parseFloat(newMetric.qps.toFixed(0)),
      connections: newMetric.connections,
      slowQueries: newMetric.slowQueries
    };

    const history = histories.value[instance.id];
    history.cpu.push(metrics.value[instance.id].cpu);
    history.memory.push(metrics.value[instance.id].memory);
    history.qps.push(metrics.value[instance.id].qps);

    if (history.cpu.length > HISTORY_LENGTH) history.cpu.shift();
    if (history.memory.length > HISTORY_LENGTH) history.memory.shift();
    if (history.qps.length > HISTORY_LENGTH) history.qps.shift();
  });
};

onMounted(() => {
  setTimeout(() => {
    instances.value = generateRandomInstances(3);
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
.mariadb-panel {
  padding: 20px;
  max-width: 100%;
  margin: 0 auto;
}

.mariadb-panel h1 {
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
