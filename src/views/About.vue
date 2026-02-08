<template>
  <div class="about-page">
    <!-- 顶部 Hero -->
    <section class="hero-section">
      <div class="hero-content">
        <div class="hero-logo">
          <img src="/logo/ghost-white.png" alt="logo" class="hero-logo-img" />
        </div>
        <h1 class="hero-title">知识管理系统</h1>
        <p class="hero-subtitle">Ghost Knowledge Management Platform</p>
        <p class="hero-desc">一站式知识管理与分享平台，助力团队高效协作、沉淀经验、创造价值</p>
        <div class="hero-version">
          <el-tag type="primary" effect="dark" round>v1.0.0</el-tag>
          <el-tag effect="plain" round>Spring Cloud 微服务</el-tag>
        </div>
      </div>
    </section>

    <!-- 系统概览数字 -->
    <section class="stats-section">
      <div class="stats-grid">
        <div class="stat-item" v-for="s in stats" :key="s.label">
          <div class="stat-value">{{ s.value }}</div>
          <div class="stat-label">{{ s.label }}</div>
        </div>
      </div>
    </section>

    <!-- 功能特性 -->
    <section class="features-section">
      <h2 class="section-title">核心功能</h2>
      <el-row :gutter="24">
        <el-col :xs="24" :sm="12" :md="8" v-for="f in features" :key="f.title">
          <div class="feature-card">
            <div class="feature-icon" :style="{ background: f.color }">
              <el-icon :size="28" color="#fff"><component :is="f.icon" /></el-icon>
            </div>
            <h3 class="feature-title">{{ f.title }}</h3>
            <p class="feature-desc">{{ f.desc }}</p>
          </div>
        </el-col>
      </el-row>
    </section>

    <!-- 技术栈 -->
    <section class="tech-section">
      <h2 class="section-title">技术栈</h2>
      <div class="tech-groups">
        <div class="tech-group" v-for="g in techGroups" :key="g.name">
          <h4 class="tech-group-title">{{ g.name }}</h4>
          <div class="tech-tags">
            <span class="tech-tag" v-for="t in g.items" :key="t.name" :style="{ borderColor: t.color }">
              <span class="tech-dot" :style="{ background: t.color }"></span>
              {{ t.name }}
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 架构图 -->
    <section class="arch-section">
      <h2 class="section-title">系统架构</h2>
      <div class="arch-diagram">
        <div class="arch-layer">
          <div class="arch-layer-label">前端层</div>
          <div class="arch-items">
            <div class="arch-item" style="--c: #42b983">Vue 3</div>
            <div class="arch-item" style="--c: #409eff">Element Plus</div>
            <div class="arch-item" style="--c: #41b883">Vite</div>
          </div>
        </div>
        <div class="arch-arrow">&#8595;</div>
        <div class="arch-layer">
          <div class="arch-layer-label">网关层</div>
          <div class="arch-items">
            <div class="arch-item" style="--c: #6db33f">Spring Cloud Gateway</div>
          </div>
        </div>
        <div class="arch-arrow">&#8595;</div>
        <div class="arch-layer">
          <div class="arch-layer-label">服务层</div>
          <div class="arch-items">
            <div class="arch-item" style="--c: #007396">认证服务</div>
            <div class="arch-item" style="--c: #007396">系统服务</div>
            <div class="arch-item" style="--c: #007396">知识服务</div>
            <div class="arch-item" style="--c: #007396">流程服务</div>
          </div>
        </div>
        <div class="arch-arrow">&#8595;</div>
        <div class="arch-layer">
          <div class="arch-layer-label">基础设施</div>
          <div class="arch-items">
            <div class="arch-item" style="--c: #336791">PostgreSQL</div>
            <div class="arch-item" style="--c: #dc382d">Redis</div>
            <div class="arch-item" style="--c: #4d8ac0">Eureka</div>
          </div>
        </div>
      </div>
    </section>

    <!-- 版本记录 -->
    <section class="changelog-section">
      <h2 class="section-title">更新日志</h2>
      <el-timeline>
        <el-timeline-item
          v-for="log in changelog"
          :key="log.version"
          :timestamp="log.date"
          placement="top"
          :type="log.type"
          :hollow="log.hollow"
        >
          <div class="log-card">
            <div class="log-header">
              <el-tag :type="log.type" size="small" effect="dark">{{ log.version }}</el-tag>
              <span class="log-title">{{ log.title }}</span>
            </div>
            <ul class="log-list">
              <li v-for="(item, i) in log.items" :key="i">{{ item }}</li>
            </ul>
          </div>
        </el-timeline-item>
      </el-timeline>
    </section>

    <!-- 底部 -->
    <footer class="about-footer">
      <p>Ghost Knowledge Management Platform &copy; 2024 - 2026</p>
      <p class="footer-sub">Built with Vue 3 + Spring Cloud | Open Source</p>
    </footer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import {
  Files, EditPen, ChatLineRound, PriceTag, DataAnalysis,
  Monitor, Setting, Lock, Search, Grid
} from '@element-plus/icons-vue'

