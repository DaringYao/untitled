<template>
  <div class="category-manage">
    <!-- 顶部标题区 -->
    <div class="header-section">
      <div class="title-area">
        <h2>分类管理</h2>
        <p class="subtitle">配置知识库的分组维度，自定义标签颜色与显示优先级</p>
      </div>
      <el-button
        v-permission="['knowledge:category:create']"
        type="primary"
        icon="Plus"
        size="large"
        @click="openAddDialog"
      >
        新增分类
      </el-button>
    </div>

    <!-- 顶部统计卡片 -->
    <el-row :gutter="20" class="stat-row">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card-mini blue">
          <div class="stat-content">
            <el-icon class="stat-icon"><Grid /></el-icon>
            <div class="stat-info">
              <div class="label">分类总数</div>
              <div class="value">{{ categories.length }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card-mini green">
          <div class="stat-content">
            <el-icon class="stat-icon"><Document /></el-icon>
            <div class="stat-info">
              <div class="label">文章总数</div>
              <div class="value">{{ totalCount }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card-mini orange">
          <div class="stat-content">
            <el-icon class="stat-icon"><Star /></el-icon>
            <div class="stat-info">
              <div class="label">活跃分类</div>
              <div class="value">{{ activeCount }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card-mini purple">
          <div class="stat-content">
            <el-icon class="stat-icon"><PieChart /></el-icon>
            <div class="stat-info">
              <div class="label">平均负载</div>
              <div class="value">{{ averageLoad }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 主体布局 -->
    <el-row :gutter="20">
      <!-- 左侧列表 -->
      <el-col :span="17">
        <el-card shadow="never" class="main-card">
          <template #header>
            <div class="card-header">
              <span class="header-title">所有分类</span>
              <div class="header-ops">
                <el-input
                  v-model="searchParams.keyword"
                  placeholder="快速过滤..."
                  size="small"
                  clearable
                  style="width: 200px"
                  prefix-icon="Search"
                />
              </div>
            </div>
          </template>
          <!-- 检索栏（独立）与表格分离 -->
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
            :page-num="queryParams.pageNum"
            :page-size="queryParams.pageSize"
            :row-key="'id'"
            :pagination="false"
            @action-click="onActionClick"
          >
            <template #column-name="{ row }">
              <el-tag :type="row.type" effect="dark" size="small">
                {{ row.name }}
              </el-tag>
            </template>
            <template #column-count="{ row }">
              <span class="count-value">{{ row.count }}</span>
            </template>
          </ghost-table>
        </el-card>
      </el-col>

      <!-- 右侧辅助 -->
      <el-col :span="7">
        <el-card shadow="never" class="side-card">
          <template #header>占比分布</template>
          <div class="dist-list">
            <div v-for="cat in sortedCategories" :key="cat.id" class="dist-item">
              <div class="dist-info">
                <span>{{ cat.name }}</span>
                <span>{{ getPercentage(cat.count) }}%</span>
              </div>
              <el-progress
                :percentage="getPercentage(cat.count)"
                :color="getProgressColor(cat.type)"
                :show-text="false"
              />
            </div>
          </div>
        </el-card>

        <el-card shadow="never" class="side-card mt-4">
          <template #header>颜色视觉规范</template>
          <div class="color-guide">
            <div v-for="type in tagTypes" :key="type.value" class="guide-item">
              <el-tag :type="type.value" effect="dark" size="small">
                {{ type.label.split(' ')[0] }}
              </el-tag>
              <span class="guide-desc">{{ getSuggestUse(type.value) }}</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑分类' : '新增分类'"
      width="500px"
      :before-close="handleDialogClose"
    >
      <el-form :model="form" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分类名称" maxlength="20" show-word-limit />
        </el-form-item>
        <el-form-item label="分类值" prop="value">
          <el-input
            v-model="form.value"
            placeholder="请输入分类值（英文）"
            maxlength="20"
            :disabled="isEdit"
          >
            <template #prepend>category-</template>
          </el-input>
          <div class="form-tip">分类值用于程序识别，只能使用英文字母</div>
        </el-form-item>
        <el-form-item label="标签颜色" prop="type">
          <el-select v-model="form.type" placeholder="选择标签颜色" style="width: 100%;">
            <el-option
              v-for="type in tagTypes"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            >
              <span style="float: left">{{ type.label }}</span>
              <el-tag :type="type.value" style="float: right; margin-right: 10px;">示例</el-tag>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
          <div class="form-tip">数值越小越靠前</div>
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="请输入分类描述"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleDialogClose">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Document, Grid, Star, PieChart } from '@element-plus/icons-vue'
import { useTable } from '@/composables/useTable'
import { useTableSearch } from '@/composables/useTableSearch'
import {
  getCategoryList,
  createCategory,
  updateCategory,
  deleteCategory as deleteCategoryApi
} from '@/api/knowledge'

// ==================== useTable（基础状态） ====================
const {
  loading,
  tableData,
  total,
  queryParams,
  loadData,
  handleQuery,
  handleDelete
} = useTable({
  fetchApi: async () => {
    // 分类数据不分页，本地全量加载 + 内存过滤
    const res = await getCategoryList()
    return res
  },
  defaultQueryParams: { pageNum: 1, pageSize: 1000 },
  autoLoad: false
})

// ==================== 检索栏 ====================
const searchParams = reactive({ keyword: '' })
const searchItems = [
  {
    key: 'keyword',
    label: '关键字',
    type: 'input',
    placeholder: '搜索分类名称或标识',
    clearable: true,
    width: 260
  }
]

// ==================== 业务数据 ====================
const categories = ref([])

// ==================== 统计计算 ====================
const totalCount = computed(() => categories.value.reduce((sum, cat) => sum + cat.count, 0))
const activeCount = computed(() => categories.value.filter((c) => c.count > 0).length)
const averageLoad = computed(() => (totalCount.value / (categories.value.length || 1)).toFixed(1))

const sortedCategories = computed(() => [...categories.value].sort((a, b) => a.sort - b.sort))

function getPercentage(count) {
  if (totalCount.value === 0) return 0
  return Math.round((count / totalCount.value) * 100)
}

function getProgressColor(type) {
  const colors = {
    primary: '#409eff',
    success: '#67c23a',
    info: '#909399',
    warning: '#e6a23c',
    danger: '#f56c6c'
  }
  return colors[type] || '#409eff'
}

function getSuggestUse(type) {
  const map = {
    primary: '核心技术、主要分类',
    success: '生活方式、已完成',
    info: '辅助说明、默认通用',
    warning: '后端架构、待定事项',
    danger: '紧急预警、高优修复'
  }
  return map[type] || ''
}

const tagTypes = [
  { label: '主要 (蓝色)', value: 'primary' },
  { label: '成功 (绿色)', value: 'success' },
  { label: '信息 (灰色)', value: 'info' },
  { label: '警告 (橙色)', value: 'warning' },
  { label: '危险 (红色)', value: 'danger' }
]

// ==================== 列定义（声明式） ====================
const columns = [
  { prop: 'sort', label: '排序', width: 80, align: 'center', sortable: true },
  { prop: 'name', label: '名称', minWidth: 150 },
  { prop: 'value', label: '标识码', width: 140 },
  { prop: 'count', label: '内容量', width: 100, align: 'center' },
  { prop: 'description', label: '描述说明', minWidth: 200, showOverflowTooltip: true },
  {
    label: '操作',
    width: 160,
    fixed: 'right',
    align: 'center',
    type: 'actions',
    actions: [
      {
        key: 'edit',
        text: '编辑',
        type: 'primary',
        permission: 'knowledge:category:edit',
        onClick: (row) => editCategory(row)
      },
      {
        key: 'delete',
        text: '删除',
        type: 'danger',
        permission: 'knowledge:category:delete',
        onClick: (row) => onDeleteClick(row)
      }
    ]
  }
]

// ==================== useTableSearch 检索逻辑 ====================
function filterAndRender() {
  const kw = (searchParams.keyword || '').toLowerCase().trim()
  let list = [...categories.value].sort((a, b) => a.sort - b.sort)
  if (kw) {
    list = list.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(kw) ||
        (c.value || '').toLowerCase().includes(kw)
    )
  }
  tableData.value = list
  total.value = list.length
}

const search = useTableSearch({
  searchParams,
  items: searchItems,
  defaults: { keyword: '' },
  onSearch: () => {
    filterAndRender()
  },
  onReset: () => {
    filterAndRender()
  }
})

function onSearch() {
  search.handleSearch()
}

function onSearchReset() {
  search.handleReset()
}

// ==================== 操作列事件 ====================
function onActionClick({ action, row }) {
  if (action === 'edit') editCategory(row)
  else if (action === 'delete') onDeleteClick(row)
}

async function onDeleteClick(row) {
  if (row.count > 0) {
    ElMessage.warning(`该分类下还有 ${row.count} 篇文章，无法删除`)
    return
  }
  await handleDelete(row, {
    confirmMessage: `确定删除分类 "${row.name}"？`,
    successMsg: '删除成功',
    getId: (r) => r.id
  })
  // 同步本地缓存
  categories.value = categories.value.filter((c) => c.id !== row.id)
  filterAndRender()
}

// ==================== 加载数据 ====================
async function loadCategories() {
  loading.value = true
  try {
    const res = await getCategoryList()
    const list = res && res.data ? res.data : res || []
    categories.value = list.map((item) => ({
      id: item.id,
      name: item.name,
      value: item.slug,
      type: 'primary',
      sort: item.sortOrder || 0,
      count: item.articleCount || 0,
      description: item.description || ''
    }))
    filterAndRender()
  } catch (e) {
    console.error('加载分类失败:', e)
    ElMessage.error('加载分类失败')
  } finally {
    loading.value = false
  }
}

// ==================== 对话框 ====================
const dialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref(null)

const form = ref({
  id: null,
  name: '',
  value: '',
  type: 'primary',
  sort: 0,
  description: ''
})

const rules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { min: 2, max: 20, message: '长度在 2 到 20 个字符', trigger: 'blur' }
  ],
  value: [
    { required: true, message: '请输入分类值', trigger: 'blur' },
    { pattern: /^[a-z]+$/, message: '只能使用小写英文字母', trigger: 'blur' }
  ],
  type: [{ required: true, message: '请选择标签颜色', trigger: 'change' }]
}

function openAddDialog() {
  isEdit.value = false
  form.value = {
    id: null,
    name: '',
    value: '',
    type: 'primary',
    sort: 0,
    description: ''
  }
  dialogVisible.value = true
}

function editCategory(row) {
  isEdit.value = true
  form.value = { ...row }
  dialogVisible.value = true
}

const submitForm = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        const data = {
          id: form.value.id,
          name: form.value.name,
          slug: form.value.value,
          description: form.value.description,
          sortOrder: form.value.sort,
          status: 1
        }

        if (isEdit.value) {
          await updateCategory(data)
          ElMessage.success('编辑成功')
        } else {
          await createCategory(data)
          ElMessage.success('新增成功')
        }

        dialogVisible.value = false
        await loadCategories()
      } catch (error) {
        console.error('保存失败:', error)
        ElMessage.error('保存失败')
      } finally {
        submitting.value = false
      }
    }
  })
}

