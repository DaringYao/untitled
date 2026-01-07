<template>
  <div class="category-manage">
    <!-- 顶部标题区 -->
    <div class="header-section">
      <div class="title-area">
        <h2>分类管理</h2>
        <p class="subtitle">配置知识库的分组维度，自定义标签颜色与显示优先级</p>
      </div>
      <el-button type="primary" icon="Plus" size="large" @click="openAddDialog">新增分类</el-button>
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
              <div class="value">{{ categories.filter(c => c.count > 0).length }}</div>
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
              <div class="value">{{ (totalCount / (categories.length || 1)).toFixed(1) }}</div>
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
                <el-input v-model="quickSearch" placeholder="快速过滤..." size="small" clearable style="width: 200px" prefix-icon="Search" />
              </div>
            </div>
          </template>
          <el-table :data="filteredCategories" border stripe style="width: 100%">
            <el-table-column prop="sort" label="排序" width="80" align="center" sortable />
            <el-table-column prop="name" label="名称" width="150">
              <template #default="{ row }">
                <el-tag :type="row.type" effect="dark" size="small">{{ row.name }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="value" label="标识码" width="120" />
            <el-table-column prop="count" label="内容量" width="100" align="center">
              <template #default="{ row }">
                <span class="count-value">{{ row.count }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="description" label="描述说明" show-overflow-tooltip />
            <el-table-column label="操作" width="140" align="center" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="editCategory(row)">编辑</el-button>
                <el-button type="danger" link size="small" @click="deleteCategory(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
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
              <el-progress :percentage="getPercentage(cat.count)" :color="getProgressColor(cat.type)" :show-text="false" />
            </div>
          </div>
        </el-card>

        <el-card shadow="never" class="side-card mt-4">
          <template #header>颜色视觉规范</template>
          <div class="color-guide">
            <div v-for="type in tagTypes" :key="type.value" class="guide-item">
              <el-tag :type="type.value" effect="dark" size="small">{{ type.label.split(' ')[0] }}</el-tag>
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
        <el-button type="primary" @click="submitForm" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Document, Grid, Star, PieChart } from '@element-plus/icons-vue';

const dialogVisible = ref(false);
const isEdit = ref(false);
const submitting = ref(false);
const formRef = ref(null);
const quickSearch = ref('');

const form = ref({
  id: null,
  name: '',
  value: '',
  type: 'primary',
  sort: 0,
  description: ''
});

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
};

const tagTypes = [
  { label: '主要 (蓝色)', value: 'primary' },
  { label: '成功 (绿色)', value: 'success' },
  { label: '信息 (灰色)', value: 'info' },
  { label: '警告 (橙色)', value: 'warning' },
  { label: '危险 (红色)', value: 'danger' }
];

const categories = ref([
  {
    id: 1,
    name: '技术',
    value: 'tech',
    type: 'primary',
    sort: 1,
    count: 25,
    description: '技术相关的文章，包括编程、框架、工具等'
  },
  {
    id: 2,
    name: '生活',
    value: 'life',
    type: 'success',
    sort: 2,
    count: 12,
    description: '生活相关的分享，包括美食、旅行、健康等'
  },
  {
    id: 3,
    name: '其他',
    value: 'other',
    type: 'info',
    sort: 99,
    count: 8,
    description: '其他未分类的内容'
  },
  {
    id: 4,
    name: '前端',
    value: 'frontend',
    type: 'primary',
    sort: 3,
    count: 18,
    description: '前端开发相关技术'
  },
  {
    id: 5,
    name: '后端',
    value: 'backend',
    type: 'warning',
    sort: 4,
    count: 15,
    description: '后端开发相关技术'
  }
]);

const totalCount = computed(() => {
  return categories.value.reduce((sum, cat) => sum + cat.count, 0);
});

const filteredCategories = computed(() => {
  const search = quickSearch.value.toLowerCase();
  return categories.value
    .filter(c => !search || c.name.toLowerCase().includes(search) || c.value.toLowerCase().includes(search))
    .sort((a, b) => a.sort - b.sort);
});

const sortedCategories = computed(() => {
  return [...categories.value].sort((a, b) => a.sort - b.sort);
});

const getPercentage = (count) => {
  if (totalCount.value === 0) return 0;
  return Math.round((count / totalCount.value) * 100);
};

const getProgressColor = (type) => {
  const colors = {
    primary: '#409eff',
    success: '#67c23a',
    info: '#909399',
    warning: '#e6a23c',
    danger: '#f56c6c'
  };
  return colors[type] || '#409eff';
};

const getSuggestUse = (type) => {
  const map = {
    primary: '核心技术、主要分类',
    success: '生活方式、已完成',
    info: '辅助说明、默认通用',
    warning: '后端架构、待定事项',
    danger: '紧急预警、高优修复'
  };
  return map[type] || '';
};

const openAddDialog = () => {
  isEdit.value = false;
  form.value = {
    id: null,
    name: '',
    value: '',
    type: 'primary',
    sort: 0,
    description: ''
  };
  dialogVisible.value = true;
};

const editCategory = (row) => {
  isEdit.value = true;
  form.value = { ...row };
  dialogVisible.value = true;
};

const deleteCategory = (row) => {
  if (row.count > 0) {
    ElMessage.warning(`该分类下还有 ${row.count} 篇文章，无法删除`);
    return;
  }

  ElMessageBox.confirm(`确定删除分类 "${row.name}"？`, '警告', {
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  })
    .then(() => {
      categories.value = categories.value.filter(c => c.id !== row.id);
      ElMessage.success('删除成功');
    })
    .catch(() => {});
};

const submitForm = async () => {
  if (!formRef.value) return;

  await formRef.value.validate((valid) => {
    if (valid) {
      // 检查分类值是否重复
      const exists = categories.value.some(
        c => c.value === form.value.value && c.id !== form.value.id
      );

      if (exists) {
        ElMessage.error('分类值已存在，请使用其他值');
        return;
      }

      submitting.value = true;

      setTimeout(() => {
        if (isEdit.value) {
          const index = categories.value.findIndex(c => c.id === form.value.id);
          if (index !== -1) {
            categories.value[index] = {
              ...categories.value[index],
              ...form.value
            };
          }
          ElMessage.success('编辑成功');
        } else {
          const newId = Math.max(...categories.value.map(c => c.id), 0) + 1;
          categories.value.push({
            ...form.value,
            id: newId,
            count: 0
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
