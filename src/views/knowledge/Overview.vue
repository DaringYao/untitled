<template>
  <div class="knowledge-overview">
    <!-- 顶部标题区 -->
    <div class="header-section">
      <div class="title-area">
        <h2>
          <el-icon class="title-icon" :size="28"><DataAnalysis /></el-icon>
          知识库概览
        </h2>
        <p class="subtitle">知识库整体运营数据统计与分析</p>
      </div>
      <el-button-group>
        <el-button type="primary" :icon="Refresh" @click="refreshData">刷新数据</el-button>
        <el-button :icon="Download" @click="exportReport">导出报表</el-button>
      </el-button-group>
    </div>

    <!-- 统计信息卡片行 -->
    <el-row :gutter="20" class="stat-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card total-articles">
          <div class="stat-content">
            <div class="stat-main">
              <div class="stat-value">{{ stats.totalArticles }}</div>
              <div class="stat-label">文章总数</div>
            </div>
            <div class="stat-icon">
              <el-icon><Document /></el-icon>
            </div>
          </div>
          <div class="stat-trend">
            <el-tag type="success" size="small">↑ {{ stats.articlesChange }}%</el-tag>
            <span>较上周</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card total-reads">
          <div class="stat-content">
            <div class="stat-main">
              <div class="stat-value">{{ stats.totalReads }}</div>
              <div class="stat-label">总阅读量</div>
            </div>
            <div class="stat-icon">
              <el-icon><Reading /></el-icon>
            </div>
          </div>
          <div class="stat-trend">
            <el-tag type="success" size="small">↑ {{ stats.readsChange }}%</el-tag>
            <span>较上周</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card total-likes">
          <div class="stat-content">
            <div class="stat-main">
              <div class="stat-value">{{ stats.totalLikes }}</div>
              <div class="stat-label">总点赞数</div>
            </div>
            <div class="stat-icon">
              <el-icon><Star /></el-icon>
            </div>
          </div>
          <div class="stat-trend">
            <el-tag type="success" size="small">↑ {{ stats.likesChange }}%</el-tag>
            <span>较上周</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card total-categories">
          <div class="stat-content">
            <div class="stat-main">
              <div class="stat-value">{{ stats.totalCategories }}</div>
              <div class="stat-label">分类数量</div>
            </div>
            <div class="stat-icon">
              <el-icon><Collection /></el-icon>
            </div>
          </div>
          <div class="stat-trend">
            <el-tag type="info" size="small">─</el-tag>
            <span>本周无变化</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 主体内容区域 -->
    <el-row :gutter="20" class="content-row">
      <!-- 左侧主要内容区 -->
      <el-col :span="16">
        <!-- 分类分布统计 -->
        <el-card shadow="never" class="chart-card">
          <template #header>
            <div class="card-header">
              <span>
                <el-icon><PieChart /></el-icon>
                分类分布统计
              </span>
              <div class="header-actions">
                <el-radio-group v-model="chartTimeRange" size="small">
                  <el-radio-button label="week">周</el-radio-button>
                  <el-radio-button label="month">月</el-radio-button>
                  <el-radio-button label="quarter">季</el-radio-button>
                </el-radio-group>
              </div>
            </div>
          </template>
          <div class="chart-wrapper">
            <div class="chart-container">
              <div ref="pieChartRef" class="chart"></div>
            </div>
          </div>
        </el-card>

        <!-- 分类分布柱状图 -->
        <el-card shadow="never" class="bar-chart-card" style="margin-top: 20px">
          <template #header>
            <div class="card-header">
              <span>
                <el-icon><Histogram /></el-icon>
                分类文章分布
              </span>
            </div>
          </template>
          <div class="chart-container">
            <div ref="barChartRef" class="chart"></div>
          </div>
        </el-card>

        <!-- 热门文章列表 -->
        <el-card shadow="never" class="hot-articles-card" style="margin-top: 20px">
          <template #header>
            <div class="card-header">
              <span>
                <el-icon><TrendCharts /></el-icon>
                热门文章 Top 10
              </span>
              <div class="header-actions">
                <el-button type="text" @click="showAllArticles">查看全部</el-button>
              </div>
            </div>
          </template>
            <el-table
              :data="paginatedHotArticles"
              stripe
              style="width: 100%"
              @row-click="handleRowClick"
            >
              <el-table-column type="index" width="50" />
              <el-table-column prop="title" label="标题" show-overflow-tooltip>
                <template #default="{ row }">
                  <span class="article-title" :class="{ 'featured': row.featured }">
                    <el-tag v-if="row.featured" type="warning" size="small" style="margin-right: 8px">精</el-tag>
                    {{ row.title }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="reads" label="阅读量" width="100" sortable />
              <el-table-column prop="likes" label="点赞" width="80" sortable />
              <el-table-column prop="comments" label="评论" width="80" sortable />
              <el-table-column prop="category" label="分类" width="100">
                <template #default="{ row }">
                  <el-tag :type="getCategoryType(row.category)">{{ row.category }}</el-tag>
                </template>
              </el-table-column>
            </el-table>
            <!-- 分页器 -->
            <div style="text-align: right; margin-top: 16px;">
              <el-pagination
                v-model:current-page="currentPage"
                v-model:page-size="pageSize"
                :page-sizes="[5, 10, 20]"
                :total="hotArticles.length"
                layout="total, sizes, prev, pager, next, jumper"
              />
            </div>
        </el-card>
      </el-col>

      <!-- 右侧辅助区 -->
      <el-col :span="8">
        <!-- 最近更新 -->
        <el-card shadow="never" class="recent-updates-card">
          <template #header>
            <div class="card-header">
              <span>
                <el-icon><Clock /></el-icon>
                最近更新
              </span>
              <div class="header-actions">
                <el-button type="text" @click="showRecentUpdates">查看更多</el-button>
              </div>
            </div>
          </template>
          <div class="updates-list">
            <div v-for="(item, index) in recentUpdates" :key="index" class="update-item">
              <div class="update-icon">
                <el-avatar size="small" :src="item.avatar" />
              </div>
              <div class="update-content">
                <div class="update-title" @click="viewArticle(item.id)">{{ item.title }}</div>
                <div class="update-meta">
                  <span class="author">{{ item.author }}</span>
                  <span class="time">{{ item.time }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-card>

        <!-- 数据趋势图 -->
        <el-card shadow="never" class="trend-chart-card" style="margin-top: 20px">
          <template #header>
            <div class="card-header">
              <span>
                <el-icon><DataLine /></el-icon>
                阅读趋势
              </span>
              <div class="header-actions">
                <el-radio-group v-model="trendTimeRange" size="small">
                  <el-radio-button label="week">周</el-radio-button>
                  <el-radio-button label="month">月</el-radio-button>
                </el-radio-group>
              </div>
            </div>
          </template>
          <div class="chart-container">
            <div ref="trendChartRef" class="chart"></div>
          </div>
        </el-card>

        <!-- 快捷操作 -->
        <el-card shadow="never" class="quick-actions-card" style="margin-top: 20px">
          <template #header>
            <span>
              <el-icon><Operation /></el-icon>
              快捷操作
            </span>
          </template>
          <div class="actions-grid">
            <div
              v-for="action in quickActions"
              :key="action.id"
              class="action-item"
              :class="{ 'is-loading': actionLoadingState[action.id] }"
              @click="() => executeAction(action.id)"
              :title="action.description"
            >
              <el-icon class="action-icon" v-if="!actionLoadingState[action.id]">
                <component :is="action.icon" />
              </el-icon>
              <el-icon class="action-icon is-loading-icon" v-else>
                <Loading />
              </el-icon>
              <div class="action-info">
                <span class="action-name">{{ action.label }}</span>
                <span class="action-desc">{{ action.description }}</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {useRouter} from 'vue-router';
import {ElMessage} from 'element-plus';
import {
  ChatLineRound,
  Clock,
  Collection,
  DataAnalysis,
  DataLine,
  Document,
  Download,
  EditPen,
  FolderOpened,
  Histogram,
  Loading,
  Operation,
  PieChart,
  PriceTag,
  Reading,
  Refresh,
  Star,
  TrendCharts
} from '@element-plus/icons-vue';
import { getStatisticsOverview, getHotArticles, getCategoryTree } from '@/api/knowledge';

const router = useRouter();

// 图表实例缓存
const chartInstances = ref({
  pie: null,
  bar: null,
  trend: null
});
let resizeObserver = null;

// 统计数据
const stats = ref({
  totalArticles: 127,
  totalReads: 4715,
  totalLikes: 89,
  totalCategories: 8,
  articlesChange: 12,
  readsChange: 8,
  likesChange: 15
});

// 阅读趋势数据 - 多时间范围
const readingTrendData = ref({
  week: [
    { date: '周一', reads: 320, comments: 45 },
    { date: '周二', reads: 182, comments: 28 },
    { date: '周三', reads: 290, comments: 52 },
    { date: '周四', reads: 430, comments: 73 },
    { date: '周五', reads: 310, comments: 38 },
    { date: '周六', reads: 220, comments: 31 },
    { date: '周日', reads: 150, comments: 18 }
  ],
  month: [
    { date: '1月', reads: 2200, comments: 320 },
    { date: '2月', reads: 1800, comments: 280 },
    { date: '3月', reads: 2800, comments: 420 },
    { date: '4月', reads: 2200, comments: 360 },
    { date: '5月', reads: 3500, comments: 520 },
    { date: '6月', reads: 2900, comments: 380 },
    { date: '7月', reads: 3200, comments: 450 },
    { date: '8月', reads: 2600, comments: 340 }
  ]
});

const readingTrend = computed(() => {
  return readingTrendData.value[trendTimeRange.value] || readingTrendData.value.week;
});

// 分类分布数据 - 多时间范围
const categoryDistributionData = ref({
  week: [
    { name: '前端开发', value: 12 },
    { name: '后端开发', value: 10 },
    { name: '数据库', value: 6 },
    { name: 'DevOps', value: 4 },
    { name: '工具效率', value: 5 },
    { name: '架构设计', value: 3 },
    { name: 'AI/ML', value: 2 },
    { name: '其他', value: 1 }
  ],
  month: [
    { name: '前端开发', value: 45 },
    { name: '后端开发', value: 38 },
    { name: '数据库', value: 22 },
    { name: 'DevOps', value: 18 },
    { name: '工具效率', value: 15 },
    { name: '架构设计', value: 12 },
    { name: 'AI/ML', value: 10 },
    { name: '其他', value: 5 }
  ],
  quarter: [
    { name: '前端开发', value: 95 },
    { name: '后端开发', value: 82 },
    { name: '数据库', value: 58 },
    { name: 'DevOps', value: 48 },
    { name: '工具效率', value: 35 },
    { name: '架构设计', value: 28 },
    { name: 'AI/ML', value: 22 },
    { name: '其他', value: 12 }
  ]
});

// 图表时间范围 - 提前声明
const chartTimeRange = ref('month');
const trendTimeRange = ref('week');

const categoryDistribution = computed(() => {
  return categoryDistributionData.value[chartTimeRange.value] || categoryDistributionData.value.month;
});

// 分类颜色
const categoryColors = [
  '#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de',
  '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc', '#d4a373',
  '#5fb878', '#01aaed'
];

// 计算总数
const totalArticles = computed(() => {
  return categoryDistribution.value.reduce((sum, item) => sum + item.value, 0);
});

// 表格分页
const currentPage = ref(1);
const pageSize = ref(10);

// 分页后的热门文章
const paginatedHotArticles = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return hotArticles.value.slice(start, start + pageSize.value);
});

