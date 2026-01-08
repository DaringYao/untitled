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

          <!-- 问题卡片列表 -->
          <el-card
              v-for="(item, index) in filteredFeeds"
              :key="index"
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
              <!-- 问题标题 -->
              <h3 class="question-title" @click="viewDetail(item)">{{ item.question }}</h3>
              <!-- 回答摘要 -->
              <div class="answer-summary">
                <span :class="['answer-text', { expanded: showFull[index] }]">
                  {{ item.answer }}
                </span>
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
                  <!-- 阅读更多/收起按钮 -->
                  <el-button
                      v-if="item.answer.length > 100"
                      type="primary"
                      text
                      size="small"
                      @click="toggleContent(index)"
                  >
                    {{ showFull[index] ? '收起' : '阅读全文' }}
                    <el-icon><component :is="showFull[index] ? ArrowUp : ArrowDown" /></el-icon>
                  </el-button>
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
              <div class="stat-item">
                <div class="stat-value">0</div>
                <div class="stat-label">关注</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">0</div>
                <div class="stat-label">粉丝</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">0</div>
                <div class="stat-label">获赞</div>
              </div>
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
                <div class="recommend-info">
                  <div class="recommend-name">{{ rec.name }}</div>
                  <div class="recommend-desc">{{ rec.desc }}</div>
                </div>
                <el-button type="primary" size="small" plain @click="followUser(rec)">关注</el-button>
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
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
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
  User
} from '@element-plus/icons-vue';

// 活跃菜单项
const active = ref('recommend');
// 搜索关键词
const search = ref('');
// 选中的标签
const selectedTag = ref('all');

// 筛选标签
const filterTags = ref([
  { label: '全部', value: 'all' },
  { label: '技术', value: 'tech' },
  { label: '生活', value: 'life' },
  { label: '职场', value: 'work' },
  { label: '学习', value: 'study' },
]);

// 热门标签
const hotTags = ref([
  'Vue3', 'React', 'JavaScript', 'Python', '算法',
  '面试', '职场', '成长', '效率', '工具'
]);

// 模拟的问题数据
const feeds = ref([
  {
    question: '以前在内蒙古买个小物件都得凑运费，现在在拼多多西部包邮后大家生活成本降了多少？',
    author: '吴相',
    authorAvatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    postTime: '2小时前',
    isHot: false,
    answer: '前两天正好和我朋友聊到这个话题，还蛮有感触的。朋友老家在青海某县城，前些年网购确体算过能省多少，但确实方便好和我朋友聊到这个话题，还蛮有感触的。朋友老家在青海某县城，前些年网购确体算过能省多少，但确实方便好和我朋友聊到这个话题，还蛮有感触的。朋友老家在青海某县城，前些年网购确体算过能省多少，但确实方便了很多，以前网购频率1月大概只有3。',
    likes: 12,
    comments: 3,
    isLiked: false,
    isFavorited: false,
    isCollected: false,
    commentList: [
      { author: '用户A', content: '确实方便了很多，以前买东西真的很麻烦。', time: '2023-10-26 10:00', avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png' },
      { author: '用户B', content: '运费险也省了不少钱。', time: '2023-10-26 11:15', avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png' },
      { author: '用户C', content: '同感，生活品质提升了不少。', time: '2023-10-26 14:30', avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png' }
    ]
  },
  {
    question: '有什么巨爽无比的爽文？',
    author: '温茶再折花',
    authorAvatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
    postTime: '5小时前',
    isHot: true,
    answer: '有一次我去山里旅行，结果手机没信号，导航坏掉了，差点迷路。天黑的时候，突然看到远处有一盏灯，跑过去才发现是一间小木屋，屋里坐着一位大爷，给了我一碗面条，还递了一只手电筒。后来我才知道，那大爷年轻时竟然是数学竞赛冠军，靠着解题走遍全国……更夸张的是，他还随手掏出一本厚厚的手稿，说是几十年研究的成果。听完我整个人都震惊了：原来"爽文"不是虚构的，有些现实比小说还离谱！哈哈哈～',
    likes: 472,
    comments: 20,
    isLiked: false,
    isFavorited: false,
    isCollected: false,
    commentList: [
      { author: '小说迷', content: '这个故事太赞了！', time: '2023-10-25 09:00', avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png' },
      { author: '生活家', content: '哈哈，现实总是比小说精彩。', time: '2023-10-25 12:45', avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png' }
    ]
  },
  {
    question: '为什么黑龙江人不愿意在黑龙江？',
    author: 'go up',
    authorAvatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    postTime: '1天前',
    isHot: true,
    answer: '有个朋友吐槽过，说冬天冷到什么程度呢？就是出门倒一盆热水，半空中直接结成冰渣子。后来她毕业以后去了南方，夏天热得受不了，但她说再也不想回到零下三十度的早晨了。其实很多人走出去也不是讨厌家乡，而是觉得机会更集中在大城市。她还说，有时候梦见大雪封门，醒来发现自己还在广州，笑得一身汗。于是她总结：\'留在家乡是怀念，出去闯荡是选择。\'挺有意思的一句话。',
    likes: 104,
    comments: 181,
    isLiked: false,
    isFavorited: false,
    isCollected: false,
    commentList: [
      { author: '东北人', content: '说得太对了，冬天确实不好过。', time: '2023-10-24 15:20', avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png' },
      { author: '追梦人', content: '机会确实很重要。', time: '2023-10-24 18:10', avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png' }
    ]
  }
]);

// 过滤后的文章列表
const filteredFeeds = computed(() => {
  let result = feeds.value;
  
  // 根据搜索关键词过滤
  if (search.value) {
    const keyword = search.value.toLowerCase();
    result = result.filter(item => 
      item.question.toLowerCase().includes(keyword) ||
      item.answer.toLowerCase().includes(keyword) ||
      item.author.toLowerCase().includes(keyword)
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
  ElMessage.success('跳转到文章编辑页面');
};

// 查看详情
const viewDetail = (item) => {
  ElMessage.info(`查看: ${item.question}`);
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
  { id: 1, name: '米花', desc: '知乎答主 · 热门话题' },
  { id: 2, name: '灯灯', desc: '职场博主 · 干货分享' },
  { id: 3, name: '小白学AI', desc: 'AI 学习者 · 技术博文' },
]);

// 评论对话框状态
const dialogVisible = ref(false);
// 当前显示的评论列表
const currentComments = ref([]);
// 新评论输入内容
const newComment = ref('');
// 当前查看评论的问题索引
const currentFeedIndex = ref(-1);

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
  gap: 8px;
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
</style>



