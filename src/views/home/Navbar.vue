<template>
  <el-menu :default-active="activeIndex" mode="horizontal">
    <el-menu-item index="1">首页</el-menu-item>
    <el-menu-item index="2">资讯</el-menu-item>
    <el-menu-item index="3">下载</el-menu-item>
    <el-menu-item index="4">学习</el-menu-item>
    <el-menu-item index="5">社区</el-menu-item>
  </el-menu>
</template>

<script>
export default {
  data() {
    return {
      activeIndex: '1'
    };
  }
}
</script>