<!--
  TopologyChart - SkyWalking 风格微服务链路拓扑图
  ============================================================
  视觉规范:
  1. 节点统一六边形 + 内嵌 PNG 技术图标 (来自 /public/logo/)
  2. 边框颜色编码状态: 绿=健康 / 橙=告警 / 红=异常
  3. 边上 RPM 标签 (每分钟请求数)
  4. 节点下方显示服务名 + 平均延迟 (ms)
  5. 节点详情改为内嵌右侧面板 (替代 el-drawer)
  6. G6 5.x 适配: 显式 render()、getEdgeData/getNodeData
-->
<template>
  <div class="topology-container">
    <!-- ============ 顶部工具栏 ============ -->
    <div class="topology-toolbar">
      <!-- 系统选择器 -->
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
      </el-button-group>

      <div class="topology-toolbar__spacer" />

      <!-- 状态筛选 -->
      <div class="topology-toolbar__filters">
        <span class="topology-toolbar__filter-label">状态:</span>
        <el-checkbox-group v-model="statusFilters" size="small" @change="handleFilterChange">
          <el-checkbox-button label="healthy">
            <span class="filter-dot" style="background:#52c41a"></span>正常
          </el-checkbox-button>
          <el-checkbox-button label="warning">
            <span class="filter-dot" style="background:#faad14"></span>告警
          </el-checkbox-button>
          <el-checkbox-button label="error">
            <span class="filter-dot" style="background:#f5222d"></span>异常
          </el-checkbox-button>
        </el-checkbox-group>
      </div>

      <!-- 搜索节点 -->
      <el-input
          v-model="searchKeyword"
          size="small"
          placeholder="搜索服务名"
          clearable
          class="topology-toolbar__search"
          :prefix-icon="Search"
          @input="handleSearchInput"
      />
    </div>

    <!-- ============ 主体: 拓扑画布 + 右侧详情面板 ============ -->
    <div class="topology-main">
      <!-- 拓扑画布 -->
      <div ref="containerRef" class="topology-canvas" />

      <!-- 内嵌节点详情面板 (右侧浮动) -->
      <transition name="slide-panel">
        <div v-if="selectedNode && panelVisible" class="topology-side-panel">
          <div
              class="side-panel__header"
              :style="{ background: getHeaderGradient(selectedNode.data) }"
          >
            <img
                :src="resolveLogo(selectedNode.data)"
                class="side-panel__avatar"
                :alt="selectedNode.data.label"
            />
            <div class="side-panel__title">
              <div class="side-panel__name">{{ selectedNode.data.label }}</div>
              <div class="side-panel__meta">
                <el-tag
                    size="small"
                    :type="statusTagType(selectedNode.data.status)"
                    effect="dark"
                >{{ statusText(selectedNode.data.status) }}</el-tag>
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
                class="side-panel__close"
                @click="closePanel"
            />
          </div>

          <div class="side-panel__body">
            <!-- 实时指标 -->
            <div class="side-panel__section">
              <div class="side-panel__section-title">实时指标</div>
              <div class="side-panel__metrics">
                <div class="metric-item">
                  <div class="metric-item__label">RPM</div>
                  <div class="metric-item__value">{{ formatNumber(selectedNode.data.rpm) }}</div>
                  <div class="metric-item__unit">req/min</div>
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
            <div class="side-panel__section">
              <div class="side-panel__section-title">
                上游调用方
                <el-tag size="small" type="info" effect="plain">{{ relatedEdges.upstream.length }}</el-tag>
              </div>
              <div v-if="relatedEdges.upstream.length === 0" class="side-panel__empty">
                无上游依赖 (入口节点)
              </div>
              <div
                  v-for="edge in relatedEdges.upstream"
                  :key="`up-${edge.id}`"
                  class="dep-item"
                  @click="focusNodeById(edge.source)"
              >
                <img :src="resolveLogoById(edge.source)" class="dep-item__icon" :alt="getNodeNameById(edge.source)" />
                <span class="dep-item__name">{{ getNodeNameById(edge.source) }}</span>
                <span class="dep-item__rate">{{ edge.data.rpm || 0 }} RPM</span>
              </div>
            </div>

            <div class="side-panel__section">
              <div class="side-panel__section-title">
                下游被调方
                <el-tag size="small" type="info" effect="plain">{{ relatedEdges.downstream.length }}</el-tag>
              </div>
              <div v-if="relatedEdges.downstream.length === 0" class="side-panel__empty">
                无下游依赖 (出口节点)
              </div>
              <div
                  v-for="edge in relatedEdges.downstream"
                  :key="`down-${edge.id}`"
                  class="dep-item"
                  @click="focusNodeById(edge.target)"
              >
                <img :src="resolveLogoById(edge.target)" class="dep-item__icon" :alt="getNodeNameById(edge.target)" />
                <span class="dep-item__name">{{ getNodeNameById(edge.target) }}</span>
                <span class="dep-item__rate">{{ edge.data.rpm || 0 }} RPM</span>
              </div>
            </div>
          </div>
        </div>
      </transition>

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
    </div>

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
        <div class="topology-legend__title">图例说明</div>
        <div class="topology-legend__item">
          <span class="legend-shape-mini shape-hex"></span> 六边形 = 服务节点
        </div>
        <div class="topology-legend__item">
          <span class="legend-line-m"></span> 边标签 = RPM
        </div>
      </div>
    </div>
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
  Close,
  Search,
  Loading,
} from '@element-plus/icons-vue';

