<template>
  <div class="article-view-container">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-wrapper">
      <el-skeleton :rows="10" animated />
    </div>
    
    <!-- 文章内容 -->
    <div v-else-if="article" class="article-content">
      <!-- 返回按钮 -->
      <div class="back-section">
        <el-button :icon="ArrowLeft" @click="handleBack">返回知识社区</el-button>
      </div>

      <!-- 文章头部信息 -->
      <el-card class="article-header" shadow="never">
        <div class="article-meta">
          <div class="meta-top">
            <el-avatar :size="48" :src="article.authorAvatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'" />
            <div class="author-info">
              <div class="author-name">{{ article.authorName }}</div>
              <div class="publish-info">
                发布于 {{ formatTime(article.createdTime) }}
                <span v-if="article.updatedTime && article.updatedTime !== article.createdTime">
                  · 更新于 {{ formatTime(article.updatedTime) }}
                </span>
              </div>
            </div>
            <div class="article-stats">
              <span class="stat-item">
                <el-icon><View /></el-icon> {{ article.viewCount }}
              </span>
              <span class="stat-item">
                <el-icon><Star /></el-icon> {{ article.likeCount }}
              </span>
              <span class="stat-item">
                <el-icon><ChatLineRound /></el-icon> {{ article.commentCount }}
              </span>
            </div>
          </div>
          
          <h1 class="article-title">{{ article.title }}</h1>
          
          <div class="article-tags" v-if="article.tagList && article.tagList.length > 0">
            <el-tag
              v-for="tag in article.tagList"
              :key="tag"
              size="small"
              type="info"
              effect="plain"
              class="tag-item"
            >
              {{ tag }}
            </el-tag>
          </div>
          
          <div class="article-actions">
            <el-button
              :class="['action-btn', 'like-btn', { 'is-active': isLiked }]"
              @click="handleLike"
              :loading="likeLoading"
            >
              <el-icon><Star /></el-icon>
              <span>{{ isLiked ? '已点赞' : '点赞' }}</span>
              <span class="count">{{ article.likeCount }}</span>
            </el-button>
            
            <el-button
              :class="['action-btn', { 'is-active': isCollected }]"
              @click="handleCollect"
              :loading="collectLoading"
            >
              <el-icon><Collection /></el-icon>
              <span>{{ isCollected ? '已收藏' : '收藏' }}</span>
            </el-button>
            
            <el-button class="action-btn" @click="handleShare">
              <el-icon><Share /></el-icon>
              <span>分享</span>
            </el-button>
          </div>
        </div>
      </el-card>

      <!-- 文章正文 -->
      <el-card class="article-body" shadow="never">
        <div class="article-summary" v-if="article.summary">
          <h3>摘要</h3>
          <p>{{ article.summary }}</p>
        </div>
        
        <el-divider v-if="article.summary" />
        
        <div class="markdown-content" v-html="renderedContent"></div>
      </el-card>

      <!-- 评论区 -->
      <el-card class="comments-section" shadow="never">
        <template #header>
          <div class="comments-header">
            <span>评论 ({{ comments.length }})</span>
            <el-button type="primary" size="small" @click="showCommentInput = true" v-if="!showCommentInput">
              <el-icon><Edit /></el-icon> 写评论
            </el-button>
          </div>
        </template>
        
        <!-- 发表评论 -->
        <div class="comment-input" v-if="showCommentInput">
          <el-input
            v-model="newComment"
            type="textarea"
            :rows="4"
            placeholder="请输入您的评论..."
            maxlength="500"
            show-word-limit
          />
          <div class="comment-actions">
            <el-button @click="showCommentInput = false">取消</el-button>
            <el-button 
              type="primary" 
              @click="submitComment" 
              :loading="commentLoading"
              :disabled="!newComment.trim()"
            >
              发表评论
            </el-button>
          </div>
        </div>
        
        <!-- 评论列表 -->
        <div class="comments-list" v-if="comments.length > 0">
          <div v-for="comment in comments" :key="comment.id" class="comment-item">
            <el-avatar :size="40" :src="comment.userAvatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'" />
            <div class="comment-content">
              <div class="comment-meta">
                <span class="comment-author">{{ comment.userName }}</span>
                <span class="comment-time">{{ formatTime(comment.createdTime) }}</span>
              </div>
              <div class="comment-text">{{ comment.content }}</div>
              <div class="comment-actions">
                <el-button link @click="replyTo(comment)">
                  <el-icon><ChatLineRound /></el-icon> 回复
                </el-button>
              </div>
            </div>
          </div>
        </div>
        
        <el-empty v-else description="暂无评论，快来抢沙发！" />
      </el-card>
    </div>
    
    <!-- 404 状态 -->
    <div v-else class="not-found">
      <el-result
        icon="error"
        title="文章未找到"
        sub-title="抱歉，您访问的文章不存在或已被删除"
      >
        <template #extra>
          <el-button type="primary" @click="handleBack">返回知识社区</el-button>
        </template>
      </el-result>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { marked } from 'marked'
