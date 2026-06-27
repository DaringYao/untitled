<template>
  <div class="comments-management">
    <!-- 顶部区域 -->
    <div class="header-section">
      <div class="title-area">
        <h2>
          <el-icon class="title-icon" :size="28"><ChatLineRound /></el-icon>
          评论审核管理
        </h2>
        <p class="subtitle">审核和管理用户评论，维护社区氛围</p>
      </div>
      <el-button-group>
        <el-button type="primary" :icon="Refresh" @click="refreshData">刷新</el-button>
        <el-button :icon="Download" @click="exportComments">导出数据</el-button>
      </el-button-group>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stat-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card pending">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon><Clock /></el-icon>
            </div>
            <div class="stat-main">
              <div class="stat-value">{{ stats.pending }}</div>
              <div class="stat-label">待审核</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card approved">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon><Select /></el-icon>
            </div>
            <div class="stat-main">
              <div class="stat-value">{{ stats.approved }}</div>
              <div class="stat-label">已通过</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card rejected">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon><Close /></el-icon>
            </div>
            <div class="stat-main">
              <div class="stat-value">{{ stats.rejected }}</div>
              <div class="stat-label">已拒绝</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card total">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon><ChatDotRound /></el-icon>
            </div>
            <div class="stat-main">
              <div class="stat-value">{{ stats.total }}</div>
              <div class="stat-label">评论总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 评论列表 -->
    <el-card shadow="never" class="comments-card">
      <template #header>
        <div class="card-header">
          <span>评论列表</span>
          <div class="header-actions">
            <el-button
              type="success"
              size="small"
              :disabled="selectedComments.length === 0"
              @click="batchApprove"
            >
              批量通过 ({{ selectedComments.length }})
            </el-button>
            <el-button
              type="danger"
              size="small"
              :disabled="selectedComments.length === 0"
              @click="batchReject"
            >
              批量拒绝 ({{ selectedComments.length }})
            </el-button>
          </div>
        </div>
      </template>

      <!-- 检索栏（独立）与表格分离 -->
      <ghost-table-search
        v-model="searchParams"
        :items="searchItems"
        :collapsible="true"
        :visible-count="3"
        @search="onSearch"
        @reset="onSearchReset"
      />

      <ghost-table
        :data="tableData"
        :columns="columns"
        :loading="loading"
        :total="total"
        :page-num="queryParams.current"
        :page-size="queryParams.size"
        :selection="true"
        :expand="true"
        :row-key="'id'"
        @page-change="handlePageChange"
        @size-change="handleSizeChange"
        @selection-change="(rows) => (selectedComments = rows)"
        @action-click="onActionClick"
      >
        <template #expand="{ row }">
          <div class="comment-expand">
            <div class="expand-section">
              <span class="expand-label">完整内容：</span>
              <p class="expand-content">{{ row.content }}</p>
            </div>
            <div class="expand-section" v-if="row.article">
              <span class="expand-label">所属文章：</span>
              <el-link type="primary" @click="viewArticle(row.articleId)">
                {{ row.article }}
              </el-link>
            </div>
            <div class="expand-section" v-if="row.replyTo">
              <span class="expand-label">回复对象：</span>
              <span>{{ row.replyTo }}</span>
            </div>
          </div>
        </template>

        <template #column-userName="{ row }">
          <div class="user-info">
            <el-avatar :size="32" :src="row.avatar" />
            <div class="user-detail">
              <div class="user-name">{{ row.userName }}</div>
              <div class="user-meta">{{ row.userEmail }}</div>
            </div>
          </div>
        </template>

        <template #column-content="{ row }">
          <div class="comment-content">
            <p class="content-text">{{ truncateText(row.content, 100) }}</p>
            <div class="comment-meta">
              <el-tag size="small" type="info">{{ row.article }}</el-tag>
              <span class="meta-time">{{ row.createdAt }}</span>
            </div>
          </div>
        </template>

        <template #column-rating="{ row }">
          <el-rate v-model="row.rating" disabled show-score text-color="#ff9900" />
        </template>
      </ghost-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ChatLineRound,
  ChatDotRound,
  Clock,
  Select,
  Close,
  Delete,
  Refresh,
  RefreshLeft,
  Download
} from '@element-plus/icons-vue'
import { useTableSearch } from '@/composables/useTableSearch'

const router = useRouter()

// ==================== 状态 ====================
const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const selectedComments = ref([])

// ==================== 统计数据 ====================
const stats = ref({
  pending: 15,
  approved: 342,
  rejected: 28,
  total: 385
})

