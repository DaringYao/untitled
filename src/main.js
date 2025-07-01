// src/main.js
import {createApp} from 'vue'
import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as echarts from 'echarts';

import {createPinia} from 'pinia';

import VForm3 from '@/./lib/vForm/designer.umd.js'
import './lib/vForm/designer.style.css'

const app = createApp(App)
    .use(createPinia());
app.config.globalProperties.$echarts = echarts;
app.use(router); // 注册路由
app.use(ElementPlus); // 注册 Element Plus
app.use(VForm3)
app.mount('#app')
