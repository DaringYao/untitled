<template>
  <div class="knowledge-screen">
    <el-container class="h-screen">
      <el-header class="header-bar">
        <div class="header-left">
          <el-icon class="header-icon" :size="24"><Reading /></el-icon>
          <h1 class="header-title">知识社区</h1>
        </div>
        <div class="header-center">
          <!-- 顶部导航菜单 - Uiverse radio 风格 -->
          <div class="radio-input">
            <label>
              <input
                type="radio"
                name="nav-tabs"
                value="recommend"
                v-model="active"
                @change="handleMenuSelect"
              />
              <span>推荐</span>
            </label>
            <label>
              <input
                type="radio"
                name="nav-tabs"
                value="follow"
                v-model="active"
                @change="handleMenuSelect"
              />
              <span>关注</span>
            </label>
            <label>
              <input
                type="radio"
                name="nav-tabs"
                value="circle"
                v-model="active"
                @change="handleMenuSelect"
              />
              <span>圈子</span>
            </label>
          </div>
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

          <!-- 加载状态 -->
          <div v-if="loading && feeds.length === 0" class="loading-wrapper">
            <el-skeleton :rows="3" animated />
            <el-skeleton :rows="3" animated class="mt-4" />
            <el-skeleton :rows="3" animated class="mt-4" />
          </div>

          <!-- 空状态 -->
          <el-empty v-else-if="feeds.length === 0 && active !== 'follow'" description="暂无文章" />
          
          <!-- 关注模式空状态 -->
          <div v-else-if="feeds.length === 0 && active === 'follow'" class="empty-follow-state">
            <el-empty description="还没有关注任何人">
              <template #image>
                <el-icon :size="80" color="#cbd5e0"><User /></el-icon>
              </template>
              <el-button type="primary" @click="goToRecommend">去发现更多作者</el-button>
            </el-empty>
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
              <el-button 
                v-if="!item.isAuthor"
                :type="item.isFollowing ? 'default' : 'primary'"
                size="small"
                :plain="!item.isFollowing"
                @click.stop="toggleFollowAuthor(index)"
                class="follow-btn"
              >
                {{ item.isFollowing ? '已关注' : '关注' }}
              </el-button>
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

          <!-- 加载更多 -->
          <div v-if="feeds.length > 0" class="load-more-wrapper">
            <el-button 
              v-if="feeds.length < total" 
              :loading="loading" 
              @click="loadMoreArticles"
              class="load-more-btn"
            >
              {{ loading ? '加载中...' : '加载更多' }}
            </el-button>
            <span v-else class="no-more">没有更多文章了</span>
          </div>
        </el-main>

        <!-- 侧边栏 -->
        <el-aside width="320px" class="sidebar">
          <!-- 用户信息卡片 -->
          <el-card class="user-card" shadow="hover">
            <div class="user-profile">
              <el-avatar
                  :size="60"
                  :src="currentUser.avatar"
              />
              <div class="user-info">
                <div class="username">{{ currentUser.username }}</div>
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
                  @click="toggleFollowUserLocal(rec)"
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
            @click="toggleFollowUserLocal(user)"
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
import { ref, computed, onMounted, watch } from 'vue';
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
import { 
  getArticlePage, 
  getCategoryList, 
  toggleLikeArticle, 
  toggleCollectArticle,
  getArticleComments,
  createComment,
  getHotArticles,
  getStatisticsOverview,
  // 关注相关API
  toggleFollowUser as toggleFollowUserApi,
  checkFollowUser,
  getFollowingList,
  getFollowerList,
  getFollowStats,
  getMyFollowingIds,
  // 圈子相关API
  getHotCircles,
  getRecommendCircles,
  getMyCircles,
  joinCircle as joinCircleApi,
  leaveCircle as leaveCircleApi
} from '@/api/knowledge';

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

// 文章数据
const feeds = ref([]);
const loading = ref(false);
const currentPage = ref(1);
const pageSize = ref(10);
const total = ref(0);

// 关注的作者列表
const followingAuthors = ref(new Set());

// 过滤后的文章列表
const filteredFeeds = computed(() => {
  return feeds.value;
});

// 控制回答是否展开
const showFull = ref(feeds.value.map(() => false));
const toggleContent = (index) => {
  showFull.value[index] = !showFull.value[index];
};

// 菜单选择
const handleMenuSelect = async () => {
  // v-model 已同步 active，此处只需重新加载数据
  currentPage.value = 1;
  await loadArticles();
};

// 跳转到推荐模式
const goToRecommend = async () => {
  active.value = 'recommend';
  await handleMenuSelect();
};

// 搜索
const handleSearch = async () => {
  currentPage.value = 1;
  await loadArticles();
};

