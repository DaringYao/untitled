<template>
  <div class="knowledge-manage">
    <div class="toolbar">
      <h2>知识管理</h2>
      <el-button type="primary" icon="Plus" @click="openAddDialog">新增知识</el-button>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card total-card">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon :size="40"><Document /></el-icon>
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
              <el-icon :size="40"><View /></el-icon>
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
              <el-icon :size="40"><Star /></el-icon>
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
              <el-icon :size="40"><TrendCharts /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.avgViews }}</div>
              <div class="stat-label">平均阅读量</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 分类统计图表 -->
    <el-row :gutter="20" class="charts-row">
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>分类统计</span>
            </div>
          </template>
          <div class="category-stats">
            <div 
              v-for="cat in categoryStats" 
              :key="cat.name" 
              class="category-item"
            >
              <div class="category-info">
                <el-tag :type="cat.type" size="small">{{ cat.name }}</el-tag>
                <span class="category-count">{{ cat.count }} 篇</span>
              </div>
              <el-progress 
                :percentage="cat.percentage" 
                :color="getProgressColor(cat.type)"
              />
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>热门知识 TOP 5</span>
            </div>
          </template>
          <div class="top-list">
            <div 
              v-for="(item, index) in topKnowledge" 
              :key="item.id" 
              class="top-item"
            >
              <div class="rank" :class="`rank-${index + 1}`">{{ index + 1 }}</div>
              <div class="top-info">
                <div class="top-title">{{ item.title }}</div>
                <div class="top-meta">
                  <span><el-icon><View /></el-icon> {{ item.views }}</span>
                  <span><el-icon><Star /></el-icon> {{ item.likes }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 搜索和筛选 -->
    <el-card shadow="never" style="margin-bottom: 20px;">
      <el-row :gutter="16">
        <el-col :span="8">
          <el-input v-model="searchQuery" placeholder="搜索标题或作者" clearable prefix-icon="Search" />
        </el-col>
        <el-col :span="6">
          <el-select v-model="categoryFilter" placeholder="分类筛选" clearable style="width: 100%;">
            <el-option label="全部" value="" />
            <el-option
              v-for="cat in availableCategories"
              :key="cat.value"
              :label="cat.name"
              :value="cat.value"
            />
          </el-select>
        </el-col>
        <el-col :span="6">
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-col>
        <el-col :span="4" style="text-align: right;">
          <el-button type="success" icon="Setting" @click="goToCategoryManage">管理分类</el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 知识列表 -->
    <el-table :data="filteredKnowledgeList" border stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" align="center" />
      <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="category" label="分类" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="getCategoryType(row.category)" size="small">{{ getCategoryLabel(row.category) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="author" label="作者" width="120" />
      <el-table-column prop="views" label="阅读量" width="100" align="center" />
      <el-table-column prop="likes" label="点赞" width="80" align="center" />
      <el-table-column prop="date" label="创建日期" width="180" />
      <el-table-column label="操作" width="200" fixed="right" align="center">
        <template #default="{ row }">
          <el-button type="primary" link size="small" icon="View" @click="viewKnowledge(row)">查看</el-button>
          <el-button type="primary" link size="small" icon="Edit" @click="editKnowledge(row)">编辑</el-button>
          <el-button type="danger" link size="small" icon="Delete" @click="deleteKnowledge(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-wrapper">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="filteredKnowledgeList.length"
        layout="total, sizes, prev, pager, next, jumper"
        background
      />
    </div>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑知识' : '新增知识'"
      width="900px"
      :before-close="handleDialogClose"
    >
      <el-form :model="form" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入知识标题" />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select v-model="form.category" placeholder="选择分类" style="width: 100%;">
            <el-option
              v-for="cat in availableCategories"
              :key="cat.value"
              :label="cat.name"
              :value="cat.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="作者" prop="author">
          <el-input v-model="form.author" placeholder="请输入作者" />
        </el-form-item>
        <el-form-item label="内容" prop="content">
          <el-tabs v-model="editMode" style="width: 100%;">
            <el-tab-pane label="编辑" name="edit">
              <el-input
                v-model="form.content"
                type="textarea"
                :rows="15"
                placeholder="请输入 Markdown 格式内容"
                style="font-family: 'Courier New', monospace;"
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
        <el-button type="primary" @click="submitForm" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>

    <!-- 查看详情对话框 -->
    <el-dialog v-model="viewDialogVisible" :title="viewingKnowledge?.title" width="800px">
      <div class="knowledge-detail">
        <div class="meta-info">
          <el-tag size="small" :type="getCategoryType(viewingKnowledge?.category)">
            {{ getCategoryLabel(viewingKnowledge?.category) }}
          </el-tag>
          <span class="author">作者：{{ viewingKnowledge?.author }}</span>
          <span class="date">创建时间：{{ viewingKnowledge?.date }}</span>
        </div>
        <el-divider />
        <div class="markdown-preview" v-html="viewingMarkdown"></div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import { marked } from 'marked';
import { Document, View, Star, TrendCharts } from '@element-plus/icons-vue';

const router = useRouter();
const loading = ref(false);
const dialogVisible = ref(false);
const viewDialogVisible = ref(false);
const isEdit = ref(false);
const submitting = ref(false);
const editMode = ref('edit');
const formRef = ref(null);

const searchQuery = ref('');
const categoryFilter = ref('');
const currentPage = ref(1);
const pageSize = ref(10);

// 可用分类（从分类管理中获取）
const availableCategories = ref([
  { name: '技术', value: 'tech', type: 'primary' },
  { name: '生活', value: 'life', type: 'success' },
  { name: '其他', value: 'other', type: 'info' },
  { name: '前端', value: 'frontend', type: 'primary' },
  { name: '后端', value: 'backend', type: 'warning' }
]);

const form = ref({
  id: null,
  title: '',
  category: '',
  author: '',
  content: ''
});

const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  author: [{ required: true, message: '请输入作者', trigger: 'blur' }],
  content: [{ required: true, message: '请输入内容', trigger: 'blur' }]
};

const knowledgeList = ref([
  {
    id: 1,
    title: 'Vue 3 Composition API 完全指南',
    category: 'tech',
    author: '张三',
    date: '2023-10-01 14:30:00',
    views: 1520,
    likes: 89,
    content: `# Vue 3 Composition API \u5b8c\u5168\u6307\u5357

## \u7b80\u4ecb

Composition API \u662f Vue 3 \u7684\u65b0\u7279\u6027\uff0c\u5b83\u63d0\u4f9b\u4e86\u4e00\u79cd\u66f4\u7075\u6d3b\u7684\u65b9\u5f0f\u6765\u7ec4\u7ec7\u548c\u91cd\u7528\u7ec4\u4ef6\u903b\u8f91\u3002

## \u4e3b\u8981\u7279\u6027

- **\u66f4\u597d\u7684\u903b\u8f91\u590d\u7528**
- **\u66f4\u597d\u7684 TypeScript \u652f\u6301**
- **\u66f4\u7075\u6d3b\u7684\u7ec4\u4ef6\u7ec4\u7ec7**

\`\`\`javascript
import { ref, reactive, computed } from 'vue';

export default {
  setup() {
    const count = ref(0);
    const increment = () => count.value++;
    return { count, increment };
  }
};
\`\`\`

## \u603b\u7ed3

Composition API \u4e3a Vue 3 \u5e26\u6765\u4e86\u5f3a\u5927\u7684\u7075\u6d3b\u6027\u3002`
  },
  {
    id: 2,
    title: 'React Hooks 最佳实践',
    category: 'tech',
    author: '李四',
    date: '2023-10-15 09:15:00',
    views: 2340,
    likes: 156,
    content: `# React Hooks \u6700\u4f73\u5b9e\u8df5

## useState

\`\`\`jsx
const [count, setCount] = useState(0);
\`\`\`

## useEffect

\u7528\u4e8e\u5904\u7406\u526f\u4f5c\u7528\u3002`
  },
  {
    id: 3,
    title: '健康\u751f\u6d3b\u5c0f贴士',
    category: 'life',
    author: '王五',
    date: '2023-11-20 16:45:00',
    views: 890,
    likes: 45,
    content: `# \u5065\u5eb7\u751f\u6d3b\u5c0f\u8d34\u58eb

1. \u6bcf\u5929\u559d 8 \u676f\u6c34
2. \u4fdd\u8bc1 7-8 \u5c0f\u65f6\u7761\u7720
3. \u9002\u5ea6\u8fd0\u52a8`
  }
]);

const viewingKnowledge = ref(null);

// 统计数据
const statistics = computed(() => {
  const total = knowledgeList.value.length;
  const totalViews = knowledgeList.value.reduce((sum, item) => sum + item.views, 0);
  const totalLikes = knowledgeList.value.reduce((sum, item) => sum + item.likes, 0);
  const avgViews = total > 0 ? Math.round(totalViews / total) : 0;
  
  return {
    total,
    totalViews,
    totalLikes,
    avgViews
  };
});

// 分类统计
const categoryStats = computed(() => {
  const stats = availableCategories.value.map(cat => {
    const count = knowledgeList.value.filter(item => item.category === cat.value).length;
    const percentage = knowledgeList.value.length > 0 
      ? Math.round((count / knowledgeList.value.length) * 100) 
      : 0;
    
    return {
      name: cat.name,
      value: cat.value,
      type: cat.type,
      count,
      percentage
    };
  });
  
  return stats.filter(s => s.count > 0).sort((a, b) => b.count - a.count);
});

// 热门知识 TOP 5
const topKnowledge = computed(() => {
  return [...knowledgeList.value]
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);
});

const filteredKnowledgeList = computed(() => {
  let list = knowledgeList.value;
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    list = list.filter(item => 
      item.title.toLowerCase().includes(query) || 
      item.author.toLowerCase().includes(query)
    );
  }
  
  if (categoryFilter.value) {
    list = list.filter(item => item.category === categoryFilter.value);
  }
  
  return list;
});

