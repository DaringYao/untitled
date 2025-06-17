<template>
  <div class="trace-page">
    <el-tabs v-model="activeTab" type="card">
      <el-tab-pane label="概览" name="overviewView">
        <TraceOverviewView/>
      </el-tab-pane>
      <el-tab-pane label="调用链" name="traceView">

        <el-tabs tab-position="right" style="" class="demo-tabs">
          <el-tab-pane label="树结构">
            <TraceTreeView/>
          </el-tab-pane>
          <el-tab-pane label="表格">
            <TraceTableView/>
          </el-tab-pane>
        </el-tabs>
      </el-tab-pane>
      <el-tab-pane label="拓扑图" name="topology">
        <Topology/>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import TraceTableView from './trace/TraceTableView.vue';
import TraceOverviewView from "./trace/TraceOverView.vue";
import TraceTreeView from './trace/TraceTreeView.vue'
import Topology from './trace/TopologyChart.vue'
import {ref} from 'vue';


const activeTab = ref('overviewView');

</script>

<style scoped>
.trace-page {
  padding: 20px;
}
</style>
