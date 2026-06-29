<!--
  TraceTableView - 微服务调用链路追踪列表
  ===========================================================
  风格与 TraceTreeView 保持一致:
  - 顶部白底卡片化搜索栏
  - 中部追踪列表卡片
  - 内嵌节点详情面板 (左 icon + 服务名 + 状态 + 接口 + 关闭按钮)
  - 底部状态图例条
  字段遵循 SkyWalking / Pinpoint 微服务调用链标准
  ===========================================================
-->
<template>
  <div class="trace-view">
    <!-- ========== 搜索栏 (与 TraceTreeView 风格对齐) ========== -->
    <div class="search-bar">
      <el-input
        v-model="searchQuery"
        placeholder="输入服务名或Trace ID查询"
        clearable
        class="search-input"
        :prefix-icon="Search"
      />
      <el-select v-model="statusFilter" placeholder="状态筛选" clearable class="status-select">
        <el-option label="全部" value="" />
        <el-option label="正常" value="success" />
        <el-option label="失败" value="failure" />
        <el-option label="错误" value="error" />
        <el-option label="慢请求" value="slow" />
      </el-select>
      <el-select v-model="timeRange" placeholder="时间范围" clearable class="time-select">
        <el-option label="近 5 分钟" value="5m" />
        <el-option label="近 15 分钟" value="15m" />
        <el-option label="近 1 小时" value="1h" />
        <el-option label="近 6 小时" value="6h" />
        <el-option label="近 24 小时" value="24h" />
      </el-select>
      <el-button type="primary" :icon="Search" @click="fetchTraces">搜索</el-button>
      <el-button :icon="Refresh" @click="resetSearch">重置</el-button>
      <div class="toolbar-right">
        <el-tooltip content="刷新" placement="top">
          <el-button :icon="Refresh" circle @click="fetchTraces" />
        </el-tooltip>
      </div>
    </div>

    <!-- ========== 追踪列表卡片 ========== -->
    <el-card shadow="never" class="trace-card">
      <el-table
        :data="paginatedTraces"
        border
        stripe
        v-loading="loading"
        empty-text="暂无追踪数据"
        style="width: 100%"
      >
        <!-- Trace ID -->
        <el-table-column label="Trace ID" min-width="220" fixed="left" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="trace-id-text" :title="row.traceId" @click.stop="copyTraceId(row.traceId)">
              {{ row.traceId }}
            </span>
          </template>
        </el-table-column>

        <!-- 服务名 -->
        <el-table-column label="服务名" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="cell-service">{{ row.serviceName }}</span>
          </template>
        </el-table-column>

        <!-- 接口 (含 HTTP Method) -->
        <el-table-column label="接口" min-width="280" show-overflow-tooltip>
          <template #default="{ row }">
            <el-tag size="small" :type="methodTagType(row.method)" class="method-tag">
              {{ row.method }}
            </el-tag>
            <span class="detail-operation">{{ row.endpoint }}</span>
          </template>
        </el-table-column>

        <!-- 调用类型 -->
        <el-table-column label="调用类型" width="80" align="center">
          <template #default="{ row }">
            <span class="type-badge">{{ row.type }}</span>
          </template>
        </el-table-column>

        <!-- 状态 -->
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)" size="small" effect="dark">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>

        <!-- 耗时 -->
        <el-table-column prop="duration" label="耗时" width="100" align="right" sortable>
          <template #default="{ row }">
            <span :style="{ color: STATUS_COLORS[row.status] || STATUS_COLORS.normal, fontWeight: 'bold' }">
              {{ row.duration }}ms
            </span>
          </template>
        </el-table-column>

        <!-- 开始时间 -->
        <el-table-column label="开始时间" min-width="160">
          <template #default="{ row }">
            {{ formatTime(row.timestamp) }}
          </template>
        </el-table-column>

        <!-- Spans -->
        <el-table-column label="Spans" width="80" align="center">
          <template #default="{ row }">
            <span class="span-success">{{ row.spanStats?.success || 0 }}</span>
            <span class="span-divider">/</span>
            <span :class="{ 'span-failure': (row.spanStats?.failure || 0) > 0 }">
              {{ row.spanStats?.failure || 0 }}
            </span>
          </template>
        </el-table-column>

        <!-- 实例 -->
        <el-table-column prop="instance" label="实例" min-width="160" show-overflow-tooltip />

        <!-- 标签 -->
        <el-table-column label="标签" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.tags && row.tags.length" class="tags-text">
              {{ row.tags.map(t => t.label).join(' · ') }}
            </span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>

        <!-- 操作 -->
        <el-table-column label="操作" width="80" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click.stop="viewTraceDetail(row)">
              {{ selectedTrace?.traceId === row.traceId && showDetail ? '收起' : '详情' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredTraces.length"
          layout="total, sizes, prev, pager, next, jumper"
          background
        />
      </div>
    </el-card>

    <!-- ========== 详情面板 (结构对齐 TraceTreeView) ========== -->
    <transition name="el-fade-in-linear">
      <div v-if="showDetail && selectedTrace" class="detail-panel-wrapper">
        <el-card shadow="never" class="detail-card">
          <!-- 头部: icon + serviceName + status + endpoint + 关闭按钮 -->
          <div class="detail-header">
            <div class="detail-title">
              <el-icon class="detail-icon"><Document /></el-icon>
              <span class="detail-service-name">{{ selectedTrace.serviceName }}</span>
              <el-tag :type="getStatusTagType(selectedTrace.status)" size="small" effect="dark">
                {{ getStatusText(selectedTrace.status) }}
              </el-tag>
              <span class="detail-operation">{{ selectedTrace.endpoint }}</span>
            </div>
            <el-button :icon="Close" circle size="small" @click="closeDetail" title="关闭详情" />
          </div>

          <div class="detail-body">
            <!-- 基本信息 -->
            <el-descriptions :column="4" border size="small" class="detail-desc">
              <el-descriptions-item label="Trace ID">
                <span class="span-id">{{ selectedTrace.traceId }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="耗时">
                <span :style="{ color: STATUS_COLORS[selectedTrace.status] || STATUS_COLORS.normal, fontWeight: 'bold' }">
                  {{ selectedTrace.duration }}ms
                </span>
              </el-descriptions-item>
              <el-descriptions-item label="Span 数">
                {{ selectedTrace.segments?.length || 0 }}
              </el-descriptions-item>
              <el-descriptions-item label="开始时间">
                {{ formatTime(selectedTrace.timestamp) }}
              </el-descriptions-item>
              <el-descriptions-item label="入口服务">
                {{ selectedTrace.serviceName }}
              </el-descriptions-item>
              <el-descriptions-item label="调用类型">
                <el-tag size="small" :type="methodTagType(selectedTrace.method)" class="method-tag-inline">
                  {{ selectedTrace.method }}
                </el-tag>
                <span class="type-badge">{{ selectedTrace.type }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="实例">{{ selectedTrace.instance }}</el-descriptions-item>
              <el-descriptions-item label="状态描述" :span="4">
                {{ getStatusDescription(selectedTrace) }}
              </el-descriptions-item>
            </el-descriptions>

            <!-- 日志区域 -->
            <div class="detail-logs">
              <div class="logs-header">
                <h4 class="logs-title">
                  <el-icon><Tickets /></el-icon>
                  <span>执行日志</span>
                </h4>
                <div class="logs-meta">
                  <el-radio-group v-model="logFilter" size="small">
                    <el-radio-button value="all">全部</el-radio-button>
                    <el-radio-button value="INFO">INFO</el-radio-button>
                    <el-radio-button value="WARN">WARN</el-radio-button>
                    <el-radio-button value="ERROR">ERROR</el-radio-button>
                  </el-radio-group>
                  <el-tag size="small" type="info" class="logs-count">
                    共 {{ filteredLogs.length }} 条
                  </el-tag>
                </div>
              </div>
              <el-table
                :data="filteredLogs"
                size="small"
                stripe
                border
                max-height="220"
                empty-text="暂无日志"
                class="logs-table"
              >
                <el-table-column type="index" label="#" width="50" align="center" />
                <el-table-column prop="time" label="时间" width="170" />
                <el-table-column prop="level" label="级别" width="90" align="center">
                  <template #default="{ row }">
                    <el-tag :type="getLogLevelTagType(row.level)" size="small" effect="plain">
                      {{ row.level }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="message" label="日志内容" show-overflow-tooltip />
              </el-table>
            </div>

            <!-- 调用链时间线 -->
            <div class="detail-logs">
              <div class="logs-header">
                <h4 class="logs-title">
                  <el-icon><Share /></el-icon>
                  <span>调用链时间线</span>
                </h4>
              </div>
              <div class="spans-tree">
                <div
                  v-for="(segment, index) in hierarchicalSegments"
                  :key="segment.spanId || index"
                  class="span-item"
                  :class="{ 'span-error': segment.status !== 'success' }"
                  :style="{ paddingLeft: `${(segment.depth || 0) * 20 + 12}px` }"
                >
                  <span class="span-idx">{{ index + 1 }}</span>
                  <span class="span-op">
                    <span class="span-service">{{ segment.serviceName }}</span>
                    <span class="detail-operation">{{ segment.operationName }}</span>
                  </span>
                  <span class="span-dur">
                    <span :style="{ color: STATUS_COLORS[segment.status] || STATUS_COLORS.normal, fontWeight: 600 }">
                      {{ segment.duration }}ms
                    </span>
                  </span>
                  <el-tag size="small" :type="segment.status === 'success' ? 'success' : 'danger'">
                    {{ segment.status === 'success' ? '成功' : '失败' }}
                  </el-tag>
                  <div v-if="segment.error" class="span-error-msg">{{ segment.error }}</div>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </div>
    </transition>

    <!-- ========== 图例/统计条 (与 TraceTreeView 风格对齐) ========== -->
    <div class="legend-bar">
      <div class="legend-item">
        <span class="legend-dot success"></span>
        <span>正常 {{ stats.success }}</span>
      </div>
      <div class="legend-item">
        <span class="legend-dot slow"></span>
        <span>慢请求 {{ stats.slow }}</span>
      </div>
      <div class="legend-item">
        <span class="legend-dot error"></span>
        <span>错误 {{ stats.failure }}</span>
      </div>
      <div class="legend-info">
        <span>提示: 点击行内的"详情"查看完整调用链与执行日志</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Refresh, Document, Tickets, Share, Close } from '@element-plus/icons-vue'

// ====================== 状态颜色常量 (与 TraceTreeView 一致) ======================
const STATUS_COLORS = {
  success: '#67c23a',
  failure: '#f56c6c',
  error: '#f56c6c',
  slow: '#e6a23c',
  normal: '#909399',
  disabled: '#c0c4cc'
}

// ====================== Mock 链路数据 (SkyWalking 风格字段) ======================
const mockTraces = [
  {
    traceId: '7d8f9c4a2b1e8f5d3c6a9b2e1f4d8c7a',
    serviceName: 'api-gateway',
    endpoint: '/api/v1/orders',
    method: 'POST',
    type: 'HTTP',
    instance: 'api-gateway-7d8f9c-xq2kp',
    duration: 1580,
    status: 'success',
    timestamp: '2025-06-15T14:30:00Z',
    tags: [
      { label: 'http.method=POST' },
      { label: 'http.status=200' },
      { label: 'region=us-east-1' }
    ],
    spanStats: { success: 17, failure: 1 },
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'api-gateway', operationName: 'POST /api/v1/orders', duration: 1580, status: 'success', startTime: '2025-06-15T14:30:00.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'auth-service', operationName: 'validateToken', duration: 45, status: 'success', startTime: '2025-06-15T14:30:00.010Z' },
      { spanId: '3', parentSpanId: '2', serviceName: 'redis', operationName: 'GET session:token', duration: 3, status: 'success', startTime: '2025-06-15T14:30:00.012Z' },
      { spanId: '4', parentSpanId: '1', serviceName: 'order-service', operationName: 'createOrder', duration: 1200, status: 'success', startTime: '2025-06-15T14:30:00.060Z' },
      { spanId: '5', parentSpanId: '4', serviceName: 'user-service', operationName: 'getUserInfo', duration: 80, status: 'success', startTime: '2025-06-15T14:30:00.070Z' },
      { spanId: '6', parentSpanId: '5', serviceName: 'mysql', operationName: 'SELECT users', duration: 25, status: 'success', startTime: '2025-06-15T14:30:00.075Z' },
      { spanId: '7', parentSpanId: '4', serviceName: 'inventory-service', operationName: 'checkStock', duration: 150, status: 'success', startTime: '2025-06-15T14:30:00.160Z' },
      { spanId: '8', parentSpanId: '7', serviceName: 'mysql', operationName: 'SELECT stock FROM products', duration: 30, status: 'success', startTime: '2025-06-15T14:30:00.165Z' },
      { spanId: '9', parentSpanId: '7', serviceName: 'redis', operationName: 'GET stock:cache', duration: 5, status: 'success', startTime: '2025-06-15T14:30:00.200Z' },
      { spanId: '10', parentSpanId: '4', serviceName: 'payment-service', operationName: 'processPayment', duration: 650, status: 'success', startTime: '2025-06-15T14:30:00.320Z' },
      { spanId: '11', parentSpanId: '10', serviceName: 'risk-control', operationName: 'checkRisk', duration: 120, status: 'success', startTime: '2025-06-15T14:30:00.330Z' },
      { spanId: '12', parentSpanId: '11', serviceName: 'ml-service', operationName: 'predict', duration: 80, status: 'success', startTime: '2025-06-15T14:30:00.335Z' },
      { spanId: '13', parentSpanId: '10', serviceName: 'bank-gateway', operationName: 'transfer', duration: 450, status: 'success', startTime: '2025-06-15T14:30:00.460Z' },
      { spanId: '14', parentSpanId: '13', serviceName: 'http-client', operationName: 'POST https://bank.com/api', duration: 420, status: 'success', startTime: '2025-06-15T14:30:00.465Z' },
      { spanId: '15', parentSpanId: '4', serviceName: 'mysql', operationName: 'INSERT INTO orders', duration: 45, status: 'success', startTime: '2025-06-15T14:30:00.980Z' },
      { spanId: '16', parentSpanId: '1', serviceName: 'notification-service', operationName: 'sendNotification', duration: 200, status: 'success', startTime: '2025-06-15T14:30:01.280Z' },
      { spanId: '17', parentSpanId: '16', serviceName: 'kafka', operationName: 'produce:order-events', duration: 15, status: 'success', startTime: '2025-06-15T14:30:01.285Z' },
      { spanId: '18', parentSpanId: '16', serviceName: 'sms-gateway', operationName: 'sendSMS', duration: 180, status: 'failure', startTime: '2025-06-15T14:30:01.300Z', error: 'SMS gateway timeout' }
    ]
  },
  {
    traceId: '9f3b6d2c8a1e4f7c5b9d0a2e8c6f4b1d',
    serviceName: 'api-gateway',
    endpoint: '/api/v1/auth/login',
    method: 'POST',
    type: 'HTTP',
    instance: 'api-gateway-7d8f9c-xq2kp',
    duration: 2890,
    status: 'failure',
    timestamp: '2025-06-15T14:25:30Z',
    tags: [
      { label: 'http.method=POST' },
      { label: 'http.status=500' },
      { label: 'error.kind=AuthError' }
    ],
    spanStats: { success: 7, failure: 3 },
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'api-gateway', operationName: 'POST /api/v1/auth/login', duration: 2890, status: 'failure', startTime: '2025-06-15T14:25:30.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'auth-service', operationName: 'login', duration: 2850, status: 'failure', startTime: '2025-06-15T14:25:30.020Z', error: 'Invalid credentials after 3 attempts' },
      { spanId: '3', parentSpanId: '2', serviceName: 'user-service', operationName: 'findByUsername', duration: 60, status: 'success', startTime: '2025-06-15T14:25:30.025Z' },
      { spanId: '4', parentSpanId: '3', serviceName: 'mysql', operationName: 'SELECT * FROM users', duration: 35, status: 'success', startTime: '2025-06-15T14:25:30.030Z' },
      { spanId: '5', parentSpanId: '2', serviceName: 'crypto-service', operationName: 'verifyPassword', duration: 200, status: 'failure', startTime: '2025-06-15T14:25:30.090Z', error: 'Password mismatch' },
      { spanId: '6', parentSpanId: '5', serviceName: 'bcrypt', operationName: 'compare', duration: 180, status: 'success', startTime: '2025-06-15T14:25:30.095Z' },
      { spanId: '7', parentSpanId: '2', serviceName: 'rate-limiter', operationName: 'checkLimit', duration: 15, status: 'success', startTime: '2025-06-15T14:25:30.300Z' },
      { spanId: '8', parentSpanId: '7', serviceName: 'redis', operationName: 'INCR login:attempts', duration: 5, status: 'success', startTime: '2025-06-15T14:25:30.302Z' },
      { spanId: '9', parentSpanId: '2', serviceName: 'audit-service', operationName: 'logFailedLogin', duration: 50, status: 'success', startTime: '2025-06-15T14:25:30.320Z' },
      { spanId: '10', parentSpanId: '9', serviceName: 'elasticsearch', operationName: 'INDEX audit-logs', duration: 40, status: 'success', startTime: '2025-06-15T14:25:30.325Z' }
    ]
  },
  {
    traceId: 'c4e2a1b8d6f3c9e5a7b1d4f8c2e6a9b3',
    serviceName: 'scheduler',
    endpoint: '/jobs/daily-report',
    method: 'JOB',
    type: 'JOB',
    instance: 'scheduler-node-1-prod',
    duration: 5200,
    status: 'slow',
    timestamp: '2025-06-15T02:00:00Z',
    tags: [
      { label: 'job.type=batch' },
      { label: 'env=production' }
    ],
    spanStats: { success: 15, failure: 0 },
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'scheduler', operationName: 'JOB /jobs/daily-report', duration: 5200, status: 'success', startTime: '2025-06-15T02:00:00.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'report-service', operationName: 'generateDailyReport', duration: 5100, status: 'success', startTime: '2025-06-15T02:00:00.050Z' },
      { spanId: '3', parentSpanId: '2', serviceName: 'data-aggregator', operationName: 'aggregateMetrics', duration: 2500, status: 'success', startTime: '2025-06-15T02:00:00.100Z' },
      { spanId: '4', parentSpanId: '3', serviceName: 'clickhouse', operationName: 'SELECT metrics GROUP BY date', duration: 1800, status: 'success', startTime: '2025-06-15T02:00:00.110Z' },
      { spanId: '5', parentSpanId: '3', serviceName: 'redis', operationName: 'MGET cache:metrics', duration: 50, status: 'success', startTime: '2025-06-15T02:00:01.920Z' },
      { spanId: '6', parentSpanId: '2', serviceName: 'chart-service', operationName: 'renderCharts', duration: 1200, status: 'success', startTime: '2025-06-15T02:00:02.650Z' },
      { spanId: '7', parentSpanId: '6', serviceName: 'image-processor', operationName: 'generatePNG', duration: 800, status: 'success', startTime: '2025-06-15T02:00:02.660Z' },
      { spanId: '8', parentSpanId: '7', serviceName: 'canvas-renderer', operationName: 'draw', duration: 600, status: 'success', startTime: '2025-06-15T02:00:02.670Z' },
      { spanId: '9', parentSpanId: '2', serviceName: 'pdf-service', operationName: 'generatePDF', duration: 900, status: 'success', startTime: '2025-06-15T02:00:03.900Z' },
      { spanId: '10', parentSpanId: '9', serviceName: 'html-renderer', operationName: 'renderTemplate', duration: 300, status: 'success', startTime: '2025-06-15T02:00:03.910Z' },
      { spanId: '11', parentSpanId: '9', serviceName: 'puppeteer', operationName: 'printToPDF', duration: 500, status: 'success', startTime: '2025-06-15T02:00:04.220Z' },
      { spanId: '12', parentSpanId: '2', serviceName: 'storage-service', operationName: 'uploadReport', duration: 400, status: 'success', startTime: '2025-06-15T02:00:04.850Z' },
      { spanId: '13', parentSpanId: '12', serviceName: 'oss-client', operationName: 'PUT reports/daily.pdf', duration: 350, status: 'success', startTime: '2025-06-15T02:00:04.860Z' },
      { spanId: '14', parentSpanId: '1', serviceName: 'email-service', operationName: 'sendReportEmail', duration: 80, status: 'success', startTime: '2025-06-15T02:00:05.160Z' },
      { spanId: '15', parentSpanId: '14', serviceName: 'smtp-client', operationName: 'send', duration: 60, status: 'success', startTime: '2025-06-15T02:00:05.165Z' }
    ]
  },
  {
    traceId: 'a1b4d7c2e8f3b6d9c5a2e7f1b4d8c3e6',
    serviceName: 'api-gateway',
    endpoint: '/api/v1/products/search',
    method: 'GET',
    type: 'HTTP',
    instance: 'api-gateway-7d8f9c-pv3mn',
    duration: 320,
    status: 'success',
    timestamp: '2025-06-15T14:28:15Z',
    tags: [
      { label: 'http.method=GET' },
      { label: 'http.status=200' },
      { label: 'cache=hit' }
    ],
    spanStats: { success: 6, failure: 0 },
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'api-gateway', operationName: 'GET /api/v1/products/search', duration: 320, status: 'success', startTime: '2025-06-15T14:28:15.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'search-service', operationName: 'searchProducts', duration: 280, status: 'success', startTime: '2025-06-15T14:28:15.020Z' },
      { spanId: '3', parentSpanId: '2', serviceName: 'elasticsearch', operationName: 'search:products', duration: 150, status: 'success', startTime: '2025-06-15T14:28:15.030Z' },
      { spanId: '4', parentSpanId: '2', serviceName: 'redis', operationName: 'GET search:cache:keyword', duration: 8, status: 'success', startTime: '2025-06-15T14:28:15.025Z' },
      { spanId: '5', parentSpanId: '2', serviceName: 'recommend-service', operationName: 'getRecommendations', duration: 100, status: 'success', startTime: '2025-06-15T14:28:15.190Z' },
      { spanId: '6', parentSpanId: '5', serviceName: 'ml-ranking', operationName: 'rank', duration: 80, status: 'success', startTime: '2025-06-15T14:28:15.195Z' }
    ]
  },
  {
    traceId: 'e7c3b9d5a1f8e2c6b4d7f1a3e8c5b2d9',
    serviceName: 'api-gateway',
    endpoint: '/api/v1/files/upload',
    method: 'POST',
    type: 'HTTP',
    instance: 'api-gateway-7d8f9c-xq2kp',
    duration: 2100,
    status: 'success',
    timestamp: '2025-06-15T14:15:00Z',
    tags: [
      { label: 'http.method=POST' },
      { label: 'http.status=200' },
      { label: 'file.type=image' }
    ],
    spanStats: { success: 11, failure: 0 },
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'api-gateway', operationName: 'POST /api/v1/files/upload', duration: 2100, status: 'success', startTime: '2025-06-15T14:15:00.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'file-service', operationName: 'uploadFile', duration: 2050, status: 'success', startTime: '2025-06-15T14:15:00.030Z' },
      { spanId: '3', parentSpanId: '2', serviceName: 'virus-scanner', operationName: 'scanFile', duration: 500, status: 'success', startTime: '2025-06-15T14:15:00.040Z' },
      { spanId: '4', parentSpanId: '3', serviceName: 'clamav', operationName: 'scan', duration: 480, status: 'success', startTime: '2025-06-15T14:15:00.045Z' },
      { spanId: '5', parentSpanId: '2', serviceName: 'image-processor', operationName: 'processImage', duration: 800, status: 'success', startTime: '2025-06-15T14:15:00.550Z' },
      { spanId: '6', parentSpanId: '5', serviceName: 'thumbnail-generator', operationName: 'createThumbnails', duration: 400, status: 'success', startTime: '2025-06-15T14:15:00.560Z' },
      { spanId: '7', parentSpanId: '6', serviceName: 'imagemagick', operationName: 'resize', duration: 350, status: 'success', startTime: '2025-06-15T14:15:00.565Z' },
      { spanId: '8', parentSpanId: '5', serviceName: 'metadata-extractor', operationName: 'extractExif', duration: 100, status: 'success', startTime: '2025-06-15T14:15:00.970Z' },
      { spanId: '9', parentSpanId: '2', serviceName: 'storage-service', operationName: 'storeFile', duration: 600, status: 'success', startTime: '2025-06-15T14:15:01.400Z' },
      { spanId: '10', parentSpanId: '9', serviceName: 'oss-client', operationName: 'PUT files/images/xxx.jpg', duration: 550, status: 'success', startTime: '2025-06-15T14:15:01.410Z' },
      { spanId: '11', parentSpanId: '2', serviceName: 'mysql', operationName: 'INSERT INTO files', duration: 30, status: 'success', startTime: '2025-06-15T14:15:02.020Z' }
    ]
  },
  {
    traceId: 'b2d5e8c1a4f7b3d6e9c2a5f8b1d4e7c0',
    serviceName: 'payment-service',
    endpoint: '/api/v1/payments/refund',
    method: 'POST',
    type: 'HTTP',
    instance: 'payment-service-3a4b5c-mq1zr',
    duration: 4200,
    status: 'error',
    timestamp: '2025-06-15T13:50:00Z',
    tags: [
      { label: 'http.method=POST' },
      { label: 'http.status=500' },
      { label: 'error.kind=DatabaseError' },
      { label: 'retry=2' }
    ],
    spanStats: { success: 4, failure: 3 },
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'payment-service', operationName: 'POST /api/v1/payments/refund', duration: 4200, status: 'error', startTime: '2025-06-15T13:50:00.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'order-service', operationName: 'getOrder', duration: 80, status: 'success', startTime: '2025-06-15T13:50:00.020Z' },
      { spanId: '3', parentSpanId: '1', serviceName: 'bank-gateway', operationName: 'refund', duration: 3800, status: 'error', startTime: '2025-06-15T13:50:00.110Z', error: 'Bank API timeout' },
      { spanId: '4', parentSpanId: '3', serviceName: 'http-client', operationName: 'POST https://bank.com/refund', duration: 3700, status: 'error', startTime: '2025-06-15T13:50:00.120Z' },
      { spanId: '5', parentSpanId: '1', serviceName: 'mysql', operationName: 'UPDATE payments SET status=refunded', duration: 200, status: 'error', startTime: '2025-06-15T13:50:03.920Z', error: 'Deadlock found when trying to get lock' },
      { spanId: '6', parentSpanId: '1', serviceName: 'notification-service', operationName: 'sendRefundNotify', duration: 100, status: 'success', startTime: '2025-06-15T13:50:04.140Z' },
      { spanId: '7', parentSpanId: '6', serviceName: 'kafka', operationName: 'produce:refund-events', duration: 20, status: 'success', startTime: '2025-06-15T13:50:04.150Z' }
    ]
  },
  {
    traceId: 'f1a8c5d2b9e4a7c1f6b3d8e5a2c9f4b7',
    serviceName: 'product-service',
    endpoint: '/api/v1/products/hot',
    method: 'GET',
    type: 'HTTP',
    instance: 'product-service-9k2jd-wr5tn',
    duration: 85,
    status: 'success',
    timestamp: '2025-06-15T14:35:20Z',
    tags: [
      { label: 'http.method=GET' },
      { label: 'http.status=200' },
      { label: 'cache=hit' }
    ],
    spanStats: { success: 4, failure: 0 },
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'product-service', operationName: 'GET /api/v1/products/hot', duration: 85, status: 'success', startTime: '2025-06-15T14:35:20.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'redis', operationName: 'MGET hot:products', duration: 5, status: 'success', startTime: '2025-06-15T14:35:20.010Z' },
      { spanId: '3', parentSpanId: '1', serviceName: 'recommend-service', operationName: 'getHotRanking', duration: 70, status: 'success', startTime: '2025-06-15T14:35:20.020Z' },
      { spanId: '4', parentSpanId: '3', serviceName: 'redis', operationName: 'GET ranking:cache', duration: 3, status: 'success', startTime: '2025-06-15T14:35:20.025Z' }
    ]
  }
]