// 动态更新图表时间范围
const updateCharts = async () => {
  if (chartInstances.value.pie) {
    await nextTick();
    chartInstances.value.pie.setOption({
      series: [{
        data: categoryDistribution.value
      }]
    });
  }
  if (chartInstances.value.bar) {
    await nextTick();
    chartInstances.value.bar.setOption({
      xAxis: {
        data: categoryDistribution.value.map(item => item.name)
      },
      series: [{
        data: categoryDistribution.value.map(item => item.value)
      }]
    });
  }
  if (chartInstances.value.trend) {
    await nextTick();
    chartInstances.value.trend.setOption({
      xAxis: [{
        data: readingTrend.value.map(item => item.date)
      }],
      series: [{
        data: readingTrend.value.map(item => item.reads)
      }]
    });
  }
};

// 监听时间范围变化
watch([chartTimeRange, trendTimeRange], () => {
  updateCharts();
});

// ... existing code ...
const getPercentage = (value) => {
  if (totalArticles.value === 0) return 0;
  return ((value / totalArticles.value) * 100).toFixed(1);
};

// 获取分类颜色
const getCategoryColor = (index) => {
  return categoryColors[index % categoryColors.length];
};

// 高亮分类
const highlightCategory = (name) => {
  const pieChartInstance = chartInstances.value.pie;
  if (pieChartInstance) {
    const dataIndex = categoryDistribution.value.findIndex(item => item.name === name);
    if (dataIndex !== -1) {
      pieChartInstance.dispatchAction({
        type: 'highlight',
        seriesIndex: 0,
        dataIndex: dataIndex
      });
    }
  }
};

