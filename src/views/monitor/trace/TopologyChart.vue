<!--
  TopologyChart - 微服务链路拓扑图
  ============================================================
  考虑多系统(多业务线、多环境)请求与复杂链路设计
  ------------------------------------------------------------
  能力矩阵:
  1. 多系统切换: 顶部下拉切换不同业务系统的拓扑
  2. 节点类型丰富: 网关/服务/数据库/缓存/MQ/外部系统/第三方API/
     前端应用/配置中心/负载均衡 (10 种)
  3. 链路四态: 同步(Solid)/异步(Dash)/事件(Dot)/消息(Arrow)
  4. 链路高亮: 点击节点自动高亮上下游调用链
  5. 节点详情: 右侧抽屉显示完整指标、依赖关系、Trace 入口
  6. 筛选能力: 状态筛选、节点类型多选
  7. 性能优化: 低频动画 (2s/帧) 替代持续 rAF, 避免页面卡顿
  8. 数据可注入: props.systems / props.topologyData 支持外部传入
-->
<template>
  <div class="topology-container">
    <!-- ============ 顶部工具栏: 系统切换 + 操作 ============ -->
    <div class="topology-toolbar">
      <!-- 系统选择器(多业务系统切换) -->
      <el-select
          v-model="currentSystemId"
          size="small"
          class="topology-toolbar__system"
          @change="handleSystemChange"
      >
        <template #prefix>
          <el-icon class="topology-toolbar__system-icon"><Connection /></el-icon>
        </template>
        <el-option
            v-for="sys in systems"
            :key="sys.id"
            :label="sys.name"
            :value="sys.id"
        >
          <span class="system-option">
            <span
                class="system-option__dot"
                :style="{ background: sys.color || '#1890ff' }"
            ></span>
            <span>{{ sys.name }}</span>
            <el-tag
                v-if="sys.env"
                size="small"
                :type="envTagType(sys.env)"
                effect="plain"
                class="system-option__tag"
            >{{ sys.env }}</el-tag>
          </span>
        </el-option>
      </el-select>

      <el-divider direction="vertical" />

      <!-- 视图模式 -->
      <el-radio-group v-model="viewMode" size="small" @change="handleViewModeChange">
        <el-radio-button label="topology">拓扑视图</el-radio-button>
        <el-radio-button label="list">列表视图</el-radio-button>
      </el-radio-group>

      <el-divider direction="vertical" />

      <!-- 布局选择 -->
      <el-select
          v-model="layoutType"
          size="small"
          class="topology-toolbar__layout"
          @change="handleLayoutChange"
      >
        <el-option label="力导向布局" value="force" />
        <el-option label="圆形布局" value="circular" />
        <el-option label="同心圆布局" value="concentric" />
        <el-option label="网格布局" value="grid" />
        <el-option label="层次布局 (Dagre)" value="dagre" />
        <el-option label="辐射布局" value="radial" />
      </el-select>

      <!-- 画布操作 -->
      <el-button-group size="small" class="topology-toolbar__actions">
        <el-tooltip content="放大" placement="top">
          <el-button :icon="ZoomIn" @click="handleZoomIn" />
        </el-tooltip>
        <el-tooltip content="缩小" placement="top">
          <el-button :icon="ZoomOut" @click="handleZoomOut" />
        </el-tooltip>
        <el-tooltip content="适应画布" placement="top">
          <el-button :icon="FullScreen" @click="handleFitView" />
        </el-tooltip>
        <el-tooltip content="刷新数据" placement="top">
          <el-button :icon="Refresh" @click="handleRefresh" />
        </el-tooltip>
        <el-tooltip content="清除高亮" placement="top">
          <el-button :icon="CircleClose" @click="handleClearHighlight" />
        </el-tooltip>
      </el-button-group>

      <div class="topology-toolbar__spacer" />

      <!-- 搜索节点 -->
      <el-input
          v-model="searchKeyword"
          size="small"
          placeholder="搜索节点 / 服务名"
          clearable
          class="topology-toolbar__search"
          :prefix-icon="Search"
          @input="handleSearchInput"
      />
    </div>

    <!-- ============ 筛选条: 状态 + 节点类型 ============ -->
    <div class="topology-filter">
      <div class="topology-filter__group">
        <span class="topology-filter__label">状态:</span>
        <el-checkbox-group v-model="statusFilters" size="small" @change="handleFilterChange">
          <el-checkbox-button label="healthy">正常</el-checkbox-button>
          <el-checkbox-button label="warning">告警</el-checkbox-button>
          <el-checkbox-button label="error">异常</el-checkbox-button>
        </el-checkbox-group>
      </div>
      <div class="topology-filter__group">
        <span class="topology-filter__label">类型:</span>
        <el-checkbox-group v-model="typeFilters" size="small" @change="handleFilterChange">
          <el-checkbox-button v-for="t in availableNodeTypes" :key="t.value" :label="t.value">
            {{ t.label }}
          </el-checkbox-button>
        </el-checkbox-group>
      </div>
      <div class="topology-filter__group">
        <span class="topology-filter__label">调用类型:</span>
        <el-checkbox-group v-model="callTypeFilters" size="small" @change="handleFilterChange">
          <el-checkbox-button label="sync">同步</el-checkbox-button>
          <el-checkbox-button label="async">异步</el-checkbox-button>
          <el-checkbox-button label="event">事件</el-checkbox-button>
          <el-checkbox-button label="mq">消息</el-checkbox-button>
        </el-checkbox-group>
      </div>
      <div class="topology-filter__stats">
        <el-tag size="small" type="info" effect="plain">
          节点 {{ filteredNodeCount }}/{{ currentTopologyData.nodes.length }}
        </el-tag>
        <el-tag size="small" type="info" effect="plain">
          调用 {{ filteredEdgeCount }}/{{ currentTopologyData.edges.length }}
        </el-tag>
        <el-tag
            v-if="systemErrorCount > 0"
            size="small"
            type="danger"
            effect="dark"
        >异常 {{ systemErrorCount }}</el-tag>
        <el-tag
            v-if="systemWarningCount > 0"
            size="small"
            type="warning"
            effect="dark"
        >告警 {{ systemWarningCount }}</el-tag>
      </div>
    </div>

    <!-- ============ 拓扑画布 ============ -->
    <div ref="containerRef" class="topology-canvas" />

    <!-- 加载状态 -->
    <div v-if="loading" class="topology-loading">
      <el-icon class="is-loading"><Loading /></el-icon>
      <span>正在加载链路拓扑...</span>
    </div>

    <!-- 空状态 -->
    <el-empty
        v-if="!loading && filteredNodeCount === 0"
        class="topology-empty"
        description="暂无符合条件的节点"
    />

    <!-- ============ 浮动图例 ============ -->
    <div class="topology-legend">
      <div class="topology-legend__section">
        <div class="topology-legend__title">服务状态</div>
        <div class="topology-legend__item">
          <span class="legend-dot" style="background:#52c41a"></span> 正常
        </div>
        <div class="topology-legend__item">
          <span class="legend-dot" style="background:#faad14"></span> 告警
        </div>
        <div class="topology-legend__item">
          <span class="legend-dot" style="background:#f5222d"></span> 异常
        </div>
      </div>
      <div class="topology-legend__divider" />
      <div class="topology-legend__section">
        <div class="topology-legend__title">节点类型</div>
        <div
            v-for="t in availableNodeTypes"
            :key="t.value"
            class="topology-legend__item"
        >
          <span class="legend-shape" :class="`shape-${t.shape}`" :style="{ background: t.color }"></span>
          {{ t.label }}
        </div>
      </div>
      <div class="topology-legend__divider" />
      <div class="topology-legend__section">
        <div class="topology-legend__title">链路类型</div>
        <div class="topology-legend__item">
          <span class="legend-line line-solid"></span> 同步调用
        </div>
        <div class="topology-legend__item">
          <span class="legend-line line-dash"></span> 异步调用
        </div>
        <div class="topology-legend__item">
          <span class="legend-line line-dot"></span> 事件订阅
        </div>
        <div class="topology-legend__item">
          <span class="legend-line line-mq"></span> 消息队列
        </div>
      </div>
    </div>

    <!-- ============ 节点详情抽屉 ============ -->
    <el-drawer
        v-model="detailDrawerVisible"
        :size="420"
        direction="rtl"
        :with-header="false"
        class="topology-drawer"
    >
      <div v-if="selectedNode" class="node-detail">
        <div class="node-detail__header" :style="{ background: getNodeGradient(selectedNode.data) }">
          <div class="node-detail__icon" :style="{ background: getNodeColor(selectedNode.data) }">
            <el-icon :size="22"><component :is="getNodeIcon(selectedNode.data.type)" /></el-icon>
          </div>
          <div class="node-detail__title">
            <div class="node-detail__name">{{ selectedNode.data.label }}</div>
            <div class="node-detail__meta">
              <el-tag size="small" :type="statusTagType(selectedNode.data.status)">
                {{ statusText(selectedNode.data.status) }}
              </el-tag>
              <el-tag size="small" effect="plain">{{ getNodeTypeLabel(selectedNode.data.type) }}</el-tag>
              <el-tag v-if="selectedNode.data.protocol" size="small" type="info" effect="plain">
                {{ selectedNode.data.protocol }}
              </el-tag>
            </div>
          </div>
          <el-button
              :icon="Close"
              circle
              size="small"
              class="node-detail__close"
              @click="detailDrawerVisible = false"
          />
        </div>

        <div class="node-detail__body">
          <!-- 实时指标 -->
          <div class="node-detail__section">
            <div class="node-detail__section-title">实时指标</div>
            <div class="node-detail__metrics">
              <div class="metric-item">
                <div class="metric-item__label">QPS</div>
                <div class="metric-item__value">{{ formatNumber(selectedNode.data.qps) }}</div>
                <div class="metric-item__unit">req/s</div>
              </div>
              <div class="metric-item">
                <div class="metric-item__label">平均延迟</div>
                <div class="metric-item__value">{{ selectedNode.data.latency || 0 }}</div>
                <div class="metric-item__unit">ms</div>
              </div>
              <div class="metric-item">
                <div class="metric-item__label">错误率</div>
                <div
                    class="metric-item__value"
                    :style="{ color: (selectedNode.data.errorRate || 0) > 1 ? '#f5222d' : '#52c41a' }"
                >{{ selectedNode.data.errorRate || 0 }}%</div>
                <div class="metric-item__unit">最近 1 分钟</div>
              </div>
              <div class="metric-item">
                <div class="metric-item__label">实例数</div>
                <div class="metric-item__value">{{ selectedNode.data.instances || 1 }}</div>
                <div class="metric-item__unit">运行中</div>
              </div>
            </div>
          </div>

          <!-- 依赖关系 -->
          <div class="node-detail__section">
            <div class="node-detail__section-title">
              上游调用方
              <el-tag size="small" type="info" effect="plain">{{ relatedEdges.upstream.length }}</el-tag>
            </div>
            <div v-if="relatedEdges.upstream.length === 0" class="node-detail__empty">无上游依赖 (入口节点)</div>
            <div
                v-for="edge in relatedEdges.upstream"
                :key="`up-${edge.id}`"
                class="dep-item"
                @click="focusNodeById(edge.source)"
            >
              <span class="dep-item__arrow">←</span>
              <span class="dep-item__name">{{ getNodeNameById(edge.source) }}</span>
              <el-tag size="small" effect="plain" :type="callTypeTagType(edge.data.callType)">
                {{ callTypeLabel(edge.data.callType) }}
              </el-tag>
              <span class="dep-item__rate">{{ edge.data.calls || 0 }}/s</span>
            </div>
          </div>

          <div class="node-detail__section">
            <div class="node-detail__section-title">
              下游被调方
              <el-tag size="small" type="info" effect="plain">{{ relatedEdges.downstream.length }}</el-tag>
            </div>
            <div v-if="relatedEdges.downstream.length === 0" class="node-detail__empty">无下游依赖 (出口节点)</div>
            <div
                v-for="edge in relatedEdges.downstream"
                :key="`down-${edge.id}`"
                class="dep-item"
                @click="focusNodeById(edge.target)"
            >
              <span class="dep-item__arrow">→</span>
              <span class="dep-item__name">{{ getNodeNameById(edge.target) }}</span>
              <el-tag size="small" effect="plain" :type="callTypeTagType(edge.data.callType)">
                {{ callTypeLabel(edge.data.callType) }}
              </el-tag>
              <span class="dep-item__rate">{{ edge.data.calls || 0 }}/s</span>
            </div>
          </div>

          <!-- 操作 -->
          <div class="node-detail__section">
            <div class="node-detail__section-title">操作</div>
            <div class="node-detail__actions">
              <el-button type="primary" :icon="Position" @click="handleFocusNode">
                定位到画布
              </el-button>
              <el-button :icon="View" @click="handleViewTraces">查看链路</el-button>
              <el-button :icon="DataLine" @click="handleViewMetrics">查看指标</el-button>
              <el-button :icon="Histogram" @click="handleViewLogs">查看日志</el-button>
            </div>
          </div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, onMounted, onBeforeUnmount, nextTick, watch, markRaw } from 'vue';
