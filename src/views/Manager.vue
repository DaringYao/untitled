<!-- src/views/Management/SystemManage.vue -->
<template>
  <div class="management-layout">
    <div class="sidebar">
      <div class="logo">管理后台</div>
      <SidebarMenu/>
    </div>
    <div class="content">
      <router-view/>
    </div>
  </div>
</template>

<script setup>
import SidebarMenu from '../views/system/menu/SidebarMenu.vue'
</script>

<style scoped>
.management-layout {
  display: flex;
  min-height: calc(100vh - 80px);
}

.sidebar {
  width: 200px;
  background: #545c64;
  height: 100%;
}

.logo {
  text-align: center;
  color: white;
  font-weight: bold;
  padding: 10px 0;
  border-bottom: 1px solid #4a5064;
}

.content {
  flex: 1;
  padding: 20px;
  background: #f5f7fa;
}
</style>
