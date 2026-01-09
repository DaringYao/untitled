<template>
  <div class="article-edit-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <el-button :icon="ArrowLeft" @click="handleBack">返回</el-button>
        <h2 class="page-title">{{ isEdit ? '编辑文章' : '撰写文章' }}</h2>
      </div>
      <div class="header-right">
        <el-button @click="handlePreview" :icon="View">预览</el-button>
        <el-button @click="handleSaveDraft" :icon="Document">保存草稿</el-button>
        <el-button type="primary" @click="handlePublish" :icon="Promotion" :loading="publishing">
          {{ isEdit ? '更新文章' : '发布文章' }}
        </el-button>
      </div>
    </div>

    <!-- 编辑表单 -->
    <el-card class="edit-card">
      <el-form ref="articleFormRef" :model="articleForm" :rules="articleFormRules" label-width="100px">
        <!-- 文章标题 -->
        <el-form-item label="文章标题" prop="title">
          <el-input
            v-model="articleForm.title"
            placeholder="请输入文章标题"
            maxlength="200"
            show-word-limit
            size="large"
          />
        </el-form-item>

        <!-- 文章摘要 -->
        <el-form-item label="文章摘要" prop="summary">
          <el-input
            v-model="articleForm.summary"
            type="textarea"
            :rows="3"
            placeholder="请输入文章摘要（选填，若不填写则自动提取内容前200字）"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>

        <!-- 文章内容 -->
        <el-form-item label="文章内容" prop="content">
          <div class="editor-wrapper">
            <el-input
              v-model="articleForm.content"
              type="textarea"
              :rows="20"
              placeholder="请输入文章内容（支持 Markdown 格式）"
              class="content-editor"
            />
            <div class="editor-toolbar">
              <el-tag>支持 Markdown 语法</el-tag>
              <span class="word-count">字数：{{ wordCount }}</span>
            </div>
          </div>
        </el-form-item>

        <!-- 文章分类 -->
        <el-form-item label="文章分类" prop="categoryId">
          <el-select v-model="articleForm.categoryId" placeholder="请选择分类" style="width: 300px;">
            <el-option
              v-for="category in categories"
              :key="category.id"
              :label="category.name"
              :value="category.id"
            />
          </el-select>
        </el-form-item>

        <!-- 文章标签 -->
        <el-form-item label="文章标签" prop="tags">
          <el-select
            v-model="articleForm.tags"
            multiple
            filterable
            allow-create
            placeholder="请选择或输入标签"
            style="width: 100%;"
          >
            <el-option
              v-for="tag in tags"
              :key="tag.id"
              :label="tag.name"
              :value="tag.name"
            >
              <span :style="{ color: tag.color }">{{ tag.name }}</span>
            </el-option>
          </el-select>
        </el-form-item>

        <!-- 封面图片 -->
        <el-form-item label="封面图片">
          <el-upload
            class="cover-uploader"
            :show-file-list="false"
            :on-success="handleCoverUploadSuccess"
            :before-upload="beforeCoverUpload"
            action="/api/upload"
          >
            <img v-if="articleForm.coverImage" :src="articleForm.coverImage" class="cover-image" />
            <el-icon v-else class="cover-uploader-icon"><Plus /></el-icon>
          </el-upload>
          <div class="form-tip">建议尺寸：1200x630px，支持 jpg、png 格式，大小不超过 2MB</div>
        </el-form-item>

        <!-- SEO 设置 -->
        <el-form-item label="SEO 关键词">
          <el-input
            v-model="articleForm.seoKeywords"
            placeholder="请输入 SEO 关键词，多个关键词用逗号分隔"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="SEO 描述">
          <el-input
            v-model="articleForm.seoDescription"
            type="textarea"
            :rows="2"
            placeholder="请输入 SEO 描述"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>

        <!-- 高级设置 -->
        <el-form-item label="高级设置">
          <el-space wrap>
            <el-checkbox v-model="articleForm.isFeatured">设为精选</el-checkbox>
            <el-checkbox v-model="articleForm.isTop">置顶文章</el-checkbox>
          </el-space>
        </el-form-item>

        <!-- 排序顺序 -->
        <el-form-item label="排序顺序">
          <el-input-number v-model="articleForm.sortOrder" :min="0" :max="9999" />
          <span style="margin-left: 10px; color: #909399;">数字越小越靠前</span>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 预览对话框 -->
    <el-dialog v-model="previewVisible" title="文章预览" width="80%" :close-on-click-modal="false">
      <div class="preview-content">
        <h1 class="preview-title">{{ articleForm.title }}</h1>
        <div class="preview-meta">
          <el-tag v-for="tag in articleForm.tags" :key="tag" size="small" style="margin-right: 8px;">
            {{ tag }}
          </el-tag>
        </div>
        <div class="preview-summary" v-if="articleForm.summary">{{ articleForm.summary }}</div>
        <el-divider />
        <div class="preview-body" v-html="renderedContent"></div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  ArrowLeft, View, Document, Promotion, Plus
} from '@element-plus/icons-vue';
import { getCategoryList, getArticleDetail, createArticle, updateArticle } from '@/api/knowledge';

