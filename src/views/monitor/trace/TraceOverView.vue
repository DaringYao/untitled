<template>
  <div class="microservice-overview">
    <el-row :gutter="20">
      <el-col :span="3">
        <el-card style="height: 175px;width: 175px">
          <el-progress type="dashboard" :stroke-width="15" :percentage="80">
            <template #default="{ percentage }">
              <span class="percentage-value">{{ percentage }}%</span>
              <span class="percentage-label">Ghost应用</span>
            </template>
          </el-progress>
        </el-card>

      </el-col>

      <el-col :span="3">
        <el-card style="height: 175px;width: 175px">
          <el-progress type="dashboard" :stroke-width="15" :percentage="80">
            <template #default="{ percentage }">
              <span class="percentage-value">{{ percentage }}%</span>
              <span class="percentage-label">Ghost应用</span>
            </template>
          </el-progress>
        </el-card>

      </el-col>

      <el-divider/>
      <el-col :span="6" v-for="(chart, idx) in chartsData" :key="idx">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>{{ chart.title }}</span>
            </div>
          </template>
          <div :id="'echart'+idx" style="height: 200px;"/>
        </el-card>

      </el-col>
    </el-row>
  </div>
</template>

<script>
import {onMounted, reactive} from 'vue';
import * as echarts from 'echarts';

export default {
  setup() {
    const chartsData = reactive([
      {
        title: '健康度',
        data: [
          {name: 'agent::app', value: 0.497},
          {name: 'agent::rating', value: 0.65},
          {name: 'agent::rating', value: 0.65},
          {name: 'agent::recommendation', value: 0.997},
          {name: 'agent::frontend', value: 0.997}
        ],
      },
      {
        title: '成功率（%）',
        data: [
          {name: 'agent::app', value: 49.99},
          {name: 'agent::rating', value: 65.01},
          {name: 'agent::gateway', value: 100},
          {name: 'agent::gateway', value: 100},
          {name: 'agent::frontend', value: 100}
        ],
      },
      {
        title: '失败率（%）',
        data: [
          {name: 'agent::app', value: 49.99},
          {name: 'agent::app', value: 49.99},
          {name: 'agent::rating', value: 65.01},
          {name: 'agent::gateway', value: 100},
          {name: 'agent::frontend', value: 100}
        ],
      },
      {
        title: '响应时间（ms）',
        data: [
          {name: 'agent::app', value: 49.99},
          {name: 'agent::app', value: 49.99},
          {name: 'agent::rating', value: 65.01},
          {name: 'agent::gateway', value: 100},
          {name: 'agent::frontend', value: 100}
        ],
      }

    ]);

    const initCharts = () => {
      chartsData.forEach((chart, idx) => {
        const chartInstance = echarts.init(document.getElementById('echart' + idx));
        const option = {
          tooltip: {
            trigger: 'axis',
            axisPointer: {
              type: 'shadow'
            }
          },
          xAxis: {
            type: 'category',
            data: chart.data.map(item => item.name),
            axisTick: {
              show: false // 设置为false来隐藏刻度线
            },
            axisLabel: {
              interval: 0, // 坐标轴刻度标签的显示间隔，在类目轴中有效；默认会采用标签不重叠的策略间隔显示标签；可以设置成0强制显示所有标签；
              rotate: -50, // 刻度标签旋转的角度，在类目轴的类目标签显示不下的时候可以通过旋转防止标签之间重叠；旋转的角度从-90度到90度
              inside: false, // 刻度标签是否朝内，默认朝外
              margin: 6, // 刻度标签与轴线之间的距离
            }
          },
          yAxis: {
            type: 'value',
            axisTick: {
              show: false // 设置为false来隐藏刻度线
            },
            splitLine: {
              show: false // 不显示网格线
            },
            axisLabel: {
              show: false // 隐藏Y轴的标签
            }
          },
          series: [{
            type: 'bar',
            data: chart.data.map(item => item.value)
          }]
        };
        chartInstance.setOption(option);
      });
    };

    onMounted(() => {
      initCharts();
    });

    return {
      chartsData
    };
  }
};
</script>

<style scoped>
.microservice-overview {
  padding: 20px;
}

.card-header {
  margin-bottom: 1px;
  height: 8px;
  font-weight: bold;
}
.percentage-value {
  display: block;
  margin-top: 10px;
  font-size: 28px;
}
.percentage-label {
  display: block;
  margin-top: 10px;
  font-size: 12px;
}
</style>