// ============== Props ==============
const props = defineProps({
  systems: {
    type: Array,
    default: () => ([
      { id: 'order',   name: '订单中心', env: 'PROD',    color: '#1890ff' },
      { id: 'payment', name: '支付中心', env: 'PROD',    color: '#722ed1' },
      { id: 'user',    name: '用户中心', env: 'PROD',    color: '#13c2c2' },
      { id: 'show',    name: 'SkyWalking Demo', env: 'STAGING', color: '#fa8c16' },
    ]),
  },
  topologyMap: {
    type: Object,
    default: () => ({}),
  },
  defaultSystemId: {
    type: String,
    default: '',
  },
  useMockData: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits(['system-change', 'node-click', 'refresh', 'view-traces']);

// ============== 节点类型 → Logo PNG 映射 ==============
// 基于 public/logo 现有资源进行映射
const LOGO_MAP = {
  // 数据库
  postgresql:  'mariadb.png',     // PostgreSQL 用 mariadb 近似
  postgres:    'mariadb.png',
  psql:        'mariadb.png',
  mysql:       'mysqlpng.png',
  mariadb:     'mariadb.png',
  oracle:      'oracle.png',
  mongo:       'mongo.png',
  mongodb:     'mongo.png',
  redis:       'redis.png',
  elastic:     'es.png',
  es:          'es.png',
  clickhouse:  'clickhouse.png',
  database:    'db.png',
  db:          'db.png',
  // 缓存
  cache:       'redis.png',
  // 消息队列
  mq:          'kafka.png',
  kafka:       'kafka.png',
  // 容器/编排
  docker:      'docker.png',
  k8s:         'k8s.png',
  rcmd:        'docker.png',
  // 微服务/框架
  service:     'spring.png',
  spring:      'spring.png',
  springcloud: 'springcloud.png',
  dubbo:       'dubbo.png',
  nodejs:      'nodejs.png',
  // 网关/配置
  gateway:     'nacos.png',
  config:      'nacos.png',
  nacos:       'nacos.png',
  // 负载均衡
  lb:          'dubbo.png',
  // 前端
  web:         'ghost-white.png',
  frontend:    'ghost-white.png',
  app:         'ghost.png',
  // 用户
  user:        'user.png',
  // 第三方/外部
  thirdparty:  'user.png',
  external:    'user.png',
  // SkyWalking 自身
  skywalking:  'ghost.png',
  // 默认
  default:     'ghost.png',
};

const resolveLogo = (data) => {
  const type = data?.type || 'default';
  const file = LOGO_MAP[type] || LOGO_MAP.default;
  return `/logo/${file}`;
};

const resolveLogoById = (id) => {
  const node = currentTopologyData.value?.nodes?.find((n) => n.id === id);
  return resolveLogo(node?.data || {});
};

// ============== 节点类型元信息 (标签、状态颜色) ==============
const NODE_TYPE_CONFIG = {
  gateway:     { label: '网关',     color: '#1890ff' },
  service:     { label: '微服务',   color: '#52c41a' },
  database:    { label: '数据库',   color: '#722ed1' },
  cache:       { label: '缓存',     color: '#eb2f96' },
  mq:          { label: '消息队列', color: '#fa8c16' },
  external:    { label: '外部系统', color: '#8c8c8c' },
  thirdparty:  { label: '第三方API',color: '#fadb14' },
  web:         { label: '前端应用', color: '#13c2c2' },
  config:      { label: '配置中心', color: '#9254de' },
  lb:          { label: '负载均衡', color: '#2f54eb' },
  // 扩展类型
  postgresql:  { label: 'PostgreSQL', color: '#336791' },
  psql:        { label: 'PostgreSQL', color: '#336791' },
  skywalking:  { label: 'SkyWalking', color: '#0074cc' },
  rcmd:        { label: '容器服务',  color: '#2496ed' },
  frontend:    { label: '前端',     color: '#13c2c2' },
  app:         { label: '应用',     color: '#52c41a' },
  user:        { label: '用户',     color: '#1890ff' },
  redis:       { label: 'Redis',    color: '#dc382d' },
  mysql:       { label: 'MySQL',    color: '#00758f' },
};

const STATUS_BORDER_COLORS = {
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
const layoutType = ref('dagre');
const searchKeyword = ref('');
const statusFilters = ref(['healthy', 'warning', 'error']);
const selectedNode = ref(null);
const panelVisible = ref(false);
const loading = ref(false);

// ============== 计算属性 ==============
const currentTopologyData = computed(() => {
  if (!props.useMockData) return props.topologyMap[currentSystemId.value] || { nodes: [], edges: [] };
  return MOCK_TOPOLOGY_MAP[currentSystemId.value] || MOCK_TOPOLOGY_MAP.show;
});

const filteredTopologyData = computed(() => {
  const { nodes, edges } = currentTopologyData.value;
  const kw = searchKeyword.value.trim().toLowerCase();
  const matchedNodeIds = new Set();

  const filteredNodes = nodes.filter((n) => {
    if (!statusFilters.value.includes(n.data.status)) return false;
    if (kw && !(n.data.label?.toLowerCase().includes(kw) || n.id.toLowerCase().includes(kw))) return false;
    matchedNodeIds.add(n.id);
    return true;
  });

  const filteredEdges = edges.filter((e) =>
      matchedNodeIds.has(e.source) && matchedNodeIds.has(e.target)
  );

  return { nodes: filteredNodes, edges: filteredEdges };
});

const filteredNodeCount = computed(() => filteredTopologyData.value.nodes.length);
const filteredEdgeCount = computed(() => filteredTopologyData.value.edges.length);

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
const envTagType = (env) => {
  if (env === 'PROD') return 'danger';
  if (env === 'STAGING') return 'warning';
  if (env === 'DEV') return 'info';
  return '';
};
const getNodeTypeLabel = (type) => NODE_TYPE_CONFIG[type]?.label || type;
const getNodeNameById = (id) =>
    currentTopologyData.value.nodes.find((n) => n.id === id)?.data?.label || id;

const getBorderColor = (status) => STATUS_BORDER_COLORS[status] || STATUS_BORDER_COLORS.healthy;

const getHeaderGradient = (data) => {
  const c = getBorderColor(data.status);
  return `linear-gradient(135deg, ${c} 0%, ${c}dd 100%)`;
};

const formatNumber = (n) => {
  if (n == null) return '0';
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
};

// ============== G6 5.x: 数据转换 (添加节点尺寸/logo/borderColor 等) ==============
// 不需要自定义节点类, 直接使用内置 hexagon + 在节点的 style 中配置:
//   - iconSrc: PNG logo URL (G6 5.x Icon shape 自动渲染图片)
//   - labelText / labelPlacement: 节点下方标签
//   - badges: 状态指示器数组
//   - stroke / fill / lineWidth: 边框颜色编码状态
const transformData = (data) => {
  const nodes = data.nodes.map((n) => {
    const status = n.data.status || 'healthy';
    const isError = status === 'error';
    const isWarning = status === 'warning';
    const borderColor = getBorderColor(status);

    return {
      ...n,
      type: 'hexagon',
      style: {
        size: 72,
        fill: '#ffffff',
        stroke: borderColor,
        lineWidth: isError || isWarning ? 3 : 2.5,
        // 内嵌 Logo (G6 5.x Icon shape 通过 src 自动渲染图片)
        icon: true,
        iconSrc: resolveLogo(n.data),
        iconWidth: 44,
        iconHeight: 44,
        // 节点下方标签 (服务名 + 平均延迟, 用 \n 换行)
        label: true,
        labelText: (n.data.label || n.id) + (
          n.data.latency != null && n.data.latency !== 0
            ? `\n${n.data.latency} MS`
            : ''
        ),
        labelPlacement: 'bottom',
        labelFill: '#262626',
        labelFontSize: 12,
        labelFontWeight: 500,
        labelBackground: false,
        // 状态指示器 (右上角)
        badges: isError
          ? [{ text: '!', fill: '#f5222d', fontSize: 11, fontWeight: 700, placement: 'top-right' }]
          : isWarning
            ? [{ text: '!', fill: '#faad14', fontSize: 11, fontWeight: 700, placement: 'top-right' }]
            : [],
        // 异常时的光晕
        halo: isError,
        haloStroke: '#f5222d',
        haloLineWidth: 10,
        haloStrokeOpacity: 0.25,
      },
    };
  });

  const edges = data.edges.map((e, idx) => ({
    ...e,
    id: e.id || `edge-${idx}`,
    type: 'line',
    style: {
      stroke: '#91caff',
      lineWidth: 2,
      endArrow: true,
      endArrowSize: 8,
      lineDash: [4, 4],
      // RPM 标签
      labelText: e.data?.rpm != null ? `${e.data.rpm} RPM` : '',
      labelFill: '#595959',
      labelFontSize: 11,
      labelFontWeight: 500,
      labelBackground: true,
      labelBackgroundFill: '#fafafa',
      labelBackgroundRadius: 4,
      labelPadding: [2, 6],
    },
  }));

  return { nodes, edges };
};

// ============== 模拟数据: SkyWalking 风格多系统拓扑 ==============
// 风格1: 仿 SkyWalking Demo (show 系统)
const SHOW_TOPOLOGY = {
  nodes: [
    { id: 'user',         data: { label: 'User',          type: 'user',        status: 'healthy', rpm: 27,    latency: 0,    errorRate: 0,   instances: 1 } },
    { id: 'rating',       data: { label: 'rating',        type: 'service',     status: 'warning', rpm: 26,    latency: 0,    errorRate: 0.5, instances: 2, protocol: 'HTTP' } },
    { id: 'psql-show',    data: { label: 'psql.skywalking-show', type: 'postgresql', status: 'warning', rpm: 31, latency: 0, errorRate: 0.3, instances: 1, protocol: 'PG' } },
    { id: 'rcmd',         data: { label: 'rcmd:80',       type: 'rcmd',        status: 'healthy', rpm: 5,     latency: 0,    errorRate: 0,   instances: 1, protocol: 'TCP' } },
    { id: 'frontend',     data: { label: 'frontend',      type: 'frontend',    status: 'warning', rpm: 11,    latency: 40.2, errorRate: 0.2, instances: 2, protocol: 'HTTP' } },
    { id: 'songs',        data: { label: 'songs',         type: 'service',     status: 'healthy', rpm: 14,    latency: 4.1,  errorRate: 0,   instances: 2, protocol: 'gRPC' } },
    { id: 'gateway',      data: { label: 'gateway',       type: 'gateway',     status: 'healthy', rpm: 11,    latency: 23.3, errorRate: 0,   instances: 3, protocol: 'HTTP' } },
    { id: 'app',          data: { label: 'app',           type: 'app',         status: 'error',   rpm: 11,    latency: 32.4, errorRate: 5.8, instances: 2, protocol: 'HTTP' } },
  ],
  edges: [
    { source: 'user',      target: 'rating',     data: { rpm: 27.2, latency: 0,   errorRate: 0,   callType: 'sync' } },
    { source: 'user',      target: 'songs',      data: { rpm: 5.9,  latency: 4,   errorRate: 0,   callType: 'sync' } },
    { source: 'rating',    target: 'psql-show',  data: { rpm: 26.8, latency: 0,   errorRate: 0.5, callType: 'sync' } },
    { source: 'psql-show', target: 'rcmd',       data: { rpm: 31.7, latency: 0,   errorRate: 0.3, callType: 'sync' } },
    { source: 'rcmd',      target: 'frontend',   data: { rpm: 5.9,  latency: 0,   errorRate: 0,   callType: 'sync' } },
    { source: 'frontend',  target: 'songs',      data: { rpm: 11.8, latency: 4,   errorRate: 0,   callType: 'sync' } },
    { source: 'songs',     target: 'gateway',    data: { rpm: 5.9,  latency: 4,   errorRate: 0,   callType: 'sync' } },
    { source: 'gateway',   target: 'app',        data: { rpm: 11.8, latency: 23,  errorRate: 0,   callType: 'sync' } },
    { source: 'app',       target: 'songs',      data: { rpm: 11.8, latency: 32,  errorRate: 5.8, callType: 'sync' } },
  ],
};

// 风格2: 订单系统
const ORDER_TOPOLOGY = {
  nodes: [
    { id: 'web-app',       data: { label: '商城 Web',     type: 'web',         status: 'healthy', rpm: 1920, latency: 18,  errorRate: 0.1, instances: 3, protocol: 'HTTPS' } },
    { id: 'lb',            data: { label: 'SLB',          type: 'lb',          status: 'healthy', rpm: 1920, latency: 2,   errorRate: 0,   instances: 2, protocol: 'L4' } },
    { id: 'api-gateway',   data: { label: 'API Gateway',  type: 'gateway',     status: 'healthy', rpm: 920,  latency: 12,  errorRate: 0.1, instances: 4, protocol: 'HTTP' } },
    { id: 'order-svc',     data: { label: 'Order Svc',    type: 'service',     status: 'warning', rpm: 252,  latency: 85,  errorRate: 1.5, instances: 6, protocol: 'gRPC' } },
    { id: 'payment-svc',   data: { label: 'Payment Svc',  type: 'service',     status: 'healthy', rpm: 228,  latency: 120, errorRate: 0.3, instances: 4, protocol: 'gRPC' } },
    { id: 'mysql-order',   data: { label: 'MySQL-Order',  type: 'mysql',       status: 'healthy', rpm: 720,  latency: 8,   errorRate: 0.01, instances: 3, protocol: 'MySQL' } },
    { id: 'redis-session', data: { label: 'Redis',        type: 'cache',       status: 'healthy', rpm: 3360, latency: 2,   errorRate: 0.001, instances: 6, protocol: 'Redis' } },
    { id: 'kafka-bus',     data: { label: 'Kafka',        type: 'mq',          status: 'healthy', rpm: 1920, latency: 5,   errorRate: 0.02, instances: 5, protocol: 'MQ' } },
    { id: 'bank-api',      data: { label: '银行支付',     type: 'thirdparty',  status: 'healthy', rpm: 228,  latency: 220, errorRate: 0.3, instances: 1, protocol: 'HTTPS' } },
  ],
  edges: [
    { source: 'web-app',      target: 'lb',           data: { rpm: 1920, latency: 2,   errorRate: 0,    callType: 'sync' } },
    { source: 'lb',           target: 'api-gateway',  data: { rpm: 1920, latency: 2,   errorRate: 0,    callType: 'sync' } },
    { source: 'api-gateway',  target: 'order-svc',    data: { rpm: 252,  latency: 85,  errorRate: 1.5,  callType: 'sync' } },
    { source: 'api-gateway',  target: 'payment-svc',  data: { rpm: 228,  latency: 120, errorRate: 0.3,  callType: 'sync' } },
    { source: 'order-svc',    target: 'mysql-order',  data: { rpm: 720,  latency: 8,   errorRate: 0.01, callType: 'sync' } },
    { source: 'order-svc',    target: 'redis-session',data: { rpm: 1440, latency: 2,   errorRate: 0.001,callType: 'sync' } },
    { source: 'order-svc',    target: 'kafka-bus',    data: { rpm: 252,  latency: 5,   errorRate: 0.02, callType: 'async' } },
    { source: 'kafka-bus',    target: 'payment-svc',  data: { rpm: 228,  latency: 120, errorRate: 0.3,  callType: 'event' } },
    { source: 'payment-svc',  target: 'bank-api',     data: { rpm: 228,  latency: 220, errorRate: 0.3,  callType: 'sync' } },
  ],
};

// 风格3: 用户中心
const USER_TOPOLOGY = {
  nodes: [
    { id: 'user-web',     data: { label: '用户中心 Web',  type: 'web',      status: 'healthy', rpm: 5100, latency: 35,  errorRate: 0.2, instances: 4 } },
    { id: 'user-gateway', data: { label: 'User Gateway',  type: 'gateway',  status: 'healthy', rpm: 5100, latency: 5,   errorRate: 0,   instances: 3 } },
    { id: 'user-svc',     data: { label: 'User Svc',      type: 'service',  status: 'healthy', rpm: 3720, latency: 18,  errorRate: 0.1, instances: 8 } },
    { id: 'auth-svc',     data: { label: 'Auth Svc',      type: 'service',  status: 'healthy', rpm: 2700, latency: 22,  errorRate: 0.1, instances: 4 } },
    { id: 'profile-svc',  data: { label: 'Profile Svc',   type: 'service',  status: 'healthy', rpm: 1320, latency: 28,  errorRate: 0.1, instances: 3 } },
    { id: 'user-mysql',   data: { label: 'MySQL',         type: 'mysql',    status: 'healthy', rpm: 7200, latency: 8,   errorRate: 0.01, instances: 5 } },
    { id: 'user-redis',   data: { label: 'Redis',         type: 'cache',    status: 'healthy', rpm: 14400, latency: 1,  errorRate: 0, instances: 6 } },
    { id: 'sms-ext',      data: { label: '短信网关',      type: 'external', status: 'warning', rpm: 192,  latency: 850, errorRate: 2.1, instances: 1 } },
  ],
  edges: [
    { source: 'user-web',     target: 'user-gateway', data: { rpm: 5100,  latency: 5,   errorRate: 0,    callType: 'sync' } },
    { source: 'user-gateway', target: 'user-svc',     data: { rpm: 3720,  latency: 18,  errorRate: 0.1,  callType: 'sync' } },
    { source: 'user-gateway', target: 'auth-svc',     data: { rpm: 2700,  latency: 22,  errorRate: 0.1,  callType: 'sync' } },
    { source: 'user-svc',     target: 'profile-svc',  data: { rpm: 1320,  latency: 28,  errorRate: 0.1,  callType: 'sync' } },
    { source: 'user-svc',     target: 'user-mysql',   data: { rpm: 7200,  latency: 8,   errorRate: 0.01, callType: 'sync' } },
    { source: 'user-svc',     target: 'user-redis',   data: { rpm: 14400, latency: 1,   errorRate: 0,    callType: 'sync' } },
    { source: 'auth-svc',     target: 'user-redis',   data: { rpm: 7200,  latency: 1,   errorRate: 0,    callType: 'sync' } },
    { source: 'user-svc',     target: 'sms-ext',      data: { rpm: 192,   latency: 850, errorRate: 2.1,  callType: 'async' } },
  ],
};

// 风格4: 支付系统
const PAYMENT_TOPOLOGY = {
  nodes: [
    { id: 'pay-web',       data: { label: '收银台',     type: 'web',        status: 'healthy', rpm: 720,  latency: 25,  errorRate: 0.1, instances: 2 } },
    { id: 'pay-gateway',   data: { label: 'Pay Gateway', type: 'gateway',    status: 'healthy', rpm: 720,  latency: 8,   errorRate: 0.05, instances: 3 } },
    { id: 'pay-channel',   data: { label: '支付通道',   type: 'service',    status: 'warning', rpm: 588,  latency: 180, errorRate: 0.8, instances: 4 } },
    { id: 'alipay',        data: { label: '支付宝',     type: 'thirdparty', status: 'healthy', rpm: 360,  latency: 280, errorRate: 0.2, instances: 1 } },
    { id: 'wechat',        data: { label: '微信支付',   type: 'thirdparty', status: 'healthy', rpm: 228,  latency: 320, errorRate: 0.3, instances: 1 } },
    { id: 'pay-mysql',     data: { label: 'MySQL',      type: 'mysql',      status: 'healthy', rpm: 1320, latency: 10,  errorRate: 0.01, instances: 3 } },
    { id: 'pay-redis',     data: { label: 'Redis',      type: 'cache',      status: 'healthy', rpm: 2880, latency: 1,   errorRate: 0,    instances: 4 } },
  ],
  edges: [
    { source: 'pay-web',      target: 'pay-gateway', data: { rpm: 720,  latency: 8,   errorRate: 0.05, callType: 'sync' } },
    { source: 'pay-gateway',  target: 'pay-channel', data: { rpm: 588,  latency: 180, errorRate: 0.8,  callType: 'sync' } },
    { source: 'pay-channel',  target: 'alipay',      data: { rpm: 360,  latency: 280, errorRate: 0.2,  callType: 'sync' } },
    { source: 'pay-channel',  target: 'wechat',      data: { rpm: 228,  latency: 320, errorRate: 0.3,  callType: 'sync' } },
    { source: 'pay-channel',  target: 'pay-mysql',   data: { rpm: 1320, latency: 10,  errorRate: 0.01, callType: 'sync' } },
    { source: 'pay-channel',  target: 'pay-redis',   data: { rpm: 2880, latency: 1,   errorRate: 0,    callType: 'sync' } },
  ],
};

const MOCK_TOPOLOGY_MAP = {
  show:    SHOW_TOPOLOGY,
  order:   ORDER_TOPOLOGY,
  user:    USER_TOPOLOGY,
  payment: PAYMENT_TOPOLOGY,
};

// ============== 布局配置 ==============
const getLayoutConfig = (type) => {
  const layouts = {
    force:      { type: 'd3-force', preventOverlap: true, nodeSize: 90, linkDistance: 200, nodeStrength: -350 },
    circular:   { type: 'circular', radius: 320 },
    concentric: { type: 'concentric', minNodeSpacing: 80, preventOverlap: true },
    grid:       { type: 'grid', rows: 4, cols: 4, preventOverlap: true },
    dagre:      { type: 'dagre', rankdir: 'LR', nodesep: 70, ranksep: 140 },
  };
  return layouts[type] || layouts.dagre;
};

// ============== 工具函数 ==============
const closePanel = () => {
  panelVisible.value = false;
  setTimeout(() => { selectedNode.value = null; }, 300); // 等动画结束
};

const handleZoomIn = () => graphInstance.value?.zoomBy(1.2);
const handleZoomOut = () => graphInstance.value?.zoomBy(0.8);
const handleFitView = () => graphInstance.value?.fitView({ padding: 60 });

const handleRefresh = async () => {
  loading.value = true;
  emit('refresh', currentSystemId.value);
  await new Promise((r) => setTimeout(r, 400));
  if (graphInstance.value) {
    const transformed = transformData(filteredTopologyData.value);
    graphInstance.value.setData(transformed);
    graphInstance.value.setLayout(getLayoutConfig(layoutType.value));
    await graphInstance.value.layout();
  }
  loading.value = false;
};

const handleLayoutChange = async () => {
  const graph = graphInstance.value;
  if (!graph) return;
  graph.setLayout(getLayoutConfig(layoutType.value));
  await graph.layout();
};

const handleSystemChange = async () => {
  emit('system-change', currentSystemId.value);
  closePanel();
  await nextTick();
  if (graphInstance.value) {
    const transformed = transformData(filteredTopologyData.value);
    graphInstance.value.setData(transformed);
    graphInstance.value.setLayout(getLayoutConfig(layoutType.value));
    await graphInstance.value.layout();
    requestAnimationFrame(() => {
      graphInstance.value?.fitView({ padding: 60 });
      graphInstance.value?.fitCenter();
    });
  }
};

const handleSearchInput = () => {
  if (graphInstance.value) {
    const transformed = transformData(filteredTopologyData.value);
    graphInstance.value.setData(transformed);
    graphInstance.value.setLayout(getLayoutConfig(layoutType.value));
  }
};

const handleFilterChange = () => {
  if (graphInstance.value) {
    const transformed = transformData(filteredTopologyData.value);
    graphInstance.value.setData(transformed);
    graphInstance.value.setLayout(getLayoutConfig(layoutType.value));
  }
};

const focusNodeById = (id) => {
  const node = currentTopologyData.value.nodes.find((n) => n.id === id);
  if (node) {
    selectedNode.value = node;
    panelVisible.value = true;
    // 居中到该节点
    const graph = graphInstance.value;
    if (graph) {
      const nodeData = graph.getNodeData(id);
      if (nodeData?.style?.x != null && nodeData?.style?.y != null) {
        graph.fitView({ padding: 80 });
      }
    }
  }
};

// ============== 初始化图表 ==============
let initRetryTimer = null;
let resizeObserver = null;

const initGraph = () => {
  const container = containerRef.value;
  if (!container) {
    console.warn('[TopologyChart] 容器未挂载');
    return null;
  }

  const width = container.clientWidth || container.offsetWidth || 800;
  const height = container.clientHeight || container.offsetHeight || 600;

  const transformed = transformData(filteredTopologyData.value);

  let graph;
  try {
    graph = markRaw(new Graph({
      container,
      width,
      height,
      padding: 30,
      data: transformed,
      layout: getLayoutConfig(layoutType.value),
      // 不指定 node.type, 让每个数据节点的 type 字段决定 (使用内置 hexagon)
      edge: {
        type: 'line',
        style: {
          stroke: '#91caff',
          lineWidth: 2,
          endArrow: true,
          endArrowSize: 8,
          lineDash: [4, 4],
        },
      },
      behaviors: [
        'zoom-canvas',
        'drag-canvas',
        'drag-element',
      ],
    }));
  } catch (err) {
    console.error('[TopologyChart] G6 初始化失败:', err);
    return null;
  }

  // G6 5.x: 必须显式调用 render()
  graph.render()
      .then(() => {
        console.log('[TopologyChart] G6 渲染完成, 节点:', graph.getNodeData().length);
      })
      .catch((err) => {
        console.error('[TopologyChart] G6 render 失败:', err);
      });

  // 节点事件
  graph.on('node:click', (event) => {
    const nodeId = event.target.id;
    const nodeData = graph.getNodeData(nodeId);
    if (!nodeData) return;
    selectedNode.value = currentTopologyData.value.nodes.find((n) => n.id === nodeId) || null;
    panelVisible.value = true;
    emit('node-click', nodeData);
  });

  graph.on('node:pointerenter', (event) => {
    const graph = graphInstance.value;
    if (graph) graph.setElementCursor(event.target.id, 'pointer');
  });

  graph.on('canvas:click', () => {
    closePanel();
  });

  graph.once('afterrender', () => {
    graph.fitView({ padding: 60 });
    graph.fitCenter();
  });

  graphInstance.value = graph;
  return graph;
};

// 容器尺寸变化处理
const resizeAndFit = () => {
  const graph = graphInstance.value;
  const container = containerRef.value;
  if (!graph || !container) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (w <= 0 || h <= 0) return;
  graph.setSize(w, h);
  requestAnimationFrame(() => {
    graphInstance.value?.fitView({ padding: 60 });
    graphInstance.value?.fitCenter();
  });
};

// 延迟初始化 (处理 el-tab-pane 初始为 display:none 的场景)
const tryInitWithRetry = (attempts = 0) => {
  if (initRetryTimer) {
    clearTimeout(initRetryTimer);
    initRetryTimer = null;
  }
  if (graphInstance.value) return;
  const container = containerRef.value;
  if (!container) {
    if (attempts < 10) {
      initRetryTimer = setTimeout(() => tryInitWithRetry(attempts + 1), 200);
    }
    return;
  }
  const w = container.clientWidth;
  const h = container.clientHeight;
  if ((w === 0 || h === 0) && attempts < 15) {
    initRetryTimer = setTimeout(() => tryInitWithRetry(attempts + 1), 200);
    return;
  }
  initGraph();
};

// ============== 监听数据变化自动重绘 ==============
watch(filteredTopologyData, async (val) => {
  if (graphInstance.value && val) {
    const transformed = transformData(val);
    graphInstance.value.setData(transformed);
    graphInstance.value.setLayout(getLayoutConfig(layoutType.value));
    await graphInstance.value.layout();
    requestAnimationFrame(() => {
      graphInstance.value?.fitView({ padding: 60 });
      graphInstance.value?.fitCenter();
    });
  }
});

// ============== 生命周期 ==============
onMounted(() => {
  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          if (!graphInstance.value) {
            tryInitWithRetry();
          } else {
            resizeAndFit();
          }
        }
      }
    });
    resizeObserver.observe(containerRef.value);
  }
  nextTick(() => setTimeout(() => tryInitWithRetry(), 150));
});

