<template>
  <div class="tags-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <h2 class="page-title">标签管理</h2>
      <p class="page-desc">管理知识库文章的标签分类，优化内容检索</p>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stat-cards">
      <el-col :span="6">
        <el-card class="stat-card primary">
          <div class="stat-icon">
            <el-icon><PriceTag /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.total }}</div>
            <div class="stat-label">总标签数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card success">
          <div class="stat-icon">
            <el-icon><Collection /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.used }}</div>
            <div class="stat-label">已使用</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card warning">
          <div class="stat-icon">
            <el-icon><Files /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.articles }}</div>
            <div class="stat-label">关联文章</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card info">
          <div class="stat-icon">
            <el-icon><View /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.views }}</div>
            <div class="stat-label">总浏览量</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 操作栏 -->
    <el-card class="action-bar">
      <div class="action-bar-content">
        <div class="left-actions">
          <el-button type="primary" @click="handleCreate" :icon="Plus">新建标签</el-button>
          <el-button @click="handleBatchDelete" :disabled="selectedTags.length === 0" :icon="Delete">
            批量删除
          </el-button>
          <el-button @click="handleExport" :icon="Download">导出数据</el-button>
        </div>
        <div class="right-actions">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索标签名称"
            :prefix-icon="Search"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            style="width: 250px; margin-right: 10px;"
          />
          <el-button type="primary" @click="handleSearch">搜索</el-button>
        </div>
      </div>
    </el-card>

    <!-- 标签列表 -->
    <el-card class="tags-list">
      <el-table
        :data="paginatedTags"
        style="width: 100%"
        @selection-change="handleSelectionChange"
        v-loading="loading"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="标签名称" min-width="150">
          <template #default="{ row }">
            <el-tag :color="row.color" effect="dark" style="border: none;">
              {{ row.name }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        <el-table-column label="颜色" width="100" align="center">
          <template #default="{ row }">
            <div class="color-display" :style="{ backgroundColor: row.color }"></div>
          </template>
        </el-table-column>
        <el-table-column prop="articleCount" label="关联文章" width="100" align="center">
          <template #default="{ row }">
            <el-link type="primary" @click="handleViewArticles(row)">
              {{ row.articleCount }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column prop="viewCount" label="浏览量" width="100" align="center" sortable />
        <el-table-column prop="sortOrder" label="排序" width="80" align="center" />
        <el-table-column prop="createdTime" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createdTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)" :icon="Edit">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)" :icon="Delete">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredTags.length"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 标签编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'create' ? '新建标签' : '编辑标签'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="tagFormRef"
        :model="tagForm"
        :rules="tagFormRules"
        label-width="100px"
      >
        <el-form-item label="标签名称" prop="name">
          <el-input v-model="tagForm.name" placeholder="请输入标签名称" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="标签描述" prop="description">
          <el-input
            v-model="tagForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入标签描述"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="标签颜色" prop="color">
          <el-color-picker v-model="tagForm.color" show-alpha :predefine="predefineColors" />
          <span style="margin-left: 10px; color: #909399;">选择标签的显示颜色</span>
        </el-form-item>
        <el-form-item label="排序顺序" prop="sortOrder">
          <el-input-number v-model="tagForm.sortOrder" :min="0" :max="9999" />
          <span style="margin-left: 10px; color: #909399;">数字越小越靠前</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>

    <!-- 关联文章对话框 -->
    <el-dialog
      v-model="articlesDialogVisible"
      title="关联文章列表"
      width="900px"
    >
      <el-table :data="relatedArticles" style="width: 100%" v-loading="loadingArticles">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="title" label="文章标题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="categoryName" label="分类" width="120" />
        <el-table-column prop="viewCount" label="浏览量" width="100" align="center" />
        <el-table-column prop="publishTime" label="发布时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.publishTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleViewArticle(row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  Plus, Delete, Edit, Search, Download,
  PriceTag, Collection, Files, View
} from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';

const router = useRouter();

// 数据状态
const loading = ref(false);
const tags = ref([]);
const selectedTags = ref([]);
const searchKeyword = ref('');
const currentPage = ref(1);
const pageSize = ref(20);

// 统计数据
const stats = ref({
  total: 0,
  used: 0,
  articles: 0,
  views: 0
});

// 对话框状态
const dialogVisible = ref(false);
const dialogMode = ref('create'); // 'create' | 'edit'
const submitting = ref(false);
const tagFormRef = ref(null);

// 标签表单
const tagForm = ref({
  id: null,
  name: '',
  description: '',
  color: '#409EFF',
  sortOrder: 0
});

