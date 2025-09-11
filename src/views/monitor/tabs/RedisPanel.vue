<template>
  <div class="redis-panel panel">
    <h1>Redis 实例列表</h1>
    <el-table :data="instances" border style="width: 100%" @row-click="handleRowClick">
      <el-table-column prop="host" label="主机地址"></el-table-column>
      <el-table-column prop="port" label="端口" width="100"></el-table-column>
      <el-table-column prop="mode" label="模式"></el-table-column>
    </el-table>

    <!-- 显示选中的实例的详细信息 -->
    <el-collapse v-model="activeCollapse">
      <el-collapse-item title="详细信息" name="details">
        <div v-if="selectedInstance">
          <p><strong>Host:</strong> {{ selectedInstance.host }}</p>
          <p><strong>Port:</strong> {{ selectedInstance.port }}</p>
          <p><strong>Mode:</strong> {{ selectedInstance.mode }}</p>
          <!-- 这里可以加入更多详细的监控数据 -->
          <div v-if="metricsLoading">加载中...</div>
          <div v-else>
            <p>内存使用率：{{ metrics.memoryUsage }}%</p>
            <p>命中率：{{ metrics.hitRate }}%</p>
            <p>连接数：{{ metrics.connections }}</p>
          </div>
        </div>
        <div v-else>请选择一个实例查看详细信息。</div>
      </el-collapse-item>
    </el-collapse>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';

const instances = ref([]);
const selectedInstance = ref(null);
const activeCollapse = ref('');
const metrics = ref({});
const metricsLoading = ref(false);

onMounted(async () => {
  try {
    const res = await axios.get('/api/redis/instances');
    instances.value = res.data;
  } catch (err) {
    console.error('获取 Redis 实例失败', err);
  }
});

function handleRowClick(row) {
  selectedInstance.value = row;
  activeCollapse.value = 'details'; // 展开详细信息面板
  loadMetrics(row);
}

async function loadMetrics(instance) {
  metricsLoading.value = true;
  try {
    const res = await axios.get(`/api/redis/metrics/${instance.host}:${instance.port}`);
    metrics.value = res.data;
  } catch (err) {
    console.error('获取 Redis 实例监控数据失败', err);
  } finally {
    metricsLoading.value = false;
  }
}
</script>