import { Graph } from '@antv/g6';
import {
  Connection,
  ZoomIn,
  ZoomOut,
  FullScreen,
  Refresh,
  CircleClose,
  Search,
  Loading,
  Close,
  Position,
  View,
  DataLine,
  Histogram,
} from '@element-plus/icons-vue';

// ============== Props ==============
const props = defineProps({
  // 多系统列表 (示例: 订单系统、支付系统、用户中心)
  systems: {
    type: Array,
    default: () => ([
      { id: 'order', name: '订单中心', env: 'PROD', color: '#1890ff' },
      { id: 'payment', name: '支付中心', env: 'PROD', color: '#722ed1' },
      { id: 'user', name: '用户中心', env: 'PROD', color: '#13c2c2' },
      { id: 'mall', name: '商城系统', env: 'STAGING', color: '#fa8c16' },
    ]),
  },
  // 各系统对应的拓扑数据 (key=systemId)
  topologyMap: {
    type: Object,
    default: () => ({}),
  },
  // 默认展示的系统
  defaultSystemId: {
    type: String,
    default: '',
  },
  // 模拟数据开关 (开发/演示用)
  useMockData: {
    type: Boolean,
    default: true,
  },
});

// ============== Emits ==============
const emit = defineEmits(['system-change', 'node-click', 'refresh', 'view-traces']);