// ==================== 检索栏（声明式） ====================
const searchParams = reactive({
  status: '',
  keyword: '',
  dateRange: null
})

const searchItems = [
  {
    key: 'status',
    label: '审核状态',
    type: 'select',
    placeholder: '全部',
    clearable: true,
    width: 150,
    options: [
      { value: 'pending', label: '待审核' },
      { value: 'approved', label: '已通过' },
      { value: 'rejected', label: '已拒绝' }
    ]
  },
  {
    key: 'dateRange',
    label: '时间范围',
    type: 'daterange',
    startKey: 'dateFrom',
    endKey: 'dateTo',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期',
    valueFormat: 'YYYY-MM-DD',
    width: 360
  },
  {
    key: 'keyword',
    label: '搜索',
    type: 'input',
    placeholder: '搜索评论内容或用户',
    clearable: true,
    width: 240
  }
]

// ==================== 分页参数 ====================
const queryParams = reactive({
  current: 1,
  size: 10
})

// ==================== Mock 评论数据 ====================
const allComments = ref([
  {
    id: 1,
    userName: '张三',
    userEmail: 'zhangsan@example.com',
    avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
    content: '这篇文章写得非常好，对我帮助很大！特别是关于Vue3 Composition API的部分，讲解得很清晰。希望作者能多写一些这类技术文章。',
    article: 'Vue 3 Composition API 最佳实践',
    articleId: 1,
    status: 'pending',
    rating: 5,
    createdAt: '2024-01-15 10:23:45',
    replyTo: null
  },
  {
    id: 2,
    userName: '李四',
    userEmail: 'lisi@example.com',
    avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    content: '请问文章中提到的性能优化方案，在实际项目中应该如何应用？',
    article: 'React 性能优化实战指南',
    articleId: 2,
    status: 'pending',
    rating: 4,
    createdAt: '2024-01-15 09:15:32',
    replyTo: null
  },
  {
    id: 3,
    userName: '王五',
    userEmail: 'wangwu@example.com',
    avatar: 'https://cube.elemecdn.com/9/c2/f651cf792da9b4e3c7dbc34de485dpng.png',
    content: '感谢分享！这个方案解决了我困扰已久的问题。',
    article: 'Docker 容器化部署最佳实践',
    articleId: 3,
    status: 'approved',
    rating: 5,
    createdAt: '2024-01-14 16:42:18',
    replyTo: null
  },
  {
    id: 4,
    userName: '赵六',
    userEmail: 'zhaoliu@example.com',
    avatar: 'https://cube.elemecdn.com/e/5d/c0e8e7e8c5c8c8c8c8c8c8c8c8c8cpng.png',
    content: '这篇文章有误导性，建议修改。',
    article: 'JavaScript 异步编程完全指南',
    articleId: 4,
    status: 'rejected',
    rating: 2,
    createdAt: '2024-01-14 14:20:05',
    replyTo: null
  },
  {
    id: 5,
    userName: '孙七',
    userEmail: 'sunqi@example.com',
    avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
    content: '代码示例很实用，已经在项目中使用了。',
    article: 'Spring Boot 企业级应用开发',
    articleId: 5,
    status: 'approved',
    rating: 5,
    createdAt: '2024-01-14 11:30:22',
    replyTo: null
  },
  {
    id: 6,
    userName: '周八',
    userEmail: 'zhouba@example.com',
    avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    content: '能否详细说明一下第三部分的实现原理？',
    article: 'Redis 高性能缓存策略详解',
    articleId: 6,
    status: 'pending',
    rating: 4,
    createdAt: '2024-01-15 08:45:11',
    replyTo: null
  },
  {
    id: 7,
    userName: '吴九',
    userEmail: 'wujiu@example.com',
    avatar: 'https://cube.elemecdn.com/9/c2/f651cf792da9b4e3c7dbc34de485dpng.png',
    content: '非常棒的教程，适合新手学习！',
    article: 'Git 版本控制高级技巧',
    articleId: 7,
    status: 'approved',
    rating: 5,
    createdAt: '2024-01-13 19:12:37',
    replyTo: null
  },
  {
    id: 8,
    userName: '郑十',
    userEmail: 'zhengshi@example.com',
    avatar: 'https://cube.elemecdn.com/e/5d/c0e8e7e8c5c8c8c8c8c8c8c8c8c8cpng.png',
    content: '有些地方讲得不够清楚，建议补充更多细节。',
    article: 'CSS Grid 布局完全指南',
    articleId: 8,
    status: 'pending',
    rating: 3,
    createdAt: '2024-01-15 07:28:50',
    replyTo: null
  }
])

