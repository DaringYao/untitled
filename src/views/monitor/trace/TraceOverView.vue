<!--
  TraceOverView - 链路追踪总览
  ============================================================
  顶部搜索栏使用 GhostTableSearch 企业级组件（折叠/展开能力来自组件本身）
  字段区通过 #item-{key} slot 自定义渲染，保留紧凑胶囊风格
  外层 trace-overview__toolbar 提供毛玻璃背景，内部样式透明化
-->
<template>
  <div class="trace-overview">
    <!-- ============ 顶部搜索工具栏（毛玻璃胶囊） ============ -->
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

    <!-- ============ 指标卡区：4 列等宽 grid ============ -->
    <div class="trace-overview__metrics">
      <div
          v-for="metric in metricList"
          :key="metric.id"
          class="trace-overview__metric-card"
          :style="{
          '--metric-color': metric.color,
          '--metric-shadow': metric.shadow
        }"
      >
        <!-- 顶部主题色条：hover 时变粗 -->
        <span class="trace-overview__metric-bar"></span>

        <!-- 卡头：图标徽章 + 标题 + Tag 角标 -->
        <div class="trace-overview__metric-header">
          <div class="trace-overview__metric-title">
            <span class="trace-overview__metric-icon">
              <el-icon><component :is="metric.icon"/></el-icon>
            </span>
            <span>{{ metric.title }}</span>
          </div>
          <el-tag :type="metric.tagType" effect="light" round size="small">
            {{ metric.tagText }}
          </el-tag>
        </div>

        <!-- KPI 数字卡 -->
        <div class="trace-overview__metric-kpi">
          <StatisticCard
              :title="metric.subtitle"
              :value="metric.value"
              :title-color="metric.color"
              :tooltip="metric.tooltip"
              :change-percent="metric.changePercent"
              :trend="metric.trend"
          />
        </div>

        <!-- 分割线 -->
        <div class="trace-overview__divider"></div>

        <!-- 图表 -->
        <div :id="metric.chartId" class="trace-overview__chart"></div>

        <!-- Top 5 排行 -->
        <div class="trace-overview__metric-rank">
          <TopRankList :title="metric.rankTitle" :data="metric.rankData"/>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {onMounted, onBeforeUnmount, ref, nextTick} from 'vue';
import * as echarts from 'echarts';
import {
  Search,
  Refresh,
  Filter,
  Link,
  DataLine,
  WarningFilled,
  BellFilled,
  Histogram
} from '@element-plus/icons-vue';
import StatisticCard from '@/components/StatisticCard/index.vue';
import TopRankList from '@/components/TopRankList/index.vue';
import {createChartOption} from '@/composables/useChart';

/* ============== 搜索表单 ============== */
const searchForm = ref({
  service: '',
  instance: '',
  endpoint: '',
  timeRange: []
});

/* ============== 折叠/展开状态（Filter 图标控制） ============== */
const searchExpanded = ref(false);

/* ============== 搜索逻辑 ============== */
const handleSearch = () => {
  // TODO: 接入真实接口
  const payload = {
    service: searchForm.value.service || undefined,
    instance: searchForm.value.instance || undefined,
    endpoint: searchForm.value.endpoint || undefined,
    timeRange: searchForm.value.timeRange?.length === 2
        ? searchForm.value.timeRange
        : undefined
  };
  console.log('[TraceOverView] 搜索条件：', payload);
};

const handleReset = () => {
  searchForm.value = {
    service: '',
    instance: '',
    endpoint: '',
    timeRange: []
  };
};

/* ============== 图表实例管理 ============== */
const chartInstances = ref([]);

const initChart = (elementId, option) => {
  const dom = document.getElementById(elementId);
  if (!dom) return null;
  const instance = echarts.init(dom);
  instance.setOption(option);
  chartInstances.value.push(instance);
  return instance;
};

const handleResize = () => {
  chartInstances.value.forEach((chart) => chart?.resize());
};

onMounted(async () => {
  await nextTick();
  metricList.forEach((m) => initChart(m.chartId, m.chartOption));
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  chartInstances.value.forEach((chart) => chart?.dispose());
  chartInstances.value = [];
});

/* ============== 数据（数据驱动） ============== */
const timeAxis = [
  '00:00', '02:00', '04:00', '06:00',
  '08:00', '10:00', '12:00', '14:00',
  '16:00', '18:00', '20:00', '22:00'
];

const topSample = [
  {label: '/system/getUser', value: 39213},
  {label: '/system/login', value: 21213},
  {label: '/system/logout', value: 11213},
  {label: '/system/list', value: 10213},
  {label: '/system/info', value: 1001}
];