// ============== 节点类型配置 (10 种, 全部使用 G6 5.x 内置 shape) ==============
// G6 5.x 内置节点类型: circle, diamond, donut, ellipse, hexagon, rect, star, triangle
const NODE_TYPE_CONFIG = {
  gateway:     { label: '网关',         shape: 'circle',   color: '#1890ff', icon: 'Connection' },
  service:     { label: '微服务',       shape: 'rect',     color: '#52c41a', icon: 'Box' },
  database:    { label: '数据库',       shape: 'rect',     color: '#722ed1', icon: 'Coin' },
  cache:       { label: '缓存',         shape: 'ellipse',  color: '#eb2f96', icon: 'Lightning' },
  mq:          { label: '消息队列',     shape: 'diamond',  color: '#fa8c16', icon: 'ChatLineRound' },
  external:    { label: '外部系统',     shape: 'hexagon',  color: '#8c8c8c', icon: 'Share' },
  thirdparty:  { label: '第三方API',    shape: 'triangle', color: '#fadb14', icon: 'Link' },
  web:         { label: '前端应用',     shape: 'donut',    color: '#13c2c2', icon: 'Monitor' },
  config:      { label: '配置中心',     shape: 'star',     color: '#9254de', icon: 'Setting' },
  lb:          { label: '负载均衡',     shape: 'hexagon',  color: '#2f54eb', icon: 'Files' },
};

// ============== 调用类型配置 (4 种) ==============
const CALL_TYPE_CONFIG = {
  sync:  { label: '同步', tagType: 'primary', lineDash: null,         lineWidth: 2 },
  async: { label: '异步', tagType: 'warning', lineDash: [6, 4],       lineWidth: 2 },
  event: { label: '事件', tagType: 'success', lineDash: [2, 4],       lineWidth: 1.5 },
  mq:    { label: '消息', tagType: 'info',    lineDash: [8, 4, 2, 4], lineWidth: 2 },
};

// ============== 状态颜色配置 ==============
const STATUS_COLORS = {
  healthy: '#52c41a',
  warning: '#faad14',
  error:   '#f5222d',
};

const STATUS_TEXT_MAP = {
  healthy: '正常',
  warning: '告警',
  error:   '异常',
};

const STATUS_TAG_TYPE_MAP = {
  healthy: 'success',
  warning: 'warning',
  error:   'danger',
};

// ============== 响应式状态 ==============
const containerRef = ref(null);
const graphInstance = shallowRef(null);
const currentSystemId = ref(props.defaultSystemId || (props.systems[0]?.id ?? ''));
const layoutType = ref('force');
const viewMode = ref('topology'); // topology | list
const searchKeyword = ref('');
const statusFilters = ref(['healthy', 'warning', 'error']);
const typeFilters = ref(Object.keys(NODE_TYPE_CONFIG));
const callTypeFilters = ref(['sync', 'async', 'event', 'mq']);
const detailDrawerVisible = ref(false);
const selectedNode = ref(null);
const loading = ref(false);
const highlightedNodeId = ref(null);

// ============== 计算属性 ==============
const availableNodeTypes = computed(() =>
    Object.entries(NODE_TYPE_CONFIG).map(([value, conf]) => ({
      value,
      label: conf.label,
      shape: conf.shape,
      color: conf.color,
    }))
);

const currentTopologyData = computed(() => {
  if (!props.useMockData) return props.topologyMap[currentSystemId.value] || { nodes: [], edges: [] };
  return MOCK_TOPOLOGY_MAP[currentSystemId.value] || MOCK_TOPOLOGY_MAP.order;
});

const filteredTopologyData = computed(() => {
  const { nodes, edges } = currentTopologyData.value;
  const kw = searchKeyword.value.trim().toLowerCase();
  const matchedNodeIds = new Set();

  const filteredNodes = nodes.filter((n) => {
    if (!statusFilters.value.includes(n.data.status)) return false;
    if (!typeFilters.value.includes(n.data.type)) return false;
    if (kw && !(n.data.label?.toLowerCase().includes(kw) || n.id.toLowerCase().includes(kw))) return false;
    matchedNodeIds.add(n.id);
    return true;
  });

  const filteredEdges = edges.filter((e) => {
    if (!callTypeFilters.value.includes(e.data?.callType || 'sync')) return false;
    return matchedNodeIds.has(e.source) && matchedNodeIds.has(e.target);
  });

  return { nodes: filteredNodes, edges: filteredEdges };
});

const filteredNodeCount = computed(() => filteredTopologyData.value.nodes.length);
const filteredEdgeCount = computed(() => filteredTopologyData.value.edges.length);

const systemErrorCount = computed(() =>
    currentTopologyData.value.nodes.filter((n) => n.data.status === 'error').length
);
const systemWarningCount = computed(() =>
    currentTopologyData.value.nodes.filter((n) => n.data.status === 'warning').length
);

const relatedEdges = computed(() => {
  if (!selectedNode.value) return { upstream: [], downstream: [] };
  const id = selectedNode.value.id;
  return {
    upstream:   currentTopologyData.value.edges.filter((e) => e.target === id),
    downstream: currentTopologyData.value.edges.filter((e) => e.source === id),
  };
});

// ============== 工具函数 ==============
const statusText = (s) => STATUS_TEXT_MAP[s] || '未知';
const statusTagType = (s) => STATUS_TAG_TYPE_MAP[s] || 'info';
const callTypeLabel = (t) => CALL_TYPE_CONFIG[t]?.label || '同步';
const callTypeTagType = (t) => CALL_TYPE_CONFIG[t]?.tagType || 'info';
const envTagType = (env) => {
  if (env === 'PROD') return 'danger';
  if (env === 'STAGING') return 'warning';
  if (env === 'DEV') return 'info';
  return '';
};
const formatNumber = (n) => {
  if (n == null) return '0';
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
};
const getNodeNameById = (id) =>
    currentTopologyData.value.nodes.find((n) => n.id === id)?.data?.label || id;
const getNodeIcon = (type) => NODE_TYPE_CONFIG[type]?.icon || 'Box';
const getNodeTypeLabel = (type) => NODE_TYPE_CONFIG[type]?.label || type;
const getNodeColor = (data) => {
  if (data.status === 'error') return STATUS_COLORS.error;
  if (data.status === 'warning') return STATUS_COLORS.warning;
  return NODE_TYPE_CONFIG[data.type]?.color || STATUS_COLORS.healthy;
};
const getNodeGradient = (data) => {
  const c = getNodeColor(data);
  return `linear-gradient(135deg, ${c} 0%, ${c}dd 100%)`;
};