const router = useRouter();
const route = useRoute();

// 判断是编辑还是新建
const isEdit = computed(() => route.params.id && route.params.id !== 'new');

// 表单数据
const articleForm = ref({
  id: null,
  title: '',
  summary: '',
  content: '',
  coverImage: '',
  categoryId: null,
  tags: [],
  seoKeywords: '',
  seoDescription: '',
  isFeatured: false,
  isTop: false,
  sortOrder: 0
});

// 表单引用
const articleFormRef = ref(null);

// 表单验证规则
const articleFormRules = {
  title: [
    { required: true, message: '请输入文章标题', trigger: 'blur' },
    { min: 5, max: 200, message: '标题长度在 5 到 200 个字符', trigger: 'blur' }
  ],
  content: [
    { required: true, message: '请输入文章内容', trigger: 'blur' },
    { min: 50, message: '文章内容至少 50 个字符', trigger: 'blur' }
  ],
  categoryId: [
    { required: true, message: '请选择文章分类', trigger: 'change' }
  ]
};

// 分类列表
const categories = ref([]);

// 标签列表
const tags = ref([]);

// 状态
const publishing = ref(false);
const previewVisible = ref(false);

// 计算字数
const wordCount = computed(() => {
  return articleForm.value.content.length;
});

// 渲染内容（简单处理，实际应使用 markdown 解析器）
const renderedContent = computed(() => {
  // 这里应该使用 marked 或其他 markdown 库
  return articleForm.value.content.replace(/\n/g, '<br>');
});

// 初始化加载
onMounted(async () => {
  await loadCategories();
  if (isEdit.value) {
    await loadArticle();
  }
});

// 加载文章数据
const loadArticle = async () => {
  try {
    const res = await getArticleDetail(route.params.id);
    if (res && res.data) {
      const data = res.data;
      articleForm.value = {
        id: data.id,
        title: data.title,
        summary: data.summary || '',
        content: data.content || '',
        coverImage: data.coverImage || '',
        categoryId: data.categoryId,
        tags: data.tagList || [],
        seoKeywords: data.seoKeywords || '',
        seoDescription: data.seoDescription || '',
        isFeatured: data.isFeatured === 1,
        isTop: data.isTop === 1,
        sortOrder: data.sortOrder || 0
      };
    }
  } catch (error) {
    console.error('加载文章失败:', error);
    ElMessage.error('加载文章失败');
  }
};

// 加载分类列表
const loadCategories = async () => {
  try {
    const res = await getCategoryList();
    if (res && res.data) {
      categories.value = res.data.map(item => ({
        id: item.id,
        name: item.name
      }));
    }
  } catch (error) {
    console.error('加载分类列表失败:', error);
  }
};

