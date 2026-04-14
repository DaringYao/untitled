// router/index.js
import {createRouter, createWebHistory} from 'vue-router';
import { ElMessage } from 'element-plus';

// 导入页面组件
import Home from '../views/Home.vue';
import About from '../views/About.vue';
import Knowledge from '../views/knowledge/Index.vue'; // 旧的，可以保留或删除
import Login from '../views/login/Login.vue';


// 定义路由规则
const routes = [
    {
        path: '/login',
        name: 'Login',
        component: Login,
        meta: { title: '登录', hidden: true, requiresAuth: false }
    },
    {
        path: '/',
        name: 'Home',
        component: Home,
        meta: { title: '首页', hidden: false, requiresAuth: true }
    },
    {
        path: '/knowledgeBase',
        name: 'KnowledgeBase',
        component: Knowledge,
        meta: { title: '知识社区', hidden: false, requiresAuth: true }
    },
    {
        path: '/knowledge/view/:id',
        name: 'KnowledgeView',
        component: () => import('../views/knowledge/View.vue'),
        meta: { title: '文章详情', hidden: true, requiresAuth: true }
    },
    {
        path: '/knowledge',
        name: 'Knowledge',
        component: () => import('../views/ModuleLayout.vue'),
        meta: { title: '知识管理', hidden: false, icon: 'Files', requiresAuth: true },
        redirect: '/knowledge/overview',
        children: [
            {
                path: 'overview',
                name: 'KnowledgeOverview',
                component: () => import('../views/knowledge/Overview.vue'),
                meta: { title: '概览', icon: 'DataAnalysis' }
            },
            {
                path: 'manage',
                name: 'KnowledgeManage',
                component: () => import('../views/knowledge/Manage.vue'),
                meta: { title: '知识管理', icon: 'EditPen' }
            },
            {
                path: 'category',
                name: 'KnowledgeCategory',
                component: () => import('../views/knowledge/Category.vue'),
                meta: { title: '分类管理', icon: 'Grid' }
            },
            {
                path: 'comments',
                name: 'KnowledgeComments',
                component: () => import('../views/knowledge/Comments.vue'),
                meta: { title: '评论审核', icon: 'ChatLineRound' }
            },
            {
                path: 'tags',
                name: 'KnowledgeTags',
                component: () => import('../views/knowledge/Tags.vue'),
                meta: { title: '标签管理', icon: 'PriceTag' }
            },
            {
                path: 'edit/:id',
                name: 'KnowledgeEdit',
                component: () => import('../views/knowledge/Edit.vue'),
                meta: { title: '编辑文章', hidden: true }
            }
        ]
    },
    {
        path: '/manager',
        name: 'Manager',
        component: () => import('../views/ModuleLayout.vue'),
        meta: { title: '应用监测', hidden: false, icon: 'Monitor', requiresAuth: true },
        redirect: '/manager/trace',
        children: [
            {
                path: 'trace',
                name: 'Trace',
                component: () => import('../views/monitor/TraceView.vue'),
                meta: { title: '服务追踪', icon: 'TrendCharts' }
            },
            {
                path: 'metrics',
                name: 'Metrics',
                component: () => import('../views/monitor/BaseResource.vue'),
                meta: { title: '基础资源', icon: 'DataBoard' }
            }
        ]
    },
    {
        path: '/about',
        name: 'About',
        component: About,
        meta: { title: '关于', hidden: false, icon: 'OfficeBuilding', requiresAuth: true }
    },
    {
        path: '/readme',
        name: 'Readme',
        component: () => import('../views/AboutMe.vue'),
        meta: { title: '我的', hidden: true, requiresAuth: true }
    },
    {
        path: '/:pathMatch(.*)*',
        name: 'NotFound',
        component: () => import('../views/common/NotFound.vue'),
        meta: { hidden: true, requiresAuth: false }
    }
];

// 创建路由实例
const router = createRouter({
    history: createWebHistory(),
    routes,
});

// 检查路由及其父路由是否需要认证
const requiresAuth = (route) => {
    // 检查当前路由
    if (route.meta.requiresAuth === true) return true;
    if (route.meta.requiresAuth === false) return false;
    // 检查父路由（matched 数组从父到子排列）
    if (route.matched && route.matched.length > 0) {
        // 从父路由开始检查
        for (const record of route.matched) {
            if (record.meta && record.meta.requiresAuth === true) return true;
            if (record.meta && record.meta.requiresAuth === false) return false;
        }
    }
    // 默认需要认证
    return true;
};

// 路由守卫 - 登录验证
router.beforeEach((to, from, next) => {
    // 设置页面标题
    document.title = to.meta.title ? `${to.meta.title} - 知识管理系统` : '知识管理系统';
    
    // 获取 token
    const token = localStorage.getItem('token');
    
    // 检查路由是否需要认证（包含父路由）
    const needAuth = requiresAuth(to);
    
    if (needAuth) {
        if (!token) {
            // 未登录，重定向到登录页
            ElMessage.warning('请先登录');
            next({
                path: '/login',
                query: { redirect: to.fullPath } // 保存用户想要访问的页面
            });
        } else {
            // 已登录，允许访问
            next();
        }
    } else {
        // 不需要认证的页面
        if (to.path === '/login' && token) {
            // 已登录用户访问登录页，重定向到首页
            next('/');
        } else {
            next();
        }
    }
});

export default router;
