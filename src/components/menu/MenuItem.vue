<template>
  <!-- 如果有子菜单，则渲染为 el-sub-menu -->
  <el-sub-menu v-if="item.children && item.children.length > 0" :index="item.path">
    <template #title>{{ item.meta?.title || item.name }}</template>
    <menu-item v-for="child in item.children" :key="child.path" :item="child" />
  </el-sub-menu>
  <!-- 否则，直接渲染为可点击的菜单项 -->
  <el-menu-item v-else :index="item.path">
    {{ item.meta?.title || item.name }}
  </el-menu-item>
</template>

<script setup>
defineProps({
  item: {
    type: Object,
    required: true
  }
});
</script>