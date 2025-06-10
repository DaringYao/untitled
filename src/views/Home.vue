<template>
  <div>
    <h1>首页</h1>
    <p>{{ str }}</p>
  </div>
</template>

<script>
import {fetchData} from "../api/home";

export default {
  name: 'DemoComponent',
  data() {
    return {
      str: null // 初始化为 null 或者 ''
    }
  },
  created() {
    this.loadData()
  },
  methods: {
    loadData() {
      try {
        this.str = fetchData({name: 'yaolsa'})
      } catch (error) {
        console.error('请求失败:', error)
      }
    }

  }
}
</script>

<!-- 添加样式 -->
<style scoped>
/* 在这里添加你的样式 */
</style>