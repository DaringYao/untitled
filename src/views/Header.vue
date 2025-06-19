<template>
  <el-menu
      :default-active="activeIndex"
      class="el-menu-demo"
      mode="horizontal"
      :ellipsis="false"
      @select="handleSelect"
  >
    <el-menu-item index="100">
      <img
          style="width: 200px;height: 100%"
          src="/logo/ghost-white.png"
          alt="logo"/>
    </el-menu-item>
    <el-menu-item index="1">知识库<el-icon><Document /></el-icon></el-menu-item>
    <el-sub-menu index="2">
      <template #title>工作空间</template>
      <el-menu-item index="2-1">我的<el-icon><UserFilled /></el-icon></el-menu-item>
      <el-menu-item index="2-2">设置<el-icon><Setting /></el-icon></el-menu-item>
    </el-sub-menu>
  </el-menu>
</template>

<script lang="ts" setup>
import {ref} from 'vue'
import {Document, Setting, UserFilled} from "@element-plus/icons-vue";

const activeIndex = ref('1')
const handleSelect = (key: string, keyPath: string[]) => {
  console.log(key, keyPath)
}
</script>

<style scoped>
.el-menu--horizontal > .el-menu-item:nth-child(1) {
  margin-right: auto;
}
</style>