// 取消高亮
const unhighlightCategory = () => {
  const pieChartInstance = chartInstances.value.pie;
  if (pieChartInstance) {
    pieChartInstance.dispatchAction({
      type: 'downplay',
      seriesIndex: 0
    });
  }
};

// 热门文章
const hotArticles = ref([
  {
    id: 1,
    title: 'RabbitMQ学习（初级阶段）',
    reads: 1569,
    likes: 42,
    comments: 8,
    category: '后端',
    featured: true
  },
  {
    id: 2,
    title: 'zip解压缩，亲测有效！！！',
    reads: 2513,
    likes: 28,
    comments: 5,
    category: '工具',
    featured: false
  },
  {
    id: 3,
    title: 'Vue 3 Composition API 最佳实践指南',
    reads: 1876,
    likes: 63,
    comments: 12,
    category: '前端',
    featured: true
  },
  {
    id: 4,
    title: 'Docker 容器化部署最佳实践',
    reads: 1423,
    likes: 37,
    comments: 7,
    category: '运维',
    featured: false
  },
  {
    id: 5,
    title: 'Redis 高性能缓存策略详解',
    reads: 1345,
    likes: 51,
    comments: 9,
    category: '数据库',
    featured: false
  },
  {
    id: 6,
    title: '微服务架构设计模式',
    reads: 1120,
    likes: 45,
    comments: 6,
    category: '架构',
    featured: false
  },
  {
    id: 7,
    title: 'JavaScript 异步编程完全指南',
    reads: 1087,
    likes: 39,
    comments: 11,
    category: '前端',
    featured: false
  },
  {
    id: 8,
    title: 'Spring Boot 企业级应用开发实战',
    reads: 985,
    likes: 33,
    comments: 4,
    category: '后端',
    featured: false
  },
  {
    id: 9,
    title: 'Git 版本控制高级技巧',
    reads: 876,
    likes: 27,
    comments: 3,
    category: '工具',
    featured: false
  },
  {
    id: 10,
    title: 'CSS Grid 布局完全指南',
    reads: 754,
    likes: 21,
    comments: 2,
    category: '前端',
    featured: false
  },
  {
    id: 11,
    title: 'Python 机器学习入门教程',
    reads: 689,
    likes: 31,
    comments: 5,
    category: 'AI/ML',
    featured: false
  },
  {
    id: 12,
    title: 'Kubernetes 集群管理最佳实践',
    reads: 623,
    likes: 29,
    comments: 4,
    category: '运维',
    featured: false
  },
  {
    id: 13,
    title: '网络安全攻防实战指南',
    reads: 578,
    likes: 25,
    comments: 6,
    category: '安全',
    featured: false
  },
  {
    id: 14,
    title: '自动化测试框架搭建',
    reads: 542,
    likes: 22,
    comments: 3,
    category: '测试',
    featured: false
  },
  {
    id: 15,
    title: 'GraphQL vs RESTful API 设计对比',
    reads: 511,
    likes: 19,
    comments: 2,
    category: '后端',
    featured: false
  }
]);

