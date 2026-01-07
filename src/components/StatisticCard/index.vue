<template>
  <div class="demo-panel">
    <el-statistic :value="value">
      <template #title>
        <div style="display: inline-flex; align-items: center">
          <h2 :style="{ color: titleColor }">{{ title }}</h2>
          <el-tooltip effect="dark" :content="tooltip" placement="top">
            <el-icon style="margin-left: 4px" :size="12">
              <Warning />
            </el-icon>
          </el-tooltip>
        </div>
      </template>
    </el-statistic>
    <div class="statistic-footer">
      <div class="footer-item">
        <span>较昨日</span>
        <span :class="trend === 'up' ? 'green' : 'red'">
          {{ changePercent }}%
          <el-icon>
            <CaretTop v-if="trend === 'up'" />
            <CaretBottom v-else />
          </el-icon>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Warning, CaretTop, CaretBottom } from '@element-plus/icons-vue';

defineProps({
  title: { type: String, required: true },
  value: { type: Number, required: true },
  titleColor: { type: String, default: '#0352f1' },
  tooltip: { type: String, default: '' },
  changePercent: { type: Number, default: 0 },
  trend: { type: String, default: 'up', validator: (v) => ['up', 'down'].includes(v) }
});
</script>

<style scoped>
.demo-panel {
  margin-left: 10px;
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