const renderedMarkdown = computed(() => {
  if (!form.value.content) return '<p class="empty-tip">请输入内容</p>';
  return marked(form.value.content);
});

const viewingMarkdown = computed(() => {
  if (!viewingKnowledge.value?.content) return '';
  return marked(viewingKnowledge.value.content);
});

const getCategoryType = (category) => {
  const cat = availableCategories.value.find(c => c.value === category);
  return cat?.type || 'info';
};

const getCategoryLabel = (category) => {
  const cat = availableCategories.value.find(c => c.value === category);
  return cat?.name || '未知';
};

const getProgressColor = (type) => {
  const colorMap = {
    'primary': '#409eff',
    'success': '#67c23a',
    'warning': '#e6a23c',
    'danger': '#f56c6c',
    'info': '#909399'
  };
  return colorMap[type] || '#409eff';
};

const goToCategoryManage = () => {
  router.push('/knowledge/category');
};

const openAddDialog = () => {
  isEdit.value = false;
  form.value = { id: null, title: '', category: '', author: '', content: '' };
  editMode.value = 'edit';
  dialogVisible.value = true;
};

const editKnowledge = (row) => {
  isEdit.value = true;
  form.value = { ...row };
  editMode.value = 'edit';
  dialogVisible.value = true;
};

const viewKnowledge = (row) => {
  viewingKnowledge.value = row;
  viewDialogVisible.value = true;
};