// 图表相关变量声明已移到前面
// 最近更新
const recentUpdates = ref([
  {
    id: 1,
    title: 'Vue 3 Composition API 最佳实践指南',
    author: '张三',
    time: '2小时前',
    avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
  },
  {
    id: 2,
    title: 'Docker 容器化部署最佳实践',
    author: '李四',
    time: '5小时前',
    avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
  },
  {
    id: 3,
    title: 'Redis 高性能缓存策略详解',
    author: '王五',
    time: '昨天',
    avatar: 'https://cube.elemecdn.com/9/c2/f651cf792da9b4e3c7dbc34de485dpng.png'
  },
  {
    id: 4,
    title: '微服务架构设计模式',
    author: '赵六',
    time: '前天',
    avatar: 'https://cube.elemecdn.com/e/5d/c0e8e7e8c5c8c8c8c8c8c8c8c8c8cpng.png'
  },
  {
    id: 5,
    title: 'Python 机器学习入门教程',
    author: '钱七',
    time: '3天前',
    avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
  },
  {
    id: 6,
    title: 'Kubernetes 集群管理最佳实践',
    author: '孙八',
    time: '4天前',
    avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
  },
  {
    id: 7,
    title: '网络安全攻防实战指南',
    author: '周九',
    time: '5天前',
    avatar: 'https://cube.elemecdn.com/9/c2/f651cf792da9b4e3c7dbc34de485dpng.png'
  },
  {
    id: 8,
    title: '自动化测试框架搭建',
    author: '吴十',
    time: '6天前',
    avatar: 'https://cube.elemecdn.com/e/5d/c0e8e7e8c5c8c8c8c8c8c8c8c8c8cpng.png'
  }
]);

// 图表相关
const pieChartRef = ref(null);
const barChartRef = ref(null);
const trendChartRef = ref(null);
const loading = ref(false);

// 跳转方法 - 提前声明（供quickActions使用）
const showAllArticles = () => {
  router.push('/knowledge/manage');
};

const showRecentUpdates = () => {
  router.push('/knowledge/manage');
};

