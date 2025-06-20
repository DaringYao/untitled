<template>
  <!-- 搜索区域 -->
  <el-card style="margin-bottom: 10px">
    <el-form :inline="true" class="search-bar" label-position="left">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="微服务">
            <el-select v-model="searchForm.service" placeholder="- -   请选择   - -" style="width: 300px">
              <el-option label="agent:songs" value="songs"/>
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="实例">
            <el-select v-model="searchForm.instance" placeholder="- -   请选择   - -" style="width: 300px">
              <el-option label="agent:songs" value="songs"/>
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="接口">
            <el-input v-model="searchForm.endpoint" placeholder="- -   请输入   - -" style="width: 300px"/>
          </el-form-item>
        </el-col>

        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
        </el-form-item>

      </el-row>
    </el-form>
  </el-card>

  <el-card>
    <div >
      <el-splitter>
        <el-splitter-panel collapsible>

          <!-- 请求数 -->
          <div class="demo-panel">
            <el-statistic :value="98500">
              <template #title>
                <div style="display: inline-flex; align-items: center">
                  <h2>请求数</h2>
                  <el-tooltip
                      effect="dark"
                      content="Number of users who logged into the product in one day"
                      placement="top"
                  >
                    <el-icon style="margin-left: 4px" :size="12">
                      <Warning/>
                    </el-icon>
                  </el-tooltip>
                </div>
              </template>
            </el-statistic>
            <div class="statistic-footer">
              <div class="footer-item">
                <span>较昨日</span>
                <span class="green">
              24%
              <el-icon>
                <CaretTop/>
              </el-icon>
            </span>
              </div>
            </div>
          </div>
          <div id="requestCountChartId" style="height: 300px; width: 300px; background-color: #ffffff"/>

        </el-splitter-panel>

        <!--错误数-->
        <el-splitter-panel collapsible>
          <div class="demo-panel">
            <el-statistic :value="693700">
              <template #title>
                <div style="display: inline-flex; align-items: center">
                  <h2>错误数</h2>
                  <el-tooltip
                      effect="dark"
                      content="Number of users who logged into the product in one month"
                      placement="top"
                  >
                    <el-icon style="margin-left: 4px" :size="12">
                      <Warning/>
                    </el-icon>
                  </el-tooltip>
                </div>
              </template>
            </el-statistic>
            <div class="statistic-footer">
              <div class="footer-item">
                <span>较昨日</span>
                <span class="red">
              12%
              <el-icon>
                <CaretBottom/>
              </el-icon>
            </span>
              </div>
            </div>
          </div>
        </el-splitter-panel>

        <!--平均耗时-->
        <el-splitter-panel collapsible>
          <div class="demo-panel">
            <el-statistic :value="98500">
              <template #title>
                <div style="display: inline-flex; align-items: center">
                  <h2>平均耗时</h2>
                  <el-tooltip
                      effect="dark"
                      content="Number of users who logged into the product in one day"
                      placement="top"
                  >
                    <el-icon style="margin-left: 4px" :size="12">
                      <Warning/>
                    </el-icon>
                  </el-tooltip>
                </div>
              </template>
            </el-statistic>
            <div class="statistic-footer">
              <div class="footer-item">
                <span>较昨日</span>
                <span class="red">
              12%
              <el-icon>
                <CaretBottom/>
              </el-icon>
            </span>
              </div>
            </div>
          </div>

          <!-- 告警-->
        </el-splitter-panel>

        <!--告警-->
        <el-splitter-panel collapsible>
          <div class="demo-panel">
            <el-statistic :value="1231231">
              <template #title>
                <div style="display: inline-flex; align-items: center">
                  <h2 style="color: red">告警</h2>
                  <el-tooltip
                      effect="dark"
                      content="Number of users who logged into the product in one day"
                      placement="top"
                  >
                    <el-icon style="margin-left: 4px" :size="12">
                      <Warning/>
                    </el-icon>
                  </el-tooltip>
                </div>
              </template>
            </el-statistic>
            <div class="statistic-footer">
              <div class="footer-item">
                <span>较昨日</span>
                <span class="red">
              12%
              <el-icon>
                <CaretBottom/>
              </el-icon>
            </span>
              </div>
            </div>
          </div>
        </el-splitter-panel>
      </el-splitter>
    </div>
  </el-card>
</template>

<script setup>
import {CaretBottom, CaretTop, Warning} from "@element-plus/icons-vue";
import {onMounted, ref} from "vue";
import * as echarts from 'echarts';

const searchForm = ref({
  agent: '',
  instance: '',
  endpoint: '',
  timeRange: ['', '']
});


const initCharts = () => {
  const requestCountChartOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    xAxis: [
      {
        type: 'category',
        data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        axisTick: {
          alignWithLabel: true
        }
      }
    ],
    yAxis: [
      {
        type: 'value'
      }
    ],
    series: [
      {
        name: 'Direct',
        type: 'bar',
        barWidth: '80%',
        data: [10, 52, 200, 334, 390, 330, 220]
      }
    ]
  };
  const chartInstance = echarts.init(document.getElementById('requestCountChartId'));
  chartInstance.setOption(requestCountChartOption);
}

onMounted(() => {
  initCharts();
});

</script>
<style scoped>

.chart-container {
  width: 100%;
  height: 300px;
}

.demo-panel {
  margin-left: 10px;
}

:global(h2#card-usage ~ .example .example-showcase) {
  background-color: var(--el-fill-color) !important;
}

.statistic-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--el-text-color-regular);
  margin-top: 16px;
}

.statistic-footer .footer-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.statistic-footer .footer-item span:last-child {
  display: inline-flex;
  align-items: center;
  margin-left: 4px;
}

.green {
  color: var(--el-color-success);
}

.red {
  color: var(--el-color-error);
}
</style>

