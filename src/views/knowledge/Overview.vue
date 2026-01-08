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
            <div class="category-legend">
              <div class="legend-title">分类详情</div>
              <div class="legend-list">
                <div 
                  v-for="(item, index) in categoryDistribution" 
                  :key="index" 
                  class="legend-item"
                  @mouseenter="highlightCategory(item.name)"
                  @mouseleave="unhighlightCategory()"
                >
                  <div class="legend-color" :style="{ backgroundColor: getCategoryColor(index) }"></div>
                  <div class="legend-info">
                    <div class="legend-name">{{ item.name }}</div>
                    <div class="legend-stats">
                      <span class="legend-value">{{ item.value }} 篇</span>
                      <span class="legend-percent">{{ getPercentage(item.value) }}%</span>
                    </div>
                  </div>
                </div>
              </div>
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
          <el-table :data="hotArticles.slice(0, 10)" stripe style="width: 100%" @row-click="handleRowClick">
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
            <div class="action-item" @click="createNewArticle">
              <el-icon class="action-icon"><EditPen /></el-icon>
              <span>撰写文章</span>
            </div>
            <div class="action-item" @click="manageCategories">
              <el-icon class="action-icon"><FolderOpened /></el-icon>
              <span>管理分类</span>
            </div>
            <div class="action-item" @click="checkComments">
              <el-icon class="action-icon"><ChatLineRound /></el-icon>
              <span>审核评论</span>
            </div>
            <div class="action-item" @click="exportData">
              <el-icon class="action-icon"><Download /></el-icon>
              <span>导出数据</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, computed } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { 
  Document, 
  Reading, 
  Star, 
  Collection, 
  EditPen, 
  FolderOpened, 
  ChatLineRound, 
  Download,
  DataAnalysis,
  Refresh,
  PieChart,
  TrendCharts,
  Clock,
  DataLine,
  Operation,
  Histogram
} from '@element-plus/icons-vue';

const router = useRouter();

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

// 分类分布数据（增加更多测试数据）
const categoryDistribution = ref([
  { name: '前端开发', value: 45 },
  { name: '后端开发', value: 38 },
  { name: '数据库', value: 22 },
  { name: 'DevOps', value: 18 },
  { name: '工具效率', value: 15 },
  { name: '架构设计', value: 12 },
  { name: 'AI/ML', value: 10 },
  { name: '网络安全', value: 8 },
  { name: '移动开发', value: 7 },
  { name: '测试', value: 5 },
  { name: '产品设计', value: 4 },
  { name: '其他', value: 3 }
]);

// 分类颜色
const categoryColors = [
  '#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de',
  '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc', '#d4a373',
  '#5fb878', '#01aaed'
];

let pieChartInstance = null;

// 计算总数
const totalArticles = computed(() => {
  return categoryDistribution.value.reduce((sum, item) => sum + item.value, 0);
});

// 计算百分比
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
  if (pieChartInstance) {
    pieChartInstance.dispatchAction({
      type: 'downplay',
      seriesIndex: 0
    });
  }
};

// 阅读趋势数据
const readingTrend = ref([
  { date: '周一', reads: 320 },
  { date: '周二', reads: 182 },
  { date: '周三', reads: 290 },
  { date: '周四', reads: 430 },
  { date: '周五', reads: 310 },
  { date: '周六', reads: 220 },
  { date: '周日', reads: 150 },
  { date: '今天', reads: 280 }
]);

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
const chartTimeRange = ref('month');
const trendTimeRange = ref('week');



// 初始化图表
onMounted(async () => {
  await nextTick();
  await initPieChart();
  await initBarChart();
  await initTrendChart();
});