// ============== 模拟数据: 多系统拓扑 ==============
const ORDER_TOPOLOGY = {
  nodes: [
    { id: 'web-app',        data: { label: '商城 Web',     type: 'web',        status: 'healthy', qps: 3200, latency: 18,  errorRate: 0.1, instances: 3, protocol: 'HTTPS' } },
    { id: 'lb',             data: { label: 'SLB 负载均衡',  type: 'lb',         status: 'healthy', qps: 3200, latency: 2,   errorRate: 0,   instances: 2, protocol: 'L4' } },
    { id: 'api-gateway',    data: { label: 'API Gateway',  type: 'gateway',    status: 'healthy', qps: 1520, latency: 12,  errorRate: 0.1, instances: 4, protocol: 'HTTP' } },
    { id: 'order-service',  data: { label: 'Order Service',type: 'service',    status: 'warning', qps: 420,  latency: 85,  errorRate: 1.5, instances: 6, protocol: 'gRPC' } },
    { id: 'payment-svc',    data: { label: 'Payment Svc',  type: 'service',    status: 'healthy', qps: 380,  latency: 120, errorRate: 0.3, instances: 4, protocol: 'gRPC' } },
    { id: 'inventory-svc',  data: { label: 'Inventory',    type: 'service',    status: 'healthy', qps: 290,  latency: 35,  errorRate: 0.2, instances: 3, protocol: 'gRPC' } },
    { id: 'coupon-svc',     data: { label: 'Coupon Svc',   type: 'service',    status: 'error',   qps: 180,  latency: 320, errorRate: 6.8, instances: 2, protocol: 'gRPC' } },
    { id: 'mysql-order',    data: { label: 'MySQL-Order',  type: 'database',   status: 'healthy', qps: 1200, latency: 8,   errorRate: 0.01, instances: 3, protocol: 'MySQL' } },
    { id: 'redis-session',  data: { label: 'Redis',        type: 'cache',      status: 'healthy', qps: 5600, latency: 2,   errorRate: 0.001, instances: 6, protocol: 'Redis' } },
    { id: 'kafka-bus',      data: { label: 'Kafka',        type: 'mq',         status: 'healthy', qps: 3200, latency: 5,   errorRate: 0.02, instances: 5, protocol: 'MQ' } },
    { id: 'bank-api',       data: { label: '银行支付网关',  type: 'thirdparty', status: 'healthy', qps: 380,  latency: 220, errorRate: 0.3, instances: 1, protocol: 'HTTPS' } },
    { id: 'nacos',          data: { label: 'Nacos',        type: 'config',     status: 'healthy', qps: 800,  latency: 3,   errorRate: 0,   instances: 3, protocol: 'HTTP' } },
  ],
  edges: [
    { source: 'web-app',       target: 'lb',            data: { calls: 3200, latency: 2,   errorRate: 0,    callType: 'sync' } },
    { source: 'lb',            target: 'api-gateway',   data: { calls: 3200, latency: 2,   errorRate: 0,    callType: 'sync' } },
    { source: 'api-gateway',   target: 'order-service', data: { calls: 420,  latency: 85,  errorRate: 1.5,  callType: 'sync' } },
    { source: 'api-gateway',   target: 'payment-svc',   data: { calls: 380,  latency: 120, errorRate: 0.3,  callType: 'sync' } },
    { source: 'api-gateway',   target: 'inventory-svc', data: { calls: 290,  latency: 35,  errorRate: 0.2,  callType: 'sync' } },
    { source: 'api-gateway',   target: 'coupon-svc',    data: { calls: 180,  latency: 320, errorRate: 6.8,  callType: 'sync' } },
    { source: 'order-service', target: 'mysql-order',   data: { calls: 1200, latency: 8,   errorRate: 0.01, callType: 'sync' } },
    { source: 'order-service', target: 'redis-session', data: { calls: 2400, latency: 2,   errorRate: 0.001, callType: 'sync' } },
    { source: 'order-service', target: 'kafka-bus',     data: { calls: 420,  latency: 5,   errorRate: 0.02, callType: 'async' } },
    { source: 'kafka-bus',     target: 'payment-svc',   data: { calls: 380,  latency: 120, errorRate: 0.3,  callType: 'event' } },
    { source: 'kafka-bus',     target: 'inventory-svc', data: { calls: 290,  latency: 35,  errorRate: 0.2,  callType: 'event' } },
    { source: 'payment-svc',   target: 'bank-api',      data: { calls: 380,  latency: 220, errorRate: 0.3,  callType: 'sync' } },
    { source: 'order-service', target: 'nacos',         data: { calls: 50,   latency: 3,   errorRate: 0,    callType: 'sync' } },
    { source: 'order-service', target: 'coupon-svc',    data: { calls: 180,  latency: 320, errorRate: 6.8,  callType: 'mq' } },
  ],
};

const PAYMENT_TOPOLOGY = {
  nodes: [
    { id: 'pay-web',       data: { label: '收银台',     type: 'web',      status: 'healthy', qps: 1200, latency: 25, errorRate: 0.1, instances: 2 } },
    { id: 'pay-gateway',   data: { label: 'Pay Gateway',type: 'gateway',  status: 'healthy', qps: 1200, latency: 8,  errorRate: 0.05, instances: 3 } },
    { id: 'pay-channel',   data: { label: '支付通道',   type: 'service',  status: 'warning', qps: 980,  latency: 180, errorRate: 0.8, instances: 4 } },
    { id: 'pay-settlement',data: { label: '清结算',     type: 'service',  status: 'healthy', qps: 200,  latency: 320, errorRate: 0.1, instances: 2 } },
    { id: 'alipay',        data: { label: '支付宝',     type: 'thirdparty', status: 'healthy', qps: 600, latency: 280, errorRate: 0.2, instances: 1 } },
    { id: 'wechat',        data: { label: '微信支付',   type: 'thirdparty', status: 'healthy', qps: 380, latency: 320, errorRate: 0.3, instances: 1 } },
    { id: 'pay-mysql',     data: { label: 'MySQL',      type: 'database', status: 'healthy', qps: 2200, latency: 10, errorRate: 0.01, instances: 3 } },
    { id: 'pay-redis',     data: { label: 'Redis',      type: 'cache',    status: 'healthy', qps: 4800, latency: 1,  errorRate: 0, instances: 4 } },
  ],
  edges: [
    { source: 'pay-web',       target: 'pay-gateway',    data: { calls: 1200, latency: 8,   errorRate: 0.05, callType: 'sync' } },
    { source: 'pay-gateway',   target: 'pay-channel',    data: { calls: 980,  latency: 180, errorRate: 0.8,  callType: 'sync' } },
    { source: 'pay-channel',   target: 'alipay',         data: { calls: 600,  latency: 280, errorRate: 0.2,  callType: 'sync' } },
    { source: 'pay-channel',   target: 'wechat',         data: { calls: 380,  latency: 320, errorRate: 0.3,  callType: 'sync' } },
    { source: 'pay-channel',   target: 'pay-settlement', data: { calls: 200,  latency: 320, errorRate: 0.1,  callType: 'async' } },
    { source: 'pay-channel',   target: 'pay-mysql',      data: { calls: 2200, latency: 10,  errorRate: 0.01, callType: 'sync' } },
    { source: 'pay-channel',   target: 'pay-redis',      data: { calls: 4800, latency: 1,   errorRate: 0,    callType: 'sync' } },
  ],
};

