<template>
  <div class="knowledge-manage">
    <div class="toolbar">
      <h2>知识管理</h2>
      <el-button type="primary" :icon="Plus" @click="openAddDialog">
        撰写文章
      </el-button>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card total-card">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon :size="40">
                <Document/>
              </el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.total }}</div>
              <div class="stat-label">知识总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card views-card">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon :size="40">
                <View/>
              </el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.totalViews }}</div>
              <div class="stat-label">总阅读量</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card likes-card">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon :size="40">
                <Star/>
              </el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.totalLikes }}</div>
              <div class="stat-label">总点赞数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card avg-card">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon :size="40">
                <TrendCharts/>
              </el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.avgViews }}</div>
              <div class="stat-label">平均阅读量</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 检索栏（独立）与表格分离 -->
    <el-card shadow="never" class="table-card">
      <ghost-table-search
          v-model="searchParams"
          :items="searchItems"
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
          @page-change="handlePageChange"
          @size-change="handleSizeChange"
          @action-click="onActionClick"
      >
        <template #toolbar>
          <el-button type="success" :icon="Setting" @click="goToCategoryManage">
            管理分类
          </el-button>
        </template>
        <template #column-category="{ row }">
          <el-tag :type="getCategoryType(row.category)" size="small">
            {{ getCategoryLabel(row.category) }}
          </el-tag>
        </template>
      </ghost-table>
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog
        v-model="dialogVisible"
        :title="isEdit ? '编辑知识' : '新增知识'"
        width="900px"
        :before-close="handleDialogClose"
    >
      <el-form :model="form" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入知识标题"/>
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select
              v-model="form.category"
              placeholder="选择分类"
              style="width: 100%"
          >
            <el-option
                v-for="cat in availableCategories"
                :key="cat.value"
                :label="cat.name"
                :value="cat.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="作者" prop="author">
          <el-input v-model="form.author" placeholder="请输入作者"/>
        </el-form-item>
        <el-form-item label="内容" prop="content">
          <el-tabs v-model="editMode" style="width: 100%">
            <el-tab-pane label="编辑" name="edit">
              <el-input
                  v-model="form.content"
                  type="textarea"
                  :rows="15"
                  placeholder="请输入 Markdown 格式内容"
                  style="font-family: 'Courier New', monospace"
              />
            </el-tab-pane>
            <el-tab-pane label="预览" name="preview">
              <div class="markdown-preview" v-html="renderedMarkdown"></div>
            </el-tab-pane>
          </el-tabs>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleDialogClose">取消</el-button>
        <el-button
            type="primary"
            @click="submitForm"
            :loading="submitting"
        >
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 查看详情对话框 -->
    <el-dialog
        v-model="viewDialogVisible"
        :title="viewingKnowledge?.title"
        width="800px"
    >
      <div class="knowledge-detail">
        <div class="meta-info">
          <el-tag size="small" :type="getCategoryType(viewingKnowledge?.category)">
            {{ getCategoryLabel(viewingKnowledge?.category) }}
          </el-tag>
          <span class="author">作者：{{ viewingKnowledge?.author }}</span>
          <span class="date">创建时间：{{ viewingKnowledge?.date }}</span>
        </div>
        <el-divider/>
        <div class="markdown-preview" v-html="viewingMarkdown"></div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import {ref, reactive, computed, onMounted} from 'vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import {useRouter} from 'vue-router'
import {marked} from 'marked'
import {
  Document,
  View,
  Star,
  TrendCharts,
  Plus,
  Setting
} from '@element-plus/icons-vue'
import {
  getArticlePage,
  getCategoryList,
  createArticle,
  updateArticle,
  deleteArticle
} from '@/api/knowledge'
import {useTableSearch} from '@/composables/useTableSearch'

const router = useRouter()
const loading = ref(false)
const dialogVisible = ref(false)
const viewDialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const editMode = ref('edit')
const formRef = ref(null)

// 表单相关（必须在 render 前声明，否则模板中 :model="form" / form.value.* 会 ReferenceError）
const form = ref({
  id: null,
  title: '',
  category: '',
  author: '',
  content: ''
})

// 查看详情使用的当前文章（必须先于 viewingMarkdown 声明）
const viewingKnowledge = ref(null)

const rules = {
  title: [{required: true, message: '请输入知识标题', trigger: 'blur'}],
  category: [{required: true, message: '请选择分类', trigger: 'change'}],
  author: [{required: true, message: '请输入作者', trigger: 'blur'}],
  content: [{required: true, message: '请输入内容', trigger: 'blur'}]
}

// ==================== 检索栏（声明式） ====================
const searchParams = reactive({
  keyword: '',
  categoryId: null
})