// 表单验证规则
const tagFormRules = {
  name: [
    { required: true, message: '请输入标签名称', trigger: 'blur' },
    { min: 2, max: 50, message: '长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  color: [
    { required: true, message: '请选择标签颜色', trigger: 'change' }
  ]
};

// 预定义颜色
const predefineColors = [
  '#409EFF',
  '#67C23A',
  '#E6A23C',
  '#F56C6C',
  '#909399',
  '#FF6B9D',
  '#C990C0',
  '#9E5A63',
  '#5470C6',
  '#91CC75'
];

// 关联文章对话框
const articlesDialogVisible = ref(false);
const loadingArticles = ref(false);
const relatedArticles = ref([]);
const currentTag = ref(null);

// 计算属性：过滤后的标签
const filteredTags = computed(() => {
  if (!searchKeyword.value) return tags.value;
  const keyword = searchKeyword.value.toLowerCase();
  return tags.value.filter(tag =>
    tag.name.toLowerCase().includes(keyword) ||
    tag.description?.toLowerCase().includes(keyword)
  );
});

// 计算属性：分页后的标签
const paginatedTags = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return filteredTags.value.slice(start, end);
});

// 初始化加载
onMounted(() => {
  loadTags();
  loadStats();
});

// 加载标签列表
const loadTags = async () => {
  loading.value = true;
  try {
    // TODO: 调用后端API
    // const response = await axios.get('/api/knowledge/tags');
    // tags.value = response.data;
    
    // 模拟数据
    tags.value = [
      {
        id: 1,
        name: 'Vue.js',
        description: 'Vue.js 框架相关技术文章',
        color: '#42b883',
        articleCount: 15,
        viewCount: 2340,
        sortOrder: 1,
        createdTime: '2024-01-15 10:30:00'
      },
      {
        id: 2,
        name: 'JavaScript',
        description: 'JavaScript 基础与进阶知识',
        color: '#f7df1e',
        articleCount: 28,
        viewCount: 4560,
        sortOrder: 2,
        createdTime: '2024-01-10 09:20:00'
      },
      {
        id: 3,
        name: 'TypeScript',
        description: 'TypeScript 类型系统与最佳实践',
        color: '#3178c6',
        articleCount: 12,
        viewCount: 1890,
        sortOrder: 3,
        createdTime: '2024-01-20 14:15:00'
      },
      {
        id: 4,
        name: 'React',
        description: 'React 框架及其生态系统',
        color: '#61dafb',
        articleCount: 18,
        viewCount: 3120,
        sortOrder: 4,
        createdTime: '2024-01-08 11:45:00'
      },
      {
        id: 5,
        name: 'Node.js',
        description: 'Node.js 后端开发技术',
        color: '#68a063',
        articleCount: 10,
        viewCount: 1560,
        sortOrder: 5,
        createdTime: '2024-02-01 16:20:00'
      },
      {
        id: 6,
        name: 'CSS',
        description: 'CSS 样式与布局技巧',
        color: '#264de4',
        articleCount: 22,
        viewCount: 2890,
        sortOrder: 6,
        createdTime: '2024-01-12 08:30:00'
      },
      {
        id: 7,
        name: 'Webpack',
        description: '前端构建工具配置与优化',
        color: '#8dd6f9',
        articleCount: 8,
        viewCount: 1230,
        sortOrder: 7,
        createdTime: '2024-02-05 13:10:00'
      },
      {
        id: 8,
        name: 'Git',
        description: '版本控制与团队协作',
        color: '#f05032',
        articleCount: 14,
        viewCount: 2100,
        sortOrder: 8,
        createdTime: '2024-01-18 10:00:00'
      }
    ];
    
    ElMessage.success('标签列表加载成功');
  } catch (error) {
    console.error('加载标签列表失败:', error);
    ElMessage.error('加载标签列表失败');
  } finally {
    loading.value = false;
  }
};

// 加载统计数据
const loadStats = async () => {
  try {
    // TODO: 调用后端API
    // const response = await axios.get('/api/knowledge/tags/stats');
    // stats.value = response.data;
    
    // 模拟数据
    stats.value = {
      total: 8,
      used: 8,
      articles: 127,
      views: 19690
    };
  } catch (error) {
    console.error('加载统计数据失败:', error);
  }
};

// 搜索处理
const handleSearch = () => {
  currentPage.value = 1;
};

// 新建标签
const handleCreate = () => {
  dialogMode.value = 'create';
  tagForm.value = {
    id: null,
    name: '',
    description: '',
    color: '#409EFF',
    sortOrder: 0
  };
  dialogVisible.value = true;
};

// 编辑标签
const handleEdit = (row) => {
  dialogMode.value = 'edit';
  tagForm.value = { ...row };
  dialogVisible.value = true;
};

// 删除标签
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除标签 "${row.name}" 吗？删除后关联的文章标签将被移除。`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    
    // TODO: 调用后端API
    // await axios.delete(`/api/knowledge/tags/${row.id}`);
    
    // 模拟删除
    const index = tags.value.findIndex(t => t.id === row.id);
    if (index > -1) {
      tags.value.splice(index, 1);
    }
    
    ElMessage.success('删除成功');
    loadStats();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error);
      ElMessage.error('删除失败');
    }
  }
};

// 批量删除
const handleBatchDelete = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedTags.value.length} 个标签吗？`,
      '批量删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    
    // TODO: 调用后端API
    // const ids = selectedTags.value.map(t => t.id);
    // await axios.delete('/api/knowledge/tags/batch', { data: { ids } });
    
    // 模拟批量删除
    const ids = selectedTags.value.map(t => t.id);
    tags.value = tags.value.filter(t => !ids.includes(t.id));
    
    ElMessage.success(`已删除 ${selectedTags.value.length} 个标签`);
    selectedTags.value = [];
    loadStats();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error);
      ElMessage.error('批量删除失败');
    }
  }
};