const viewArticle = (id) => {
  router.push(`/knowledge/detail/${id}`);
};

const createNewArticle = async () => {
  ElMessage.info('正在打开编辑页面...');
  router.push('/knowledge/edit/new');
};

const manageCategories = async () => {
  ElMessage.info('正在打开分类管理...');
  router.push('/knowledge/category');
};

const checkComments = async () => {
  ElMessage.info('正在打开评论审核...');
  router.push('/knowledge/comments');
};

const manageTags = async () => {
  ElMessage.info('正在打开标签管理...');
  router.push('/knowledge/tags');
};

const exportData = async () => {
  try {
    loading.value = true;
    ElMessage.info('正在生成Excel文件...');

    // 模拟数据处理
    await new Promise(resolve => setTimeout(resolve, 1000));

    // 构造CSV数据
    const csvContent = generateCSVContent();
    downloadCSV(csvContent, 'knowledge-overview.csv');

    ElMessage.success('数据已导出');
  } catch (error) {
    ElMessage.error('数据导出失败');
  } finally {
    loading.value = false;
  }
};

// 生成CSV符串
const generateCSVContent = () => {
  const headers = ['一级指标', '数值', '有效性'];
  const rows = [
    ['文章总数', stats.value.totalArticles, '是'],
    ['总蘅读量', stats.value.totalReads, '是'],
    ['总点赞数', stats.value.totalLikes, '是'],
    ['分类数量', stats.value.totalCategories, '是'],
  ];

  return [
    headers.map(h => `"${h}"`).join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');
};

// 下载CSV文件
const downloadCSV = (content, filename) => {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};

// 快捷操作配置
const actionLoadingState = ref({
  create: false,
  category: false,
  comments: false,
  tags: false,
  export: false
});

const quickActions = [
  {
    id: 'create',
    label: '撰写文章',
    description: '创建新文章',
    icon: EditPen,
    handler: createNewArticle
  },
  {
    id: 'category',
    label: '管理分类',
    description: '管理文章分类',
    icon: FolderOpened,
    handler: manageCategories
  },
  {
    id: 'comments',
    label: '审核评论',
    description: '审核用户评论',
    icon: ChatLineRound,
    handler: checkComments
  },
  {
    id: 'tags',
    label: '管理标签',
    description: '管理文章标签',
    icon: PriceTag,
    handler: manageTags
  },
  {
    id: 'export',
    label: '导出数据',
    description: '导出统计数据',
    icon: Download,
    handler: exportData
  }
];

// 执行快捷操作
const executeAction = async (actionId) => {
  const action = quickActions.find(a => a.id === actionId);
  if (!action) return;

  // 设置加载状态
  actionLoadingState.value[actionId] = true;

  try {
    // 添加轻微延迟用于视觉反馈
    await new Promise(resolve => setTimeout(resolve, 300));
    await action.handler();
  } catch (error) {
    console.error(`执行操作 ${actionId} 失败:`, error);
  } finally {
    actionLoadingState.value[actionId] = false;
  }
};



// 响应式监听窗口大小变化
const setupResizeListener = () => {
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      Object.values(chartInstances.value).forEach(chart => {
        if (chart) {
          chart.resize();
        }
      });
    });

    const container = document.querySelector('.knowledge-overview');
    if (container) {
      resizeObserver.observe(container);
    }
  } else {
    // 备用方案：使用 window resize
    const handleResize = () => {
      Object.values(chartInstances.value).forEach(chart => {
        if (chart) {
          chart.resize();
        }
      });
    };
    window.addEventListener('resize', handleResize);
  }
};

// 初始化图表
onMounted(async () => {
  loading.value = true;
  try {
    // 加载真实数据
    await refreshData();
    
    await nextTick();
    await initPieChart();
    await initBarChart();
    await initTrendChart();
    setupResizeListener();
  } catch (error) {
    console.error('图表初始化失败:', error);
    ElMessage.error('图表加载失败');
  } finally {
    loading.value = false;
  }
});

// 清理资源
onBeforeUnmount(() => {
  // 销毁图表实例
  Object.values(chartInstances.value).forEach(chart => {
    if (chart && typeof chart.dispose === 'function') {
      chart.dispose();
    }
  });

  // 清理监听器
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
});