const USER_TOPOLOGY = {
  nodes: [
    { id: 'user-web',     data: { label: '用户中心',  type: 'web',      status: 'healthy', qps: 8500, latency: 35, errorRate: 0.2, instances: 4 } },
    { id: 'user-gateway', data: { label: 'User GW',   type: 'gateway',  status: 'healthy', qps: 8500, latency: 5,  errorRate: 0, instances: 3 } },
    { id: 'user-svc',     data: { label: 'User Svc',  type: 'service',  status: 'healthy', qps: 6200, latency: 18, errorRate: 0.1, instances: 8 } },
    { id: 'auth-svc',     data: { label: 'Auth Svc',  type: 'service',  status: 'healthy', qps: 4500, latency: 22, errorRate: 0.1, instances: 4 } },
    { id: 'profile-svc',  data: { label: 'Profile',   type: 'service',  status: 'healthy', qps: 2200, latency: 28, errorRate: 0.1, instances: 3 } },
    { id: 'user-mysql',   data: { label: 'MySQL',     type: 'database', status: 'healthy', qps: 12000, latency: 8, errorRate: 0.01, instances: 5 } },
    { id: 'user-redis',   data: { label: 'Redis',     type: 'cache',    status: 'healthy', qps: 24000, latency: 1, errorRate: 0, instances: 6 } },
    { id: 'sms-ext',      data: { label: '短信网关',  type: 'external', status: 'warning', qps: 320, latency: 850, errorRate: 2.1, instances: 1 } },
  ],
  edges: [
    { source: 'user-web',     target: 'user-gateway', data: { calls: 8500,  latency: 5,   errorRate: 0,    callType: 'sync' } },
    { source: 'user-gateway', target: 'user-svc',     data: { calls: 6200,  latency: 18,  errorRate: 0.1,  callType: 'sync' } },
    { source: 'user-gateway', target: 'auth-svc',     data: { calls: 4500,  latency: 22,  errorRate: 0.1,  callType: 'sync' } },
    { source: 'user-svc',     target: 'profile-svc',  data: { calls: 2200,  latency: 28,  errorRate: 0.1,  callType: 'sync' } },
    { source: 'user-svc',     target: 'user-mysql',   data: { calls: 12000, latency: 8,   errorRate: 0.01, callType: 'sync' } },
    { source: 'user-svc',     target: 'user-redis',   data: { calls: 24000, latency: 1,   errorRate: 0,    callType: 'sync' } },
    { source: 'auth-svc',     target: 'user-redis',   data: { calls: 12000, latency: 1,   errorRate: 0,    callType: 'sync' } },
    { source: 'user-svc',     target: 'sms-ext',      data: { calls: 320,   latency: 850, errorRate: 2.1,  callType: 'async' } },
  ],
};

const MALL_TOPOLOGY = {
  nodes: [
    { id: 'mall-app',  data: { label: 'Mall Web',   type: 'web',      status: 'healthy', qps: 1800, latency: 22, errorRate: 0.2, instances: 2 } },
    { id: 'mall-svc',  data: { label: 'Mall Svc',   type: 'service',  status: 'healthy', qps: 1800, latency: 38, errorRate: 0.1, instances: 3 } },
    { id: 'product',   data: { label: 'Product Svc',type: 'service',  status: 'healthy', qps: 1200, latency: 25, errorRate: 0.1, instances: 2 } },
    { id: 'mall-db',   data: { label: 'MySQL',      type: 'database', status: 'healthy', qps: 3600, latency: 8,  errorRate: 0.01, instances: 2 } },
    { id: 'mall-elastic', data: { label: 'Elasticsearch', type: 'database', status: 'healthy', qps: 680, latency: 18, errorRate: 0.05, instances: 3 } },
  ],
  edges: [
    { source: 'mall-app', target: 'mall-svc', data: { calls: 1800, latency: 38, errorRate: 0.1, callType: 'sync' } },
    { source: 'mall-svc', target: 'product',  data: { calls: 1200, latency: 25, errorRate: 0.1, callType: 'sync' } },
    { source: 'mall-svc', target: 'mall-db',  data: { calls: 3600, latency: 8,  errorRate: 0.01, callType: 'sync' } },
    { source: 'product',  target: 'mall-elastic', data: { calls: 680, latency: 18, errorRate: 0.05, callType: 'sync' } },
  ],
};

const MOCK_TOPOLOGY_MAP = {
  order:   ORDER_TOPOLOGY,
  payment: PAYMENT_TOPOLOGY,
  user:    USER_TOPOLOGY,
  mall:    MALL_TOPOLOGY,
};

// ============== 布局配置 (G6 5.x 支持的 type) ==============
const getLayoutConfig = (type) => {
  const layouts = {
    force:       { type: 'd3-force', preventOverlap: true, nodeSize: 70, linkDistance: 160, nodeStrength: -300 },
    circular:    { type: 'circular', radius: 280 },
    concentric:  { type: 'concentric', minNodeSpacing: 60, preventOverlap: true },
    grid:        { type: 'grid', rows: 4, cols: 4, preventOverlap: true },
    dagre:       { type: 'dagre', rankdir: 'LR', nodesep: 50, ranksep: 100 },
    radial:      { type: 'radial', unitRadius: 80, preventOverlap: true },
  };
  return layouts[type] || layouts.force;
};

// ============== Tooltip 管理 ==============
let tooltipEl = null;
let animationTimer = null;
let animationOffset = 0;

const createTooltipEl = () => {
  if (tooltipEl) return tooltipEl;
  tooltipEl = document.createElement('div');
  tooltipEl.className = 'topology-tooltip';
  tooltipEl.style.cssText = `
    position: fixed; padding: 12px 16px; background: rgba(0, 0, 0, 0.88); color: #fff;
    border-radius: 6px; font-size: 12px; line-height: 1.8; pointer-events: none;
    z-index: 9999; max-width: 280px; box-shadow: 0 4px 12px rgba(0,0,0,0.2); display: none;
  `;
  document.body.appendChild(tooltipEl);
  return tooltipEl;
};

const showNodeTooltip = (event, nodeData) => {
  const el = createTooltipEl();
  const data = nodeData.data || {};
  const statusColor = getNodeColor(data);
  el.innerHTML = `
    <div style="font-weight:600;font-size:13px;margin-bottom:6px;color:#fff;">
      ${data.label || nodeData.id}
    </div>
    <div style="display:grid;grid-template-columns:auto auto;gap:3px 14px;">
      <span style="color:#aaa;">类型:</span><span>${getNodeTypeLabel(data.type)}</span>
      <span style="color:#aaa;">QPS:</span><span>${formatNumber(data.qps)}/s</span>
      <span style="color:#aaa;">延迟:</span><span>${data.latency || 0}ms</span>
      <span style="color:#aaa;">错误率:</span>
      <span style="color:${(data.errorRate || 0) > 1 ? '#ff7875' : '#95de64'};">${data.errorRate || 0}%</span>
      <span style="color:#aaa;">状态:</span>
      <span style="color:${statusColor};">● ${statusText(data.status)}</span>
    </div>
  `;
  positionTooltip(event, el);
};

const showEdgeTooltip = (event, edgeData) => {
  const el = createTooltipEl();
  const data = edgeData.data || {};
  el.innerHTML = `
    <div style="font-weight:600;font-size:13px;margin-bottom:6px;color:#fff;">
      ${getNodeNameById(edgeData.source)} → ${getNodeNameById(edgeData.target)}
    </div>
    <div style="display:grid;grid-template-columns:auto auto;gap:3px 14px;">
      <span style="color:#aaa;">调用类型:</span><span>${callTypeLabel(data.callType)}</span>
      <span style="color:#aaa;">调用次数:</span><span>${formatNumber(data.calls)}/s</span>
      <span style="color:#aaa;">平均延迟:</span><span>${data.latency || 0}ms</span>
      <span style="color:#aaa;">错误率:</span>
      <span style="color:${(data.errorRate || 0) > 1 ? '#ff7875' : '#95de64'};">${data.errorRate || 0}%</span>
    </div>
  `;
  positionTooltip(event, el);
};

const positionTooltip = (event, el) => {
  const nativeEvt = event?.nativeEvent || event;
  let x = nativeEvt.clientX || nativeEvt.client?.x || 0;
  let y = nativeEvt.clientY || nativeEvt.client?.y || 0;
  x += 15; y += 15;
  el.style.display = 'block';
  const rect = el.getBoundingClientRect();
  el.style.left = `${x + rect.width > window.innerWidth ? x - rect.width - 30 : x}px`;
  el.style.top = `${y + rect.height > window.innerHeight ? y - rect.height - 30 : y}px`;
};

