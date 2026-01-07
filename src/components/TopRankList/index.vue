<template>
  <div style="margin-top: 30px">
    <h3>{{ title }}</h3>
    <div v-for="(item, index) in data" :key="index" style="margin-top: 10px">
      <span>{{ item.label }}</span>
      <el-progress
        :text-inside="true"
        :stroke-width="20"
        :percentage="calcPercentage(item.value)"
      >
        <span>{{ item.value }}</span>
      </el-progress>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  title: { type: String, required: true },
  data: { type: Array, required: true }
});

const maxValue = computed(() => props.data[0]?.value || 1);

const calcPercentage = (value) => {
  return (value / maxValue.value) * 100;
};
</script>