const stats = ref([
  { value: '12+', label: '知识文章' },
  { value: '14', label: '知识分类' },
  { value: '20', label: '内容标签' },
  { value: '4', label: '微服务节点' }
])

const features = ref([
  { icon: 'Files', title: '知识管理', desc: '支持富文本与 Markdown 编辑，文章分类、标签、置顶、精选等全方位管理', color: '#409eff' },
  { icon: 'Grid', title: '分类体系', desc: '两级分类结构，支持图标、排序、拖拽，灵活组织知识层次', color: '#67c23a' },
  { icon: 'ChatLineRound', title: '评论互动', desc: '文章评论、评分、审核机制，打造知识交流社区', color: '#e6a23c' },
  { icon: 'PriceTag', title: '标签系统', desc: '自定义标签颜色与关联，精准定位知识内容', color: '#f56c6c' },
  { icon: 'DataAnalysis', title: '数据统计', desc: '文章阅读量、点赞、收藏、评论数据可视化分析', color: '#909399' },
  { icon: 'Lock', title: '权限控制', desc: 'OAuth 2.0 认证授权，基于角色的访问控制体系', color: '#9b59b6' },
  { icon: 'Monitor', title: '应用监测', desc: '服务追踪、基础资源监控，保障系统稳定运行', color: '#00add8' },
  { icon: 'Search', title: '全文搜索', desc: '关键词搜索文章、分类、标签，快速定位目标知识', color: '#3178c6' },
  { icon: 'Setting', title: '系统配置', desc: '用户管理、角色管理、系统参数灵活配置', color: '#e74c3c' }
])

const techGroups = ref([
  {
    name: '前端',
    items: [
      { name: 'Vue 3', color: '#42b983' },
      { name: 'Element Plus', color: '#409eff' },
      { name: 'Vite', color: '#646cff' },
      { name: 'Vue Router', color: '#42b983' },
      { name: 'ECharts', color: '#aa344d' },
      { name: 'Axios', color: '#5a29e4' }
    ]
  },
  {
    name: '后端',
    items: [
      { name: 'Spring Boot 3', color: '#6db33f' },
      { name: 'Spring Cloud', color: '#6db33f' },
      { name: 'Spring Security', color: '#6db33f' },
      { name: 'MyBatis-Plus', color: '#c4302b' },
      { name: 'OpenFeign', color: '#007396' },
      { name: 'Resilience4j', color: '#00818a' }
    ]
  },
  {
    name: '基础设施',
    items: [
      { name: 'PostgreSQL', color: '#336791' },
      { name: 'Redis', color: '#dc382d' },
      { name: 'Eureka', color: '#4d8ac0' },
      { name: 'Gateway', color: '#6db33f' },
      { name: 'Docker', color: '#2496ed' }
    ]
  }
])

const changelog = ref([
  {
    version: 'v1.0.0',
    date: '2026-02',
    title: '正式版发布',
    type: 'primary',
    hollow: false,
    items: [
      '知识文章 CRUD、分页、搜索、置顶、精选',
      '两级分类管理与标签系统',
      '评论审核与评分机制',
      '数据统计概览面板',
      '用户认证与角色权限体系',
      'Spring Cloud 微服务架构搭建'
    ]
  },
  {
    version: 'v0.9.0',
    date: '2025-12',
    title: 'Beta 测试',
    type: 'success',
    hollow: true,
    items: [
      '知识社区前端页面开发',
      '应用监测模块集成',
      '网关路由与服务注册'
    ]
  },
  {
    version: 'v0.1.0',
    date: '2025-10',
    title: '项目启动',
    type: 'info',
    hollow: true,
    items: [
      '项目架构设计与技术选型',
      '基础框架搭建',
      '数据库设计'
    ]
  }
])
</script>

<style scoped>
.about-page {
  width: 100%;
  min-height: 100vh;
  background: #f5f7fa;
  overflow-x: hidden;
}

/* Hero - 全屏展开 */
.hero-section {
  width: 100%;
  min-height: 420px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 100px 60px 80px;
  text-align: center;
  color: #fff;
  position: relative;
  overflow: hidden;
}

.hero-section::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -10%;
  width: 500px;
  height: 500px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 50%;
}

.hero-section::after {
  content: '';
  position: absolute;
  bottom: -30%;
  right: -5%;
  width: 400px;
  height: 400px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 50%;
}

.hero-content {
  position: relative;
  z-index: 1;
}

.hero-logo-img {
  width: 88px;
  height: 88px;
  margin-bottom: 24px;
  filter: brightness(10);
}

.hero-title {
  font-size: 48px;
  font-weight: 800;
  margin: 0 0 10px;
  letter-spacing: 4px;
}

.hero-subtitle {
  font-size: 17px;
  opacity: 0.85;
  margin: 0 0 18px;
  letter-spacing: 2px;
  font-weight: 300;
}