// 初始化饼图
const initPieChart = async () => {
  if (!pieChartRef.value) return;

  try {
    const echartsModule = await import('echarts');
    const echarts = echartsModule?.default || echartsModule;
    const pieChartInstance = echarts.init(pieChartRef.value);
    chartInstances.value.pie = pieChartInstance;

    const option = {
    tooltip: {
      trigger: 'item',
      formatter: (params) => {
        if (params.seriesType === 'pie') {
          return `${params.name}<br/>文章数：${params.value} 篇<br/>占比：${params.percent}%`;
        }
        return params.name;
      },
      backgroundColor: 'rgba(50, 50, 50, 0.9)',
      borderColor: '#333',
      borderWidth: 0,
      textStyle: {
        color: '#fff',
        fontSize: 12
      },
      confine: true
    },
    color: categoryColors,
    legend: {
      orient: 'vertical',
      right: 10,
      top: 'center',
      textStyle: {
        fontSize: 11
      }
    },
    series: [
      {
        name: '分类分布',
        type: 'pie',
        radius: ['45%', '75%'],
        center: ['40%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 8,
          borderColor: '#fff',
          borderWidth: 2,
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.2)'
        },
        label: {
          show: true,
          position: 'outside',
          formatter: '{b}\n{d}%',
          fontSize: 11,
          fontWeight: 'bold'
        },
        labelLine: {
          show: true,
          length: 15,
          length2: 10,
          smooth: true
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold'
          },
          itemStyle: {
            shadowBlur: 20,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)',
            borderWidth: 3
          }
        },
        animationType: 'scale',
        animationEasing: 'cubicOut',
        animationDuration: 1000,
        data: categoryDistribution.value
      }
    ]
  };

    pieChartInstance.setOption(option);
  } catch (error) {
    console.error('饼图初始化失败:', error);
  }
};

// 初始化柱状图
const initBarChart = async () => {
  if (!barChartRef.value) return;

  try {
    const echartsModule = await import('echarts');
    const echarts = echartsModule?.default || echartsModule;
    const chart = echarts.init(barChartRef.value);
    chartInstances.value.bar = chart;

    const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: (params) => {
        if (Array.isArray(params) && params.length > 0) {
          return `${params[0].name}<br/>文章数：${params[0].value} 篇`;
        }
        return '';
      },
      backgroundColor: 'rgba(50, 50, 50, 0.9)',
      borderColor: '#333',
      borderWidth: 0,
      textStyle: {
        color: '#fff',
        fontSize: 12
      },
      confine: true
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '5%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: categoryDistribution.value.map(item => item.name),
      axisLabel: {
        interval: 0,
        rotate: 45,
        fontSize: 10,
        color: '#606266'
      },
      axisLine: {
        lineStyle: {
          color: '#e4e7ed'
        }
      },
      splitLine: {
        show: false
      }
    },
    yAxis: {
      type: 'value',
      name: '文章数',
      axisLabel: {
        formatter: '{value} 篇',
        color: '#909399'
      },
      axisLine: {
        show: false
      },
      splitLine: {
        lineStyle: {
          color: '#f0f2f5',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: '文章数',
        type: 'bar',
        data: categoryDistribution.value.map(item => item.value),
        itemStyle: {
          color: (params) => {
            return categoryColors[params.dataIndex % categoryColors.length];
          },
          borderRadius: [8, 8, 0, 0],
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.1)',
          shadowOffsetY: 4
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 20,
            shadowColor: 'rgba(0, 0, 0, 0.3)',
            opacity: 1
          }
        },
        label: {
          show: true,
          position: 'top',
          formatter: '{c}',
          fontSize: 11,
          fontWeight: 'bold',
          color: '#606266'
        },
        barWidth: '55%',
        animationType: 'cubicOut',
        animationDuration: 1000,
        animationDelay: (index) => index * 50
      }
    ]
    };

    chart.setOption(option);
  } catch (error) {
    console.error('柱状图初始化失败:', error);
  }
};