// 初始化饼图
const initPieChart = async () => {
  if (!pieChartRef.value) return;
  
  const echarts = await import('echarts');
  pieChartInstance = echarts.default.init(pieChartRef.value);
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}<br/>文章数：{c} 篇<br/>占比：{d}%',
      backgroundColor: 'rgba(50, 50, 50, 0.9)',
      borderColor: '#333',
      borderWidth: 0,
      textStyle: {
        color: '#fff',
        fontSize: 12
      }
    },
    color: categoryColors,
    series: [
      {
        name: '分类分布',
        type: 'pie',
        radius: ['45%', '75%'],
        center: ['50%', '50%'],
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
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold'
          },
          itemStyle: {
            shadowBlur: 20,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        },
        labelLine: {
          show: true,
          length: 15,
          length2: 10,
          smooth: true
        },
        data: categoryDistribution.value
      }
    ]
  };
  
  pieChartInstance.setOption(option);
  
  // 响应窗口大小变化
  window.addEventListener('resize', () => {
    pieChartInstance.resize();
  });
};

// 初始化柱状图
const initBarChart = async () => {
  if (!barChartRef.value) return;
  
  const echarts = await import('echarts');
  const chart = echarts.default.init(barChartRef.value);
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: '{b}<br/>文章数：{c} 篇',
      backgroundColor: 'rgba(50, 50, 50, 0.9)',
      borderColor: '#333',
      borderWidth: 0,
      textStyle: {
        color: '#fff',
        fontSize: 12
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: categoryDistribution.value.map(item => item.name),
      axisLabel: {
        interval: 0,
        rotate: 30,
        fontSize: 11
      },
      axisLine: {
        lineStyle: {
          color: '#e4e7ed'
        }
      }
    },
    yAxis: {
      type: 'value',
      name: '文章数',
      axisLabel: {
        formatter: '{value} 篇'
      },
      axisLine: {
        show: true,
        lineStyle: {
          color: '#e4e7ed'
        }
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
          borderRadius: [6, 6, 0, 0],
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.1)',
          shadowOffsetY: 4
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 20,
            shadowColor: 'rgba(0, 0, 0, 0.3)'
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
        barWidth: '60%'
      }
    ]
  };
  
  chart.setOption(option);
  
  // 响应窗口大小变化
  window.addEventListener('resize', () => {
    chart.resize();
  });
};

// 初始化趋势图
const initTrendChart = async () => {
  if (!trendChartRef.value) return;
  
  const echarts = await import('echarts');
  const chart = echarts.default.init(trendChartRef.value);
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        label: {
          backgroundColor: '#6a7985'
        }
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: [
      {
        type: 'category',
        boundaryGap: false,
        data: readingTrend.value.map(item => item.date)
      }
    ],
    yAxis: [
      {
        type: 'value',
        name: '阅读量'
      }
    ],
    series: [
      {
        name: '阅读量',
        type: 'line',
        stack: '总量',
        areaStyle: {},
        smooth: true,
        lineStyle: {
          width: 2
        },
        emphasis: {
          focus: 'series'
        },
        data: readingTrend.value.map(item => item.reads)
      }
    ]
  };
  
  chart.setOption(option);
  
  // 响应窗口大小变化
  window.addEventListener('resize', () => {
    chart.resize();
  });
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

// 跳转方法
const showAllArticles = () => {
  router.push('/knowledge/manage');
};

const showRecentUpdates = () => {
  router.push('/knowledge/manage');
};

const viewArticle = (id) => {
  router.push(`/knowledge/detail/${id}`);
};

const createNewArticle = () => {
  router.push('/knowledge/edit/new');
};

const manageCategories = () => {
  router.push('/knowledge/category');
};

const checkComments = () => {
  router.push('/knowledge/comments');
};

const exportData = () => {
  ElMessage.success('数据导出功能开发中');
};

const refreshData = () => {
  ElMessage.success('数据已刷新');
  // 这里可以添加实际的数据刷新逻辑
};

const exportReport = () => {
  ElMessage.success('报表导出功能开发中');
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
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s;
}

.action-item:hover {
  border-color: #409eff;
  background-color: #ecf5ff;
  color: #409eff;
}

.action-icon {
  font-size: 24px;
  margin-bottom: 8px;
  color: #606266;
}

.action-item:hover .action-icon {
  color: #409eff;
}

.content-row {
  margin-top: 20px;
}
</style>
