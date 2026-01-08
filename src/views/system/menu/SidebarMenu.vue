<!-- src/components/SidebarMenu.vue -->
<template>
  <div class="sidebar-menu-wrapper">
    <!-- 模块标题 -->
    <div class="module-header">
      <el-icon class="module-icon">
        <component :is="getIcon(currentModule?.meta?.icon)" />
      </el-icon>
      <span class="module-title">{{ currentModule?.meta?.title || '菜单' }}</span>
    </div>
    
    <!-- 子菜单列表 -->
    <el-menu
        :default-active="defaultActive"
        text-color="#303133"
        active-text-color="#409eff"
        class="el-menu-vertical-demo"
        :router="true"
    >
      <menu-item
          v-for="route in menuList"
          :key="route.path"
          :item="route"
          :base-path="currentModule?.path"
      />
    </el-menu>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import * as ElementPlusIconsVue from '@element-plus/icons-vue';
import MenuItem from './MenuItem.vue';

const router = useRouter();
const route = useRoute();

// 获取图标组件
const getIcon = (iconName) => {
  if (!iconName) return 'Menu';
  return ElementPlusIconsVue[iconName] || ElementPlusIconsVue.Menu;
};

// 动态获取当前路径
const defaultActive = computed(() => route.path);

// 获取当前模块（父路由）
const currentModule = computed(() => {
  const currentPath = route.path;
  
  // 查找包含子路由的父级路由
  const parentRoute = router.getRoutes().find(r => {
    if (r.children && r.children.length > 0) {
      return r.children.some(child => {
        const fullPath = `${r.path}/${child.path}`.replace(/\/+/g, '/');
        return currentPath === fullPath || currentPath.startsWith(fullPath);
      });
    }
    return false;
  });
  
  return parentRoute;
});

// 当前模块的子菜单列表
const menuList = computed(() => {
  if (currentModule.value && currentModule.value.children) {
    return currentModule.value.children.filter(child => !child.meta?.hidden);
  }
  return [];
});
</script>

<style scoped>
.sidebar-menu-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.module-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.module-icon {
  font-size: 24px;
}

.module-title {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.el-menu-vertical-demo {
  flex: 1;
  border-right: none;
  background-color: #fff;
  overflow-y: auto;
}

.el-menu-vertical-demo:not(.el-menu--collapse) {
  width: 220px;
}

/* 滚动条样式 */
.el-menu-vertical-demo::-webkit-scrollbar {
  width: 6px;
}

.el-menu-vertical-demo::-webkit-scrollbar-thumb {
  background-color: #dcdfe6;
  border-radius: 3px;
}

.el-menu-vertical-demo::-webkit-scrollbar-thumb:hover {
  background-color: #c0c4cc;
}
</style>