onBeforeUnmount(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (initRetryTimer) {
    clearTimeout(initRetryTimer);
    initRetryTimer = null;
  }
  if (graphInstance.value) {
    graphInstance.value.destroy();
    graphInstance.value = null;
  }
});

// ============== 暴露给父组件的方法 ==============
defineExpose({
  redraw: () => {
    if (!graphInstance.value) {
      tryInitWithRetry();
    } else {
      resizeAndFit();
    }
  },
  fitView: () => graphInstance.value?.fitView({ padding: 60 }),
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
    radial-gradient(circle at 20% 20%, rgba(24, 144, 255, 0.05) 0%, transparent 40%),
    radial-gradient(circle at 80% 80%, rgba(114, 46, 209, 0.04) 0%, transparent 45%),
    linear-gradient(135deg, #f5f7fa 0%, #e8eef5 100%);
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
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(228, 232, 237, 0.6);
  box-shadow: 0 1px 4px rgba(15, 33, 68, 0.04);
  flex-shrink: 0;
  flex-wrap: wrap;
}

.topology-toolbar__system { width: 220px; }
.topology-toolbar__system-icon { margin-right: 4px; color: #1890ff; }
.topology-toolbar__layout { width: 130px; }
.topology-toolbar__actions { display: inline-flex; }
.topology-toolbar__spacer { flex: 1; }
.topology-toolbar__filters {
  display: flex;
  align-items: center;
  gap: 6px;
}
.topology-toolbar__filter-label {
  font-size: 13px;
  color: #595959;
  font-weight: 500;
}
.topology-toolbar__search { width: 200px; }

.system-option { display: flex; align-items: center; gap: 8px; }
.system-option__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.system-option__tag { margin-left: auto; }

.filter-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 4px;
  vertical-align: middle;
}

/* ============ 主体: 画布 + 内嵌详情面板 ============ */
.topology-main {
  flex: 1;
  position: relative;
  overflow: hidden;
  display: flex;
}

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

/* ============ 内嵌详情面板 ============ */
.topology-side-panel {
  position: absolute;
  top: 16px;
  right: 16px;
  bottom: 16px;
  width: 360px;
  background: #ffffff;
  border-radius: 10px;
  box-shadow: 0 6px 24px rgba(15, 33, 68, 0.12);
  z-index: 10;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.slide-panel-enter-active,
.slide-panel-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}
.slide-panel-enter-from,
.slide-panel-leave-to {
  transform: translateX(110%);
  opacity: 0;
}

.side-panel__header {
  position: relative;
  padding: 18px 20px;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
}
.side-panel__avatar {
  width: 52px;
  height: 52px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.95);
  padding: 6px;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
}
.side-panel__title {
  flex: 1;
  min-width: 0;
}
.side-panel__name {
  font-size: 17px;
  font-weight: 600;
  margin-bottom: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.side-panel__meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.side-panel__close {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
  border: none;
}
.side-panel__close:hover {
  background: rgba(255, 255, 255, 0.35);
}
.side-panel__body {
  flex: 1;
  overflow-y: auto;
  padding: 14px 18px 20px;
}
.side-panel__section {
  margin-bottom: 20px;
}
.side-panel__section-title {
  font-size: 13px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.side-panel__empty {
  font-size: 12px;
  color: #8c8c8c;
  padding: 6px 0;
}
.side-panel__metrics {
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
.dep-item__icon {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  flex-shrink: 0;
  background: #fff;
  padding: 2px;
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

/* ============ 加载与空状态 ============ */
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
  /* 当详情面板打开时, 调整位置避免遮挡 */
}
.topology-side-panel ~ .topology-legend {
  display: none; /* 详情面板打开时隐藏图例 */
}
.topology-legend__section + .topology-legend__section { margin-top: 8px; }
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
.legend-shape-mini {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  background: #fff;
  border: 2px solid #52c41a;
}
.shape-hex {
  clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%);
}
.legend-line-m {
  display: inline-block;
  width: 24px;
  height: 0;
  border-top: 2px dashed #91caff;
  flex-shrink: 0;
}
</style>