<template>
  <el-menu
      :router="true"
      default-active="$route.path"
      background-color="#f5f7fa"
      text-color="#000000"
      active-text-color="#409EFF"
      class="menu"
  >
    <!-- 一级菜单项 -->
    <el-menu-item index="/">首页</el-menu-item>
    <el-menu-item index="/about">关于</el-menu-item>

    <!-- 嵌套菜单 -->
    <el-submenu index="/user">
      <template>用户管理</template>
      <el-menu-item index="/user/123">用户详情（ID:123）</el-menu-item>
    </el-submenu>
  </el-menu>
</template>

<script>
export default {
  name: 'Menu',
};
</script>