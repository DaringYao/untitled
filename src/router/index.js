// router/index.js
import {createRouter, createWebHistory} from 'vue-router';
import { useAuthStore } from '../store/modules/auth';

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
                meta: { title: '概览', icon: 'DataAnalysis', requiresAuth: true }
            },
            {
                path: 'manage',
                name: 'KnowledgeManage',
                component: () => import('../views/knowledge/Manage.vue'),
                meta: { title: '知识管理', icon: 'EditPen', requiresAuth: true }
            },
            {
                path: 'category',
                name: 'KnowledgeCategory',
                component: () => import('../views/knowledge/Category.vue'),
                meta: { title: '分类管理', icon: 'Grid', requiresAuth: true }
            },
            {
                path: 'comments',
                name: 'KnowledgeComments',
                component: () => import('../views/knowledge/Comments.vue'),
                meta: { title: '评论审核', icon: 'ChatLineRound', requiresAuth: true }
            },
            {
                path: 'tags',
                name: 'KnowledgeTags',
                component: () => import('../views/knowledge/Tags.vue'),
                meta: { title: '标签管理', icon: 'PriceTag', requiresAuth: true }
            },
            {
                path: 'edit/:id',
                name: 'KnowledgeEdit',
                component: () => import('../views/knowledge/Edit.vue'),
                meta: { title: '编辑文章', hidden: true, requiresAuth: true }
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
                meta: { title: '服务追踪', icon: 'TrendCharts', requiresAuth: true }
            },
            {
                path: 'metrics',
                name: 'Metrics',
                component: () => import('../views/monitor/BaseResource.vue'),
                meta: { title: '基础资源', icon: 'DataBoard', requiresAuth: true }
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
        path: '/job',
        name: 'Job',
        component: () => import('../views/ModuleLayout.vue'),
        meta: { title: '定时任务', hidden: false, icon: 'Timer', requiresAuth: true },
        redirect: '/job/dashboard',
        children: [
            {
                path: 'dashboard',
                name: 'JobDashboard',
                component: () => import('../views/job/JobDashboard.vue'),
                meta: { title: '调度概览', icon: 'DataAnalysis', requiresAuth: true }
            },
            {
                path: 'manage',
                name: 'JobManage',
                component: () => import('../views/job/JobManage.vue'),
                meta: { title: '任务管理', icon: 'List', requiresAuth: true }
            },
            {
                path: 'log',
                name: 'JobLog',
                component: () => import('../views/job/JobLog.vue'),
                meta: { title: '执行日志', icon: 'Document', requiresAuth: true }
            },
            {
                path: 'audit',
                name: 'JobAudit',
                component: () => import('../views/job/JobAudit.vue'),
                meta: { title: '审计日志', icon: 'Notebook', requiresAuth: true }
            },
            {
                path: 'alert',
                name: 'JobAlert',
                component: () => import('../views/job/JobAlert.vue'),
                meta: { title: '告警台账', icon: 'WarningFilled', requiresAuth: true }
            },
            {
                path: 'group',
                name: 'JobGroup',
                component: () => import('../views/job/JobGroup.vue'),
                meta: { title: '执行器分组', icon: 'Grid', requiresAuth: true }
            }
        ]
    },
    {
        path: '/system',
        name: 'System',
        component: () => import('../views/ModuleLayout.vue'),
        meta: { title: '系统参数', hidden: false, icon: 'Aim', requiresAuth: true },
        redirect: '/system/user',
        children: [
            {
                path: 'user',
                name: 'SystemUser',
                component: () => import('../views/system/User.vue'),
                meta: { title: '用户管理', icon: 'User', requiresAuth: true }
            },
            {
                path: 'dept',
                name: 'SystemDept',
                component: () => import('../views/system/Department.vue'),
                meta: { title: '部门管理', icon: 'OfficeBuilding', requiresAuth: true }
            },
            {
                path: 'post',
                name: 'SystemPost',
                component: () => import('../views/system/Post.vue'),
                meta: { title: '岗位管理', icon: 'Postcard', requiresAuth: true }
            },
            {
                path: 'menu',
                name: 'SystemMenu',
                component: () => import('../views/system/Menu.vue'),
                meta: { title: '菜单管理', icon: 'Menu', requiresAuth: true }
            },
            {
                path: 'settings',
                name: 'SystemSettings',
                component: () => import('../views/system/Settings.vue'),
                meta: { title: '系统设置', icon: 'Tools', requiresAuth: true }
            },
            {
                path: 'dict',
                name: 'SystemDict',
                component: () => import('../views/system/Dict.vue'),
                meta: { title: '字典管理', icon: 'Notebook', requiresAuth: true }
            },
            {
                path: 'login-log',
                name: 'SystemLoginLog',
                component: () => import('../views/system/LoginLog.vue'),
                meta: { title: '登录日志', icon: 'Tickets', requiresAuth: true }
            },
            {
                path: 'cache',
                name: 'SystemCache',
                component: () => import('../views/system/Cache.vue'),
                meta: { title: '缓存管理', icon: 'Coin', requiresAuth: true }
            }
        ]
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

// 路由守卫 - 登录验证和权限控制
router.beforeEach((to, from, next) => {
    // 设置页面标题
    document.title = to.meta.title ? `${to.meta.title} - 知识管理系统` : '知识管理系统';
    
    // 使用 Pinia Store 获取认证状态
    const authStore = useAuthStore();
    
    // 检查路由是否需要认证（包含父路由）
    const needAuth = requiresAuth(to);
    
    if (to.path === '/login') {
        // 访问登录页
        if (authStore.isLoggedIn) {
            next('/')
        } else {
            next()
        }
    } else if (needAuth) {
        // 需要认证的路由
        if (authStore.isLoggedIn) {
            next()
        } else {
            next({
                path: '/login',
                query: { redirect: to.fullPath }
            })
        }
    } else {
        // 不需要认证的路由，直接放行
        next()
    }
});

export default router;
