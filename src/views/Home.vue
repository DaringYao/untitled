<template>
  <div class="common-container">
    <Carousel/>
    <KnowledgeBase/>
    <Projects/>
    <Sidebar/>
  </div>
</template>

<script setup>
import Navbar from './home/Navbar.vue';
import Carousel from './home/Carousel.vue';
import KnowledgeBase from './home/KnowledgeBase.vue';
import Projects from './home/Projects.vue';
import Sidebar from './home/Sidebar.vue';

</script>
<style>

.common-container {
  margin-top: 10px;
  background-color: #f1efef;
  color: white;
  text-decoration-color: #67c23a;
}

</style>