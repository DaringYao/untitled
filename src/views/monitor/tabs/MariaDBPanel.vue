<template>
  <div class="mariadb-panel panel">
    <h1>MariaDB 实例列表</h1>
    <el-table :data="instances" border style="width: 100%" @row-click="handleRowClick">
      <el-table-column prop="id" label="ID" width="80"></el-table-column>
      <el-table-column prop="host" label="主机地址"></el-table-column>
      <el-table-column prop="port" label="端口" width="100"></el-table-column>
      <el-table-column prop="version" label="版本号"></el-table-column>
    </el-table>

    <!-- 展开详情 -->
    <el-collapse v-model="activeCollapse">
      <el-collapse-item title="详细信息" name="details">
        <div v-if="selectedInstance">
          <p><strong>ID:</strong> {{ selectedInstance.id }}</p>
          <p><strong>Host:</strong> {{ selectedInstance.host }}</p>
          <p><strong>Port:</strong> {{ selectedInstance.port }}</p>
          <p><strong>Version:</strong> {{ selectedInstance.version }}</p>

          <div v-if="metricsLoading">加载中...</div>
          <div v-else>
            <p>CPU 使用率：{{ metrics.cpu }}%</p>
            <p>内存使用率：{{ metrics.memory }}%</p>
            <p>连接数：{{ metrics.connections }}</p>
            <p>每秒查询数（QPS）：{{ metrics.qps }}</p>
            <p>慢查询数：{{ metrics.slowQueries }}</p>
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
    const res = await axios.get('/api/mariadb/instances');
    instances.value = res.data;
  } catch (err) {
    console.error('获取 MariaDB 实例失败', err);
  }
});

function handleRowClick(row) {
  selectedInstance.value = row;
  activeCollapse.value = 'details';
  loadMetrics(row);
}

async function loadMetrics(instance) {
  metricsLoading.value = true;
  try {
    const res = await axios.get(`/api/mariadb/metrics/${instance.id}`);
    metrics.value = res.data;
  } catch (err) {
    console.error('获取 MariaDB 实例监控数据失败', err);
  } finally {
    metricsLoading.value = false;
  }
}
</script>
