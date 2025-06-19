<template>

  <el-menu
      text-color="#087aee"
      active-text-color="#f6043b"
      default-active="$route.path"
      class="el-menu-vertical-demo"
      :router="true">
    <menu-item v-for="route in menuList" :key="route.path" :item="route"/>
  </el-menu>

</template>

<script setup>
import {computed} from 'vue';
import {useRouter} from 'vue-router';
import MenuItem from './MenuItem.vue';

const router = useRouter();
// 过滤并生成菜单列表，排除 meta.hidden 为 true 的项
const menuList = computed(() =>
    router.options.routes.filter(route => !route.meta?.hidden)
);
</script>

<style scoped>
.el-menu-vertical-demo {
  width: 203px;
  margin-right: 3px;
  height: 100%;
}
</style>