// 初始化趋势图
const initTrendChart = async () => {
  if (!trendChartRef.value) return;

  try {
    const echartsModule = await import('echarts');
    const echarts = echartsModule?.default || echartsModule;
    const chart = echarts.init(trendChartRef.value);
    chartInstances.value.trend = chart;

    const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        label: {
          backgroundColor: '#6a7985'
        }
      },
      backgroundColor: 'rgba(50, 50, 50, 0.9)',
      borderColor: '#333',
      borderWidth: 0,
      textStyle: {
        color: '#fff',
        fontSize: 12
      },
      confine: true
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '10%',
      containLabel: true
    },
    xAxis: [{
      type: 'category',
      boundaryGap: false,
      data: readingTrend.value.map(item => item.date),
      axisLine: {
        lineStyle: {
          color: '#e4e7ed'
        }
      },
      axisLabel: {
        color: '#909399',
        fontSize: 11
      }
    }],
    yAxis: [{
      type: 'value',
      name: '阅读量',
      position: 'left',
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      axisLabel: {
        color: '#909399',
        fontSize: 11
      },
      splitLine: {
        lineStyle: {
          color: '#f0f2f5',
          type: 'dashed'
        }
      }
    }],
    series: [{
      name: '阅读量',
      type: 'line',
      smooth: true,
      yAxisIndex: 0,
      data: readingTrend.value.map(item => item.reads),
      lineStyle: {
        width: 3,
        color: '#5470c6'
      },
      itemStyle: {
        color: '#5470c6',
        borderWidth: 2,
        borderColor: '#fff',
        shadowBlur: 8,
        shadowColor: 'rgba(84, 112, 198, 0.3)'
      },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(84, 112, 198, 0.3)' },
            { offset: 1, color: 'rgba(84, 112, 198, 0.05)' }
          ]
        }
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 15,
          shadowColor: 'rgba(84, 112, 198, 0.5)',
          shadowOffsetY: 0
        }
      },
      animationType: 'cubicOut',
      animationDuration: 1000,
      symbolSize: 8
    }]
    };

    chart.setOption(option);
  } catch (error) {
    console.error('趋势图初始化失败:', error);
  }
};

// 获取分类类型
const getCategoryType = (category) => {
  const typeMap = {
    '前端': 'primary',
    '后端': 'success',
    '数据库': 'warning',
    '运维': 'info',
    '工具': 'danger',
    '架构': 'warning',
    '其他': 'info'
  };
  return typeMap[category] || 'info';
};

// ... existing code ...

const refreshData = async () => {
  loading.value = true;
  try {
    // 获取统计数据
    const statsData = await getStatisticsOverview();
    if (statsData && statsData.data) {
      stats.value = {
        totalArticles: statsData.data.totalArticles || 0,
        totalReads: statsData.data.totalReads || 0,
        totalLikes: statsData.data.totalLikes || 0,
        totalCategories: statsData.data.totalCategories || 0,
        articlesChange: statsData.data.articlesChange || 0,
        readsChange: statsData.data.readsChange || 0,
        likesChange: statsData.data.likesChange || 0
      };
    }

    // 获取热门文章
    const hotData = await getHotArticles(10);
    if (hotData && hotData.data) {
      hotArticles.value = hotData.data.map(item => ({
        id: item.id,
        title: item.title,
        reads: item.viewCount || 0,
        likes: item.likeCount || 0,
        comments: item.commentCount || 0,
        category: item.categoryName || '未分类',
        featured: item.isTop === 1
      }));
    }

    // 获取分类树
    const categoryData = await getCategoryTree();
    if (categoryData && categoryData.data) {
      const categories = categoryData.data.map(item => ({
        name: item.name,
        value: item.articleCount || 0
      }));
      categoryDistributionData.value.week = categories;
      categoryDistributionData.value.month = categories;
      categoryDistributionData.value.quarter = categories;
      updateCharts();
    }

    ElMessage.success('数据已刷新');
  } catch (error) {
    console.error('数据刷新失败:', error);
    ElMessage.error('数据刷新失败');
  } finally {
    loading.value = false;
  }
};

const exportReport = async () => {
  try {
    ElMessage.info('正在生成报表...');
    // 模拟报表生成
    await new Promise(resolve => setTimeout(resolve, 1500));
    ElMessage.success('报表已导出，请查看下载文件');
  } catch (error) {
    ElMessage.error('报表导出失败');
  }
};

const handleRowClick = (row) => {
  viewArticle(row.id);
};
</script>

<style scoped>
.knowledge-overview {
  padding: 24px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 84px);
}

.header-section {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.title-area h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  color: #1f2d3d;
  display: flex;
  align-items: center;
  gap: 8px;
}

.title-icon {
  color: #409eff;
}

.subtitle {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.stat-cards {
  margin-bottom: 24px;
}

.stat-card {
  border: none;
  border-radius: 8px;
  transition: transform 0.3s, box-shadow 0.3s;
  cursor: pointer;
  height: 120px;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.12);
}

.stat-card.total-articles {
  border-left: 4px solid #409eff;
}

.stat-card.total-reads {
  border-left: 4px solid #67c23a;
}

.stat-card.total-likes {
  border-left: 4px solid #e6a23c;
}

.stat-card.total-categories {
  border-left: 4px solid #909399;
}

.stat-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 100%;
}