const hideTooltip = () => {
  if (tooltipEl) tooltipEl.style.display = 'none';
};

// ============== 链路高亮 ==============
const highlightPath = (nodeId) => {
  const graph = graphInstance.value;
  if (!graph) return;
  // 基于当前画布已渲染的节点和边计算 (filtered)
  const { nodes, edges } = filteredTopologyData.value;
  if (!nodes.find((n) => n.id === nodeId)) return;
  // BFS 找出所有上下游节点
  const upstream = new Set([nodeId]);
  const downstream = new Set([nodeId]);
  const visited = new Set([nodeId]);
  // 上游
  let queue = [nodeId];
  while (queue.length) {
    const next = [];
    queue.forEach((id) => {
      edges.forEach((e) => {
        if (e.target === id && !visited.has(e.source)) {
          upstream.add(e.source);
          visited.add(e.source);
          next.push(e.source);
        }
      });
    });
    queue = next;
  }
  // 下游
  visited.clear();
  visited.add(nodeId);
  queue = [nodeId];
  while (queue.length) {
    const next = [];
    queue.forEach((id) => {
      edges.forEach((e) => {
        if (e.source === id && !visited.has(e.target)) {
          downstream.add(e.target);
          visited.add(e.target);
          next.push(e.target);
        }
      });
    });
    queue = next;
  }
  const relatedNodes = new Set([...upstream, ...downstream]);
  // 仅对当前画布上的节点和边应用透明度
  const allNodes = nodes.map((n) => ({
    id: n.id,
    style: { opacity: relatedNodes.has(n.id) ? 1 : 0.15 },
  }));
  const allEdges = edges.map((e) => ({
    id: e.id,
    style: {
      opacity:
        (e.source === nodeId || e.target === nodeId ||
          (relatedNodes.has(e.source) && relatedNodes.has(e.target))) ? 1 : 0.05,
      lineWidth:
        (e.source === nodeId || e.target === nodeId)
          ? (CALL_TYPE_CONFIG[e.data?.callType]?.lineWidth || 2) * 2
          : (CALL_TYPE_CONFIG[e.data?.callType]?.lineWidth || 2),
    },
  }));
  graph.updateNodeData(allNodes);
  graph.updateEdgeData(allEdges);
  highlightedNodeId.value = nodeId;
};

const clearHighlight = () => {
  const graph = graphInstance.value;
  if (!graph) return;
  const { nodes, edges } = filteredTopologyData.value;
  graph.updateNodeData(nodes.map((n) => ({
    id: n.id,
    style: { opacity: 1 },
  })));
  graph.updateEdgeData(edges.map((e) => ({
    id: e.id,
    style: {
      opacity: 1,
      lineWidth: CALL_TYPE_CONFIG[e.data?.callType]?.lineWidth || 2,
    },
  })));
  highlightedNodeId.value = null;
};

// ============== 初始化图表 ==============
let initRetryTimer = null;
let resizeObserver = null;

const initGraph = () => {
  const container = containerRef.value;
  if (!container) {
    console.warn('[TopologyChart] 容器未挂载,稍后重试');
    return null;
  }

  // 获取有效尺寸: 容器可能因父级 display:none 而为 0
  const width = container.clientWidth || container.offsetWidth || 800;
  const height = container.clientHeight || container.offsetHeight || 600;

  console.log('[TopologyChart] 初始化 G6 图, 容器尺寸:', width, 'x', height, '数据节点数:',
    filteredTopologyData.value?.nodes?.length);

  let graph;
  try {
    // G6 5.x: 不在初始化时设置 autoFit, 避免首帧被缩成不可见
    // 改为在 afterrender 后手动 fitView, 可控性更好
    graph = markRaw(new Graph({
      container,
      width,
      height,
      padding: 20,
      data: filteredTopologyData.value,
      layout: getLayoutConfig(layoutType.value),
      node: {
        // 根据节点 data.type 动态返回不同的 G6 内置 shape
        type: (d) => NODE_TYPE_CONFIG[d.data?.type]?.shape || 'circle',
        style: {
          size: (d) => {
            const t = d.data?.type;
            if (t === 'gateway') return 52;
            if (t === 'cache') return [50, 32];
            if (t === 'mq') return 44;
            if (t === 'thirdparty') return 46;
            return 50;
          },
          fill: (d) => getNodeColor(d.data || {}),
          fillOpacity: 0.92,
          stroke: (d) => {
            if (d.data?.status === 'error') return '#cf1322';
            if (d.data?.status === 'warning') return '#d48806';
            return '#fff';
          },
          lineWidth: (d) => (d.data?.status === 'error' || d.data?.status === 'warning' ? 3 : 2),
          labelText: (d) => d.data?.label || d.id,
          labelFill: '#262626',
          labelFontSize: 12,
          labelFontWeight: 600,
          labelPlacement: 'bottom',
          labelOffsetY: 8,
          labelBackground: true,
          labelBackgroundFill: '#ffffffcc',
          labelBackgroundRadius: 4,
          labelPadding: [2, 6],
          // 状态指示器 (右上角小圆点): G6 5.x 只支持 badges (复数) 数组
          // badges 是数组, 空数组表示不显示, 元素含 text/fill/placement 等
          badges: (d) => {
            if (d.data?.status === 'error') {
              return [{ text: '!', fill: '#f5222d', fontSize: 11, fontWeight: 700, placement: 'top-right' }];
            }
            if (d.data?.status === 'warning') {
              return [{ text: '!', fill: '#faad14', fontSize: 11, fontWeight: 700, placement: 'top-right' }];
            }
            return [];
          },
        },
        state: {
          selected: {
            lineWidth: 4,
            stroke: '#1890ff',
            shadowColor: '#1890ff',
            shadowBlur: 12,
          },
        },
      },
      edge: {
        type: 'line',
        style: {
          stroke: (d) => {
            if ((d.data?.errorRate || 0) > 1) return '#f5222d';
            if ((d.data?.errorRate || 0) > 0.5) return '#faad14';
            return '#91caff';
          },
          lineWidth: (d) => CALL_TYPE_CONFIG[d.data?.callType]?.lineWidth || 2,
          endArrow: true,
          endArrowSize: 8,
          lineDash: (d) => CALL_TYPE_CONFIG[d.data?.callType]?.lineDash || null,
          lineDashOffset: 0,
          opacity: 1,
        },
      },
      behaviors: [
        'zoom-canvas',
        'drag-canvas',
        'drag-element',
        { type: 'hover-activate', degree: 1 },
      ],
    }));
  } catch (err) {
    console.error('[TopologyChart] G6 初始化失败:', err);
    return null;
  }

  // 关键修复: G6 5.x 的 new Graph() 不会自动 render, 必须显式调用 graph.render() 才会绘制
  // 4.x 时代 new Graph() 会自动渲染; 5.x 改为异步, 必须手动触发
  // 详见 node_modules/@antv/g6/esm/runtime/graph.js:34-62 (constructor 没有调用 this.render)
  graph.render()
    .then(() => {
      const nodeCount = graph.getNodeData().length;
      const edgeCount = graph.getEdgeData().length;
      console.log('[TopologyChart] G6 渲染完成, 节点:', nodeCount, '边:', edgeCount);
      if (nodeCount === 0) {
        console.warn('[TopologyChart] 警告: 渲染后没有节点, 请检查数据源和筛选条件');
      }
    })
    .catch((err) => {
      console.error('[TopologyChart] G6 render 失败:', err);
    });

  // 节点事件
  graph.on('node:pointerenter', (event) => {
    const nodeId = event.target.id;
    const nodeData = graph.getNodeData(nodeId);
    if (nodeData) showNodeTooltip(event.nativeEvent || event, nodeData);
  });
  graph.on('node:pointerleave', hideTooltip);
  graph.on('node:click', (event) => {
    const nodeId = event.target.id;
    const nodeData = graph.getNodeData(nodeId);
    if (!nodeData) return;
    selectedNode.value = nodeData;
    detailDrawerVisible.value = true;
    highlightPath(nodeId);
    emit('node-click', nodeData);
  });

  // 边事件
  graph.on('edge:pointerenter', (event) => {
    const edgeId = event.target.id;
    const edgeData = graph.getEdgeData(edgeId);
    if (edgeData) showEdgeTooltip(event.nativeEvent || event, edgeData);
  });
  graph.on('edge:pointerleave', hideTooltip);

  graph.on('canvas:drag', hideTooltip);
  graph.on('canvas:click', clearHighlight);

  graph.once('afterrender', () => {
    graph.fitView({ padding: 40 });
    graph.fitCenter();
    startEdgeAnimation(graph);
  });

  graphInstance.value = graph;
  return graph;
};