// ====================== 响应式状态 ======================
const traces = ref([])
const searchQuery = ref('')
const statusFilter = ref('')
const timeRange = ref('')
const selectedTrace = ref(null)
const currentPage = ref(1)
const pageSize = ref(10)
const loading = ref(false)

const showDetail = ref(false)
const detailLogs = ref([])
const logFilter = ref('all')

// ====================== 计算属性 ======================
const filteredTraces = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return traces.value.filter(t => {
    const matchQuery = !q
      || t.traceId.toLowerCase().includes(q)
      || t.serviceName.toLowerCase().includes(q)
      || (t.endpoint || '').toLowerCase().includes(q)
      || (t.instance || '').toLowerCase().includes(q)
    const matchStatus = !statusFilter.value || t.status === statusFilter.value
    return matchQuery && matchStatus
  })
})

const paginatedTraces = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredTraces.value.slice(start, start + pageSize.value)
})

const stats = computed(() => {
  const r = { success: 0, failure: 0, slow: 0 }
  filteredTraces.value.forEach(t => {
    if (t.status === 'success') r.success += 1
    else if (t.status === 'failure' || t.status === 'error') r.failure += 1
    else if (t.status === 'slow') r.slow += 1
  })
  return r
})

const hierarchicalSegments = computed(() => {
  if (!selectedTrace.value?.segments) return []
  const segments = selectedTrace.value.segments
  const result = []
  const walk = (parentId, depth) => {
    segments.filter(s => s.parentSpanId === parentId).forEach(seg => {
      result.push({ ...seg, depth })
      walk(seg.spanId, depth + 1)
    })
  }
  walk(null, 0)
  return result
})

