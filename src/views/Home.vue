<template>
  <div class="common-container">
    <Carousel/>
    <KnowledgeBase/>
    <Projects/>
    <Sidebar/>
  </div>
</template>

<script setup>
import Carousel from './home/Carousel.vue';
import KnowledgeBase from './home/KnowledgeBase.vue';
import Projects from './home/Projects.vue';
import Sidebar from './home/Sidebar.vue';

</script>
<style scoped>
.common-container {
  width: 100%;
  min-height: 100vh;
  margin: 0;
  padding: 0;
  color: white;
  text-decoration-color: #67c23a;
  overflow-y: auto;
  background-size: cover;
  background-position: center;
  background-attachment: fixed;
  box-sizing: border-box;
}
</style>