// 选择标签
const selectTag = async (value) => {
  selectedTag.value = value;
  currentPage.value = 1;
  await loadArticles();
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
const shareArticle = async (item) => {
  const url = `${window.location.origin}/knowledge/view/${item.id}`;
  try {
    await navigator.clipboard.writeText(url);
    ElMessage.success('链接已复制到剪贴板');
  } catch (error) {
    // 降级方案：使用传统方式复制
    const textArea = document.createElement('textarea');
    textArea.value = url;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    ElMessage.success('链接已复制到剪贴板');
  }
};

// 加入圈子
const joinCircle = async (circle) => {
  try {
    const res = await joinCircleApi(circle.id);
    // request 拦截器已解包：res 即为真正的返回数据
    if (res) {
      circle.isJoined = true;
      ElMessage.success(`已加入圈子: ${circle.name}`);
      // 重新加载圈子列表
      await loadCircles();
    }
  } catch (error) {
    console.error('加入圈子失败:', error);
    ElMessage.error('加入圈子失败，请重试');
  }
};

// 关注用户
const followUser = (user) => {
  ElMessage.success(`已关注: ${user.name}`);
};

// 切换关注作者状态
const toggleFollowAuthor = async (index) => {
  const item = feeds.value[index];
  try {
    const res = await toggleFollowUserApi(item.authorId);
    // request 拦截器已解包：res 即为 { isFollowing, followingCount }
    if (res) {
      item.isFollowing = res.isFollowing;
      userStats.value.following = res.followingCount || userStats.value.following;
      
      if (item.isFollowing) {
        followingAuthors.value.add(item.authorId);
        ElMessage.success(`已关注: ${item.author}`);
      } else {
        followingAuthors.value.delete(item.authorId);
        ElMessage.info(`已取消关注: ${item.author}`);
      }
      
      saveUserData();
    }
  } catch (error) {
    console.error('关注操作失败:', error);
    ElMessage.error('操作失败，请重试');
  }
};

// 切换关注状态（推荐用户列表用）
const toggleFollowUserLocal = async (user) => {
  try {
    const res = await toggleFollowUserApi(user.id);
    // request 拦截器已解包：res 即为 { isFollowing, followingCount }
    if (res) {
      user.isFollowing = res.isFollowing;
      userStats.value.following = res.followingCount || userStats.value.following;
      
      if (user.isFollowing) {
        ElMessage.success(`已关注: ${user.name}`);
      } else {
        ElMessage.info(`已取消关注: ${user.name}`);
      }
      saveUserData();
    }
  } catch (error) {
    console.error('关注操作失败:', error);
    ElMessage.error('操作失败，请重试');
  }
};

// 取消关注
const unfollowUser = async (user) => {
  try {
    const res = await toggleFollowUserApi(user.id);
    // request 拦截器已解包：res 本身即为对象 { isFollowing, followingCount }
    if (res && !res.isFollowing) {
      // 从关注列表中移除
      followingAuthors.value.delete(user.id);
      userStats.value.following = res.followingCount || userStats.value.following - 1;
      
      // 更新文章列表中的关注状态
      feeds.value.forEach(item => {
        if (item.authorId === user.id) {
          item.isFollowing = false;
        }
      });
      
      // 更新推荐用户列表中的关注状态
      recommends.value.forEach(item => {
        if (item.id === user.id) {
          item.isFollowing = false;
        }
      });
      
      saveUserData();
      ElMessage.success('已取消关注');
    }
  } catch (error) {
    console.error('取消关注失败:', error);
    ElMessage.error('操作失败，请重试');
  }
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
const toggleLike = async (index) => {
  const item = feeds.value[index];
  try {
    const res = await toggleLikeArticle(item.id);
    // request 拦截器已解包：res 本身即为布尔值（true=点赞，false=取消点赞）
    if (typeof res === 'boolean') {
      item.isLiked = res;
      item.likes += res ? 1 : -1;
      ElMessage.success(res ? '点赞成功' : '已取消点赞');
    }
  } catch (error) {
    console.error('点赞失败:', error);
    ElMessage.error('操作失败，请重试');
  }
};

// 收藏功能
const toggleCollect = async (index) => {
  const item = feeds.value[index];
  try {
    const res = await toggleCollectArticle(item.id);
    // request 拦截器已解包：res 本身即为布尔值
    if (typeof res === 'boolean') {
      item.isCollected = res;
      ElMessage.success(res ? '收藏成功' : '已取消收藏');
    }
  } catch (error) {
    console.error('收藏失败:', error);
    ElMessage.error('操作失败，请重试');
  }
};

// 喜欢功能
const toggleFavorite = (index) => {
  const item = feeds.value[index];
  item.isFavorited = !item.isFavorited;
  ElMessage.success(item.isFavorited ? '已喜欢' : '取消喜欢');
};

// 模拟圈子和推荐用户数据
const circles = ref([]);
const recommends = ref([]);

// 加载圈子列表
const loadCircles = async () => {
  try {
    const res = await getHotCircles(6);
    // request 拦截器已解包：res 本身即为数组
    if (Array.isArray(res)) {
      circles.value = res.map(circle => ({
        id: circle.id,
        name: circle.name,
        desc: circle.description,
        icon: circle.icon,
        memberCount: circle.memberCount,
        isJoined: circle.isJoined
      }));
    }
  } catch (error) {
    console.error('加载圈子失败:', error);
  }
};

// 加载关注统计
const loadFollowStats = async () => {
  if (!currentUser.value.id) return;
  try {
    const res = await getFollowStats(currentUser.value.id);
    // request 拦截器已解包：res 即为 { followingCount, followerCount }
    if (res) {
      userStats.value.following = res.followingCount || 0;
      userStats.value.followers = res.followerCount || 0;
    }
  } catch (error) {
    console.error('加载关注统计失败:', error);
  }
};

// 加载关注的用户ID列表
const loadFollowingIds = async () => {
  try {
    const res = await getMyFollowingIds();
    // request 拦截器已解包：res 本身即为 number[] 关注用户ID数组
    if (Array.isArray(res)) {
      followingAuthors.value = new Set(res);
    }
  } catch (error) {
    console.error('加载关注列表失败:', error);
  }
};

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
  following: 0,
  followers: 0,
  totalLikes: 0
});

