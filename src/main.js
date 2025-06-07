// src/main.js
import { createApp } from 'vue';
import App from './App.vue';
import router from './router'; // 导入路由配置
import ElementPlus from 'element-plus'; // 引入 Element Plus
import 'element-plus/dist/index.css'; // 引入样式

const app = createApp(App);
app.use(router); // 注册路由
app.use(ElementPlus); // 注册 Element Plus
app.mount('#app');