// ==================== 工具方法 ====================
function getStatusType(status) {
  const typeMap = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger'
  }
  return typeMap[status] || 'info'
}

function getStatusText(status) {
  const textMap = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已拒绝'
  }
  return textMap[status] || status
}

function truncateText(text, maxLength) {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

// ==================== 过滤 + 分页 ====================
function filterAndPaginate() {
  let list = [...allComments.value]

  // 状态筛选
  if (searchParams.status) {
    list = list.filter((c) => c.status === searchParams.status)
  }

  // 关键词搜索
  if (searchParams.keyword) {
    const kw = searchParams.keyword.toLowerCase()
    list = list.filter(
      (c) =>
        (c.content || '').toLowerCase().includes(kw) ||
        (c.userName || '').toLowerCase().includes(kw) ||
        (c.article || '').toLowerCase().includes(kw)
    )
  }

  // 时间范围
  if (
    searchParams.dateFrom &&
    searchParams.dateTo
  ) {
    const from = new Date(searchParams.dateFrom).getTime()
    const to = new Date(searchParams.dateTo).getTime() + 24 * 60 * 60 * 1000 - 1
    list = list.filter((c) => {
      const t = new Date(c.createdAt).getTime()
      return t >= from && t <= to
    })
  }

  total.value = list.length
  const start = (queryParams.current - 1) * queryParams.size
  tableData.value = list.slice(start, start + queryParams.size)
}

// ==================== useTableSearch ====================
const search = useTableSearch({
  searchParams,
  items: searchItems,
  defaults: { status: '', keyword: '', dateRange: null },
  onSearch: () => {
    queryParams.current = 1
    filterAndPaginate()
  },
  onReset: () => {
    queryParams.current = 1
    filterAndPaginate()
  }
})

function onSearch() {
  search.handleSearch()
}

function onSearchReset() {
  search.handleReset()
}

// ==================== 分页事件 ====================
function handlePageChange(page) {
  queryParams.current = page
  filterAndPaginate()
}

function handleSizeChange(size) {
  queryParams.size = size
  queryParams.current = 1
  filterAndPaginate()
}

// ==================== 列定义（声明式） ====================
const columns = [
  {
    prop: 'userName',
    label: '用户',
    width: 180
  },
  {
    prop: 'content',
    label: '评论内容',
    minWidth: 320
  },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    align: 'center',
    type: 'tag',
    tagMap: {
      pending: { type: 'warning', text: '待审核' },
      approved: { type: 'success', text: '已通过' },
      rejected: { type: 'danger', text: '已拒绝' }
    }
  },
  {
    prop: 'rating',
    label: '评分',
    width: 160
  },
  {
    label: '操作',
    width: 240,
    fixed: 'right',
    align: 'center',
    type: 'actions',
    actions: [
      {
        key: 'approve',
        text: '通过',
        type: 'success',
        size: 'small',
        show: (row) => row.status === 'pending',
        onClick: (row) => approveComment(row)
      },
      {
        key: 'reject',
        text: '拒绝',
        type: 'danger',
        size: 'small',
        show: (row) => row.status === 'pending',
        onClick: (row) => rejectComment(row)
      },
      {
        key: 'resetStatus',
        text: '重置',
        type: 'warning',
        size: 'small',
        show: (row) => row.status !== 'pending',
        onClick: (row) => resetCommentStatus(row)
      },
      {
        key: 'delete',
        text: '删除',
        type: 'danger',
        size: 'small',
        onClick: (row) => deleteComment(row)
      }
    ]
  }
]

// ==================== 操作列事件 ====================
function onActionClick({ action, row }) {
  switch (action) {
    case 'approve':
      approveComment(row)
      break
    case 'reject':
      rejectComment(row)
      break
    case 'resetStatus':
      resetCommentStatus(row)
      break
    case 'delete':
      deleteComment(row)
      break
  }
}

// ==================== 业务操作 ====================
async function approveComment(comment) {
  try {
    await ElMessageBox.confirm('确认通过这条评论吗？', '确认操作', {
      type: 'success'
    })

    comment.status = 'approved'
    stats.value.pending--
    stats.value.approved++
    ElMessage.success('评论已通过')
  } catch {
    // 用户取消
  }
}

async function rejectComment(comment) {
  try {
    const { value: reason } = await ElMessageBox.prompt('请输入拒绝原因', '拒绝评论', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPattern: /.+/,
      inputErrorMessage: '请输入拒绝原因'
    })

    comment.status = 'rejected'
    comment.rejectReason = reason
    stats.value.pending--
    stats.value.rejected++
    ElMessage.success('评论已拒绝')
  } catch {
    // 用户取消
  }
}