// 当前用户信息
const currentUser = ref({
  id: null,
  username: '访客用户',
  avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
});

// 加载当前用户信息
const loadCurrentUser = () => {
  try {
    const userId = localStorage.getItem('userId');
    const username = localStorage.getItem('username');
    const avatar = localStorage.getItem('avatar');
    
    if (userId) {
      currentUser.value = {
        id: userId,
        username: username || '用户',
        avatar: avatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
      };
    }
    
    // 从本地存储加载关注列表
    const savedFollowing = localStorage.getItem('followingAuthors');
    if (savedFollowing) {
      followingAuthors.value = new Set(JSON.parse(savedFollowing));
    }
    
    // 从本地存储加载用户统计
    const savedStats = localStorage.getItem('userStats');
    if (savedStats) {
      userStats.value = JSON.parse(savedStats);
    }
  } catch (error) {
    console.error('加载用户信息失败:', error);
  }
};

// 保存用户数据到本地存储
const saveUserData = () => {
  try {
    localStorage.setItem('followingAuthors', JSON.stringify(Array.from(followingAuthors.value)));
    localStorage.setItem('userStats', JSON.stringify(userStats.value));
  } catch (error) {
    console.error('保存用户数据失败:', error);
  }
};

// 对话框状态
const followingDialogVisible = ref(false);
const followersDialogVisible = ref(false);
const likesDialogVisible = ref(false);

// 关注列表
const followingList = computed(() => {
  return feeds.value
    .filter(item => followingAuthors.value.has(item.authorId))
    .map(item => ({
      id: item.authorId,
      name: item.author,
      desc: `${item.views} 阅读 · ${item.likes} 点赞`,
      avatar: item.authorAvatar
    }));
});

// 粉丝列表（暂时为空，需要后端支持）
const followersList = ref([]);

// 获赞记录（暂时为空，需要后端支持）
const likeRecords = ref([]);