// 返回
const handleBack = async () => {
  if (articleForm.value.title || articleForm.value.content) {
    try {
      await ElMessageBox.confirm('当前有未保存的内容，确定要离开吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      });
      router.back();
    } catch {
      // 用户取消
    }
  } else {
    router.back();
  }
};

// 预览
const handlePreview = () => {
  if (!articleForm.value.title) {
    ElMessage.warning('请先输入文章标题');
    return;
  }
  if (!articleForm.value.content) {
    ElMessage.warning('请先输入文章内容');
    return;
  }
  previewVisible.value = true;
};

// 保存草稿
const handleSaveDraft = async () => {
  try {
    const data = buildArticleData(0); // 0 = 草稿状态
    if (articleForm.value.id) {
      await updateArticle(data);
    } else {
      await createArticle(data);
    }
    ElMessage.success('草稿保存成功');
  } catch (error) {
    console.error('保存草稿失败:', error);
    ElMessage.error('保存草稿失败');
  }
};

// 构建文章数据
const buildArticleData = (status) => {
  return {
    id: articleForm.value.id,
    title: articleForm.value.title,
    summary: articleForm.value.summary || articleForm.value.content.substring(0, 200),
    content: articleForm.value.content,
    coverImage: articleForm.value.coverImage,
    categoryId: articleForm.value.categoryId,
    tagList: articleForm.value.tags,
    seoKeywords: articleForm.value.seoKeywords,
    seoDescription: articleForm.value.seoDescription,
    isFeatured: articleForm.value.isFeatured ? 1 : 0,
    isTop: articleForm.value.isTop ? 1 : 0,
    sortOrder: articleForm.value.sortOrder,
    status: status
  };
};

// 发布文章
const handlePublish = async () => {
  try {
    await articleFormRef.value.validate();
    publishing.value = true;

    const data = buildArticleData(1); // 1 = 已发布状态

    if (isEdit.value) {
      await updateArticle(data);
      ElMessage.success('文章更新成功');
    } else {
      await createArticle(data);
      ElMessage.success('文章发布成功');
    }

    router.push('/knowledge/manage');
  } catch (error) {
    if (error !== false) {
      console.error('发布文章失败:', error);
      ElMessage.error('发布文章失败');
    }
  } finally {
    publishing.value = false;
  }
};

// 封面上传成功
const handleCoverUploadSuccess = (response) => {
  articleForm.value.coverImage = response.url;
  ElMessage.success('封面上传成功');
};

// 封面上传前校验
const beforeCoverUpload = (file) => {
  const isImage = file.type.startsWith('image/');
  const isLt2M = file.size / 1024 / 1024 < 2;

  if (!isImage) {
    ElMessage.error('只能上传图片文件!');
    return false;
  }
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过 2MB!');
    return false;
  }
  return true;
};
</script>

<style scoped>
.article-edit-container {
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 15px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.header-right {
  display: flex;
  gap: 10px;
}

.edit-card {
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.editor-wrapper {
  width: 100%;
}

.content-editor {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 14px;
}

.content-editor :deep(textarea) {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  line-height: 1.6;
}

.editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #dcdfe6;
}

.word-count {
  font-size: 13px;
  color: #909399;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
}

/* 封面上传 */
.cover-uploader {
  display: inline-block;
}

.cover-uploader :deep(.el-upload) {
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
}

.cover-uploader :deep(.el-upload:hover) {
  border-color: #409eff;
}

.cover-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 300px;
  height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cover-image {
  width: 300px;
  height: 180px;
  object-fit: cover;
  display: block;
}

/* 预览样式 */
.preview-content {
  padding: 20px;
}

.preview-title {
  font-size: 32px;
  font-weight: 700;
  color: #303133;
  margin: 0 0 20px 0;
}

.preview-meta {
  margin-bottom: 15px;
}

.preview-summary {
  font-size: 16px;
  color: #606266;
  line-height: 1.8;
  padding: 15px;
  background: #f5f7fa;
  border-radius: 4px;
  margin-bottom: 20px;
}

.preview-body {
  font-size: 16px;
  line-height: 1.8;
  color: #303133;
}

.preview-body :deep(h1) {
  font-size: 28px;
  font-weight: 600;
  margin: 30px 0 20px;
}

.preview-body :deep(h2) {
  font-size: 24px;
  font-weight: 600;
  margin: 25px 0 15px;
}

.preview-body :deep(h3) {
  font-size: 20px;
  font-weight: 600;
  margin: 20px 0 10px;
}

.preview-body :deep(p) {
  margin: 15px 0;
}

.preview-body :deep(code) {
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
}

/* 响应式 */
@media (max-width: 768px) {
  .article-edit-container {
    padding: 10px;
  }

  .page-header {
    flex-direction: column;
    gap: 15px;
  }

  .header-left,
  .header-right {
    width: 100%;
    justify-content: center;
  }

  .cover-uploader-icon,
  .cover-image {
    width: 200px;
    height: 120px;
  }
}
</style>
