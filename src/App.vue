<template>
  <div class="common-layout">
    <el-container>
      <!-- 顶部 Header -->
      <el-header>
        <Header/>
      </el-header>
      <el-container>
        <!-- 左侧菜单 -->
        <el-aside width="206px">
          <Menu/>
        </el-aside>
        <!-- 右侧内容区域 -->
        <el-main>
          <el-breadcrumb separator="/" style="margin-left: 10px">
            <el-breadcrumb-item v-for="item in breadcrumbList" :key="item.path" :to="item.path">
              {{ item.meta.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
          <router-view/>
        </el-main>

      </el-container>
    </el-container>
  </div>
</template>

<script>
import Menu from './views/Menu.vue';
import Header from './views/Header.vue'
import {useRoute} from 'vue-router';
import {computed, onMounted, watch} from 'vue';

export default {
  components: {
    Header,
    Menu,
  },
  setup() {
    const route = useRoute();
    const breadcrumbList = computed(() => {
      return route.matched.filter(item => item.meta && item.meta.title);
    });

    // 如果需要监听路由变化以更新面包屑，可以在这里添加watcher
    onMounted(() => {
      console.log(breadcrumbList.value); // 初始化时打印面包屑列表
    });

    watch(() => route.path, (newVal) => {
      console.log('Route changed to:', newVal);
      // 更新面包屑逻辑...
    });

    return {
      breadcrumbList,
    };
  }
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

h1 h2 h3 h4 h5 h6 {
  text-align: left !important;
  margin: 0;
}
</style>
