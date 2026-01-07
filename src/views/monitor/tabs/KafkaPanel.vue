<template>
  <div class="kafka-panel panel">
    <h1>Kafka Broker 实例列表</h1>
    <el-table :data="instancesWithMetrics" border style="width: 100%" @row-click="handleRowClick" highlight-current-row>
      <el-table-column prop="brokerId" label="Broker ID" width="100" align="center" fixed></el-table-column>
      <el-table-column prop="host" label="主机地址" min-width="150"></el-table-column>
      <el-table-column prop="port" label="端口" width="100" align="center"></el-table-column>
      <el-table-column prop="version" label="版本号" width="120"></el-table-column>

      <el-table-column label="生产速率 (msg/s)" width="160" align="center">
        <template #default="scope">
          <MiniChart :data="scope.row.producerRateHistory" :current="scope.row.producerRate" color="#67C23A" />
        </template>
      </el-table-column>
      <el-table-column label="消费速率 (msg/s)" width="160" align="center">
        <template #default="scope">
          <MiniChart :data="scope.row.consumerRateHistory" :current="scope.row.consumerRate" color="#409EFF" />
        </template>
      </el-table-column>
    </el-table>

    <el-collapse v-model="activeCollapse" class="mt-4">
      <el-collapse-item title="详细信息" name="details">
        <div v-if="selectedInstance" class="instance-details">
          <p><strong>Broker ID:</strong> {{ selectedInstance.brokerId }}</p>
          <p><strong>主机地址:</strong> {{ selectedInstance.host }}</p>
          <p><strong>端口:</strong> {{ selectedInstance.port }}</p>
          <p><strong>版本号:</strong> {{ selectedInstance.version }}</p>

          <div v-if="metricsLoading" class="loading">加载中...</div>
          <div v-else-if="metrics[selectedInstance.brokerId]" class="metrics">
            <p><i class="el-icon-upload"></i> 生产消息速率：{{ metrics[selectedInstance.brokerId].producerRate.toFixed(0) }} 条/秒</p>
            <p><i class="el-icon-download"></i> 消费消息速率：{{ metrics[selectedInstance.brokerId].consumerRate.toFixed(0) }} 条/秒</p>
            <p><i class="el-icon-folder"></i> 分区数：{{ metrics[selectedInstance.brokerId].partitions }}</p>
            <p><i class="el-icon-document-copy"></i> 副本数：{{ metrics[selectedInstance.brokerId].replicas }}</p>
            <p><i class="el-icon-files"></i> Topic 数量：{{ metrics[selectedInstance.brokerId].topics }}</p>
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
    const metric = metrics.value[instance.brokerId];
    const history = histories.value[instance.brokerId] || { producerRate: [], consumerRate: [] };

    return {
      ...instance,
      producerRate: metric?.producerRate || null,
      consumerRate: metric?.consumerRate || null,
      producerRateHistory: [...history.producerRate],
      consumerRateHistory: [...history.consumerRate]
    };
  });
});

const generateRandomInstances = (count) => {
  const versions = ['3.6.0', '3.5.1', '3.4.0', '2.8.2'];
  return Array.from({ length: count }, (_, i) => ({
    brokerId: i + 1,
    host: `kafka-broker-${(i + 1).toString().padStart(2, '0')}.example.com`,
    port: 9092,
    version: versions[Math.floor(Math.random() * versions.length)]
  }));
};

const generateRandomMetrics = () => ({
  producerRate: Math.random() * 5000 + 1000,
  consumerRate: Math.random() * 4500 + 800,
  partitions: Math.floor(Math.random() * 50 + 20),
  replicas: Math.floor(Math.random() * 5 + 3),
  topics: Math.floor(Math.random() * 30 + 10)
});

let updateInterval = null;
const HISTORY_LENGTH = 10;

const initializeHistories = () => {
  instances.value.forEach(instance => {
    const initialMetric = generateRandomMetrics();
    metrics.value[instance.brokerId] = initialMetric;
    histories.value[instance.brokerId] = {
      producerRate: Array(HISTORY_LENGTH).fill(initialMetric.producerRate),
      consumerRate: Array(HISTORY_LENGTH).fill(initialMetric.consumerRate)
    };
  });
};

const updateAllMetrics = () => {
  instances.value.forEach(instance => {
    const newMetric = generateRandomMetrics();
    metrics.value[instance.brokerId] = {
      producerRate: parseFloat(newMetric.producerRate.toFixed(0)),
      consumerRate: parseFloat(newMetric.consumerRate.toFixed(0)),
      partitions: newMetric.partitions,
      replicas: newMetric.replicas,
      topics: newMetric.topics
    };

    const history = histories.value[instance.brokerId];
    history.producerRate.push(metrics.value[instance.brokerId].producerRate);
    history.consumerRate.push(metrics.value[instance.brokerId].consumerRate);

    if (history.producerRate.length > HISTORY_LENGTH) history.producerRate.shift();
    if (history.consumerRate.length > HISTORY_LENGTH) history.consumerRate.shift();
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
.kafka-panel {
  padding: 20px;
  max-width: 100%;
  margin: 0 auto;
}

.kafka-panel h1 {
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