// 打开评论对话框
const openCommentDialog = async (index) => {
  currentFeedIndex.value = index;
  const article = feeds.value[index];
  dialogVisible.value = true;
  
  // 加载评论列表
  try {
    const res = await getArticleComments(article.id);
    // request 拦截器已解包：res 本身即为数组
    if (Array.isArray(res)) {
      currentComments.value = res.map(comment => ({
        author: comment.userName || '匿名用户',
        content: comment.content,
        time: formatTime(comment.createdTime),
        avatar: comment.userAvatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
      }));
    }
  } catch (error) {
    console.error('加载评论失败:', error);
    currentComments.value = [];
  }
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
const submitComment = async () => {
  if (!newComment.value.trim()) return;
  
  const article = feeds.value[currentFeedIndex.value];
  try {
    const res = await createComment({
      articleId: article.id,
      content: newComment.value.trim()
    });
    
    if (res) {
      // 添加新评论到列表
      const comment = {
        author: '我',
        content: newComment.value.trim(),
        time: '刚刚',
        avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
      };
      currentComments.value.unshift(comment);
      article.comments += 1;
      newComment.value = '';
      ElMessage.success('评论发表成功');
    }
  } catch (error) {
    console.error('发表评论失败:', error);
    ElMessage.error('评论发表失败，请重试');
  }
};

// 加载文章数据
const loadArticles = async () => {
  loading.value = true;
  try {
    const params = {
      current: currentPage.value,
      size: pageSize.value,
      status: 1 // 只加载已发布的文章
    };
    
    // 添加分类筛选
    if (selectedTag.value && selectedTag.value !== 'all') {
      params.categoryId = selectedTag.value;
    }
    
    // 添加搜索关键词
    if (search.value) {
      params.keyword = search.value;
    }
    
    // 根据菜单选择排序方式
    if (active.value === 'recommend') {
      params.isFeatured = 1;
    } else if (active.value === 'follow') {
      // 关注模式：只显示关注用户的文章
      // 如果没有关注任何用户，显示空列表
      if (followingAuthors.value.size === 0) {
        feeds.value = [];
        total.value = 0;
        loading.value = false;
        return;
      }
      // 这里可以添加按关注作者筛选的参数
      // params.authorIds = Array.from(followingAuthors.value).join(',');
    }
    
    const res = await getArticlePage(params);
    // request 拦截器已解包：res 本身即为分页对象 { records, total, ... }
    if (res && Array.isArray(res.records)) {
      feeds.value = res.records.map(item => {
        // 检查是否已关注该作者
        const isFollowing = followingAuthors.value.has(item.authorId);
        // 检查是否是作者本人（当前用户）
        const currentUserId = localStorage.getItem('userId');
        const isAuthor = currentUserId && item.authorId?.toString() === currentUserId;
        
        return {
          id: item.id,
          authorId: item.authorId,
          title: item.title,
          category: item.categoryId?.toString() || 'other',
          author: item.authorName || '匿名',
          authorAvatar: item.authorAvatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
          postTime: formatTime(item.createdTime || item.publishTime),
          summary: item.summary || '',
          content: item.content || '',
          views: item.viewCount || 0,
          likes: item.likeCount || 0,
          comments: item.commentCount || 0,
          isHot: item.isTop === 1 || item.viewCount > 1000,
          isLiked: item.isLiked || false,
          isCollected: item.isCollected || false,
          isFollowing: isFollowing,
          isAuthor: isAuthor,
          tags: item.tagNames || item.tagList || [],
          commentList: []
        };
      });
      total.value = res.total || 0;
    }
  } catch (error) {
    console.error('加载文章失败:', error);
    ElMessage.error('加载文章失败');
  } finally {
    loading.value = false;
  }
};

// 加载分类数据
const loadCategories = async () => {
  try {
    const res = await getCategoryList();
    // request 拦截器已解包：res 本身即为数组
    if (Array.isArray(res)) {
      const categories = res.map(item => ({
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

// 加载更多文章
const loadMoreArticles = async () => {
  if (loading.value) return;
  if (feeds.value.length >= total.value) return;
  
  currentPage.value++;
  loading.value = true;
  try {
    const params = {
      current: currentPage.value,
      size: pageSize.value,
      status: 1
    };
    
    if (selectedTag.value && selectedTag.value !== 'all') {
      params.categoryId = selectedTag.value;
    }
    
    if (search.value) {
      params.keyword = search.value;
    }
    
    if (active.value === 'recommend') {
      params.isFeatured = 1;
    } else if (active.value === 'follow') {
      // 关注模式：只显示关注用户的文章
      if (followingAuthors.value.size === 0) {
        return;
      }
      // params.authorIds = Array.from(followingAuthors.value).join(',');
    }
    
    const res = await getArticlePage(params);
    // request 拦截器已解包：res 本身即为分页对象 { records, total, ... }
    if (res && Array.isArray(res.records)) {
      const newArticles = res.records.map(item => {
        const isFollowing = followingAuthors.value.has(item.authorId);
        const currentUserId = localStorage.getItem('userId');
        const isAuthor = currentUserId && item.authorId?.toString() === currentUserId;
        
        return {
          id: item.id,
          authorId: item.authorId,
          title: item.title,
          category: item.categoryId?.toString() || 'other',
          author: item.authorName || '匿名',
          authorAvatar: item.authorAvatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
          postTime: formatTime(item.createdTime || item.publishTime),
          summary: item.summary || '',
          content: item.content || '',
          views: item.viewCount || 0,
          likes: item.likeCount || 0,
          comments: item.commentCount || 0,
          isHot: item.isTop === 1 || item.viewCount > 1000,
          isLiked: item.isLiked || false,
          isCollected: item.isCollected || false,
          isFollowing: isFollowing,
          isAuthor: isAuthor,
          tags: item.tagNames || item.tagList || [],
          commentList: []
        };
      });
      feeds.value.push(...newArticles);
    }
  } catch (error) {
    console.error('加载更多文章失败:', error);
  } finally {
    loading.value = false;
  }
};

// 加载热门标签（从热门文章提取）
const loadHotTags = async () => {
  try {
    const res = await getHotArticles(10);
    // request 拦截器已解包：res 本身即为数组
    if (Array.isArray(res)) {
      // 从热门文章提取标签
      const tagSet = new Set();
      res.forEach(article => {
        if (article.tagNames) {
          article.tagNames.forEach(tag => tagSet.add(tag));
        }
      });
      if (tagSet.size > 0) {
        hotTags.value = Array.from(tagSet).slice(0, 10);
      }
      
      // 从热门文章提取推荐作者
      const authorMap = new Map();
      res.forEach(article => {
        if (article.authorId && !authorMap.has(article.authorId)) {
          authorMap.set(article.authorId, {
            id: article.authorId,
            name: article.authorName || '匿名',
            avatar: article.authorAvatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
            desc: `文章 ${article.viewCount || 0} 阅读`,
            isFollowing: followingAuthors.value.has(article.authorId)
          });
        }
      });
      if (authorMap.size > 0) {
        recommends.value = Array.from(authorMap.values()).slice(0, 3);
      }
    }
  } catch (error) {
    console.error('加载热门标签失败:', error);
  }
};

// 页面初始化
onMounted(async () => {
  loadCurrentUser();
  await loadCategories();
  await loadFollowingIds();
  await loadFollowStats();
  await loadArticles();
  await loadHotTags();
  await loadCircles();
});

// 监听滚动到底部加载更多
const handleScroll = (e) => {
  const { scrollTop, scrollHeight, clientHeight } = e.target;
  // 距离底部100px时触发加载
  if (scrollHeight - scrollTop - clientHeight < 100 && !loading.value && feeds.value.length < total.value) {
    loadMoreArticles();
  }
};

// 绑定滚动事件
onMounted(() => {
  const mainEl = document.querySelector('.content-main');
  if (mainEl) {
    mainEl.addEventListener('scroll', handleScroll);
  }
});
</script>

<style scoped>
/* ============================================
   简洁优雅主题 - 柔和配色
   ============================================ */
.knowledge-screen {
  width: 100%;
  height: 100vh;
  background: #f8f9fa;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.h-screen {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

/* ============================================
   头部导航栏 - 简洁白色
   ============================================ */
.header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32px;
  background: #ffffff;
  border-bottom: 1px solid #e8eaed;
  height: 64px;
  z-index: 100;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-icon {
  color: #4a5568;
}

.header-title {
  font-size: 20px;
  font-weight: 600;
  color: #2d3748;
  margin: 0;
}

.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
}

/* ============================================
   顶部导航 - Uiverse radio 风格
   ============================================ */
.radio-input {
  position: relative;
  display: inline-flex;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.08);
  background: linear-gradient(to bottom, #ffffff, #e5e7eb);
}

.radio-input input {
  opacity: 0;
  position: absolute;
  width: 0;
  height: 0;
}

.radio-input label {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 26px;
  cursor: pointer;
  background: linear-gradient(to bottom, #ffffff, #e5e7eb);
  transition: 0.3s;
  font-weight: 600;
  font-size: 14px;
  color: #1a1a1a;
  user-select: none;
  min-width: 88px;
  text-align: center;
}

/* 首项 - 蓝 */
.radio-input label:first-child:has(input:checked) {
  box-shadow:
    0 0 5px rgb(26, 123, 208) inset,
    0 5px 15px rgba(0, 47, 255, 0.4),
    0 0 15px rgba(1, 14, 89, 0.4) inset;
  background: linear-gradient(150deg, #ffffff, #a3c4f3);
  color: #1a7bd0;
}

.radio-input label:first-child:hover {
  box-shadow:
    0 0 8px rgba(26, 123, 208, 0.8) inset,
    0 6px 18px rgba(0, 47, 255, 0.5),
    0 0 20px rgba(1, 14, 89, 0.5) inset;
}

/* 末项 - 紫 */
.radio-input label:last-child:has(input:checked) {
  box-shadow:
    0 0 5px #9b59b6 inset,
    0 5px 15px rgba(155, 89, 182, 0.4),
    0 0 15px rgba(105, 39, 105, 0.4) inset;
  background: linear-gradient(150deg, #f4ecf7, #d291bc);
  color: #8e44ad;
}

.radio-input label:last-child:hover {
  box-shadow:
    0 0 8px rgba(155, 89, 182, 0.8) inset,
    0 6px 18px rgba(142, 68, 173, 0.5),
    0 0 20px rgba(105, 39, 105, 0.5) inset;
}

/* 中间项 - 绿（默认规则） */
.radio-input label:has(input:checked) {
  box-shadow:
    0 0 5px #2ecc71 inset,
    0 5px 15px rgba(46, 204, 113, 0.4),
    0 0 15px rgba(22, 128, 76, 0.4) inset;
  background: linear-gradient(150deg, #eafaf1, #7bdc8d);
  color: #1a934c;
}

.radio-input label:hover {
  box-shadow:
    0 0 8px rgba(46, 204, 113, 0.8) inset,
    0 6px 18px rgba(39, 174, 96, 0.5),
    0 0 20px rgba(22, 128, 76, 0.5) inset;
}

/* 圆角 */
.radio-input label:first-child {
  border-radius: 20px 0 0 20px;
}

.radio-input label:nth-child(3) {
  border-radius: 0 20px 20px 0;
}

/* 中间项分隔线 */
.radio-input label:not(:first-child):not(:last-child) {
  border-left: 1px solid rgba(0, 0, 0, 0.05);
  border-right: 1px solid rgba(0, 0, 0, 0.05);
}

.header-right :deep(.el-button--primary) {
  background: #2d3748;
  border: none;
  padding: 9px 20px;
  font-weight: 500;
  border-radius: 6px;
  transition: all 0.25s ease;
}

.header-right :deep(.el-button--primary:hover) {
  background: #4a5568;
  transform: translateY(-1px);
}

/* ============================================
   主容器
   ============================================ */
.main-container {
  flex: 1;
  max-width: 1280px;
  margin: 0 auto;
  width: 100%;
  overflow: hidden;
}

/* ============================================
   主内容区
   ============================================ */
.content-main {
  padding: 24px;
  overflow-y: auto;
  background: transparent;
}

/* ============================================
   搜索区域
   ============================================ */
.search-wrapper {
  margin-bottom: 20px;
  display: flex;
  justify-content: center;
}

.search-input {
  max-width: 560px;
  width: 100%;
}

.search-input :deep(.el-input__wrapper) {
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  padding: 2px 4px 2px 16px;
  border: 1px solid #e2e8f0;
  transition: all 0.25s ease;
}

.search-input :deep(.el-input__wrapper:hover) {
  border-color: #cbd5e0;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.search-input :deep(.el-input__wrapper.is-focus) {
  border-color: #a0aec0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.search-input :deep(.el-input__inner) {
  font-size: 14px;
  color: #2d3748;
}

.search-input :deep(.el-input-group__append) {
  background: #2d3748;
  border: none;
  border-radius: 0 6px 6px 0;
  padding: 0 20px;
}

.search-input :deep(.el-input-group__append .el-button) {
  color: #fff;
}

/* ============================================
   筛选标签
   ============================================ */
.filter-tags {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.filter-tag {
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: 6px;
  padding: 5px 14px;
  font-size: 13px;
  font-weight: 500;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #4a5568;
}

.filter-tag:hover {
  border-color: #cbd5e0;
  color: #2d3748;
  background: #f7fafc;
}

.filter-tag.el-tag--primary {
  background: #2d3748;
  border-color: #2d3748;
  color: #fff;
}

/* ============================================
   文章卡片 - Uiverse 风格（hover 时圆形覆盖）
   ============================================ */
.feed-card {
  display: block;
  position: relative;
  margin: 12px 0;
  padding: 0;
  background: linear-gradient(to bottom, #c3e6ec, #a7d1d9);
  border-radius: 10px;
  border: none;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  overflow: hidden;
  z-index: 0;
  font-family: Arial, Helvetica, sans-serif;
  transition: box-shadow 0.35s ease-out, transform 0.35s ease-out;
}

.feed-card :deep(.el-card__body) {
  padding: 2em 1.6em;
  position: relative;
  z-index: 1;
}

/* hover 时从右上角扩散的深蓝圆形 */
.feed-card::before {
  content: '';
  position: absolute;
  z-index: 0;
  top: -16px;
  right: -16px;
  background: linear-gradient(135deg, #364a60, #384c6c);
  width: 32px;
  height: 32px;
  border-radius: 32px;
  transform: scale(1);
  transform-origin: 50% 50%;
  transition: transform 0.35s ease-out;
  pointer-events: none;
}

.feed-card:hover::before {
  transform: scale(28);
}

.feed-card:hover {
  box-shadow: 0 8px 24px rgba(54, 74, 96, 0.28);
  transform: translateY(-2px);
}

/* hover 时文字反白（Uiverse 关键点） */
.feed-card:hover .article-title,
.feed-card:hover .author-name,
.feed-card:hover .username {
  color: #ffffff;
  transition: color 0.5s ease-out;
}

.feed-card:hover .summary-text,
.feed-card:hover .post-time,
.feed-card:hover .user-desc {
  color: rgba(255, 255, 255, 0.8);
  transition: color 0.5s ease-out;
}

.feed-card:hover .article-tag {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  color: rgba(255, 255, 255, 0.9);
  transition: all 0.5s ease-out;
}

.feed-card:hover .action-btn {
  color: rgba(255, 255, 255, 0.85);
  background: transparent;
  transition: all 0.5s ease-out;
}

.feed-card:hover .action-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
}

.feed-card:hover .action-btn.is-active {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.2);
}

.feed-card:hover .like-btn.is-active {
  color: #ffd6d6;
  background: rgba(255, 255, 255, 0.2);
}

.feed-card:hover .action-bar {
  border-top-color: rgba(255, 255, 255, 0.25);
  transition: border-color 0.5s ease-out;
}

.feed-card:hover .follow-btn.el-button--primary {
  background: #ffffff;
  border-color: #ffffff;
  color: #384c6c;
}

.feed-card:hover .follow-btn.is-plain {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.4);
  color: #ffffff;
}

.feed-card:hover :deep(.el-tag--danger) {
  background: rgba(255, 255, 255, 0.25);
  color: #ffffff;
}

.feed-card:hover .expand-btn {
  color: rgba(255, 255, 255, 0.85);
  transition: color 0.5s ease-out;
}

.feed-card:hover .expand-btn:hover {
  color: #ffffff;
}

.feed-card:hover .summary-text {
  color: rgba(255, 255, 255, 0.8);
  transition: color 0.5s ease-out;
}

.feed-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.feed-header :deep(.el-avatar) {
  border: 2px solid #f7fafc;
}

.author-info {
  flex: 1;
}

.author-name {
  font-size: 14px;
  font-weight: 600;
  color: #2d3748;
  margin-bottom: 2px;
}

.post-time {
  font-size: 12px;
  color: #a0aec0;
}

.follow-btn {
  margin-left: auto;
  border-radius: 16px;
  font-size: 12px;
  padding: 4px 12px;
  height: auto;
  font-weight: 500;
}

.follow-btn.el-button--primary {
  background: #2d3748;
  border-color: #2d3748;
}

.follow-btn.el-button--primary:hover {
  background: #4a5568;
  border-color: #4a5568;
}

.follow-btn.is-plain {
  background: #f7fafc;
  border-color: #e2e8f0;
  color: #4a5568;
}

.follow-btn.is-plain:hover {
  background: #edf2f7;
  border-color: #cbd5e0;
}

.feed-header :deep(.el-tag--danger) {
  background: #fed7d7;
  border: none;
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 500;
  color: #c53030;
}

.feed-content {
  padding-left: 52px;
}

.article-title {
  font-size: 17px;
  font-weight: 600;
  color: #2d3748;
  margin: 0 0 10px 0;
  cursor: pointer;
  line-height: 1.5;
  transition: color 0.2s ease;
}

.article-title:hover {
  color: #4a5568;
}

.article-summary {
  margin-bottom: 14px;
}

.summary-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: normal;
  line-height: 1.7;
  word-break: break-word;
  color: #4a5568;
  font-size: 14px;
}

.summary-text.expanded {
  -webkit-line-clamp: unset;
  overflow: visible;
}

.expand-btn {
  font-size: 13px;
  font-weight: 500;
  margin-top: 6px;
  color: #718096;
}

.expand-btn:hover {
  color: #4a5568;
}

/* 文章标签 */
.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.article-tag {
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: 4px;
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 500;
  background: #f7fafc;
  border: 1px solid #e2e8f0;
  color: #4a5568;
}

.article-tag:hover {
  background: #edf2f7;
  border-color: #cbd5e0;
}

/* 操作栏 */
.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 14px;
  border-top: 1px solid #f0f0f0;
}

.action-left {
  display: flex;
  gap: 4px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #718096;
  padding: 6px 12px;
  transition: all 0.2s ease;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
}

.action-btn:hover {
  color: #4a5568;
  background: #f7fafc;
}

.action-btn.is-active {
  color: #2d3748;
  background: #edf2f7;
}

.like-btn.is-active {
  color: #e53e3e;
  background: #fed7d7;
}

.action-right :deep(.el-tag) {
  background: #f7fafc;
  border: none;
  color: #a0aec0;
  font-size: 12px;
  border-radius: 4px;
  padding: 3px 10px;
}

/* ============================================
   侧边栏
   ============================================ */
.sidebar {
  padding: 24px 16px;
  background: transparent;
  overflow-y: auto;
}

.sidebar-card,
.user-card {
  margin-bottom: 16px;
  border-radius: 12px;
  background: #ffffff;
  border: 1px solid #e8eaed;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  transition: all 0.25s ease;
}

.sidebar-card:hover,
.user-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.sidebar-card :deep(.el-card__header),
.user-card :deep(.el-card__header) {
  padding: 14px 18px;
  border-bottom: 1px solid #f0f0f0;
}

.sidebar-card :deep(.el-card__body),
.user-card :deep(.el-card__body) {
  padding: 18px;
}

/* 用户卡片 */
.user-profile {
  display: flex;
  align-items: center;
  gap: 14px;
}

.user-profile :deep(.el-avatar) {
  border: 2px solid #f7fafc;
}

.user-info {
  flex: 1;
}

.username {
  font-size: 16px;
  font-weight: 600;
  color: #2d3748;
  margin-bottom: 2px;
}

.user-desc {
  font-size: 13px;
  color: #a0aec0;
}

.user-stats {
  display: flex;
  justify-content: space-around;
  padding: 6px 0;
}

.stat-item {
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  padding: 8px 14px;
  border-radius: 8px;
}

.stat-item:hover {
  background: #f7fafc;
}

.stat-value {
  font-size: 18px;
  font-weight: 700;
  color: #2d3748;
  margin-bottom: 2px;
}

.stat-label {
  font-size: 12px;
  color: #a0aec0;
  font-weight: 500;
}

.user-actions {
  padding-top: 6px;
}

.user-actions :deep(.el-button--primary) {
  background: #2d3748;
  border: none;
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.25s ease;
}

.user-actions :deep(.el-button--primary:hover) {
  background: #4a5568;
}

/* 卡片头部 */
.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #2d3748;
}

.card-header :deep(.el-icon) {
  color: #4a5568;
  font-size: 16px;
}

/* 热门标签 */
.hot-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hot-tag {
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: 6px;
  padding: 5px 12px;
  font-size: 13px;
  font-weight: 500;
  background: #f7fafc;
  border: 1px solid #e2e8f0;
  color: #4a5568;
}

.hot-tag:hover {
  background: #edf2f7;
  border-color: #cbd5e0;
  color: #2d3748;
}

/* 推荐列表 */
.recommend-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.recommend-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.recommend-item:hover {
  background: #f7fafc;
}

.recommend-item :deep(.el-avatar) {
  border: 2px solid #f7fafc;
}

.recommend-info {
  flex: 1;
  min-width: 0;
}

.recommend-name {
  font-size: 14px;
  font-weight: 600;
  color: #2d3748;
  margin-bottom: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.recommend-desc {
  font-size: 12px;
  color: #a0aec0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.recommend-item :deep(.el-button) {
  border-radius: 4px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.recommend-item :deep(.el-button--primary) {
  background: #2d3748;
  border: none;
}

.recommend-item :deep(.el-button--primary:hover) {
  background: #4a5568;
}

/* ============================================
   评论对话框
   ============================================ */
.comment-dialog :deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.15);
}

.comment-dialog :deep(.el-dialog__header) {
  background: #ffffff;
  padding: 18px 22px;
  margin-right: 0;
  border-bottom: 1px solid #f0f0f0;
}

.comment-dialog :deep(.el-dialog__title) {
  color: #2d3748;
  font-weight: 600;
  font-size: 16px;
}

.comment-dialog :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: #a0aec0;
}

.comment-dialog :deep(.el-dialog__headerbtn:hover .el-dialog__close) {
  color: #4a5568;
}

.comment-dialog :deep(.el-dialog__body) {
  padding: 22px;
  background: #fafafa;
}

/* 评论列表 */
.comments-list {
  max-height: 300px;
  overflow-y: auto;
}

.comment-item {
  background: #ffffff;
  border-radius: 10px;
  padding: 14px;
  margin-bottom: 10px;
  border: 1px solid #f0f0f0;
}

.comment-row {
  display: table;
  table-layout: fixed;
  width: 100%;
}

.avatar-cell {
  display: table-cell;
  vertical-align: top;
  padding-right: 12px;
  width: 40px;
}

.content-cell {
  display: table-cell;
  vertical-align: top;
}

.avatar-cell :deep(.el-avatar) {
  margin: 0 !important;
  padding: 0 !important;
  vertical-align: top;
  border: 2px solid #f7fafc;
}

.post-comment {
  background: #ffffff;
  border-radius: 10px;
  padding: 18px;
  border: 1px solid #f0f0f0;
}

.post-comment :deep(.el-textarea__inner) {
  border-radius: 8px;
  border-color: #e2e8f0;
  transition: all 0.2s ease;
}

.post-comment :deep(.el-textarea__inner:focus) {
  border-color: #a0aec0;
  box-shadow: 0 0 0 3px rgba(160, 174, 192, 0.1);
}

.post-comment :deep(.el-button--primary) {
  background: #2d3748;
  border: none;
  border-radius: 6px;
  padding: 9px 20px;
  font-weight: 500;
}

.post-comment :deep(.el-button--primary:hover) {
  background: #4a5568;
}

/* ============================================
   关注/粉丝列表样式
   ============================================ */
.follow-list {
  max-height: 480px;
  overflow-y: auto;
  padding: 6px;
}

.follow-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border-radius: 10px;
  margin-bottom: 6px;
  transition: all 0.2s ease;
  background: #ffffff;
  border: 1px solid #f0f0f0;
}

.follow-item:last-child {
  margin-bottom: 0;
}

.follow-item:hover {
  background: #f7fafc;
  border-color: #e2e8f0;
}

.follow-item :deep(.el-avatar) {
  border: 2px solid #f7fafc;
}

.follow-info {
  flex: 1;
  min-width: 0;
}

.follow-name {
  font-size: 15px;
  font-weight: 600;
  color: #2d3748;
  margin-bottom: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.follow-desc {
  font-size: 13px;
  color: #a0aec0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.follow-item :deep(.el-button) {
  border-radius: 6px;
  font-weight: 500;
}

.follow-item :deep(.el-button--primary) {
  background: #2d3748;
  border: none;
}

.follow-item :deep(.el-button--primary:hover) {
  background: #4a5568;
}

/* ============================================
   获赞记录对话框
   ============================================ */
:deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.15);
}

:deep(.el-dialog__header) {
  background: #ffffff;
  padding: 18px 22px;
  margin-right: 0;
  border-bottom: 1px solid #f0f0f0;
}

:deep(.el-dialog__title) {
  color: #2d3748;
  font-weight: 600;
  font-size: 16px;
}

:deep(.el-dialog__headerbtn .el-dialog__close) {
  color: #a0aec0;
}

:deep(.el-dialog__headerbtn:hover .el-dialog__close) {
  color: #4a5568;
}

:deep(.el-dialog__body) {
  padding: 22px;
}

:deep(.el-table) {
  border-radius: 8px;
  overflow: hidden;
}

:deep(.el-table th) {
  background: #f7fafc;
  font-weight: 600;
  color: #2d3748;
}

.article-link {
  color: #2d3748;
  cursor: pointer;
  transition: color 0.2s ease;
  font-weight: 500;
}

.article-link:hover {
  color: #4a5568;
  text-decoration: underline;
}

/* ============================================
   加载更多
   ============================================ */
.loading-wrapper {
  padding: 20px 0;
}

.mt-4 {
  margin-top: 16px;
}

.empty-follow-state {
  padding: 60px 20px;
  text-align: center;
}

.empty-follow-state :deep(.el-button--primary) {
  margin-top: 16px;
  background: #2d3748;
  border-color: #2d3748;
  border-radius: 6px;
}

.load-more-wrapper {
  display: flex;
  justify-content: center;
  padding: 24px 0;
}

.load-more-btn {
  padding: 10px 32px;
  border-radius: 6px;
  font-weight: 500;
  color: #4a5568;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  transition: all 0.25s ease;
}

.load-more-btn:hover {
  border-color: #cbd5e0;
  background: #f7fafc;
  color: #2d3748;
}

.no-more {
  color: #a0aec0;
  font-size: 14px;
}

/* ============================================
   滚动条
   ============================================ */
.content-main::-webkit-scrollbar,
.sidebar::-webkit-scrollbar,
.comments-list::-webkit-scrollbar,
.follow-list::-webkit-scrollbar {
  width: 6px;
}

.content-main::-webkit-scrollbar-track,
.sidebar::-webkit-scrollbar-track,
.comments-list::-webkit-scrollbar-track,
.follow-list::-webkit-scrollbar-track {
  background: transparent;
}

.content-main::-webkit-scrollbar-thumb,
.sidebar::-webkit-scrollbar-thumb,
.comments-list::-webkit-scrollbar-thumb,
.follow-list::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 3px;
}

.content-main::-webkit-scrollbar-thumb:hover,
.sidebar::-webkit-scrollbar-thumb:hover,
.comments-list::-webkit-scrollbar-thumb:hover,
.follow-list::-webkit-scrollbar-thumb:hover {
  background: #cbd5e0;
}
</style>



