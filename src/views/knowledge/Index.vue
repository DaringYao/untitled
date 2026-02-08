<template>
  <div class="knowledge-screen">
    <el-container class="h-screen">
      <el-header class="header-bar">
        <div class="header-left">
          <el-icon class="header-icon" :size="24"><Reading /></el-icon>
          <h1 class="header-title">知识社区</h1>
        </div>
        <div class="header-center">
          <!-- 顶部导航菜单 -->
          <el-menu mode="horizontal" :default-active="active" class="nav-menu" @select="handleMenuSelect">
            <el-menu-item index="recommend">推荐</el-menu-item>
            <el-menu-item index="hot">热榜</el-menu-item>
            <el-menu-item index="follow">关注</el-menu-item>
            <el-menu-item index="circle">圈子</el-menu-item>
          </el-menu>
        </div>
        <div class="header-right">
          <el-button type="primary" :icon="Edit" @click="createArticle">写文章</el-button>
        </div>
      </el-header>

      <el-container class="main-container">
        <!-- 主内容区 -->
        <el-main class="content-main">
          <div class="search-wrapper">
            <!-- 搜索框 -->
            <el-input
                v-model="search"
                placeholder="搜索你感兴趣的内容..."
                clearable
                :prefix-icon="Search"
                class="search-input"
                size="large"
                @keyup.enter="handleSearch"
            >
              <template #append>
                <el-button :icon="Search" @click="handleSearch">搜索</el-button>
              </template>
            </el-input>
          </div>

          <!-- 筛选标签 -->
          <div class="filter-tags">
            <el-tag
              v-for="tag in filterTags"
              :key="tag.value"
              :type="selectedTag === tag.value ? 'primary' : 'info'"
              :effect="selectedTag === tag.value ? 'dark' : 'plain'"
              @click="selectTag(tag.value)"
              class="filter-tag"
            >
              {{ tag.label }}
            </el-tag>
          </div>

          <!-- 文章卡片列表 -->
          <el-card
              v-for="(item, index) in filteredFeeds"
              :key="item.id"
              class="feed-card"
              shadow="hover"
          >
            <div class="feed-header">
              <el-avatar :size="40" :src="item.authorAvatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'" />
              <div class="author-info">
                <div class="author-name">{{ item.author }}</div>
                <div class="post-time">{{ item.postTime || '刚刚发布' }}</div>
              </div>
              <el-tag v-if="item.isHot" type="danger" size="small" effect="dark">
                <el-icon><Star /></el-icon> 热门
              </el-tag>
            </div>
            
            <div class="feed-content">
              <!-- 文章标题 -->
              <h3 class="article-title" @click="viewDetail(item)">{{ item.title }}</h3>
              <!-- 文章摘要 -->
              <div class="article-summary">
                <span :class="['summary-text', { expanded: showFull[index] }]">
                  {{ item.summary }}
                </span>
                <el-button
                  v-if="item.summary && item.summary.length > 150"
                  link
                  type="primary"
                  size="small"
                  @click.stop="toggleContent(index)"
                  class="expand-btn"
                >
                  {{ showFull[index] ? '收起' : '展开' }}
                </el-button>
              </div>
              <!-- 标签 -->
              <div class="article-tags" v-if="item.tags && item.tags.length > 0">
                <el-tag
                  v-for="tag in item.tags"
                  :key="tag"
                  size="small"
                  type="info"
                  effect="plain"
                  class="article-tag"
                >
                  # {{ tag }}
                </el-tag>
              </div>
              <!-- 操作按钮区 -->
              <div class="action-bar">
                <div class="action-left">
                  <el-button
                      :class="['action-btn', 'like-btn', { 'is-active': item.isLiked }]"
                      @click="toggleLike(index)"
                      text
                  >
                    <el-icon><Star /></el-icon>
                    <span>{{ item.likes }}</span>
                  </el-button>
                  <el-button class="action-btn" text @click="openCommentDialog(index)">
                    <el-icon><ChatLineRound /></el-icon>
                    <span>{{ item.comments }}</span>
                  </el-button>
                  <el-button
                      :class="['action-btn', { 'is-active': item.isCollected }]"
                      @click="toggleCollect(index)"
                      text
                  >
                    <el-icon><Collection /></el-icon>
                    <span>{{ item.isCollected ? '已收藏' : '收藏' }}</span>
                  </el-button>
                  <el-button class="action-btn" text @click="shareArticle(item)">
                    <el-icon><Share /></el-icon>
                    <span>分享</span>
                  </el-button>
                </div>
                <div class="action-right">
                  <el-tag size="small" type="info" v-if="item.views">
                    <el-icon><View /></el-icon> {{ item.views }}
                  </el-tag>
                </div>
              </div>
            </div>
          </el-card>
        </el-main>

        <!-- 侧边栏 -->
        <el-aside width="320px" class="sidebar">
          <!-- 用户信息卡片 -->
          <el-card class="user-card" shadow="hover">
            <div class="user-profile">
              <el-avatar
                  :size="60"
                  src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png"
              />
              <div class="user-info">
                <div class="username">访客用户</div>
                <div class="user-desc">欢迎来到知识社区</div>
              </div>
            </div>
            <el-divider />
            <div class="user-stats">
              <div class="stat-item" @click="showFollowingDialog">
                <div class="stat-value">{{ userStats.following }}</div>
                <div class="stat-label">关注</div>
              </div>
              <div class="stat-item" @click="showFollowersDialog">
                <div class="stat-value">{{ userStats.followers }}</div>
                <div class="stat-label">粉丝</div>
              </div>
              <div class="stat-item" @click="showLikesDialog">
                <div class="stat-value">{{ userStats.totalLikes }}</div>
                <div class="stat-label">获赞</div>
              </div>
            </div>
            <el-divider />
            <div class="user-actions">
              <el-button type="primary" :icon="Edit" @click="createArticle" style="width: 100%;">
                发布文章
              </el-button>
            </div>
          </el-card>

          <!-- 热门标签 -->
          <el-card class="sidebar-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <el-icon><Discount /></el-icon>
                <span>热门标签</span>
              </div>
            </template>
            <div class="hot-tags">
              <el-tag
                v-for="tag in hotTags"
                :key="tag"
                class="hot-tag"
                @click="searchByTag(tag)"
              >
                # {{ tag }}
              </el-tag>
            </div>
          </el-card>

          <!-- 圈子推荐 -->
          <el-card class="sidebar-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <el-icon><Postcard /></el-icon>
                <span>圈子推荐</span>
              </div>
            </template>
            <div class="recommend-list">
              <div v-for="circle in circles" :key="circle.id" class="recommend-item">
                <div class="recommend-info">
                  <div class="recommend-name">{{ circle.name }}</div>
                  <div class="recommend-desc">{{ circle.desc }}</div>
                </div>
                <el-button type="primary" size="small" plain @click="joinCircle(circle)">加入</el-button>
              </div>
            </div>
          </el-card>

          <!-- 用户推荐 -->
          <el-card class="sidebar-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <el-icon><User /></el-icon>
                <span>推荐关注</span>
              </div>
            </template>
            <div class="recommend-list">
              <div v-for="rec in recommends" :key="rec.id" class="recommend-item">
                <el-avatar :size="40" :src="rec.avatar" />
                <div class="recommend-info">
                  <div class="recommend-name">{{ rec.name }}</div>
                  <div class="recommend-desc">{{ rec.desc }}</div>
                </div>
                <el-button 
                  :type="rec.isFollowing ? 'info' : 'primary'" 
                  size="small" 
                  :plain="!rec.isFollowing"
                  @click="toggleFollowUser(rec)"
                >
                  {{ rec.isFollowing ? '已关注' : '关注' }}
                </el-button>
              </div>
            </div>
          </el-card>
        </el-aside>
      </el-container>
    </el-container>

    <!-- 评论对话框 -->
    <el-dialog
        v-model="dialogVisible"
        title="评论"
        width="600px"
        :before-close="handleClose"
        class="comment-dialog"
    >
      <div class="dialog-body">
        <!-- 评论列表 -->
        <div class="comments-list" v-if="currentComments.length > 0">
          <div v-for="(comment, cIndex) in currentComments" :key="cIndex" class="comment-item mb-4 pb-4 border-b border-gray-100 last:border-0 last:mb-0 last:pb-0">
            <!-- 使用 display: table 方法强制对齐头像和文字 -->
            <div class="comment-row">
              <div class="avatar-cell">
                <el-avatar size="small" :src="comment.avatar" />
              </div>
              <div class="content-cell">
                <div class="font-medium text-sm">{{ comment.author }}</div>
                <div class="text-gray-600 text-sm mt-1">{{ comment.content }}</div>
                <div class="text-xs text-gray-400 mt-1">{{ comment.time }}</div>
              </div>
            </div>
          </div>
        </div>
        <!-- 无评论提示 -->
        <div v-else class="text-center text-gray-500 py-8">
          暂无评论，快来抢沙发！
        </div>

        <!-- 发表评论区域 -->
        <div class="post-comment mt-6">
          <el-input
              v-model="newComment"
              type="textarea"
              :rows="3"
              placeholder="请输入您的评论..."
              class="mb-3"
          ></el-input>
          <div class="flex justify-end">
            <el-button @click="closeCommentDialog">取消</el-button>
            <el-button type="primary" @click="submitComment" :disabled="!newComment.trim()">发表评论</el-button>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 关注列表对话框 -->
    <el-dialog
        v-model="followingDialogVisible"
        title="我的关注"
        width="600px"
    >
      <div class="follow-list">
        <div v-for="user in followingList" :key="user.id" class="follow-item">
          <el-avatar :size="50" :src="user.avatar" />
          <div class="follow-info">
            <div class="follow-name">{{ user.name }}</div>
            <div class="follow-desc">{{ user.desc }}</div>
          </div>
          <el-button type="info" size="small" @click="unfollowUser(user)">取消关注</el-button>
        </div>
        <el-empty v-if="followingList.length === 0" description="还没有关注任何人" />
      </div>
    </el-dialog>

    <!-- 粉丝列表对话框 -->
    <el-dialog
        v-model="followersDialogVisible"
        title="我的粉丝"
        width="600px"
    >
      <div class="follow-list">
        <div v-for="user in followersList" :key="user.id" class="follow-item">
          <el-avatar :size="50" :src="user.avatar" />
          <div class="follow-info">
            <div class="follow-name">{{ user.name }}</div>
            <div class="follow-desc">{{ user.desc }}</div>
          </div>
          <el-button 
            :type="user.isFollowing ? 'info' : 'primary'" 
            size="small" 
            @click="toggleFollowUser(user)"
          >
            {{ user.isFollowing ? '已关注' : '关注' }}
          </el-button>
        </div>
        <el-empty v-if="followersList.length === 0" description="还没有粉丝" />
      </div>
    </el-dialog>

    <!-- 获赞记录对话框 -->
    <el-dialog
        v-model="likesDialogVisible"
        title="获赞记录"
        width="700px"
    >
      <el-table :data="likeRecords" style="width: 100%">
        <el-table-column label="文章" min-width="200">
          <template #default="{ row }">
            <div class="article-link" @click="viewDetail(row.article)">
              {{ row.article.title }}
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="likeCount" label="点赞数" width="100" align="center" />
        <el-table-column prop="time" label="最近点赞时间" width="180" />
      </el-table>
      <el-empty v-if="likeRecords.length === 0" description="还没有获赞记录" />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { 
  ArrowDown, 
  ArrowUp, 
  Search, 
  Edit, 
  Reading,
  Star,
  ChatLineRound,
  Collection,
  Share,
  Discount,
  Postcard,
  User,
  View
} from '@element-plus/icons-vue';
import { getArticlePage, getCategoryList, toggleLikeArticle, toggleCollectArticle } from '@/api/knowledge';

