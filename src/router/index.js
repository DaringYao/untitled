// src/router/index.js
import {createRouter, createWebHistory} from 'vue-router';

// 导入页面组件
import Home from '../views/Home.vue';
import About from '../views/About.vue';

// 定义路由规则（无需类型注解）
const routes = [
    {
        path: '/',
        name: 'Home',
        component: Home,
        meta: {title: '首页'}
    },
    {
        path: '/',
        name: 'Monitor',
        redirect: '/', // 默认重定向到 /trace
        meta: {title: '服务监控'},
        children: [
            {
                path: 'trace',
                name: 'Trace',
                component: () => import('../views/monitor/TraceView.vue'),
                meta: {title: '调用链追踪'}
            },
            {
                path: 'metrics',
                name: 'Metrics',
                component: () => import('../views/monitor/BaseResource.vue'),
                meta: {title: '基础资源监控'}
            }
        ]
    },
    {
        path: '/about',
        name: 'About',
        component: About,
        meta: {title: '关于'}
    },
    {
        path: '/:pathMatch(.*)*',
        name: 'NotFound',
        meta: {hidden: true} // 隐藏此路由
    }
];

// 创建路由实例
const router = createRouter({
    history: createWebHistory(),
    routes,
});

export default router;
