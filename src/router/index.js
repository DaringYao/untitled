// src/router/index.js
import {createRouter, createWebHistory} from 'vue-router';

// 导入页面组件
import Home from '../views/Home.vue';
import About from '../views/About.vue';
import Knowledge from '../views/knowledge/Index.vue'
import Manager from '../views/Manager.vue'

// 定义路由规则（无需类型注解）
const routes = [
    {
        path: '/',
        name: 'Home',
        component: Home,
        meta: {title: '首页'}
    },
    {
        path: '/manager',
        name: 'Manager',
        component: Manager,
        meta: {title: '管理',hidden: true}
    },
    {
        path: '/knowledge',
        name: 'Knowledge',
        component: Knowledge,
        meta: {title: '知识库', hidden: true}
    },
    {
        path: '/',
        name: 'Monitor',
        // redirect: '/',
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
        path: '/',
        name: 'Designer',
        // redirect: '/',
        meta: {title: '流程设计'},
        children: [
            {
                path: 'designer',
                name: 'DesignerList',
                component: () => import('../views/flowable/designer/List.vue'),
                meta: {title: '流程配置'}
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