const router = useRouter();

// 活跃菜单项
const active = ref('recommend');
// 搜索关键词
const search = ref('');
// 选中的标签
const selectedTag = ref('all');

// 筛选标签（与知识管理保持一致）
const filterTags = ref([
  { label: '全部', value: 'all' },
  { label: '前端开发', value: 'frontend' },
  { label: '后端开发', value: 'backend' },
  { label: '数据库', value: 'database' },
  { label: 'DevOps', value: 'devops' },
  { label: '工具效率', value: 'tools' },
  { label: '架构设计', value: 'architecture' },
  { label: 'AI/ML', value: 'ai' },
  { label: '其他', value: 'other' },
]);

// 热门标签
const hotTags = ref([
  'Vue.js', 'React', 'JavaScript', 'TypeScript', 'Node.js',
  'Python', 'Docker', 'Kubernetes', 'MySQL', 'Redis'
]);

// 文章数据（与知识管理保持一致）
const feeds = ref([
  {
    id: 1,
    title: 'Vue 3 Composition API 完全指南',
    category: 'frontend',
    author: '张三',
    authorAvatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
    postTime: '2小时前',
    summary: 'Vue 3 Composition API 是 Vue 3 中最重要的新特性，它提供了一种更灵活的组织组件逻辑的方式。通过 Composition API，我们可以更好地复用代码、组织逻辑，并且获得更好的 TypeScript 支持。本文将深入讲解 Composition API 的核心概念和最佳实践。',
    content: '# Vue 3 Composition API 完全指南\n\n## 简介\n\nComposition API 是 Vue 3 中最重要的新特性...',
    views: 1520,
    likes: 89,
    comments: 12,
    isHot: true,
    isLiked: false,
    isCollected: false,
    tags: ['Vue.js', 'JavaScript'],
    commentList: [
      { author: '用户A', content: '写得非常详细，学习了！', time: '2023-10-26 10:00', avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png' },
      { author: '用户B', content: 'Composition API 确实很强大', time: '2023-10-26 11:15', avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png' }
    ]
  },
  {
    id: 2,
    title: 'React Hooks 最佳实践',
    category: 'frontend',
    author: '李四',
    authorAvatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    postTime: '5小时前',
    summary: 'React Hooks 是 React 16.8 引入的新特性，它让你在不编写 class 的情况下使用 state 和其他 React 特性。本文总结了 Hooks 的最佳实践，包括 useState、useEffect、useContext 等常用 Hooks 的使用技巧。',
    content: '# React Hooks 最佳实践\n\n## useState\n\n```jsx\nconst [count, setCount] = useState(0);\n```',
    views: 2340,
    likes: 156,
    comments: 20,
    isHot: true,
    isLiked: false,
    isCollected: false,
    tags: ['React', 'JavaScript'],
    commentList: [
      { author: '小明', content: 'Hooks 真的改变了开发方式', time: '2023-10-25 09:00', avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png' },
      { author: '小红', content: '感谢分享，很实用！', time: '2023-10-25 12:45', avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png' }
    ]
  },
  {
    id: 3,
    title: 'Docker 容器化部署最佳实践',
    category: 'devops',
    author: '王五',
    authorAvatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
    postTime: '1天前',
    summary: 'Docker 是现代应用开发和部署的重要工具。通过容器化，我们可以确保应用在不同环境中的一致性。本文分享 Docker 在实际项目中的最佳实践，包括 Dockerfile 编写、镜像优化、多阶段构建等。',
    content: '# Docker 容器化部署最佳实践\n\n## 什么是 Docker\n\nDocker 是一个开源的应用容器引擎...',
    views: 1423,
    likes: 78,
    comments: 15,
    isHot: false,
    isLiked: false,
    isCollected: false,
    tags: ['Docker', 'DevOps'],
    commentList: [
      { author: '东北人', content: 'Docker 确实很方便', time: '2023-10-24 15:20', avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png' }
    ]
  },
  {
    id: 4,
    title: 'Redis 高性能缓存策略详解',
    category: 'database',
    author: '赵六',
    authorAvatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    postTime: '2天前',
    summary: 'Redis 是一个高性能的键值存储数据库，广泛用于缓存、消息队列、分布式锁等场景。本文深入讲解 Redis 的缓存策略，包括缓存雪崩、穿透、击穿等常见问题的解决方案。',
    content: '# Redis 高性能缓存策略详解\n\n## Redis 简介\n\nRedis 是一个开源的内存数据结构存储...',
    views: 1345,
    likes: 65,
    comments: 8,
    isHot: false,
    isLiked: false,
    isCollected: false,
    tags: ['Redis', 'Database'],
    commentList: []
  },
  {
    id: 5,
    title: 'TypeScript 类型系统最佳实践',
    category: 'frontend',
    author: '钱七',
    authorAvatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
    postTime: '3天前',
    summary: 'TypeScript 为 JavaScript 添加了静态类型系统，大大提高了代码的可维护性和开发效率。本文分享 TypeScript 类型系统的最佳实践，包括泛型、类型守卫、工具类型等高级特性的使用。',
    content: '# TypeScript 类型系统最佳实践\n\n## 为什么使用 TypeScript\n\nTypeScript 是 JavaScript 的超集...',
    views: 1120,
    likes: 52,
    comments: 6,
    isHot: false,
    isLiked: false,
    isCollected: false,
    tags: ['TypeScript', 'JavaScript'],
    commentList: []
  }
]);

// 过滤后的文章列表
const filteredFeeds = computed(() => {
  let result = feeds.value;
  
  // 根据分类筛选
  if (selectedTag.value && selectedTag.value !== 'all') {
    result = result.filter(item => item.category === selectedTag.value);
  }
  
  // 根据搜索关键词过滤
  if (search.value) {
    const keyword = search.value.toLowerCase();
    result = result.filter(item => 
      item.title.toLowerCase().includes(keyword) ||
      item.summary.toLowerCase().includes(keyword) ||
      item.author.toLowerCase().includes(keyword) ||
      item.tags?.some(tag => tag.toLowerCase().includes(keyword))
    );
  }
  
  return result;
});

// 控制回答是否展开
const showFull = ref(feeds.value.map(() => false));
const toggleContent = (index) => {
  showFull.value[index] = !showFull.value[index];
};

// 菜单选择
const handleMenuSelect = (key) => {
  active.value = key;
  ElMessage.info(`切换到${key === 'recommend' ? '推荐' : key === 'hot' ? '热榜' : key === 'follow' ? '关注' : '圈子'}`);
};

// 搜索
const handleSearch = () => {
  if (search.value) {
    ElMessage.success(`搜索: ${search.value}`);
  }
};

// 选择标签
const selectTag = (value) => {
  selectedTag.value = value;
  const tag = filterTags.value.find(t => t.value === value);
  ElMessage.info(`筛选: ${tag?.label}`);
};

// 根据标签搜索
const searchByTag = (tag) => {
  search.value = tag;
  handleSearch();
};

// 创建文章
const createArticle = () => {
  router.push('/knowledge/edit/new');
};

// 查看详情
const viewDetail = (item) => {
  router.push(`/knowledge/view/${item.id}`);
};

// 分享文章
const shareArticle = (item) => {
  ElMessage.success('分享功能开发中');
};

// 加入圈子
const joinCircle = (circle) => {
  ElMessage.success(`已加入圈子: ${circle.name}`);
};

// 关注用户
const followUser = (user) => {
  ElMessage.success(`已关注: ${user.name}`);
};

// 切换关注状态
const toggleFollowUser = (user) => {
  user.isFollowing = !user.isFollowing;
  if (user.isFollowing) {
    userStats.value.following++;
    ElMessage.success(`已关注: ${user.name}`);
  } else {
    userStats.value.following--;
    ElMessage.info(`已取消关注: ${user.name}`);
  }
};

// 取消关注
const unfollowUser = (user) => {
  ElMessageBox.confirm(`确定要取消关注 "${user.name}" 吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    const index = followingList.value.findIndex(u => u.id === user.id);
    if (index > -1) {
      followingList.value.splice(index, 1);
      userStats.value.following--;
      ElMessage.success('已取消关注');
    }
  }).catch(() => {});
};

// 显示关注列表
const showFollowingDialog = () => {
  followingDialogVisible.value = true;
};

// 显示粉丝列表
const showFollowersDialog = () => {
  followersDialogVisible.value = true;
};

// 显示获赞记录
const showLikesDialog = () => {
  likesDialogVisible.value = true;
};

// 点赞功能
const toggleLike = (index) => {
  const item = feeds.value[index];
  item.isLiked = !item.isLiked;
  if (item.isLiked) {
    item.likes += 1;
  } else {
    item.likes -= 1;
  }
};

// 收藏功能
const toggleCollect = (index) => {
  const item = feeds.value[index];
  item.isCollected = !item.isCollected;
};

// 喜欢功能
const toggleFavorite = (index) => {
  const item = feeds.value[index];
  item.isFavorited = !item.isFavorited;
  ElMessage.success(item.isFavorited ? '已喜欢' : '取消喜欢');
};

// 模拟圈子和推荐用户数据
const circles = ref([
  { id: 1, name: '文艺片的角落', desc: '53万成员 · 4.3万动态' },
  { id: 2, name: '跑者无疆', desc: '15万成员 · 7千动态' },
  { id: 3, name: '知行合一共进圈', desc: '3万成员 · 3千动态' },
]);
const recommends = ref([
  { 
    id: 1, 
    name: '米花', 
    desc: 'Vue.js 技术分享 · 粉丝 2.3k',
    avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    isFollowing: false
  },
  { 
    id: 2, 
    name: '灯灯', 
    desc: '前端开发 · 粉丝 1.8k',
    avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
    isFollowing: false
  },
  { 
    id: 3, 
    name: '小白学AI', 
    desc: 'AI 学习者 · 粉丝 980',
    avatar: 'https://cube.elemecdn.com/9/c2/f0651cf792da9b4e3c7dbc34de485dpng.png',
    isFollowing: true
  },
]);

// 评论对话框状态
const dialogVisible = ref(false);
// 当前显示的评论列表
const currentComments = ref([]);
// 新评论输入内容
const newComment = ref('');
// 当前查看评论的问题索引
const currentFeedIndex = ref(-1);

// 用户统计数据
const userStats = ref({
  following: 12,
  followers: 56,
  totalLikes: 328
});

// 对话框状态
const followingDialogVisible = ref(false);
const followersDialogVisible = ref(false);
const likesDialogVisible = ref(false);

// 关注列表
const followingList = ref([
  {
    id: 1,
    name: '小白学AI',
    desc: 'AI 学习者 · 文章 89',
    avatar: 'https://cube.elemecdn.com/9/c2/f0651cf792da9b4e3c7dbc34de485dpng.png'
  },
  {
    id: 2,
    name: '前端小达',
    desc: '前端开发 · 文章 156',
    avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
  }
]);

// 粉丝列表
const followersList = ref([
  {
    id: 10,
    name: '小明',
    desc: '后端开发 · 文章 23',
    avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
    isFollowing: true
  },
  {
    id: 11,
    name: '小红',
    desc: 'UI 设计师 · 文章 45',
    avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    isFollowing: false
  }
]);

// 获赞记录
const likeRecords = ref([
  {
    article: {
      id: 1,
      title: 'Vue 3 Composition API 完全指南'
    },
    likeCount: 89,
    time: '2023-10-26 14:30'
  },
  {
    article: {
      id: 2,
      title: 'React Hooks 最佳实践'
    },
    likeCount: 156,
    time: '2023-10-25 10:20'
  },
  {
    article: {
      id: 3,
      title: 'Docker 容器化部署最佳实践'
    },
    likeCount: 78,
    time: '2023-10-24 16:45'
  }
]);

// 打开评论对话框
const openCommentDialog = (index) => {
  currentFeedIndex.value = index;
  currentComments.value = feeds.value[index].commentList;
  dialogVisible.value = true;
};

// 关闭评论对话框
const closeCommentDialog = () => {
  dialogVisible.value = false;
  newComment.value = '';
  currentFeedIndex.value = -1;
};

// 处理对话框关闭前的确认
const handleClose = (done) => {
  ElMessageBox.confirm('确认关闭评论吗？未发表的评论将丢失。')
      .then(() => {
        done();
        closeCommentDialog();
      })
      .catch(() => {});
};

// 提交新评论
const submitComment = () => {
  if (newComment.value.trim()) {
    const comment = {
      author: '我',
      content: newComment.value.trim(),
      time: new Date().toLocaleString(),
      avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
    };
    feeds.value[currentFeedIndex.value].commentList.push(comment);
    currentComments.value = feeds.value[currentFeedIndex.value].commentList;
    feeds.value[currentFeedIndex.value].comments += 1;
    newComment.value = '';
    ElMessage.success('评论发表成功');
  }
};

// 加载文章数据
const loadArticles = async () => {
  try {
    const res = await getArticlePage({ current: 1, size: 20 });
    if (res && res.data && res.data.records) {
      feeds.value = res.data.records.map(item => ({
        id: item.id,
        title: item.title,
        category: item.categoryName || 'other',
        author: item.authorName || '匿名',
        authorAvatar: item.authorAvatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
        postTime: formatTime(item.createdTime),
        summary: item.summary || '',
        content: item.content || '',
        views: item.viewCount || 0,
        likes: item.likeCount || 0,
        comments: item.commentCount || 0,
        isHot: item.isTop === 1,
        isLiked: item.isLiked || false,
        isCollected: item.isCollected || false,
        tags: item.tagNames || [],
        commentList: []
      }));
    }
  } catch (error) {
    console.error('加载文章失败:', error);
  }
};

// 加载分类数据
const loadCategories = async () => {
  try {
    const res = await getCategoryList();
    if (res && res.data) {
      const categories = res.data.map(item => ({
        label: item.name,
        value: item.id.toString()
      }));
      filterTags.value = [{ label: '全部', value: 'all' }, ...categories];
    }
  } catch (error) {
    console.error('加载分类失败:', error);
  }
};

// 格式化时间
const formatTime = (timeStr) => {
  if (!timeStr) return '刚刚发布';
  const date = new Date(timeStr);
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  return date.toLocaleDateString();
};

// 页面初始化
onMounted(async () => {
  await loadCategories();
  await loadArticles();
});
</script>

<style scoped>
/* 全局样式 */
.knowledge-screen {
  width: 100%;
  height: 100vh;
  background: #f5f7fa;
}

.h-screen {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 头部样式 */
.header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  height: 64px;
  z-index: 100;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-icon {
  color: #409eff;
}

.header-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
}

.nav-menu {
  border: none;
}

.header-right {
  display: flex;
  align-items: center;
}

/* 主容器 */
.main-container {
  flex: 1;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  overflow: hidden;
}

/* 主内容区 */
.content-main {
  padding: 24px;
  overflow-y: auto;
  background: transparent;
}

/* 搜索区域 */
.search-wrapper {
  margin-bottom: 20px;
  display: flex;
  justify-content: center;
}

.search-input {
  max-width: 600px;
  width: 100%;
}

/* 筛选标签 */
.filter-tags {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.filter-tag {
  cursor: pointer;
  transition: all 0.3s;
}

.filter-tag:hover {
  transform: translateY(-2px);
}

/* 问题卡片 */
.feed-card {
  margin-bottom: 16px;
  border-radius: 8px;
  transition: all 0.3s;
}

.feed-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.feed-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.author-info {
  flex: 1;
}

.author-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.post-time {
  font-size: 12px;
  color: #909399;
}

.feed-content {
  padding-left: 52px;
}

.question-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 12px 0;
  cursor: pointer;
  line-height: 1.5;
  transition: color 0.3s;
}

.question-title:hover {
  color: #409eff;
}

.article-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 12px 0;
  cursor: pointer;
  line-height: 1.5;
  transition: color 0.3s;
}

.article-title:hover {
  color: #409eff;
}

.answer-summary {
  margin-bottom: 16px;
}

.answer-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: normal;
  line-height: 1.8;
  word-break: break-word;
  color: #606266;
  font-size: 14px;
}

.answer-text.expanded {
  -webkit-line-clamp: unset;
  overflow: visible;
}

.article-summary {
  margin-bottom: 12px;
}

.summary-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: normal;
  line-height: 1.8;
  word-break: break-word;
  color: #606266;
  font-size: 14px;
}

.summary-text.expanded {
  -webkit-line-clamp: unset;
  overflow: visible;
}

/* 文章标签 */
.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.article-tag {
  cursor: pointer;
  transition: all 0.3s;
}

.article-tag:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* 操作栏 */
.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid #f2f6fc;
}

.action-left {
  display: flex;
  gap: 8px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #909399;
  padding: 4px 12px;
  transition: all 0.3s;
}

.action-btn:hover {
  color: #409eff;
  background: #ecf5ff;
}

.action-btn.is-active {
  color: #409eff;
}

.like-btn.is-active {
  color: #f56c6c;
}

/* 侧边栏 */
.sidebar {
  padding: 24px 16px;
  background: transparent;
  overflow-y: auto;
}

.sidebar-card {
  margin-bottom: 16px;
  border-radius: 8px;
}

/* 用户卡片 */
.user-card {
  margin-bottom: 16px;
  border-radius: 8px;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-info {
  flex: 1;
}

.username {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.user-desc {
  font-size: 12px;
  color: #909399;
}

.user-stats {
  display: flex;
  justify-content: space-around;
}

.stat-item {
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  padding: 8px;
  border-radius: 4px;
}

.stat-item:hover {
  background: #f5f7fa;
  transform: translateY(-2px);
}

.stat-value {
  font-size: 18px;
  font-weight: 600;
  color: #409eff;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  color: #909399;
}

/* 用户操作按钮 */
.user-actions {
  padding-top: 8px;
}

/* 卡片头部 */
.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

/* 热门标签 */
.hot-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hot-tag {
  cursor: pointer;
  transition: all 0.3s;
}

.hot-tag:hover {
  transform: scale(1.05);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* 推荐列表 */
.recommend-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.recommend-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  transition: all 0.3s;
}

.recommend-item:hover {
  background: #f5f7fa;
}

.recommend-info {
  flex: 1;
  min-width: 0;
}

.recommend-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.recommend-desc {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 评论对话框内容区样式 */
.comment-dialog :deep(.el-dialog__body) {
  padding: 20px;
}

/* 使用表格单元格方法强制对齐头像和文字 */
.comment-row {
  display: table;
  table-layout: fixed;
  width: 100%;
}

.avatar-cell {
  display: table-cell;
  vertical-align: top;
  padding-right: 8px; /* 头像与文字间距 */
}

.content-cell {
  display: table-cell;
  vertical-align: top;
}

/* 重置头像默认样式以确保对齐 */
.avatar-cell :deep(.el-avatar) {
  margin: 0 !important;
  padding: 0 !important;
  vertical-align: top;
}

/* 关注/粉丝列表样式 */
.follow-list {
  max-height: 500px;
  overflow-y: auto;
}

.follow-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid #f2f6fc;
  transition: all 0.3s;
}

.follow-item:last-child {
  border-bottom: none;
}

.follow-item:hover {
  background: #f5f7fa;
}

.follow-info {
  flex: 1;
  min-width: 0;
}

.follow-name {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.follow-desc {
  font-size: 13px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 文章链接样式 */
.article-link {
  color: #409eff;
  cursor: pointer;
  transition: color 0.3s;
}

.article-link:hover {
  color: #66b1ff;
  text-decoration: underline;
}
</style>