import { 
  ArrowLeft, View, Star, ChatLineRound, Collection, Share, Edit
} from '@element-plus/icons-vue'
import { getArticleDetail, getCommentList, addComment, toggleLikeArticle, toggleCollectArticle } from '@/api/knowledge'

const route = useRoute()
const router = useRouter()

// 状态
const loading = ref(true)
const article = ref(null)
const comments = ref([])
const showCommentInput = ref(false)
const newComment = ref('')
const commentLoading = ref(false)
const likeLoading = ref(false)
const collectLoading = ref(false)

// 计算属性
const isLiked = computed(() => article.value?.isLiked || false)
const isCollected = computed(() => article.value?.isCollected || false)

const renderedContent = computed(() => {
  if (!article.value?.content) return ''
  return marked(article.value.content)
})

// 格式化时间
const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const now = new Date()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return date.toLocaleDateString('zh-CN')
}

// 加载文章详情
const loadArticle = async () => {
  try {
    loading.value = true
    const res = await getArticleDetail(route.params.id)
    if (res?.data) {
      article.value = res.data
      document.title = `${res.data.title} - 知识社区`
    }
  } catch (error) {
    console.error('加载文章失败:', error)
    ElMessage.error('文章加载失败')
  } finally {
    loading.value = false
  }
}

// 加载评论
const loadComments = async () => {
  try {
    const res = await getCommentList({
      articleId: route.params.id,
      current: 1,
      size: 100,
      status: 1 // 只加载已审核通过的评论
    })
    if (res?.data?.records) {
      comments.value = res.data.records
    }
  } catch (error) {
    console.error('加载评论失败:', error)
  }
}

// 点赞
const handleLike = async () => {
  if (likeLoading.value) return
  likeLoading.value = true
  try {
    await toggleLikeArticle(route.params.id)
    article.value.isLiked = !article.value.isLiked
    article.value.likeCount += article.value.isLiked ? 1 : -1
    ElMessage.success(article.value.isLiked ? '点赞成功' : '已取消点赞')
  } catch (error) {
    console.error('点赞操作失败:', error)
    ElMessage.error('操作失败')
  } finally {
    likeLoading.value = false
  }
}

// 收藏
const handleCollect = async () => {
  if (collectLoading.value) return
  collectLoading.value = true
  try {
    await toggleCollectArticle(route.params.id)
    article.value.isCollected = !article.value.isCollected
    ElMessage.success(article.value.isCollected ? '收藏成功' : '已取消收藏')
  } catch (error) {
    console.error('收藏操作失败:', error)
    ElMessage.error('操作失败')
  } finally {
    collectLoading.value = false
  }
}