.stat-main {
  flex: 1;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.stat-icon {
  font-size: 32px;
  color: #c0c4cc;
}

.stat-trend {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  font-size: 15px;
  font-weight: 600;
}

.card-header > span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.chart-card, .hot-articles-card, .recent-updates-card, .trend-chart-card, .quick-actions-card, .bar-chart-card {
  border: none;
  border-radius: 8px;
}

.chart-wrapper {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.chart-container {
  flex: 1;
  height: 350px;
  width: 100%;
  min-width: 0;
}

.chart {
  width: 100%;
  height: 100%;
}

/* 分类图例样式 */
.category-legend {
  width: 280px;
  flex-shrink: 0;
}

.legend-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid #e4e7ed;
}

.legend-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 320px;
  overflow-y: auto;
  padding-right: 8px;
}

.legend-list::-webkit-scrollbar {
  width: 6px;
}

.legend-list::-webkit-scrollbar-thumb {
  background: #dcdfe6;
  border-radius: 3px;
}

.legend-list::-webkit-scrollbar-thumb:hover {
  background: #c0c4cc;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s;
}

.legend-item:hover {
  background: #f5f7fa;
  transform: translateX(4px);
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  flex-shrink: 0;
}

.legend-info {
  flex: 1;
  min-width: 0;
}

.legend-name {
  font-size: 13px;
  color: #606266;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.legend-stats {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
}

.legend-value {
  color: #303133;
  font-weight: 600;
}

.legend-percent {
  color: #909399;
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 3px;
}

.article-title {
  cursor: pointer;
}

.article-title.featured {
  font-weight: bold;
  color: #e6a23c;
}

.updates-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.update-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 8px 0;
  cursor: pointer;
  transition: background-color 0.3s;
}

.update-item:hover {
  background-color: #f5f7fa;
  border-radius: 4px;
}

.update-content {
  flex: 1;
}

.update-title {
  font-size: 14px;
  color: #303133;
  margin-bottom: 4px;
  cursor: pointer;
  transition: color 0.3s;
}

.update-title:hover {
  color: #409eff;
}

.update-meta {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: #909399;
}

.actions-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px 12px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  position: relative;
  overflow: hidden;
}

.action-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
  transition: left 0.5s;
}

.action-item:hover::before {
  left: 100%;
}

.action-item:hover {
  border-color: #409eff;
  background: linear-gradient(135deg, #ecf5ff 0%, #e8f4fc 100%);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
  transform: translateY(-2px);
}

.action-item:active {
  transform: translateY(0);
}

.action-item.is-loading {
  opacity: 0.7;
  cursor: not-allowed;
}

.action-icon {
  font-size: 28px;
  margin-bottom: 8px;
  color: #606266;
  transition: color 0.3s;
  z-index: 1;
}

.action-icon.is-loading-icon {
  animation: spin 1s linear infinite;
}

.action-item:hover .action-icon {
  color: #409eff;
  transform: scale(1.1);
}

.action-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 1;
}

.action-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  line-height: 1.2;
}

.action-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.2;
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.3s;
  margin-top: 0;
}

.action-item:hover .action-desc {
  opacity: 1;
  margin-top: 4px;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.content-row {
  margin-top: 20px;
}

/* 响应式设计 */
@media (max-width: 1400px) {
  .knowledge-overview {
    padding: 16px;
  }

  .stat-cards :deep(.el-col) {
    margin-bottom: 16px;
  }
}

@media (max-width: 1024px) {
  .stat-card {
    height: 100px;
  }

  .stat-value {
    font-size: 20px;
  }

  .chart-wrapper {
    flex-direction: column;
  }

  .category-legend {
    width: 100%;
    margin-top: 16px;
  }

  .content-row :deep(.el-col) {
    margin-bottom: 16px;
  }
}

@media (max-width: 768px) {
  .knowledge-overview {
    padding: 12px;
  }

  .header-section {
    flex-direction: column;
    gap: 16px;
  }

  .title-area h2 {
    font-size: 20px;
  }

  .stat-cards :deep(.el-col) {
    span: 12 !important;
  }

  .stat-card {
    height: 90px;
  }

  .stat-value {
    font-size: 18px;
  }

  .chart-container {
    height: 250px;
  }

  .legend-list {
    max-height: 200px;
  }

  .actions-grid {
    grid-template-columns: 1fr;
  }

  .action-item {
    flex-direction: row;
    gap: 12px;
    padding: 12px;
  }

  .action-icon {
    font-size: 24px;
    margin-bottom: 0;
  }

  .action-info {
    text-align: left;
    flex: 1;
  }

  .action-name {
    font-size: 13px;
  }

  .action-desc {
    font-size: 11px;
    opacity: 0.7;
    margin-top: 0 !important;
  }
}

/* 技术优化 */
.stat-card {
  will-change: transform;
}

.chart-container {
  contain: layout style paint;
}

/* 加载动画 */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.stat-card {
  animation: fadeIn 0.3s ease-out;
}
</style>
