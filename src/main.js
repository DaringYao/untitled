// src/main.js
import {createApp} from 'vue'
import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as echarts from 'echarts';

import {createPinia} from 'pinia';
import permission from './directives/permission'

// 全局公共组件
import GhostTable from './components/Table/index.vue'
import GhostTableSearch from './components/TableSearch/index.vue'

const app = createApp(App)
    .use(createPinia());
app.config.globalProperties.$echarts = echarts;
app.use(router); // 注册路由
app.use(ElementPlus); // 注册 Element Plus
// 注意：Element Plus 图标不需要全局注册，在组件中按需导入即可
// import * as ElementPlusIconsVue from '@element-plus/icons-vue' 这行可以删除

// 注册全局指令
app.directive('permission', permission)

// 注册全局公共组件
app.component('GhostTable', GhostTable)
app.component('GhostTableSearch', GhostTableSearch)

app.mount('#app')