const metricList = [
  {
    id: 'request',
    title: '请求量',
    subtitle: '总请求量',
    icon: DataLine,
    value: 98500,
    color: '#0352f1',
    shadow: 'rgba(3, 82, 241, 0.22)',
    tagType: 'primary',
    tagText: '近 24h',
    tooltip: '请求量统计',
    changePercent: 24,
    trend: 'up',
    chartId: 'requestCountChartId',
    chartOption: createChartOption({
      title: '请求量 / 2h',
      color: ['#0352f1'],
      xAxisData: timeAxis,
      yAxisData: [
        {type: 'bar', name: '请求量', data: [10, 52, 200, 334, 390, 330, 220, 390, 330, 220, 390, 330]}
      ]
    }),
    rankTitle: '请求量 Top 5',
    rankData: topSample
  },
  {
    id: 'error',
    title: '错误数',
    subtitle: '总错误数',
    icon: WarningFilled,
    value: 693700,
    color: '#f1031f',
    shadow: 'rgba(241, 3, 31, 0.22)',
    tagType: 'danger',
    tagText: '近 24h',
    tooltip: '错误数统计',
    changePercent: 12,
    trend: 'down',
    chartId: 'errorCountChartId',
    chartOption: createChartOption({
      title: '错误数 / 2h',
      color: ['#f1031f'],
      xAxisData: timeAxis,
      yAxisData: [
        {type: 'bar', name: '错误数', data: [10, 52, 200, 334, 390, 330, 220, 390, 330, 220, 390, 330]}
      ]
    }),
    rankTitle: '错误数 Top 5',
    rankData: topSample
  },
  {
    id: 'latency',
    title: '平均耗时',
    subtitle: '平均响应耗时 (ms)',
    icon: Histogram,
    value: 98500,
    color: '#0a7f3f',
    shadow: 'rgba(10, 127, 63, 0.22)',
    tagType: 'success',
    tagText: 'P99',
    tooltip: '平均响应时间',
    changePercent: 12,
    trend: 'down',
    chartId: 'responseTimeAvgChartId',
    chartOption: createChartOption({
      title: '平均耗时 / 2h',
      color: ['#fcd201', '#0df604', '#f1031f', '#0352f1'],
      xAxisData: timeAxis,
      yAxisData: [
        {type: 'line', name: 'p99', data: [11, 22, 22, 11, 22, 22, 33, 22, 33, 22, 22, 33]},
        {type: 'line', name: 'p90', data: [10, 11, 11, 22, 22, 22, 22, 33, 33, 22, 11, 22]},
        {type: 'line', name: 'p75', data: [12, 22, 33, 33, 22, 33, 22, 22, 33, 22, 22, 11]},
        {type: 'line', name: '平均', data: [11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11]}
      ]
    }),
    rankTitle: '平均耗时 Top 5',
    rankData: topSample
  },
  {
    id: 'alarm',
    title: '告警',
    subtitle: '未处理告警',
    icon: BellFilled,
    value: 1231231,
    color: '#e6a23c',
    shadow: 'rgba(230, 162, 60, 0.22)',
    tagType: 'warning',
    tagText: '未处理',
    tooltip: '告警数量统计',
    changePercent: 12,
    trend: 'down',
    chartId: 'alarmChartId',
    chartOption: createChartOption({
      title: '未处理告警数',
      color: ['#f31b08'],
      xAxisData: ['p1', 'p2', 'p3', 'p4', 'p5'],
      yAxisData: [
        {type: 'bar', name: '告警数', data: [11, 22, 22, 11, 22]}
      ]
    }),
    rankTitle: '告警类别 Top 5',
    rankData: [
      {label: '应用系统', value: 39213},
      {label: '微服务', value: 21213},
      {label: '实例', value: 11213},
      {label: '接口', value: 10213},
      {label: '链路', value: 1001}
    ]
  }
];
</script>

<style scoped lang="scss">
$ease-out-quad: cubic-bezier(0.4, 0, 0.2, 1);