// 表单提交
const handleSubmit = async () => {
  try {
    await tagFormRef.value.validate();
    submitting.value = true;
    
    if (dialogMode.value === 'create') {
      // TODO: 调用后端API
      // await axios.post('/api/knowledge/tags', tagForm.value);
      
      // 模拟新建
      const newTag = {
        ...tagForm.value,
        id: Date.now(),
        articleCount: 0,
        viewCount: 0,
        createdTime: new Date().toLocaleString()
      };
      tags.value.unshift(newTag);
      
      ElMessage.success('标签创建成功');
    } else {
      // TODO: 调用后端API
      // await axios.put(`/api/knowledge/tags/${tagForm.value.id}`, tagForm.value);
      
      // 模拟更新
      const index = tags.value.findIndex(t => t.id === tagForm.value.id);
      if (index > -1) {
        tags.value[index] = { ...tags.value[index], ...tagForm.value };
      }
      
      ElMessage.success('标签更新成功');
    }
    
    dialogVisible.value = false;
    loadStats();
  } catch (error) {
    console.error('提交失败:', error);
    if (error !== false) {
      ElMessage.error('提交失败');
    }
  } finally {
    submitting.value = false;
  }
};

// 查看关联文章
const handleViewArticles = async (row) => {
  currentTag.value = row;
  articlesDialogVisible.value = true;
  loadingArticles.value = true;
  
  try {
    // TODO: 调用后端API
    // const response = await axios.get(`/api/knowledge/tags/${row.id}/articles`);
    // relatedArticles.value = response.data;
    
    // 模拟数据
    relatedArticles.value = [
      {
        id: 1,
        title: `使用 ${row.name} 构建现代Web应用`,
        categoryName: '前端开发',
        viewCount: 1230,
        publishTime: '2024-02-10 14:30:00'
      },
      {
        id: 2,
        title: `${row.name} 最佳实践指南`,
        categoryName: '技术分享',
        viewCount: 890,
        publishTime: '2024-02-08 10:20:00'
      },
      {
        id: 3,
        title: `深入理解 ${row.name} 核心概念`,
        categoryName: '进阶教程',
        viewCount: 1560,
        publishTime: '2024-02-05 16:15:00'
      }
    ];
  } catch (error) {
    console.error('加载关联文章失败:', error);
    ElMessage.error('加载关联文章失败');
  } finally {
    loadingArticles.value = false;
  }
};

// 查看文章详情
const handleViewArticle = (row) => {
  router.push(`/knowledge/article/${row.id}`);
};

// 导出数据
const handleExport = () => {
  ElMessage.info('导出功能开发中...');
};

// 选择变化
const handleSelectionChange = (selection) => {
  selectedTags.value = selection;
};

// 分页变化
const handleSizeChange = (size) => {
  pageSize.value = size;
  currentPage.value = 1;
};

const handleCurrentChange = (page) => {
  currentPage.value = page;
};

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '-';
  return dateString;
};
</script>

<style scoped>
.tags-container {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 8px 0;
}

.page-desc {
  font-size: 14px;
  color: #909399;
  margin: 0;
}

/* 统计卡片 */
.stat-cards {
  margin-bottom: 20px;
}

.stat-card {
  cursor: pointer;
  transition: all 0.3s;
  border: none;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.stat-card :deep(.el-card__body) {
  display: flex;
  align-items: center;
  padding: 20px;
}

.stat-icon {
  font-size: 40px;
  margin-right: 20px;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
}

.stat-card.primary .stat-icon {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.stat-card.success .stat-icon {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.stat-card.warning .stat-icon {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
}

.stat-card.info .stat-icon {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  color: white;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
  line-height: 1;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

/* 操作栏 */
.action-bar {
  margin-bottom: 20px;
}

.action-bar-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.left-actions {
  display: flex;
  gap: 10px;
}

.right-actions {
  display: flex;
  align-items: center;
}

/* 颜色显示 */
.color-display {
  width: 40px;
  height: 24px;
  border-radius: 4px;
  margin: 0 auto;
  border: 1px solid #dcdfe6;
}

/* 分页 */
.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

/* 响应式 */
@media (max-width: 768px) {
  .stat-cards {
    margin-bottom: 15px;
  }
  
  .action-bar-content {
    flex-direction: column;
    gap: 15px;
  }
  
  .left-actions,
  .right-actions {
    width: 100%;
    flex-wrap: wrap;
  }
  
  .right-actions {
    justify-content: flex-start;
  }
}
</style>