async function resetCommentStatus(comment) {
  try {
    await ElMessageBox.confirm('确认将评论状态重置为待审核吗？', '确认操作', {
      type: 'warning'
    })

    const oldStatus = comment.status
    comment.status = 'pending'

    if (oldStatus === 'approved') {
      stats.value.approved--
    } else if (oldStatus === 'rejected') {
      stats.value.rejected--
    }
    stats.value.pending++

    ElMessage.success('评论状态已重置')
  } catch {
    // 用户取消
  }
}

async function deleteComment(comment) {
  try {
    await ElMessageBox.confirm('确认删除这条评论吗？此操作不可撤销。', '警告', {
      type: 'error',
      confirmButtonText: '确定删除',
      cancelButtonText: '取消'
    })

    const index = allComments.value.findIndex((c) => c.id === comment.id)
    if (index !== -1) {
      allComments.value.splice(index, 1)

      if (comment.status === 'pending') stats.value.pending--
      else if (comment.status === 'approved') stats.value.approved--
      else if (comment.status === 'rejected') stats.value.rejected--
      stats.value.total--

      ElMessage.success('评论已删除')
      filterAndPaginate()
    }
  } catch {
    // 用户取消
  }
}

async function batchApprove() {
  try {
    await ElMessageBox.confirm(
      `确认通过选中的 ${selectedComments.value.length} 条评论吗？`,
      '批量操作',
      { type: 'success' }
    )

    let count = 0
    selectedComments.value.forEach((comment) => {
      if (comment.status === 'pending') {
        comment.status = 'approved'
        stats.value.pending--
        stats.value.approved++
        count++
      }
    })

    ElMessage.success(`已通过 ${count} 条评论`)
    selectedComments.value = []
  } catch {
    // 用户取消
  }
}

async function batchReject() {
  try {
    const { value: reason } = await ElMessageBox.prompt('请输入拒绝原因', '批量拒绝', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPattern: /.+/,
      inputErrorMessage: '请输入拒绝原因'
    })

    let count = 0
    selectedComments.value.forEach((comment) => {
      if (comment.status === 'pending') {
        comment.status = 'rejected'
        comment.rejectReason = reason
        stats.value.pending--
        stats.value.rejected++
        count++
      }
    })

    ElMessage.success(`已拒绝 ${count} 条评论`)
    selectedComments.value = []
  } catch {
    // 用户取消
  }
}

function viewArticle(articleId) {
  router.push(`/knowledge/detail/${articleId}`)
}

function refreshData() {
  ElMessage.success('数据已刷新')
}

function exportComments() {
  ElMessage.info('导出功能开发中...')
}

onMounted(() => {
  filterAndPaginate()
})
</script>

<style scoped>
.comments-management {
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

/* 统计卡片 */
.stat-cards {
  margin-bottom: 20px;
}

.stat-card {
  border: none;
  border-radius: 8px;
  transition: all 0.3s;
  cursor: pointer;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.12);
}

.stat-card.pending {
  border-left: 4px solid #e6a23c;
}

.stat-card.approved {
  border-left: 4px solid #67c23a;
}

.stat-card.rejected {
  border-left: 4px solid #f56c6c;
}

.stat-card.total {
  border-left: 4px solid #409eff;
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  font-size: 32px;
  color: #c0c4cc;
}

.stat-main {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  line-height: 1;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

/* 评论卡片 */
.comments-card {
  border: none;
  border-radius: 8px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 8px;
}

/* 用户信息 */
.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-detail {
  flex: 1;
  min-width: 0;
}

.user-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-meta {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 评论内容 */
.comment-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.content-text {
  margin: 0;
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
  word-break: break-word;
}

.comment-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}

.meta-time {
  font-size: 12px;
  color: #909399;
}

/* 展开内容 */
.comment-expand {
  padding: 16px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.expand-section {
  margin-bottom: 12px;
  line-height: 1.8;
}

.expand-section:last-child {
  margin-bottom: 0;
}

.expand-label {
  font-weight: 600;
  color: #606266;
  margin-right: 8px;
}

.expand-content {
  margin: 8px 0 0 0;
  color: #303133;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
}

/* 响应式 */
@media (max-width: 768px) {
  .comments-management {
    padding: 12px;
  }

  .header-section {
    flex-direction: column;
    gap: 16px;
  }

  .stat-cards :deep(.el-col) {
    span: 12 !important;
    margin-bottom: 12px;
  }
}
</style>
