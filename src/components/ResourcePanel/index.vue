<template>
  <div class="resource-panel panel">
    <h1>{{ title }}</h1>
    <el-table :data="instances" border style="width: 100%" @row-click="handleRowClick">
      <el-table-column
        v-for="col in columns"
        :key="col.prop"
        :prop="col.prop"
        :label="col.label"
        :width="col.width"
      />
    </el-table>

    <el-collapse v-model="activeCollapse">
      <el-collapse-item title="详细信息" name="details">
        <div v-if="selectedInstance">
          <p v-for="col in columns" :key="col.prop">
            <strong>{{ col.label }}:</strong> {{ selectedInstance[col.prop] }}
          </p>
          <div v-if="metricsLoading">加载中...</div>
          <div v-else-if="Object.keys(metrics).length">
            <p v-for="(value, key) in metrics" :key="key">
              {{ metricsLabels[key] || key }}：{{ value }}{{ metricsUnits[key] || '' }}
            </p>
          </div>
        </div>
        <div v-else>请选择一个实例查看详细信息。</div>
      </el-collapse-item>
    </el-collapse>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import request from '@/utils/request';

const props = defineProps({
  title: { type: String, required: true },
  columns: { type: Array, required: true },
  listApi: { type: String, required: true },
  metricsApi: { type: Function, required: true },
  metricsLabels: { type: Object, default: () => ({}) },
  metricsUnits: { type: Object, default: () => ({}) }
});

const instances = ref([]);
const selectedInstance = ref(null);
const activeCollapse = ref('');
const metrics = ref({});
const metricsLoading = ref(false);

onMounted(async () => {
  try {
    instances.value = await request.get(props.listApi);
  } catch (err) {
    console.error(`获取${props.title}失败`, err);
  }
});

const handleRowClick = (row) => {
  selectedInstance.value = row;
  activeCollapse.value = 'details';
  loadMetrics(row);
};

const loadMetrics = async (instance) => {
  metricsLoading.value = true;
  try {
    metrics.value = await request.get(props.metricsApi(instance));
  } catch (err) {
    console.error(`获取${props.title}监控数据失败`, err);
  } finally {
    metricsLoading.value = false;
  }
};
</script>

<style scoped>
.resource-panel {
  padding: 20px;
}
</style>