// 可用分类
const availableCategories = ref([
  {name: '技术', value: 'tech', type: 'primary'},
  {name: '生活', value: 'life', type: 'success'},
  {name: '其他', value: 'other', type: 'info'},
  {name: '前端', value: 'frontend', type: 'primary'},
  {name: '后端', value: 'backend', type: 'warning'}
])

const searchItems = computed(() => [
  {
    key: 'keyword',
    label: '关键词',
    type: 'input',
    placeholder: '搜索标题或作者',
    clearable: true,
    width: 240
  },
  {
    key: 'categoryId',
    label: '分类',
    type: 'select',
    placeholder: '全部',
    clearable: true,
    width: 180,
    options: availableCategories.value.map((c) => ({
      value: c.value,
      label: c.name
    }))
  }
])

// ==================== 分页参数 ====================
const queryParams = reactive({
  current: 1,
  size: 10
})

const tableData = ref([])
const total = ref(0)

// ==================== useTableSearch 检索逻辑 ====================
/**
 * 调用 /api/knowledge/article/page 接口
 * 后端约定：current + size + keyword + categoryId
 * 说明：request.js 拦截器已对后端 { code, message, data } 解包，
 *      getArticlePage 的返回值直接就是 data（即分页结果对象 { records, total, ... }）
 */
