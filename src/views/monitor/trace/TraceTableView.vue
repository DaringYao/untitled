<template>
  <div class="trace-table-view">
    <!-- 搜索栏 -->
    <el-row :gutter="16" class="search-bar">
      <el-col :span="6">
        <el-input v-model="searchQuery" placeholder="输入服务名或 Trace ID" clearable prefix-icon="Search" />
      </el-col>
      <el-col :span="4">
        <el-select v-model="statusFilter" placeholder="状态筛选" clearable>
          <el-option label="全部" value="" />
          <el-option label="成功" value="success" />
          <el-option label="失败" value="failure" />
        </el-select>
      </el-col>
      <el-col :span="2">
        <el-button type="primary" @click="fetchTraces">搜索</el-button>
      </el-col>
      <el-col :span="2">
        <el-button @click="resetSearch">重置</el-button>
      </el-col>
    </el-row>

    <!-- 追踪列表 -->
    <el-card shadow="never" class="table-card">
      <el-table 
        :data="paginatedTraces" 
        border 
        stripe
        highlight-current-row
        :header-cell-style="{ background: '#f5f7fa', color: '#606266' }"
        style="width: 100%"
      >
        <el-table-column prop="traceId" label="Trace ID" min-width="200">
          <template #default="{ row }">
            <span class="trace-id" @click="copyTraceId(row.traceId)">{{ row.traceId }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="serviceName" label="入口服务" min-width="150" />
        <el-table-column prop="duration" label="耗时" width="120" sortable>
          <template #default="{ row }">
            <span :class="getDurationClass(row.duration)">{{ row.duration }}ms</span>
          </template>
        </el-table-column>
        <el-table-column prop="spanCount" label="Span数" width="100" align="center">
          <template #default="{ row }">
            <el-tag size="small" type="info">{{ row.segments?.length || 0 }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'success' ? 'success' : 'danger'" effect="light">
              {{ row.status === 'success' ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="timestamp" label="时间" width="180">
          <template #default="{ row }">
            {{ formatTime(row.timestamp) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="viewTraceDetail(row)">详情</el-button>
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

    <!-- 追踪详情对话框 -->
    <el-dialog v-model="showDetailDialog" title="调用链详情" width="800px" top="5vh">
      <div v-if="selectedTrace" class="trace-detail">
        <div class="trace-header">
          <div class="trace-info">
            <div class="info-item">
              <span class="label">Trace ID</span>
              <span class="value trace-id" @click="copyTraceId(selectedTrace.traceId)">{{ selectedTrace.traceId }}</span>
            </div>
            <div class="info-item">
              <span class="label">总耗时</span>
              <span class="value" :class="getDurationClass(selectedTrace.duration)">{{ selectedTrace.duration }}ms</span>
            </div>
            <div class="info-item">
              <span class="label">Span 数量</span>
              <span class="value">{{ selectedTrace.segments?.length || 0 }}</span>
            </div>
            <div class="info-item">
              <span class="label">状态</span>
              <el-tag :type="selectedTrace.status === 'success' ? 'success' : 'danger'" size="small">
                {{ selectedTrace.status === 'success' ? '成功' : '失败' }}
              </el-tag>
            </div>
          </div>
        </div>

        <el-divider />

        <div class="segments-timeline">
          <div 
            v-for="(segment, index) in hierarchicalSegments" 
            :key="segment.spanId || index" 
            class="segment-item"
            :class="{ 'has-error': segment.status === 'failure' }"
            :style="{ marginLeft: `${segment.depth * 32}px` }"
          >
            <div class="segment-connector" v-if="segment.depth > 0">
              <span class="connector-line"></span>
              <span class="connector-dot"></span>
            </div>
            <div class="segment-index">{{ index + 1 }}</div>
            <div class="segment-content">
              <div class="segment-header">
                <span class="service-name">{{ segment.serviceName }}</span>
                <span class="operation-name">{{ segment.operationName }}</span>
              </div>
              <div class="segment-meta">
                <span>开始: {{ formatTime(segment.startTime) }}</span>
                <span :class="getDurationClass(segment.duration)">耗时: {{ segment.duration }}ms</span>
                <el-tag :type="segment.status === 'success' ? 'success' : 'danger'" size="small">
                  {{ segment.status === 'success' ? '成功' : '失败' }}
                </el-tag>
              </div>
              <div v-if="segment.error" class="segment-error">
                <el-icon><WarningFilled /></el-icon>
                {{ segment.error }}
              </div>
            </div>
            <div class="segment-bar">
              <div class="bar-fill" :style="getBarStyle(segment, selectedTrace)"></div>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { WarningFilled } from '@element-plus/icons-vue';

// ============== 模拟数据 ==============
const mockTraces = [
  {
    traceId: 'trace-order-001',
    serviceName: 'api-gateway',
    duration: 1580,
    status: 'success',
    timestamp: '2025-06-15T14:30:00Z',
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'api-gateway', operationName: 'POST /api/v1/orders', duration: 1580, status: 'success', startTime: '2025-06-15T14:30:00.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'auth-service', operationName: 'validateToken', duration: 45, status: 'success', startTime: '2025-06-15T14:30:00.010Z' },
      { spanId: '3', parentSpanId: '2', serviceName: 'redis', operationName: 'GET session:token', duration: 3, status: 'success', startTime: '2025-06-15T14:30:00.012Z' },
      { spanId: '4', parentSpanId: '1', serviceName: 'order-service', operationName: 'createOrder', duration: 1200, status: 'success', startTime: '2025-06-15T14:30:00.060Z' },
      { spanId: '5', parentSpanId: '4', serviceName: 'user-service', operationName: 'getUserInfo', duration: 80, status: 'success', startTime: '2025-06-15T14:30:00.070Z' },
      { spanId: '6', parentSpanId: '5', serviceName: 'mysql', operationName: 'SELECT * FROM users', duration: 25, status: 'success', startTime: '2025-06-15T14:30:00.075Z' },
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
      { spanId: '18', parentSpanId: '16', serviceName: 'sms-gateway', operationName: 'sendSMS', duration: 180, status: 'success', startTime: '2025-06-15T14:30:01.300Z' }
    ]
  },
  {
    traceId: 'trace-login-002',
    serviceName: 'api-gateway',
    duration: 890,
    status: 'failure',
    timestamp: '2025-06-15T14:25:30Z',
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'api-gateway', operationName: 'POST /api/v1/auth/login', duration: 890, status: 'failure', startTime: '2025-06-15T14:25:30.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'auth-service', operationName: 'login', duration: 850, status: 'failure', startTime: '2025-06-15T14:25:30.020Z', error: 'Invalid credentials after 3 attempts' },
      { spanId: '3', parentSpanId: '2', serviceName: 'user-service', operationName: 'findByUsername', duration: 60, status: 'success', startTime: '2025-06-15T14:25:30.025Z' },
      { spanId: '4', parentSpanId: '3', serviceName: 'mysql', operationName: 'SELECT * FROM users WHERE username=?', duration: 35, status: 'success', startTime: '2025-06-15T14:25:30.030Z' },
      { spanId: '5', parentSpanId: '2', serviceName: 'crypto-service', operationName: 'verifyPassword', duration: 200, status: 'failure', startTime: '2025-06-15T14:25:30.090Z', error: 'Password mismatch' },
      { spanId: '6', parentSpanId: '5', serviceName: 'bcrypt', operationName: 'compare', duration: 180, status: 'success', startTime: '2025-06-15T14:25:30.095Z' },
      { spanId: '7', parentSpanId: '2', serviceName: 'rate-limiter', operationName: 'checkLimit', duration: 15, status: 'success', startTime: '2025-06-15T14:25:30.300Z' },
      { spanId: '8', parentSpanId: '7', serviceName: 'redis', operationName: 'INCR login:attempts:user123', duration: 5, status: 'success', startTime: '2025-06-15T14:25:30.302Z' },
      { spanId: '9', parentSpanId: '2', serviceName: 'audit-service', operationName: 'logFailedLogin', duration: 50, status: 'success', startTime: '2025-06-15T14:25:30.320Z' },
      { spanId: '10', parentSpanId: '9', serviceName: 'elasticsearch', operationName: 'INDEX audit-logs', duration: 40, status: 'success', startTime: '2025-06-15T14:25:30.325Z' }
    ]
  },
  {
    traceId: 'trace-report-003',
    serviceName: 'scheduler',
    duration: 5200,
    status: 'success',
    timestamp: '2025-06-15T02:00:00Z',
    segments: [
      { spanId: '1', parentSpanId: null, serviceName: 'scheduler', operationName: 'job:daily-report', duration: 5200, status: 'success', startTime: '2025-06-15T02:00:00.000Z' },
      { spanId: '2', parentSpanId: '1', serviceName: 'report-service', operationName: 'generateDailyReport', duration: 5100, status: 'success', startTime: '2025-06-15T02:00:00.050Z' },
      { spanId: '3', parentSpanId: '2', serviceName: 'data-aggregator', operationName: 'aggregateMetrics', duration: 2500, status: 'success', startTime: '2025-06-15T02:00:00.100Z' },
      { spanId: '4', parentSpanId: '3', serviceName: 'clickhouse', operationName: 'SELECT metrics GROUP BY date', duration: 1800, status: 'success', startTime: '2025-06-15T02:00:00.110Z' },
      { spanId: '5', parentSpanId: '3', serviceName: 'redis', operationName: 'MGET cache:metrics:*', duration: 50, status: 'success', startTime: '2025-06-15T02:00:01.920Z' },
      { spanId: '6', parentSpanId: '2', serviceName: 'chart-service', operationName: 'renderCharts', duration: 1200, status: 'success', startTime: '2025-06-15T02:00:02.650Z' },
      { spanId: '7', parentSpanId: '6', serviceName: 'image-processor', operationName: 'generatePNG', duration: 800, status: 'success', startTime: '2025-06-15T02:00:02.660Z' },
      { spanId: '8', parentSpanId: '7', serviceName: 'canvas-renderer', operationName: 'draw', duration: 600, status: 'success', startTime: '2025-06-15T02:00:02.670Z' },
      { spanId: '9', parentSpanId: '2', serviceName: 'pdf-service', operationName: 'generatePDF', duration: 900, status: 'success', startTime: '2025-06-15T02:00:03.900Z' },
      { spanId: '10', parentSpanId: '9', serviceName: 'html-renderer', operationName: 'renderTemplate', duration: 300, status: 'success', startTime: '2025-06-15T02:00:03.910Z' },
      { spanId: '11', parentSpanId: '9', serviceName: 'puppeteer', operationName: 'printToPDF', duration: 500, status: 'success', startTime: '2025-06-15T02:00:04.220Z' },
      { spanId: '12', parentSpanId: '2', serviceName: 'storage-service', operationName: 'uploadReport', duration: 400, status: 'success', startTime: '2025-06-15T02:00:04.850Z' },
      { spanId: '13', parentSpanId: '12', serviceName: 'oss-client', operationName: 'PUT reports/2025-06-15.pdf', duration: 350, status: 'success', startTime: '2025-06-15T02:00:04.860Z' },
      { spanId: '14', parentSpanId: '1', serviceName: 'email-service', operationName: 'sendReportEmail', duration: 80, status: 'success', startTime: '2025-06-15T02:00:05.160Z' },
      { spanId: '15', parentSpanId: '14', serviceName: 'smtp-client', operationName: 'send', duration: 60, status: 'success', startTime: '2025-06-15T02:00:05.165Z' }
    ]
  },
  {
    traceId: 'trace-search-004',
    serviceName: 'api-gateway',
    duration: 320,
    status: 'success',
    timestamp: '2025-06-15T14:28:15Z',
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
    traceId: 'trace-upload-005',
    serviceName: 'api-gateway',
    duration: 2100,
    status: 'success',
    timestamp: '2025-06-15T14:15:00Z',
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
  }
];

// ============== 响应式数据 ==============
const traces = ref([]);
const searchQuery = ref('');
const statusFilter = ref('');
const showDetailDialog = ref(false);
const selectedTrace = ref(null);
const currentPage = ref(1);
const pageSize = ref(10);

// ============== 计算属性 ==============
const filteredTraces = computed(() => {
  const query = searchQuery.value.toLowerCase();
  return traces.value.filter(trace => {
    const matchQuery = !query || 
      trace.traceId.toLowerCase().includes(query) ||
      trace.serviceName.toLowerCase().includes(query);
    const matchStatus = !statusFilter.value || trace.status === statusFilter.value;
    return matchQuery && matchStatus;
  });
});

const paginatedTraces = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return filteredTraces.value.slice(start, start + pageSize.value);
});

// 将扁平 segments 转换为层级结构
const hierarchicalSegments = computed(() => {
  if (!selectedTrace.value?.segments) return [];
  
  const segments = selectedTrace.value.segments;
  const result = [];
  
  // 构建层级结构
  const buildTree = (parentId, depth) => {
    segments
      .filter(s => s.parentSpanId === parentId)
      .forEach(segment => {
        result.push({ ...segment, depth });
        buildTree(segment.spanId, depth + 1);
      });
  };
  
  buildTree(null, 0);
  return result;
});

// ============== 工具函数 ==============
const formatTime = (timestamp) => {
  if (!timestamp) return '-';
  const date = new Date(timestamp);
  return date.toLocaleString('zh-CN', { 
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
};

const getDurationClass = (duration) => {
  if (duration >= 1000) return 'duration-slow';
  if (duration >= 500) return 'duration-warn';
  return 'duration-normal';
};

const getBarStyle = (segment, trace) => {
  const ratio = (segment.duration / trace.duration) * 100;
  const color = segment.status === 'success' 
    ? (segment.duration >= 500 ? '#e6a23c' : '#67c23a')
    : '#f56c6c';
  return { width: `${ratio}%`, backgroundColor: color };
};

const copyTraceId = async (traceId) => {
  try {
    await navigator.clipboard.writeText(traceId);
    ElMessage.success('Trace ID 已复制');
  } catch {
    ElMessage.error('复制失败');
  }
};

// ============== 事件处理 ==============
const fetchTraces = () => {
  // TODO: 调用后端 API
  traces.value = mockTraces;
  currentPage.value = 1;
};

const resetSearch = () => {
  searchQuery.value = '';
  statusFilter.value = '';
  currentPage.value = 1;
};

const viewTraceDetail = (trace) => {
  selectedTrace.value = trace;
  showDetailDialog.value = true;
};

// ============== 生命周期 ==============
onMounted(() => {
  fetchTraces();
});
</script>

<style scoped>
.trace-table-view {
  padding: 15px;
  background-color: #f9fafb;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.search-bar {
  margin-bottom: 15px;
  flex-shrink: 0;
}

.table-card {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.table-card :deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.pagination-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

.trace-id {
  font-family: monospace;
  color: #409eff;
  cursor: pointer;
}
.trace-id:hover {
  text-decoration: underline;
}

.duration-normal { color: #67c23a; font-weight: 500; }
.duration-warn { color: #e6a23c; font-weight: 500; }
.duration-slow { color: #f56c6c; font-weight: bold; }

/* 详情弹窗样式 */
.trace-detail {
  padding: 0 10px;
}

.trace-header {
  margin-bottom: 16px;
}

.trace-info {
  display: flex;
  gap: 32px;
  flex-wrap: wrap;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-item .label {
  font-size: 12px;
  color: #909399;
}

.info-item .value {
  font-size: 14px;
  color: #303133;
}

/* Segment 时间线样式 */
.segments-timeline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.segment-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  background: #fafafa;
  border-radius: 6px;
  border-left: 3px solid #67c23a;
  position: relative;
  transition: margin-left 0.2s;
}

.segment-item.has-error {
  border-left-color: #f56c6c;
  background: #fef0f0;
}

.segment-connector {
  position: absolute;
  left: -24px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
}

.connector-line {
  width: 16px;
  height: 2px;
  background: #dcdfe6;
}

.connector-dot {
  width: 8px;
  height: 8px;
  background: #409eff;
  border-radius: 50%;
  margin-left: -4px;
}

.segment-index {
  width: 24px;
  height: 24px;
  background: #409eff;
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  flex-shrink: 0;
}

.segment-content {
  flex: 1;
  min-width: 0;
}

.segment-header {
  margin-bottom: 6px;
}

.service-name {
  font-weight: bold;
  color: #303133;
  margin-right: 8px;
}

.operation-name {
  color: #606266;
  font-size: 13px;
}

.segment-meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #909399;
  align-items: center;
}

.segment-error {
  margin-top: 8px;
  padding: 8px 12px;
  background: #fef0f0;
  border-radius: 4px;
  color: #f56c6c;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.segment-bar {
  width: 120px;
  height: 8px;
  background: #ebeef5;
  border-radius: 4px;
  overflow: hidden;
  align-self: center;
  flex-shrink: 0;
}

.bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s;
}
</style>
