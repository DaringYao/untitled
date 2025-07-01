<template>
  <div class="common-layout">
    <el-container>
      <el-aside width="200px">

        <div style="height: 300px;">
          <el-steps direction="vertical" :active="step">
            <el-step title="基本信息 1"/>
            <el-step title="表单设计 2"/>
            <el-step title="流程设计 3"/>
          </el-steps>
        </div>

      </el-aside>
      <el-main>

        <div>
          <BaseInfo v-if="step === 1"/>
          <FormDesign v-if="step === 2"/>
          <FlowDesign v-if="step === 3"/>
        </div>

      </el-main>
    </el-container>
  </div>

</template>

<script setup>

import BaseInfo from './BaseInfo.vue'
import FormDesign from './FormDesign.vue'
import FlowDesign from './FlowDesign.vue'
import {ref} from "vue";

const step = ref(2)

const saveFormJson = ()=>{

}

</script>

<style scoped>

</style>