// 容器尺寸变化处理: tab 切换、窗口缩放时调用
const resizeAndFit = () => {
  const graph = graphInstance.value;
  const container = containerRef.value;
  if (!graph || !container) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (w <= 0 || h <= 0) return;
  graph.setSize(w, h);
  // 防止布局抖动, 节流
  requestAnimationFrame(() => {
    if (graphInstance.value) {
      graphInstance.value.fitView({ padding: 40 });
      graphInstance.value.fitCenter();
    }
  });
};

// 延迟初始化 (处理 el-tab-pane 初始为 display:none 的场景)
const tryInitWithRetry = (attempts = 0) => {
  if (initRetryTimer) {
    clearTimeout(initRetryTimer);
    initRetryTimer = null;
  }
  if (graphInstance.value) return; // 已初始化
  const container = containerRef.value;
  if (!container) {
    if (attempts < 10) {
      initRetryTimer = setTimeout(() => tryInitWithRetry(attempts + 1), 200);
    }
    return;
  }
  const w = container.clientWidth;
  const h = container.clientHeight;
  // 即使尺寸为 0 也先创建实例 (G6 5.x 内部会等待), 但最多重试到容器有尺寸
  if ((w === 0 || h === 0) && attempts < 15) {
    initRetryTimer = setTimeout(() => tryInitWithRetry(attempts + 1), 200);
    return;
  }
  initGraph();
};

// ============== 低频边流动动画 (2s/帧) ==============
const startEdgeAnimation = (graph) => {
  if (animationTimer) clearInterval(animationTimer);
  animationOffset = 0;
  animationTimer = setInterval(() => {
    if (!graphInstance.value) return;
    // G6 5.x: getEdgeData() 无参返回所有边数据
    const edges = graph.getEdgeData();
    if (!edges?.length) return;
    graph.updateEdgeData(edges.map((edge) => ({
      id: edge.id,
      style: { lineDashOffset: animationOffset },
    })));
    animationOffset = (animationOffset - 1) % 12;
  }, 2000);
};

const stopEdgeAnimation = () => {
  if (animationTimer) {
    clearInterval(animationTimer);
    animationTimer = null;
  }
};

// ============== 交互方法 ==============
const handleZoomIn = () => graphInstance.value?.zoomBy(1.2);
const handleZoomOut = () => graphInstance.value?.zoomBy(0.8);
const handleFitView = () => graphInstance.value?.fitView({ padding: 40 });

const handleRefresh = async () => {
  loading.value = true;
  emit('refresh', currentSystemId.value);
  await new Promise((r) => setTimeout(r, 500));
  // 重新构建图
  if (graphInstance.value) {
    graphInstance.value.setData(filteredTopologyData.value);
    graphInstance.value.setLayout(getLayoutConfig(layoutType.value));
    await graphInstance.value.layout();
  }
  loading.value = false;
};

const handleClearHighlight = () => {
  clearHighlight();
  selectedNode.value = null;
  detailDrawerVisible.value = false;
};

const handleLayoutChange = async () => {
  const graph = graphInstance.value;
  if (!graph) return;
  graph.setLayout(getLayoutConfig(layoutType.value));
  await graph.layout();
};

const handleSystemChange = async () => {
  emit('system-change', currentSystemId.value);
  await nextTick();
  if (graphInstance.value) {
    graphInstance.value.setData(filteredTopologyData.value);
    graphInstance.value.setLayout(getLayoutConfig(layoutType.value));
    await graphInstance.value.layout();
  }
};

const handleViewModeChange = () => {
  // 切换为列表视图时,可由父组件接管
  if (viewMode.value === 'list') {
    emit('view-mode-change', 'list');
  }
};

const handleSearchInput = () => {
  // 触发 filter 重新计算即可,无需手动重绘
  if (graphInstance.value) {
    graphInstance.value.setData(filteredTopologyData.value);
    graphInstance.value.setLayout(getLayoutConfig(layoutType.value));
  }
};

const handleFilterChange = () => {
  if (graphInstance.value) {
    graphInstance.value.setData(filteredTopologyData.value);
    graphInstance.value.setLayout(getLayoutConfig(layoutType.value));
  }
};

const focusNodeById = (id) => {
  selectedNode.value = currentTopologyData.value.nodes.find((n) => n.id === id) || null;
  if (selectedNode.value) {
    detailDrawerVisible.value = true;
    highlightPath(id);
  }
};

const handleFocusNode = () => {
  const graph = graphInstance.value;
  if (!graph || !selectedNode.value) return;
  // G6 5.x: fitView 自带居中, 通过 padding 留出空间便于节点居中
  graph.fitView({ padding: 80 });
};

const handleViewTraces = () => {
  emit('view-traces', selectedNode.value);
  detailDrawerVisible.value = false;
};

const handleViewMetrics = () => {
  // 跳转到指标页 (示例)
  console.log('[TopologyChart] 查看指标:', selectedNode.value?.id);
};

const handleViewLogs = () => {
  // 跳转到日志页 (示例)
  console.log('[TopologyChart] 查看日志:', selectedNode.value?.id);
};

// ============== 窗口/容器大小变化 ==============
const handleResize = () => resizeAndFit();

// ============== 监听数据变化自动重绘 ==============
watch(filteredTopologyData, async (val) => {
  if (graphInstance.value && val) {
    graphInstance.value.setData(val);
    await graphInstance.value.layout();
    // 数据更新后重新居中
    requestAnimationFrame(() => {
      if (graphInstance.value) {
        graphInstance.value.fitView({ padding: 40 });
        graphInstance.value.fitCenter();
      }
    });
  }
});

