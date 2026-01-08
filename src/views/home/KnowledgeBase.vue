<template>
  <div class="knowledge-base-container">
    <div class="header-section">
      <div class="title-wrapper">
        <h2 class="main-title">
          <el-icon class="title-icon"><Document /></el-icon>
          知识库
        </h2>
        <p class="subtitle">探索技术知识，提升专业能力</p>
      </div>
      <el-button type="primary" @click="viewAllKnowledge" class="view-all-btn">
        查看全部
        <el-icon class="ml-1"><ArrowRight /></el-icon>
      </el-button>
    </div>
    
    <el-row :gutter="20" class="knowledge-grid">
      <el-col :xs="12" :sm="8" :md="6" :lg="3" v-for="(item, index) in newsItems" :key="index">
        <el-card 
          class="knowledge-card" 
          shadow="hover" 
          :body-style="{ padding: '0px' }"
          @click="handleCardClick(item)"
        >
          <div class="card-image-wrapper">
            <img :src="item.image" class="card-image" :alt="item.title"/>
            <div class="card-overlay">
              <el-icon class="overlay-icon"><View /></el-icon>
            </div>
          </div>
          <div class="card-content">
            <h3 class="card-title">{{ item.title }}</h3>
            <div class="card-footer">
              <span class="article-count">
                <el-icon><Document /></el-icon>
                {{ item.articleCount || 0 }} 篇
              </span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from 'vue-router';
import { Document, ArrowRight, View } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

const router = useRouter();

const newsItems = ref([
  { title: 'Kubernetes', image: '/logo/k8s.png', articleCount: 24, description: '容器编排平台' },
  { title: 'Docker', image: '/logo/docker.png', articleCount: 18, description: '容器化技术' },
  { title: 'Node.js', image: '/logo/nodejs.png', articleCount: 32, description: 'JavaScript 运行时' },
  { title: 'Spring Cloud', image: '/logo/springcloud.png', articleCount: 45, description: '微服务框架' },
  { title: 'Dubbo', image: '/logo/dubbo.png', articleCount: 15, description: 'RPC框架' },
  { title: 'Redis', image: '/logo/redis.png', articleCount: 28, description: '缓存数据库' },
  { title: 'Kafka', image: '/logo/kafka.png', articleCount: 21, description: '消息队列' },
  { title: 'Spring', image: '/logo/spring.png', articleCount: 56, description: 'Java框架' },
]);

const handleCardClick = (item) => {
  ElMessage.success(`正在进入 ${item.title} 知识库`);
  router.push('/knowledgeBase');
};

const viewAllKnowledge = () => {
  router.push('/knowledgeBase');
};
</script>

<style scoped>
.knowledge-base-container {
  margin: 0;
  padding: 24px;
  background: linear-gradient(135deg, #f5f7fa 0%, #ffffff 100%);
  width: 100%;
  box-sizing: border-box;
}

.header-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 2px solid #e4e7ed;
}

.title-wrapper {
  flex: 1;
}

.main-title {
  color: #0352f1;
  font-size: 28px;
  font-weight: 600;
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.title-icon {
  font-size: 32px;
}

.subtitle {
  color: #909399;
  font-size: 14px;
  margin: 0;
}

.view-all-btn {
  display: flex;
  align-items: center;
  gap: 4px;
}

.ml-1 {
  margin-left: 4px;
}

.knowledge-grid {
  margin-top: 20px;
}

.knowledge-card {
  cursor: pointer;
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.3s ease;
  border: 1px solid #e4e7ed;
  background: #ffffff;
}

.knowledge-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 24px rgba(3, 82, 241, 0.15);
  border-color: #0352f1;
}

.card-image-wrapper {
  position: relative;
  width: 100%;
  height: 150px;
  overflow: hidden;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-image {
  width: 100px;
  height: 100px;
  object-fit: contain;
  transition: transform 0.3s ease;
}

.knowledge-card:hover .card-image {
  transform: scale(1.1);
}

.card-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.knowledge-card:hover .card-overlay {
  opacity: 1;
}

.overlay-icon {
  font-size: 36px;
  color: #ffffff;
}

.card-content {
  padding: 16px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 12px 0;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  padding-top: 8px;
  border-top: 1px solid #f2f6fc;
}

.article-count {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #909399;
  font-size: 13px;
}

.article-count .el-icon {
  font-size: 14px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .knowledge-base-container {
    padding: 16px;
  }
  
  .header-section {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  
  .main-title {
    font-size: 24px;
  }
  
  .view-all-btn {
    width: 100%;
    justify-content: center;
  }
}
</style>