const handleDialogClose = () => {
  formRef.value?.resetFields()
  dialogVisible.value = false
}

onMounted(() => {
  loadCategories()
})
</script>

<style scoped>
.category-manage {
  padding: 24px;
  background-color: #f0f2f5;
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
}

.subtitle {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.stat-row {
  margin-bottom: 24px;
}

.stat-card-mini {
  border: none;
  transition: transform 0.3s;
}

.stat-card-mini:hover {
  transform: translateY(-4px);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  font-size: 32px;
  padding: 12px;
  border-radius: 12px;
}

.blue .stat-icon { background: #e6f7ff; color: #1890ff; }
.green .stat-icon { background: #f6ffed; color: #52c41a; }
.orange .stat-icon { background: #fff7e6; color: #faad14; }
.purple .stat-icon { background: #f9f0ff; color: #722ed1; }

.stat-info .label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 4px;
}

.stat-info .value {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.main-card, .side-card {
  border: none;
  border-radius: 8px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.header-title {
  font-weight: bold;
  font-size: 16px;
  color: #303133;
}

.count-value {
  font-family: 'Courier New', monospace;
  font-weight: bold;
  color: #409eff;
  font-size: 14px;
}

.dist-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dist-item {
  padding: 12px;
  background: #f9fafb;
  border-radius: 8px;
}

.dist-info {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  margin-bottom: 10px;
  color: #606266;
  font-weight: 500;
}

.color-guide {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.guide-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: #f9fafb;
  border-radius: 6px;
  transition: all 0.3s;
}

.guide-item:hover {
  background: #e6f7ff;
}

.guide-desc {
  font-size: 12px;
  color: #909399;
  flex: 1;
}

.form-tip {
  font-size: 12px;
  color: #999;
  margin-top: 5px;
}

.mt-4 {
  margin-top: 16px;
}
</style>
