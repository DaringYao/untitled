<template>
  <div>
    <el-container>
      <el-header>
        <div class="custom-style">
          <el-segmented v-model="value" :options="step"/>
        </div>
      </el-header>

      <el-main>

        <BaseInfo v-if="value === '基本信息'"/>
        <FormDesign v-if="value === '表单设计'"/>
        <FlowDesign v-if="value === '流程设计'"/>

      </el-main>
    </el-container>
  </div>

</template>

<script setup>

import BaseInfo from './baseInfo/BaseInfo.vue'
import FormDesign from './form/FormDesign.vue'
import FlowDesign from './flow/FlowDesign.vue'
import {ref} from "vue";

const value = ref('基本信息')
const step = ['基本信息', '表单设计', '流程设计']


const saveFormJson = () => {

}

</script>

<style scoped>
.custom-style .el-segmented {
  --el-segmented-item-selected-color: var(--el-text-color-primary);
  --el-segmented-item-selected-bg-color: #ffd100;
  --el-border-radius-base: 16px;
}
</style>