// ============== 生命周期 ==============
onMounted(() => {
  // 使用 ResizeObserver 监听容器尺寸变化, 解决 el-tab-pane 隐藏时初始化问题
  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        // 容器从 0 变为有尺寸时, 自动初始化或重绘
        if (width > 0 && height > 0) {
          if (!graphInstance.value) {
            // 首次有效尺寸: 初始化图
            tryInitWithRetry();
          } else {
            // 后续尺寸变化: 重设尺寸并居中
            resizeAndFit();
          }
        }
      }
    });
    resizeObserver.observe(containerRef.value);
  }
  // 兜底: 延迟初始化 (兼容老旧浏览器或异常场景)
  nextTick(() => setTimeout(() => tryInitWithRetry(), 150));
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (initRetryTimer) {
    clearTimeout(initRetryTimer);
    initRetryTimer = null;
  }
  stopEdgeAnimation();
  hideTooltip();
  if (tooltipEl) {
    document.body.removeChild(tooltipEl);
    tooltipEl = null;
  }
  if (graphInstance.value) {
    graphInstance.value.destroy();
    graphInstance.value = null;
  }
});

// ============== 暴露给父组件的方法 ==============
/**
 * 手动重绘: 当父组件切换 tab / 容器尺寸变化时调用
 * 父组件使用: <Topology ref="topologyRef" /> 然后 topologyRef.value?.redraw()
 */
defineExpose({
  redraw: () => {
    if (!graphInstance.value) {
      tryInitWithRetry();
    } else {
      resizeAndFit();
    }
  },
  fitView: () => graphInstance.value?.fitView({ padding: 40 }),
  getGraph: () => graphInstance.value,
});
</script>

<style scoped>
.topology-container {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 700px;
  background:
    radial-gradient(circle at 20% 20%, rgba(24, 144, 255, 0.06) 0%, transparent 40%),
    radial-gradient(circle at 80% 80%, rgba(114, 46, 209, 0.05) 0%, transparent 45%),
    linear-gradient(135deg, #f5f7fa 0%, #e4e8eb 100%);
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* ============ 顶部工具栏 ============ */
.topology-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(228, 232, 237, 0.6);
  box-shadow: 0 1px 4px rgba(15, 33, 68, 0.04);
  flex-shrink: 0;
  flex-wrap: wrap;
}

.topology-toolbar__system {
  width: 220px;
}
.topology-toolbar__system-icon {
  margin-right: 4px;
  color: #1890ff;
}
.topology-toolbar__layout {
  width: 130px;
}
.topology-toolbar__actions {
  display: inline-flex;
}
.topology-toolbar__spacer {
  flex: 1;
}
.topology-toolbar__search {
  width: 220px;
}

.system-option {
  display: flex;
  align-items: center;
  gap: 8px;
}
.system-option__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.system-option__tag {
  margin-left: auto;
}

/* ============ 筛选条 ============ */
.topology-filter {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.6);
  border-bottom: 1px solid rgba(228, 232, 237, 0.4);
  flex-shrink: 0;
  flex-wrap: wrap;
}
.topology-filter__group {
  display: flex;
  align-items: center;
  gap: 8px;
}
.topology-filter__label {
  font-size: 13px;
  color: #595959;
  font-weight: 500;
}
.topology-filter__stats {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

/* ============ 画布 ============ */
.topology-canvas {
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 500px;
  position: relative;
  overflow: hidden;
}

/* G6 内部 canvas/svg 容器兜底 */
.topology-canvas :deep(canvas),
.topology-canvas :deep(svg) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}

.topology-loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 8px;
  background: rgba(255, 255, 255, 0.6);
  color: #1890ff;
  font-size: 13px;
  z-index: 5;
}

.topology-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ============ 浮动图例 ============ */
.topology-legend {
  position: absolute;
  bottom: 16px;
  right: 16px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(8px);
  padding: 12px 16px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(15, 33, 68, 0.1);
  font-size: 12px;
  z-index: 4;
  max-width: 240px;
}
.topology-legend__section + .topology-legend__section {
  margin-top: 8px;
}
.topology-legend__title {
  font-weight: 600;
  margin-bottom: 6px;
  color: #262626;
  font-size: 12px;
}
.topology-legend__item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  color: #595959;
}
.topology-legend__divider {
  height: 1px;
  background: #e4e7ed;
  margin: 8px 0;
}
.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}
.legend-shape {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
}
.legend-shape.shape-circle   { border-radius: 50%; }
.legend-shape.shape-rect     { border-radius: 2px; }
.legend-shape.shape-ellipse  { border-radius: 50%; height: 8px; }
.legend-shape.shape-diamond  { transform: rotate(45deg); width: 10px; height: 10px; }
.legend-shape.shape-hexagon  {
  clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%);
}
.legend-shape.shape-triangle {
  width: 0;
  height: 0;
  background: transparent !important;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-bottom-style: solid;
}
.legend-shape.shape-star {
  /* 五角星 clip-path (来自 clip-path-polygon 社区方案) */
  background: transparent !important;
  position: relative;
}
.legend-shape.shape-star::before {
  content: '★';
  color: inherit;
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  line-height: 1;
}
/* 上面 :before 里的颜色需要从父元素继承,这里给个兜底 */
.legend-shape.shape-star {
  color: #9254de;
}
.legend-shape.shape-donut {
  border-radius: 50%;
  border: 3px solid #13c2c2;
  background: transparent !important;
  width: 12px;
  height: 12px;
  box-sizing: border-box;
}
.legend-line {
  display: inline-block;
  width: 22px;
  height: 0;
  flex-shrink: 0;
  border-top: 2px solid #1890ff;
}
.legend-line.line-solid { border-top-style: solid; }
.legend-line.line-dash  { border-top-style: dashed; }
.legend-line.line-dot   {
  border-top-style: dotted;
  border-top-width: 3px;
}
.legend-line.line-mq    {
  border-top: none;
  background: linear-gradient(to right, #1890ff 50%, transparent 50%);
  background-size: 6px 2px;
  background-repeat: repeat-x;
  background-position: 0 50%;
  height: 2px;
}

/* ============ 节点详情抽屉 ============ */
:deep(.topology-drawer .el-drawer__body) {
  padding: 0;
}

.node-detail {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.node-detail__header {
  position: relative;
  padding: 20px;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 14px;
}
.node-detail__icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}
.node-detail__title {
  flex: 1;
  min-width: 0;
}
.node-detail__name {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.node-detail__meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.node-detail__close {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
  border: none;
}
.node-detail__close:hover {
  background: rgba(255, 255, 255, 0.35);
}
.node-detail__body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px 24px;
}
.node-detail__section {
  margin-bottom: 22px;
}
.node-detail__section-title {
  font-size: 13px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.node-detail__empty {
  font-size: 12px;
  color: #8c8c8c;
  padding: 8px 0;
}
.node-detail__metrics {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}
.metric-item {
  padding: 12px;
  background: linear-gradient(135deg, #fafbff 0%, #f0f5ff 100%);
  border: 1px solid #e8eaff;
  border-radius: 8px;
  text-align: center;
}
.metric-item__label {
  font-size: 12px;
  color: #8c8c8c;
  margin-bottom: 4px;
}
.metric-item__value {
  font-size: 22px;
  font-weight: 600;
  color: #1890ff;
  line-height: 1.2;
}
.metric-item__unit {
  font-size: 11px;
  color: #bfbfbf;
  margin-top: 2px;
}
.dep-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  margin-bottom: 6px;
  background: #fafafa;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
}
.dep-item:hover {
  background: #e6f7ff;
  transform: translateX(2px);
}
.dep-item__arrow {
  color: #1890ff;
  font-weight: 600;
  width: 16px;
  text-align: center;
}
.dep-item__name {
  flex: 1;
  font-size: 13px;
  color: #262626;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dep-item__rate {
  font-size: 12px;
  color: #8c8c8c;
}
.node-detail__actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
</style>
