<template>
  <div class="grid-content ep-bg-purple">
    <!-- 搜索区域 -->
    <el-card>
      <el-row :gutter="20" class="el-form-query">
        <el-col :span="6">
          <el-select v-model="searchForm.service" placeholder="微服务">
            <el-option label="agent:songs" value="songs"/>
          </el-select>
        </el-col>
        <el-col :span="6">
          <el-select v-model="searchForm.instance" placeholder="实例">
            <el-option label="agent:songs" value="songs"/>
          </el-select>
        </el-col>
        <el-col :span="6">
          <el-input v-model="searchForm.endpoint" placeholder="接口"/>
        </el-col>
        <el-col :span="6">
          <el-button type="primary" @click="handleSearch">搜索</el-button>
        </el-col>
      </el-row>
    </el-card>

    <el-card style="margin-top: 10px">
      <el-row :gutter="20">
        <!-- 请求数 -->
        <el-col :span="6">
          <StatisticCard
            title="请求量"
            :value="98500"
            title-color="#0352f1"
            tooltip="请求量统计"
            :change-percent="24"
            trend="up"
          />
          <div id="requestCountChartId" class="chart-container"></div>
          <TopRankList title="请求量Top5" :data="requestCountTop" />
        </el-col>

        <!-- 错误数 -->
        <el-col :span="6">
          <StatisticCard
            title="错误数"
            :value="693700"
            title-color="red"
            tooltip="错误数统计"
            :change-percent="12"
            trend="down"
          />
          <div id="errorCountChartId" class="chart-container"></div>
          <TopRankList title="错误数Top5" :data="errorCountTop" />
        </el-col>

        <!-- 平均耗时 -->
        <el-col :span="6">
          <StatisticCard
            title="平均耗时"
            :value="98500"
            title-color="#0352f1"
            tooltip="平均响应时间"
            :change-percent="12"
            trend="down"
          />
          <div id="responseTimeAvgChartId" class="chart-container"></div>
          <TopRankList title="平均耗时Top5" :data="responseTimeAvgTop" />
        </el-col>

        <!-- 告警 -->
        <el-col :span="5">
          <StatisticCard
            title="告警"
            :value="1231231"
            title-color="red"
            tooltip="告警数量统计"
            :change-percent="12"
            trend="down"
          />
          <div id="alarmChartId" class="chart-container"></div>
          <TopRankList title="告警类别统计" :data="alarmTop" />
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, reactive, ref } from 'vue';
import * as echarts from 'echarts';
import StatisticCard from '@/components/StatisticCard/index.vue';
import TopRankList from '@/components/TopRankList/index.vue';
import { createChartOption } from '@/composables/useChart';

const searchForm = ref({
  service: '',
  instance: '',
  endpoint: ''
});

// 图表实例引用
const chartInstances = ref([]);

// 初始化图表（带 resize 和销毁处理）
const initChart = (elementId, option) => {
  const dom = document.getElementById(elementId);
  if (!dom) return null;
  const instance = echarts.init(dom);
  instance.setOption(option);
  chartInstances.value.push(instance);
  return instance;
};

const handleResize = () => {
  chartInstances.value.forEach(chart => chart?.resize());
};

// 图表数据
const timeAxis = ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];

const chartConfigs = [
  {
    id: 'requestCountChartId',
    title: '请求量/2h',
    color: ['#0352f1'],
    xAxisData: timeAxis,
    yAxisData: [{ type: 'bar', data: [10, 52, 200, 334, 390, 330, 220, 390, 330, 220, 390, 330] }]
  },
  {
    id: 'errorCountChartId',
    title: '错误数/2h',
    color: ['#f1031f'],
    xAxisData: timeAxis,
    yAxisData: [{ type: 'bar', data: [10, 52, 200, 334, 390, 330, 220, 390, 330, 220, 390, 330] }]
  },
  {
    id: 'responseTimeAvgChartId',
    title: '平均耗时/2h',
    color: ['#fcd201', '#0df604', '#f1031f', '#0352f1'],
    xAxisData: timeAxis,
    yAxisData: [
      { type: 'line', name: 'p99', data: [11, 22, 22, 11, 22, 22, 33, 22, 33, 22, 22, 33] },
      { type: 'line', name: 'p90', data: [10, 11, 11, 22, 22, 22, 22, 33, 33, 22, 11, 22] },
      { type: 'line', name: 'p75', data: [12, 22, 33, 33, 22, 33, 22, 22, 33, 22, 22, 11] },
      { type: 'line', name: '耗时', data: [11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11] }
    ]
  },
  {
    id: 'alarmChartId',
    title: '未处理告警数',
    color: ['#f31b08'],
    xAxisData: ['p1', 'p2', 'p3', 'p4', 'p5'],
    yAxisData: [{ type: 'bar', data: [11, 22, 22, 11, 22] }]
  }
];

onMounted(() => {
  chartConfigs.forEach(config => {
    initChart(config.id, createChartOption(config));
  });
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  chartInstances.value.forEach(chart => chart?.dispose());
});

// Top 排名数据
const requestCountTop = reactive([
  { label: '/system/getUser', value: 39213 },
  { label: '/system/login', value: 21213 },
  { label: '/system/logout', value: 11213 },
  { label: '/system/list', value: 10213 },
  { label: '/system/info', value: 1001 }
]);

const errorCountTop = reactive([
  { label: '/system/getUser', value: 39213 },
  { label: '/system/login', value: 21213 },
  { label: '/system/logout', value: 11213 },
  { label: '/system/list', value: 10213 },
  { label: '/system/info', value: 1001 }
]);

const responseTimeAvgTop = reactive([
  { label: '/system/getUser', value: 39213 },
  { label: '/system/login', value: 21213 },
  { label: '/system/logout', value: 11213 },
  { label: '/system/list', value: 10213 },
  { label: '/system/info', value: 1001 }
]);

const alarmTop = reactive([
  { label: '应用系统', value: 39213 },
  { label: '微服务', value: 21213 },
  { label: '实例', value: 11213 },
  { label: '接口', value: 10213 },
  { label: '链路', value: 1001 }
]);

const handleSearch = () => {
  // 实现搜索逻辑
};
</script>

<style scoped>
.chart-container {
  height: 200px;
  margin-top: 30px;
}

.grid-content {
  border-radius: 4px;
}
</style>