const filteredLogs = computed(() => {
  if (logFilter.value === 'all') return detailLogs.value
  return detailLogs.value.filter(log => log.level === logFilter.value)
})

// ====================== 辅助函数 ======================
const formatTime = (timestamp) => {
  if (!timestamp) return '-'
  const d = new Date(timestamp)
  if (isNaN(d.getTime())) return timestamp
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

const getStatusTagType = (status) => {
  const map = { success: 'success', failure: 'danger', error: 'danger', slow: 'warning', normal: 'info', disabled: 'info' }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = { success: '正常', failure: '失败', error: '错误', slow: '慢请求', normal: '正常', disabled: '禁用' }
  return map[status] || '未知'
}

const methodTagType = (method) => {
  const map = { GET: '', POST: 'primary', PUT: 'warning', DELETE: 'danger', JOB: 'info' }
  return map[method] ?? 'info'
}

const getLogLevelTagType = (level) => {
  const map = { INFO: 'info', WARN: 'warning', ERROR: 'danger', DEBUG: '', FATAL: 'danger' }
  return map[level] ?? 'info'
}

const getStatusDescription = (trace) => {
  if (!trace) return ''
  const { status, duration, segments } = trace
  if (status === 'success') return `调用链路共 ${segments?.length || 0} 个 span, 总耗时 ${duration}ms, 全部执行成功, 性能正常`
  if (status === 'failure') return `调用链路在执行过程中出现失败, 总耗时 ${duration}ms, 请检查失败 span`
  if (status === 'error') return `调用链路发生严重错误, 总耗时 ${duration}ms 后异常退出, 需立即排查`
  if (status === 'slow') return `调用链路执行成功但耗时 ${duration}ms 较长, 建议优化关键路径`
  return `trace 状态: ${status || '未知'}`
}

// 根据 trace 生成 mock 执行日志 (与 TraceTreeView generateMockLogs 风格一致)
const generateMockLogs = (trace) => {
  if (!trace) return []
  const status = trace.status || 'normal'
  const op = trace.endpoint || (trace.segments?.[0]?.operationName) || 'unknown'
  const svc = trace.serviceName || 'unknown-service'
  const dur = trace.duration || 0
  const baseTime = trace.timestamp || new Date().toISOString()
  const templates = {
    success: [
      { level: 'INFO', message: `开始执行 ${op}` },
      { level: 'INFO', message: `服务 ${svc} 接收请求, 参数校验通过` },
      { level: 'DEBUG', message: `生成 trace_id=${trace.traceId}, 注入上下文` },
      { level: 'INFO', message: `共调度 ${trace.segments?.length || 0} 个 span, 总耗时 ${dur}ms` },
      { level: 'INFO', message: `所有 span 执行成功, 响应已返回 status=200` }
    ],
    failure: [
      { level: 'INFO', message: `开始执行 ${op}` },
      { level: 'WARN', message: `请求参数校验通过, 开始路由到下游服务` },
      { level: 'ERROR', message: `调用下游服务失败: connection timeout after 3000ms` },
      { level: 'ERROR', message: `java.net.SocketTimeoutException: Read timed out` },
      { level: 'ERROR', message: `回滚事务: undo log id=tx_${Date.now()}` },
      { level: 'ERROR', message: `${op} 执行失败, 响应 500 Internal Server Error` }
    ],
    error: [
      { level: 'INFO', message: `开始执行 ${op}` },
      { level: 'WARN', message: `关键路径出现异常, 正在执行熔断降级` },
      { level: 'ERROR', message: `java.lang.RuntimeException: 系统级异常` },
      { level: 'ERROR', message: `at ${svc}.process(${svc}.java:128)` },
      { level: 'ERROR', message: `触发告警规则: error_rate > 50% in 1min` },
      { level: 'FATAL', message: `${op} 异常退出, 响应 500` }
    ],
    slow: [
      { level: 'INFO', message: `开始执行 ${op}` },
      { level: 'WARN', message: `服务 ${svc} 检测到慢调用, 当前耗时 ${Math.round(dur * 0.6)}ms` },
      { level: 'WARN', message: `数据库查询耗时异常: 建议增加索引` },
      { level: 'WARN', message: `${op} 最终完成, 总耗时 ${dur}ms (超过阈值 1000ms)` },
      { level: 'INFO', message: `响应已返回 status=200, 业务结果正常` }
    ],
    normal: [
      { level: 'INFO', message: `开始执行 ${op}` },
      { level: 'INFO', message: `${op} 完成, 耗时 ${dur}ms` }
    ]
  }
  const list = templates[status] || templates.normal
  return list.map((item, idx) => {
    const t = new Date(baseTime)
    t.setMilliseconds(t.getMilliseconds() + idx * Math.max(1, Math.floor(dur / list.length)))
    const pad = (n) => String(n).padStart(2, '0')
    const timeStr = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}.${String(t.getMilliseconds()).padStart(3, '0')}`
    return { id: `${trace.traceId}-log-${idx}`, time: timeStr, ...item }
  })
}

// ====================== 事件处理 ======================
const copyTraceId = async (traceId) => {
  try {
    await navigator.clipboard.writeText(traceId)
    ElMessage.success('Trace ID 已复制')
  } catch {
    ElMessage.error('复制失败')
  }
}

const closeDetail = () => {
  showDetail.value = false
  selectedTrace.value = null
  detailLogs.value = []
  logFilter.value = 'all'
}

const viewTraceDetail = (trace) => {
  // 切换: 同一个 trace 再次点击则收起
  if (selectedTrace.value?.traceId === trace.traceId && showDetail.value) {
    closeDetail()
    return
  }
  selectedTrace.value = trace
  detailLogs.value = generateMockLogs(trace)
  showDetail.value = true
}

const fetchTraces = () => {
  loading.value = true
  setTimeout(() => {
    traces.value = mockTraces
    currentPage.value = 1
    loading.value = false
  }, 300)
}

const resetSearch = () => {
  searchQuery.value = ''
  statusFilter.value = ''
  timeRange.value = ''
  currentPage.value = 1
}

onMounted(() => {
  fetchTraces()
})
</script>

<style scoped>
/* ====================== 外层容器 (与 TraceTreeView 一致) ====================== */
.trace-view {
  display: flex;
  flex-direction: column;
  gap: 16px;
  background-color: #f5f7fa;
}

/* ====================== 搜索栏 (与 TraceTreeView 一致) ====================== */
.search-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.search-input {
  width: 280px;
}

.status-select,
.time-select {
  width: 140px;
}

.toolbar-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* ====================== 列表卡片 ====================== */
.trace-card {
  border-radius: 8px;
}

.trace-card :deep(.el-card__body) {
  padding: 16px 18px;
}

/* ====================== 表格单元格通用 ====================== */
.cell-service {
  font-weight: 500;
  color: #303133;
}

.detail-operation {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 12px;
  color: #606266;
  margin-left: 6px;
}

.method-tag {
  vertical-align: middle;
}

.method-tag-inline {
  vertical-align: middle;
  margin-right: 4px;
}

.type-badge {
  display: inline-block;
  padding: 1px 6px;
  font-size: 11px;
  background: #f0f2f5;
  border-radius: 3px;
  color: #606266;
  font-family: 'Consolas', 'Monaco', monospace;
}

.trace-id-text {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 12px;
  color: #409eff;
  cursor: pointer;
}

.trace-id-text:hover {
  text-decoration: underline;
  color: #66b1ff;
}

.tags-text {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  color: #909399;
}

.text-muted {
  color: #c0c4cc;
}

.span-success { color: #67c23a; }
.span-divider { color: #c0c4cc; margin: 0 3px; }
.span-failure { color: #f56c6c; font-weight: 600; }

/* ====================== 分页 ====================== */
.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

/* ====================== 详情面板 (与 TraceTreeView 一致) ====================== */
.detail-panel-wrapper {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  margin-top: 0;
  animation: detailSlideIn 0.3s ease-out;
}

@keyframes detailSlideIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.detail-card {
  border-radius: 8px;
}

.detail-card :deep(.el-card__body) {
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-card :deep(.el-tabs__header) {
  margin-bottom: 8px;
}

/* 详情面板改用 logs-header 结构, 取消 el-tabs 容器 */
.detail-card .detail-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid #ebeef5;
  flex-shrink: 0;
}

.detail-title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.detail-icon {
  font-size: 18px;
  color: #409eff;
  flex-shrink: 0;
}

.detail-service-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  flex-shrink: 0;
}

.span-id {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 12px;
  color: #606266;
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 3px;
}

.detail-desc :deep(.el-descriptions__label) {
  width: 90px;
  color: #909399;
  font-weight: 500;
}

.detail-desc :deep(.el-descriptions__content) {
  font-size: 13px;
}

/* ====================== 日志区域 ====================== */
.detail-logs {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.logs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0;
  flex-shrink: 0;
}

.logs-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.logs-title .el-icon {
  color: #409eff;
  font-size: 16px;
}

.logs-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logs-count {
  font-weight: 500;
}

.logs-table {
  font-size: 12px;
  width: 100%;
}

.logs-table :deep(.el-table__header) th {
  background-color: #fafafa;
  color: #606266;
  font-weight: 600;
  font-size: 12px;
  padding: 6px 0;
}

.logs-table :deep(.el-table__row) {
  font-size: 12px;
}

.logs-table :deep(.el-table__cell) {
  padding: 4px 0;
}

/* 日志消息列允许换行 (项目规范) */
.logs-table :deep(.el-table__cell .cell) {
  word-break: break-word;
  white-space: pre-wrap;
  line-height: 1.5;
}

/* ====================== 调用链 Span Tree ====================== */
.spans-tree {
  font-size: 13px;
}

.span-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  border-bottom: 1px dashed #ebeef5;
}

.span-item:hover {
  background: #fafbfc;
}

.span-idx {
  display: inline-block;
  width: 22px;
  height: 22px;
  background: #f0f2f5;
  color: #606266;
  border-radius: 50%;
  text-align: center;
  line-height: 22px;
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
}

.span-error .span-idx {
  background: #fef0f0;
  color: #f56c6c;
}

.span-op {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

.span-service {
  font-weight: 500;
  color: #303133;
}

.span-dur {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  min-width: 80px;
  text-align: right;
}

.span-error-msg {
  flex-basis: 100%;
  padding: 4px 10px;
  background: #fef0f0;
  color: #f56c6c;
  font-size: 12px;
  border-radius: 3px;
  margin-top: 4px;
}

/* ====================== 图例条 (与 TraceTreeView 一致) ====================== */
.legend-bar {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 12px 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  font-size: 13px;
  color: #606266;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.legend-dot.success { background-color: #67c23a; }
.legend-dot.slow { background-color: #e6a23c; }
.legend-dot.error { background-color: #f56c6c; }

.legend-info {
  margin-left: auto;
  color: #909399;
  font-size: 12px;
}
</style>
