<template>
  <div class="trace-page">
    <h2>分布式追踪（Trace）</h2>
    <el-tabs v-model="activeTab" type="card">
      <el-tab-pane label="调用链" name="traceView">
        <TraceView />
      </el-tab-pane>
      <el-tab-pane label="拓扑图" name="topology">
        <Topology />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import TraceView from './components/TraceView.vue';
import Topology from './components/MicroserviceTopology.vue'
import {ref} from 'vue';


const activeTab = ref('traceView');

</script>

<style scoped>
.trace-page {
  padding: 20px;
}
</style>