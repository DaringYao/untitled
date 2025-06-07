<template>
  <div class="common-layout">
    <el-container>
      <!-- 顶部 Header -->
      <el-header>
        <Header/>
      </el-header>

      <el-container>
        <!-- 左侧菜单 -->
        <el-aside width="200px">
          <Menu/>
        </el-aside>

        <!-- 右侧内容区域 -->
        <el-main>
          <router-view/>
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script>
import Menu from './views/Menu.vue';
import Header from './views/Header.vue'

export default {
  components: {
    Header,
    Menu,
  },
};
</script>

<style>
.common-layout .el-header {
  background-color: #409EFF;
  color: white;
  text-align: center;
  line-height: 60px;
}

.common-layout .el-aside {
  background-color: #f5f7fa;
  height: 100vh;
}

.common-layout .el-main {
  background-color: #ffffff;
}
</style>