.hero-desc {
  font-size: 15px;
  opacity: 0.7;
  margin: 0 auto 28px;
  max-width: 640px;
  line-height: 1.8;
}

.hero-version {
  display: flex;
  gap: 12px;
  justify-content: center;
}

/* Stats - 全宽浮动卡片 */
.stats-section {
  width: 100%;
  max-width: 1200px;
  margin: -48px auto 0;
  padding: 0 48px;
  position: relative;
  z-index: 2;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: #fff;
  border-radius: 18px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.stat-item {
  padding: 36px 20px;
  text-align: center;
  border-right: 1px solid #f0f2f5;
  transition: background 0.3s;
}

.stat-item:hover {
  background: #fafbfc;
}

.stat-item:last-child {
  border-right: none;
}

.stat-value {
  font-size: 36px;
  font-weight: 800;
  color: #303133;
  margin-bottom: 6px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  letter-spacing: 1px;
}

/* Section title */
.section-title {
  text-align: center;
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 40px;
  position: relative;
}

.section-title::after {
  content: '';
  display: block;
  width: 44px;
  height: 3px;
  background: linear-gradient(90deg, #667eea, #764ba2);
  border-radius: 2px;
  margin: 12px auto 0;
}

/* Features - 全宽 */
.features-section {
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
  padding: 72px 48px 48px;
}

.feature-card {
  background: #fff;
  border-radius: 14px;
  padding: 36px 28px;
  text-align: center;
  margin-bottom: 24px;
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  border: 1px solid #f0f2f5;
  height: 100%;
}

.feature-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 16px 32px rgba(0, 0, 0, 0.07);
  border-color: transparent;
}

.feature-icon {
  width: 60px;
  height: 60px;
  border-radius: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 18px;
}

.feature-title {
  font-size: 17px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 10px;
}

.feature-desc {
  font-size: 13px;
  color: #909399;
  line-height: 1.8;
  margin: 0;
}

/* Tech - 全宽背景 */
.tech-section {
  width: 100%;
  background: #fff;
  padding: 56px 48px 60px;
}

.tech-groups {
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 40px;
}

.tech-group-title {
  font-size: 15px;
  font-weight: 600;
  color: #606266;
  margin: 0 0 14px;
  padding-left: 4px;
}

.tech-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.tech-tag {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 18px;
  background: #f9fafb;
  border: 1px solid;
  border-radius: 22px;
  font-size: 13px;
  color: #303133;
  transition: all 0.25s;
  cursor: default;
}

.tech-tag:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.06);
}

.tech-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* Architecture - 全宽 */
.arch-section {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: 56px 48px 60px;
}

.arch-diagram {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.arch-layer {
  width: 100%;
  background: #fff;
  border-radius: 14px;
  padding: 22px 28px;
  border: 1px solid #e4e7ed;
  transition: box-shadow 0.3s;
}

.arch-layer:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
}

.arch-layer-label {
  font-size: 12px;
  font-weight: 700;
  color: #909399;
  text-transform: uppercase;
  letter-spacing: 3px;
  margin-bottom: 14px;
}

.arch-items {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.arch-item {
  padding: 8px 20px;
  background: color-mix(in srgb, var(--c) 10%, transparent);
  color: var(--c);
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  transition: all 0.25s;
}

.arch-item:hover {
  background: color-mix(in srgb, var(--c) 18%, transparent);
  transform: translateY(-1px);
}

.arch-arrow {
  font-size: 24px;
  color: #c0c4cc;
  line-height: 1;
}

/* Changelog - 全宽布局 */
.changelog-section {
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 56px 48px 60px;
}

.log-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px 24px;
  border: 1px solid #f0f2f5;
  transition: box-shadow 0.3s;
}

.log-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
}

.log-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.log-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.log-list {
  margin: 0;
  padding-left: 18px;
}

.log-list li {
  font-size: 13px;
  color: #606266;
  line-height: 2;
}

/* Footer - 全宽 */
.about-footer {
  width: 100%;
  text-align: center;
  padding: 48px 24px;
  color: #909399;
  font-size: 13px;
  border-top: 1px solid #e4e7ed;
  background: #fff;
}

.footer-sub {
  margin-top: 8px;
  font-size: 12px;
  opacity: 0.7;
}

/* Responsive */
@media (max-width: 1024px) {
  .tech-groups {
    grid-template-columns: 1fr;
    gap: 28px;
  }
  .features-section,
  .tech-section,
  .arch-section,
  .changelog-section {
    padding-left: 24px;
    padding-right: 24px;
  }
  .stats-section {
    padding: 0 24px;
  }
}

@media (max-width: 768px) {
  .hero-title { font-size: 32px; letter-spacing: 2px; }
  .hero-section { padding: 72px 24px 64px; min-height: 320px; }
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
  .stat-item:nth-child(2) { border-right: none; }
  .stat-value { font-size: 28px; }
  .arch-items { flex-direction: column; }
  .section-title { font-size: 24px; }
}
</style>