.trace-overview {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 18px 20px 24px;
  min-height: 100%;
  background: radial-gradient(circle at 0% 0%, rgba(64, 158, 255, 0.08) 0%, transparent 45%),
  radial-gradient(circle at 100% 100%, rgba(231, 95, 188, 0.05) 0%, transparent 50%),
  linear-gradient(135deg, #f5f8fd 0%, #e8eff8 100%);
  background-attachment: fixed;

  /* ============== 顶部搜索工具栏（毛玻璃胶囊） ============== */
  &__toolbar {
    display: flex;
    align-items: center;
    padding: 14px 18px;
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border: 1px solid rgba(255, 255, 255, 0.6);
    border-radius: 16px;
    box-shadow: 0 4px 16px rgba(15, 33, 68, 0.06),
      0 1px 2px rgba(15, 33, 68, 0.04);
    transition: box-shadow 0.35s $ease-out-quad;

    &:hover {
      box-shadow: 0 8px 24px rgba(15, 33, 68, 0.10),
        0 2px 4px rgba(15, 33, 68, 0.05);
    }
  }

  &__toolbar-icon {
    // === Filter 图标：点击触发折叠/展开（圆形按钮风格，视觉与 select 控件平衡） ===
    color: #409eff;
    font-size: 22px;            // 20px → 22px
    margin-right: 16px;         // 14px → 16px
    flex-shrink: 0;
    padding: 10px;              // 8px → 10px
    border-radius: 50%;         // 10px → 50%（圆形按钮）
    background: color-mix(in srgb, #409eff 8%, transparent);  // 默认淡主题色背景，不显得孤立
    cursor: pointer;
    user-select: none;
    transition:
      transform 0.35s $ease-out-quad,
      background-color 0.25s ease,
      color 0.25s ease,
      box-shadow 0.25s ease;

    &:hover {
      background: color-mix(in srgb, #409eff 16%, transparent);
      transform: scale(1.10);
    }

    &:active {
      transform: scale(0.94);
    }

    // 展开时旋转 180° + 主题色背景 + 明显发光
    &.is-expanded {
      background: color-mix(in srgb, #409eff 24%, transparent);
      box-shadow: 0 0 0 4px color-mix(in srgb, #409eff 22%, transparent);
      transform: rotate(180deg);

      &:hover {
        background: color-mix(in srgb, #409eff 34%, transparent);
      }
    }
  }

  /* ============ 字段区：3 行 × 2 列 grid（自带原生实现，不再依赖 ghost-table-search） ============ */
  &__fields {
    flex: 1;
    min-width: 0;
    display: grid;
    /* === 2 列：service/instance 各占一列，endpoint/timeRange 横跨两列 === */
    grid-template-columns: 180px 180px;
    grid-template-rows: auto auto auto;
    column-gap: 12px;
    row-gap: 10px;
    align-items: stretch;
  }

  /* Row 1：service | instance */
  &__field:nth-child(1),
  &__field:nth-child(2) {
    grid-row: 1;
  }
  &__field:nth-child(1) { grid-column: 1; } /* service */
  &__field:nth-child(2) { grid-column: 2; } /* instance */

  /* Row 2：endpoint（横跨两列） */
  &__field:nth-child(3) {
    grid-column: 1 / -1;
    grid-row: 2;
  }

  /* Row 3：timeRange（横跨两列） */
  &__field:nth-child(4) {
    grid-column: 1 / -1;
    grid-row: 3;
  }

  /* ============ 操作按钮区 ============ */
  &__actions {
    flex-shrink: 0;
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  /* ============ 字段宽度与高度统一 ============ */
  &__field {
    /* === 固定外层尺寸 === */
    width: 100%;          // 跟随 grid item 自动拉伸（service/instance=180px，跨列字段=360px）
    height: 32px;         // 锁定整个字段外层总高度 32px
    min-width: 180px;     // 保证 service/instance 不窄于 180px
    flex-shrink: 0;       // flex 布局下不被压缩
    display: flex;        // 内部控件高度锁定对齐

    /* === 1) 所有 el-* 控件 wrapper 锁为 32px（含 border + padding） === */
    /* Element Plus wrapper 是 box-sizing: border-box，默认 30px + 1+1 border = 32px。
       这里仅作最保险的 32px 锁定 + 垂直居中，使其与 field box 完全平齐。 */
    :deep(.el-input--default),
    :deep(.el-select--default),
    :deep(.el-date-editor) {
      width: 100% !important;
      height: 32px !important;
      display: flex !important;
      align-items: center !important;
    }

    :deep(.el-input__wrapper),
    :deep(.el-select__wrapper),
    :deep(.el-range-editor.el-input__wrapper) {
      height: 32px !important;
      min-height: 32px !important;
      max-height: 32px !important;
      padding-top: 0 !important;
      padding-bottom: 0 !important;
      padding-left: 11px !important;
      padding-right: 11px !important;
      line-height: 1 !important;
      box-sizing: border-box !important;
      display: flex !important;
      align-items: center !important;
      flex-wrap: nowrap !important;
    }

    /* === 2) endpoint prefix 区域：垂直居中、不撑高 === */
    :deep(.el-input__prefix),
    :deep(.el-input__suffix) {
      height: 32px !important;
      line-height: 32px !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      flex: 0 0 auto !important;
    }

    /* === 3) 关键：直接锁死 prefix 内的 el-icon 及其 svg === */
    :deep(.el-input__prefix .el-icon),
    :deep(.el-input__suffix .el-icon) {
      width: 14px !important;
      height: 14px !important;
      line-height: 14px !important;
      font-size: 14px !important;
      display: block !important;
      margin: 0 !important;
    }

    :deep(.el-input__prefix svg),
    :deep(.el-input__suffix svg) {
      width: 14px !important;
      height: 14px !important;
      display: block !important;
    }

    /* === 4) 内部 input 元素 === */
    :deep(.el-input__inner),
    :deep(.el-range-input) {
      height: 28px !important;
      line-height: 28px !important;
      padding: 0 !important;
      box-sizing: border-box !important;
    }

    /* === 5) 圆角统一 === */
    :deep(.el-input__wrapper),
    :deep(.el-select__wrapper),
    :deep(.el-range-editor.el-input__wrapper) {
      border-radius: 10px;
    }

    /* === 6) 去除 select placeholder 文字的 line-height 影响 === */
    :deep(.el-select__placeholder),
    :deep(.el-select__selected-item) {
      line-height: 30px !important;
    }
  }

  /* ============== 4 列网格 + 精致卡片 ============== */
  &__metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 18px;

    @media (max-width: 1440px) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    @media (max-width: 1200px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @media (max-width: 720px) {
      grid-template-columns: 1fr;
    }
  }

  &__metric-card {
    position: relative;
    display: flex;
    flex-direction: column;
    padding: 18px 18px 16px;
    background: #ffffff;
    border-radius: 16px;
    box-shadow: 0 2px 8px rgba(15, 33, 68, 0.05),
    0 1px 2px rgba(15, 33, 68, 0.04);
    transition: transform 0.4s $ease-out-quad,
    box-shadow 0.4s $ease-out-quad;
    overflow: hidden;
    isolation: isolate;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 16px;
      padding: 1px;
      background: linear-gradient(
              135deg,
              transparent 30%,
              var(--metric-color, #409eff) 50%,
              transparent 70%
      );
      -webkit-mask: linear-gradient(#fff 0 0) content-box,
      linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.4s $ease-out-quad;
      z-index: 1;
    }

    &:hover {
      transform: translateY(-6px);
      box-shadow: 0 18px 36px -10px var(--metric-shadow, rgba(64, 158, 255, 0.22)),
      0 6px 14px rgba(15, 33, 68, 0.08);

      &::before {
        opacity: 0.6;
      }
    }
  }

  &__metric-bar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(
            90deg,
            var(--metric-color, #409eff) 0%,
            color-mix(in srgb, var(--metric-color, #409eff) 50%, #fff) 100%
    );
    transition: height 0.35s $ease-out-quad;
    z-index: 2;
  }

  &__metric-card:hover &__metric-bar {
    height: 6px;
  }

  &__metric-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 0 8px;
    position: relative;
    z-index: 3;
  }

  &__metric-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 600;
    color: #303133;
  }

  &__metric-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 9px;
    background: color-mix(in srgb, var(--metric-color, #409eff) 12%, #ffffff);
    color: var(--metric-color, #409eff);
    font-size: 18px;
    transition: all 0.35s $ease-out-quad;
  }

  &__metric-card:hover &__metric-icon {
    transform: rotate(-6deg) scale(1.06);
    background: color-mix(in srgb, var(--metric-color, #409eff) 22%, #ffffff);
  }

  &__metric-kpi {
    margin: 4px 0 6px;
    position: relative;
    z-index: 3;
  }

  &__divider {
    height: 1px;
    margin: 8px 0 10px;
    background: linear-gradient(
            90deg,
            transparent 0%,
            color-mix(in srgb, var(--metric-color, #409eff) 30%, #e4e7ed) 50%,
            transparent 100%
    );
  }

  &__chart {
    height: 200px;
    width: 100%;
    border-radius: 10px;
    background: linear-gradient(
            180deg,
            color-mix(in srgb, var(--metric-color, #409eff) 3%, #ffffff) 0%,
            #fafbfd 100%
    );
    padding: 6px;
    box-sizing: border-box;
    position: relative;
    z-index: 3;
  }

  &__metric-rank {
    margin-top: 12px;
    position: relative;
    z-index: 3;

    :deep(h3) {
      margin: 0 0 10px;
      font-size: 13px;
      color: #909399;
      font-weight: 500;
      letter-spacing: 0.5px;
    }
  }
}
</style>