const deleteKnowledge = (row) => {
  ElMessageBox.confirm(`确定删除 "${row.title}"?`, '警告', { 
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  })
    .then(() => {
      knowledgeList.value = knowledgeList.value.filter(k => k.id !== row.id);
      ElMessage.success('删除成功');
    })
    .catch(() => {});
};

const submitForm = async () => {
  if (!formRef.value) return;
  
  await formRef.value.validate((valid) => {
    if (valid) {
      submitting.value = true;
      
      setTimeout(() => {
        if (isEdit.value) {
          const index = knowledgeList.value.findIndex(k => k.id === form.value.id);
          if (index !== -1) {
            knowledgeList.value[index] = {
              ...form.value,
              date: new Date().toLocaleString('zh-CN')
            };
          }
          ElMessage.success('编辑成功');
        } else {
          const newId = Math.max(...knowledgeList.value.map(k => k.id), 0) + 1;
          knowledgeList.value.unshift({
            ...form.value,
            id: newId,
            date: new Date().toLocaleString('zh-CN'),
            views: 0,
            likes: 0
          });
          ElMessage.success('新增成功');
        }
        
        submitting.value = false;
        dialogVisible.value = false;
      }, 500);
    }
  });
};

const handleDialogClose = () => {
  formRef.value?.resetFields();
  dialogVisible.value = false;
};

const handleSearch = () => {
  currentPage.value = 1;
};

const resetSearch = () => {
  searchQuery.value = '';
  categoryFilter.value = '';
  currentPage.value = 1;
};

onMounted(() => {
  // 配置 marked
  marked.setOptions({
    breaks: true,
    gfm: true
  });
});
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

/* 图表行样式 */
.charts-row {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  font-size: 16px;
}

/* 分类统计样式 */
.category-stats {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 10px 0;
}

.category-item {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.category-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category-count {
  font-size: 14px;
  color: #606266;
  font-weight: 600;
}

/* 热门列表样式 */
.top-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 10px 0;
}

.top-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
  transition: all 0.3s;
}

.top-item:hover {
  background: #e8eaf0;
  transform: translateX(4px);
}

.rank {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-weight: bold;
  font-size: 16px;
  background: #909399;
  color: white;
}

.rank-1 {
  background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%);
  color: #333;
}

.rank-2 {
  background: linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%);
  color: #333;
}

.rank-3 {
  background: linear-gradient(135deg, #cd7f32 0%, #e6a45a 100%);
  color: white;
}

.top-info {
  flex: 1;
  min-width: 0;
}

.top-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.top-meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #909399;
}

.top-meta span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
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