// 分享
const handleShare = () => {
  navigator.clipboard.writeText(window.location.href).then(() => {
    ElMessage.success('链接已复制到剪贴板')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

// 提交评论
const submitComment = async () => {
  if (!newComment.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }
  
  commentLoading.value = true
  try {
    await addComment({
      articleId: route.params.id,
      content: newComment.value.trim()
    })
    ElMessage.success('评论发表成功，等待审核')
    newComment.value = ''
    showCommentInput.value = false
    // 重新加载评论
    await loadComments()
  } catch (error) {
    console.error('发表评论失败:', error)
    ElMessage.error('发表评论失败')
  } finally {
    commentLoading.value = false
  }
}

// 回复评论
const replyTo = (comment) => {
  newComment.value = `@${comment.userName} `
  showCommentInput.value = true
  setTimeout(() => {
    document.querySelector('.comment-input textarea')?.focus()
  }, 100)
}

// 返回
const handleBack = () => {
  router.push('/knowledgeBase')
}

// 页面初始化
onMounted(async () => {
  await loadArticle()
  if (article.value) {
    await loadComments()
  }
})
</script>

<style scoped>
.article-view-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  background: #f5f7fa;
}

.loading-wrapper {
  padding: 40px;
  background: #fff;
  border-radius: 8px;
}

.back-section {
  margin-bottom: 20px;
}

.article-header {
  margin-bottom: 20px;
  background: #fff;
  border-radius: 8px;
}

.article-meta {
  padding: 24px;
}

.meta-top {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 20px;
}

.author-info {
  flex: 1;
}

.author-name {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.publish-info {
  font-size: 13px;
  color: #909399;
}

.article-stats {
  display: flex;
  gap: 20px;
  font-size: 13px;
  color: #909399;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.article-title {
  font-size: 32px;
  font-weight: 700;
  color: #303133;
  margin: 0 0 20px 0;
  line-height: 1.4;
}

.article-tags {
  margin-bottom: 20px;
}

.tag-item {
  margin-right: 8px;
  margin-bottom: 8px;
}

.article-actions {
  display: flex;
  gap: 12px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
}

.action-btn.is-active {
  color: #409eff;
  border-color: #409eff;
}

.like-btn.is-active {
  color: #f56c6c;
  border-color: #f56c6c;
}

.count {
  font-size: 12px;
  opacity: 0.8;
}

.article-body {
  margin-bottom: 20px;
  background: #fff;
  border-radius: 8px;
}

.article-body :deep(.el-card__body) {
  padding: 32px;
}

.article-summary {
  margin-bottom: 20px;
}

.article-summary h3 {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 12px 0;
}

.article-summary p {
  font-size: 15px;
  color: #606266;
  line-height: 1.7;
  margin: 0;
}

.markdown-content {
  font-size: 16px;
  line-height: 1.8;
  color: #303133;
}

.markdown-content :deep(h1) {
  font-size: 28px;
  font-weight: 700;
  margin: 24px 0 16px;
  color: #303133;
}

.markdown-content :deep(h2) {
  font-size: 24px;
  font-weight: 600;
  margin: 20px 0 14px;
  color: #303133;
}

.markdown-content :deep(h3) {
  font-size: 20px;
  font-weight: 600;
  margin: 18px 0 12px;
  color: #303133;
}

.markdown-content :deep(p) {
  margin: 12px 0;
  line-height: 1.8;
}

.markdown-content :deep(code) {
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 14px;
  color: #e74c3c;
}

.markdown-content :deep(pre) {
  background: #2d3748;
  padding: 16px;
  border-radius: 6px;
  overflow: auto;
  margin: 16px 0;
}

.markdown-content :deep(pre code) {
  background: none;
  color: #e2e8f0;
  padding: 0;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  padding-left: 24px;
  margin: 12px 0;
}

.markdown-content :deep(li) {
  margin: 6px 0;
}

.markdown-content :deep(blockquote) {
  border-left: 4px solid #409eff;
  padding: 0 16px;
  margin: 16px 0;
  color: #606266;
  background: #f0f9ff;
}

.markdown-content :deep(img) {
  max-width: 100%;
  border-radius: 6px;
  margin: 16px 0;
}

.comments-section {
  background: #fff;
  border-radius: 8px;
}

.comments-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.comment-input {
  margin-bottom: 24px;
}

.comment-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 12px;
}

.comments-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.comment-item {
  display: flex;
  gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid #f0f2f5;
}

.comment-item:last-child {
  border-bottom: none;
}

.comment-content {
  flex: 1;
}

.comment-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.comment-author {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.comment-time {
  font-size: 12px;
  color: #909399;
}

.comment-text {
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
  margin-bottom: 8px;
}

.comment-actions :deep(.el-button) {
  font-size: 12px;
  padding: 4px 8px;
}

.not-found {
  background: #fff;
  border-radius: 8px;
  padding: 60px 20px;
  text-align: center;
}

/* 响应式 */
@media (max-width: 768px) {
  .article-view-container {
    padding: 12px;
  }
  
  .meta-top {
    flex-direction: column;
    gap: 12px;
  }
  
  .article-stats {
    justify-content: center;
  }
  
  .article-title {
    font-size: 24px;
  }
  
  .article-meta,
  .article-body :deep(.el-card__body) {
    padding: 16px;
  }
  
  .article-actions {
    flex-wrap: wrap;
    justify-content: center;
  }
}
</style>