async function fetchArticles() {
  loading.value = true
  try {
    const payload = {
      current: queryParams.current,
      size: queryParams.size,
      ...search.getCleanPayload()
    }
    const res = await getArticlePage(payload)
    if (res && Array.isArray(res.records)) {
      tableData.value = res.records.map((item) => ({
        id: item.id,
        title: item.title,
        category: item.categoryId?.toString() || 'other',
        author: item.authorName || '匿名',
        date: item.createdTime,
        views: item.viewCount || 0,
        likes: item.likeCount || 0,
        content: item.content || ''
      }))
      total.value = res.total || 0
    } else {
      tableData.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('加载文章失败:', error)
    tableData.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const search = useTableSearch({
  searchParams,
  items: searchItems.value,
  defaults: {keyword: '', categoryId: null},
  onSearch: async () => {
    queryParams.current = 1
    await fetchArticles()
  },
  onReset: async () => {
    queryParams.current = 1
    await fetchArticles()
  }
})

// ==================== 统计数据 ====================
const statistics = computed(() => {
  const totalCount = total.value
  const list = tableData.value
  const totalViews = list.reduce((sum, item) => sum + (item.views || 0), 0)
  const totalLikes = list.reduce((sum, item) => sum + (item.likes || 0), 0)
  const avgViews = totalCount > 0 ? Math.round(totalViews / list.length || 1) : 0
  return {total: totalCount, totalViews, totalLikes, avgViews}
})

// ==================== 列定义（声明式） ====================
const columns = [
  {prop: 'id', label: 'ID', width: 80, align: 'center'},
  {prop: 'title', label: '标题', minWidth: 200, showOverflowTooltip: true},
  {prop: 'category', label: '分类', width: 100, align: 'center'},
  {prop: 'author', label: '作者', width: 120},
  {prop: 'views', label: '阅读量', width: 100, align: 'center'},
  {prop: 'likes', label: '点赞', width: 80, align: 'center'},
  {
    prop: 'date',
    label: '创建日期',
    width: 180,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  {
    label: '操作',
    width: 220,
    fixed: 'right',
    align: 'center',
    type: 'actions',
    actions: [
      {key: 'view', text: '查看', type: 'primary'},
      {key: 'edit', text: '编辑', type: 'primary'},
      {key: 'delete', text: '删除', type: 'danger'}
    ]
  }
]

// ==================== 事件处理 ====================
async function handlePageChange(page) {
  queryParams.current = page
  await fetchArticles()
}

async function handleSizeChange(size) {
  queryParams.size = size
  queryParams.current = 1
  await fetchArticles()
}

function onSearch() {
  /* useTableSearch 已触发 */
}

function onSearchReset() {
  /* useTableSearch 已触发 */
}

function onActionClick({action, row}) {
  if (action === 'view') viewKnowledge(row)
  else if (action === 'edit') editKnowledge(row)
  else if (action === 'delete') deleteKnowledge(row)
}

// ==================== 工具方法 ====================
function getCategoryType(category) {
  const cat = availableCategories.value.find((c) => c.value === category)
  return cat?.type || 'info'
}

function getCategoryLabel(category) {
  const cat = availableCategories.value.find((c) => c.value === category)
  return cat?.name || '未知'
}

const renderedMarkdown = computed(() => {
  if (!form.value.content) return '<p class="empty-tip">请输入内容</p>'
  return marked(form.value.content)
})

const viewingMarkdown = computed(() => {
  if (!viewingKnowledge.value?.content) return ''
  return marked(viewingKnowledge.value.content)
})

// ==================== 操作 ====================
function goToCategoryManage() {
  router.push('/knowledge/category')
}

function openAddDialog() {
  isEdit.value = false
  form.value = {id: null, title: '', category: '', author: '', content: ''}
  editMode.value = 'edit'
  dialogVisible.value = true
}

function editKnowledge(row) {
  isEdit.value = true
  form.value = {...row}
  editMode.value = 'edit'
  dialogVisible.value = true
}

function viewKnowledge(row) {
  viewingKnowledge.value = row
  viewDialogVisible.value = true
}

async function deleteKnowledge(row) {
  try {
    await ElMessageBox.confirm(`确定删除 "${row.title}"?`, '警告', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })
    await deleteArticle(row.id)
    ElMessage.success('删除成功')
    search.handleSearch()
  } catch (e) {
    if (e !== 'cancel') {
      console.error(e)
      ElMessage.error(e.message || '删除失败')
    }
  }
}

async function submitForm() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      const payload = {...form.value}
      if (isEdit.value) {
        await updateArticle(form.value.id, payload)
        ElMessage.success('编辑成功')
      } else {
        await createArticle(payload)
        ElMessage.success('新增成功')
      }
      dialogVisible.value = false
      search.handleSearch()
    } catch (error) {
      console.error(error)
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

function handleDialogClose() {
  formRef.value?.resetFields()
  dialogVisible.value = false
}

// ==================== 加载分类 ====================
async function loadCategories() {
  try {
    const res = await getCategoryList()
    if (res && res.data) {
      availableCategories.value = res.data.map((item) => ({
        name: item.name,
        value: item.id.toString(),
        type: 'primary'
      }))
    }
  } catch (error) {
    console.error('加载分类失败:', error)
  }
}

// ==================== 初始化 ====================
onMounted(async () => {
  marked.setOptions({breaks: true, gfm: true})
  await loadCategories()
  search.handleSearch()
})
</script>

<style scoped>
.knowledge-manage {
  padding: 20px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

/* 统计卡片样式 */
.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  border-radius: 8px;
  transition: all 0.3s;
  cursor: pointer;
}

.stat-card:hover {
  transform: translateY(-4px);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 20px;
}

.stat-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 70px;
  height: 70px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.total-card .stat-icon {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.views-card .stat-icon {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.likes-card .stat-icon {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.avg-card .stat-icon {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.table-card {
  margin-bottom: 20px;
}

.markdown-preview {
  min-height: 400px;
  padding: 20px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  overflow-y: auto;
  max-height: 600px;
}

.markdown-preview :deep(h1) {
  font-size: 28px;
  font-weight: bold;
  margin: 20px 0 10px;
  padding-bottom: 10px;
  border-bottom: 2px solid #e5e7eb;
}

.markdown-preview :deep(h2) {
  font-size: 24px;
  font-weight: bold;
  margin: 16px 0 8px;
}

.markdown-preview :deep(h3) {
  font-size: 20px;
  font-weight: bold;
  margin: 14px 0 6px;
}

.markdown-preview :deep(p) {
  line-height: 1.8;
  margin: 10px 0;
  color: #333;
}

.markdown-preview :deep(code) {
  background: #f3f4f6;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Courier New', monospace;
  color: #e83e8c;
}

.markdown-preview :deep(pre) {
  background: #282c34;
  color: #abb2bf;
  padding: 15px;
  border-radius: 6px;
  overflow-x: auto;
  margin: 15px 0;
}

.markdown-preview :deep(pre code) {
  background: transparent;
  color: inherit;
  padding: 0;
}

.markdown-preview :deep(ul),
.markdown-preview :deep(ol) {
  margin: 10px 0;
  padding-left: 30px;
}

.markdown-preview :deep(li) {
  line-height: 1.8;
  margin: 5px 0;
}

.markdown-preview :deep(blockquote) {
  border-left: 4px solid #409eff;
  padding-left: 15px;
  margin: 15px 0;
  color: #666;
  background: #f5f7fa;
  padding: 10px 15px;
  border-radius: 0 4px 4px 0;
}

.markdown-preview :deep(a) {
  color: #409eff;
  text-decoration: none;
}

.markdown-preview :deep(a:hover) {
  text-decoration: underline;
}

.markdown-preview .empty-tip {
  color: #999;
  text-align: center;
  padding: 50px 0;
}

.knowledge-detail .meta-info {
  display: flex;
  gap: 20px;
  align-items: center;
  color: #666;
  font-size: 14px;
}

.knowledge-detail .author,
.knowledge-detail .date {
  color: #999;
}
</style>
