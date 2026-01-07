import * as echarts from 'echarts';
import { onMounted, onBeforeUnmount, ref } from 'vue';

/**
 * ECharts 组合式函数
 * @param {string} elementId - 容器 DOM ID
 * @param {Object} option - ECharts 配置
 */
export function useChart(elementId, option) {
  const chartInstance = ref(null);

  const initChart = () => {
    const dom = document.getElementById(elementId);
    if (!dom) return;
    
    chartInstance.value = echarts.init(dom);
    chartInstance.value.setOption(option);
  };

  const handleResize = () => {
    chartInstance.value?.resize();
  };

  const updateOption = (newOption) => {
    chartInstance.value?.setOption(newOption);
  };

  onMounted(() => {
    initChart();
    window.addEventListener('resize', handleResize);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('resize', handleResize);
    chartInstance.value?.dispose();
  });

  return { chartInstance, updateOption };
}

/**
 * 创建基础图表配置
 */
export function createChartOption({ title, color, xAxisData, yAxisData }) {
  return {
    title: { text: title },
    color,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '2%',
      containLabel: true
    },
    toolbox: {
      feature: { saveAsImage: {} }
    },
    xAxis: [{
      type: 'category',
      data: xAxisData,
      axisPointer: { type: 'shadow' }
    }],
    yAxis: [{ type: 'value' }],
    series: yAxisData
  };
}
