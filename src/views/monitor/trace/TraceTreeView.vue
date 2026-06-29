<template>
  <div class="trace-view">
    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-input 
        v-model="searchQuery" 
        placeholder="输入服务名或Trace ID查询" 
        clearable 
        class="search-input"
        :prefix-icon="Search"
      />
      <el-select v-model="statusFilter" placeholder="状态筛选" clearable class="status-select">
        <el-option label="全部" :value="''" />
        <el-option label="正常 (OK)" :value="statusOptionKeys.ok" />
        <el-option label="慢请求 (SLOW)" :value="statusOptionKeys.slow" />
        <el-option label="错误 (ERROR)" :value="statusOptionKeys.error" />
        <el-option label="禁用 (DISABLED)" :value="statusOptionKeys.disabled" />
      </el-select>
      <el-button type="primary" :icon="Search" @click="fetchTraces">搜索</el-button>
      <el-button :icon="Refresh" @click="handleReset">重置</el-button>
      <div class="toolbar-right">
        <el-button-group>
          <el-tooltip content="适应画布" placement="top">
            <el-button :icon="FullScreen" @click="handleFitView" />
          </el-tooltip>
          <el-tooltip content="展开全部" placement="top">
            <el-button :icon="Expand" @click="handleExpandAll" />
          </el-tooltip>
          <el-tooltip content="收起全部" placement="top">
            <el-button :icon="Fold" @click="handleCollapseAll" />
          </el-tooltip>
        </el-button-group>
      </div>
    </div>
    
    <!-- 图表区域 -->
    <div class="trace-card-wrapper">
      <el-card shadow="never" class="trace-card">
        <div ref="containerRef" class="trace-container"></div>
        
        <!-- 加载状态 -->
        <div v-if="loading" class="loading-overlay">
          <el-icon class="loading-icon"><Loading /></el-icon>
          <span>加载中...</span>
        </div>
        
        <!-- 空状态 -->
        <el-empty v-if="!loading && !hasData" description="暂无追踪数据" />
      </el-card>
    </div>

    <!-- 节点详情面板 - 点击节点卡片后展示 -->
    <transition name="el-fade-in-linear">
      <div v-if="showDetail && selectedNode" class="detail-panel-wrapper">
        <el-card shadow="never" class="detail-card">
          <!-- 头部: 服务名 + 状态 + 关闭按钮 -->
          <div class="detail-header">
            <div class="detail-title">
              <el-icon class="detail-icon"><Document /></el-icon>
              <span class="detail-service-name">{{ selectedNode.serviceName }}</span>
              <el-tag :type="selectedNodeTagType" size="small" effect="dark">
                {{ selectedNodeStatusLabel }}
              </el-tag>
              <span class="detail-operation">{{ selectedNode.operationName }}</span>
            </div>
            <el-button :icon="Close" circle size="small" @click="closeDetail" title="关闭详情" />
          </div>

          <!-- 主体: 基本信息 + 日志 -->
          <div class="detail-body">
            <!-- 基本信息卡片 -->
            <el-descriptions :column="4" border size="small" class="detail-desc">
              <el-descriptions-item label="Span ID">
                <span class="span-id">{{ selectedNode.id }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="Trace ID">
                <span class="span-id">{{ selectedNode.trace_id || '-' }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="耗时">
                <span :style="{ color: selectedNodeStatusColor, fontWeight: 'bold' }">
                  {{ selectedNode.duration_ms || selectedNode.duration || 0 }}ms
                </span>
              </el-descriptions-item>
              <el-descriptions-item label="占比">
                {{ ((selectedNode.rate || 0) * 100).toFixed(1) }}%
              </el-descriptions-item>
              <el-descriptions-item label="开始时间">
                {{ formatOtelTime(selectedNode.start_time_unix_nano) }}
              </el-descriptions-item>
              <el-descriptions-item label="Span Kind">
                {{ selectedNode.kind != null ? (SPAN_KIND_LABEL[selectedNode.kind] || '-') : '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="子节点数">
                <el-tag size="small" :type="hasChildren(selectedNode.id) ? 'primary' : 'info'">
                  {{ getChildrenCount(selectedNode.id) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="节点层级">
                第 {{ getNodeDepth(selectedNode.id) }} 层
              </el-descriptions-item>
              <el-descriptions-item v-if="selectedNode[SPAN_FIELD.PARENT_SPAN_ID]" label="Parent Span ID" :span="2">
                <span class="span-id">{{ selectedNode[SPAN_FIELD.PARENT_SPAN_ID] }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="状态描述" :span="2">
                {{ getStatusDescription(selectedNode) }}
              </el-descriptions-item>
            </el-descriptions>

            <!-- 日志列表 (OTel Span Events 转换) -->
            <div class="detail-logs">
              <div class="logs-header">
                <h4 class="logs-title">
                  <el-icon><Tickets /></el-icon>
                  <span>OTel Span Events</span>
                </h4>
                <div class="logs-meta">
                  <el-radio-group v-model="logFilter" size="small">
                    <el-radio-button value="all">全部</el-radio-button>
                    <el-radio-button value="INFO">INFO</el-radio-button>
                    <el-radio-button value="WARN">WARN</el-radio-button>
                    <el-radio-button value="ERROR">ERROR</el-radio-button>
                    <el-radio-button value="DEBUG">DEBUG</el-radio-button>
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
                max-height="180"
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
          </div>
        </el-card>
      </div>
    </transition>

    <!-- 图例 -->
    <div class="legend-bar">
      <div class="legend-item">
        <span class="legend-dot ok"></span>
        <span>正常</span>
      </div>
      <div class="legend-item">
        <span class="legend-dot slow"></span>
        <span>慢请求</span>
      </div>
      <div class="legend-item">
        <span class="legend-dot error"></span>
        <span>错误</span>
      </div>
      <div class="legend-info">
        <el-icon><InfoFilled /></el-icon>
        <span>提示：点击节点查看详情 (Span Events / Attributes), 拖拽可平移画布，滚轮可缩放</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, shallowRef, watch } from 'vue';
import { Rect as GRect, Text as GText } from '@antv/g';
import {
  Badge,
  CommonEvent,
  ExtensionCategory,
  Graph,
  GraphEvent,
  iconfont,
  Rect,
  register,
  treeToGraphData,
} from '@antv/g6';
import { Search, Refresh, FullScreen, Expand, Fold, Loading, InfoFilled, Document, Close, Tickets } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

// ============== OTel / 企业级常量导入 ==============
import {
  SPAN_KIND,
  SPAN_KIND_LABEL,
  STATUS_CODE,
  SPAN_FIELD,
  SEMRES,
  EFFECTIVE_STATUS,
  EFFECTIVE_STATUS_LABEL,
  EFFECTIVE_STATUS_TAG_TYPE,
  EFFECTIVE_STATUS_COLOR,
  SLOW_DURATION_THRESHOLD_MS,
  TRACE_NODE_SIZE,
  TRACE_LAYOUT_INDENT,
  TRACE_GREY_COLOR,
  TRACE_PADDING,
  TRACE_FIT_PADDING,
  deriveEffectiveStatus,
} from '@/constants/trace/topologyConstants';
import { MOCK_TRACE_TREE } from '@/mock/trace/traceMockData';
import { debounce, formatOtelTime } from '@/utils/topologyUtils';

// ============== Props 外部数据注入 ==============
const props = defineProps({
  /**
   * 外部传入的 OTel trace 树形数据 (与 MOCK_TRACE_TREE 同构).
   * 数据格式遵循 OpenTelemetry Span proto: 根节点的 span / children 字段.
   * 缺省时使用内置 mock (MOCK_TRACE_TREE).
   */
  traceData: {
    type: Object,
    default: null,
  },
});

// ============== 响应式数据 ==============
const searchQuery = ref('');
const statusFilter = ref('');
const containerRef = ref(null);
const graphInstance = shallowRef(null);
const loading = ref(false);
const hasData = ref(true);

// 状态筛选选项 value 映射 (供模板 el-option 使用, 不暴露原始枚举)
const statusOptionKeys = Object.freeze({
  ok:       EFFECTIVE_STATUS.OK,
  slow:     EFFECTIVE_STATUS.SLOW,
  error:    EFFECTIVE_STATUS.ERROR,
  disabled: EFFECTIVE_STATUS.DISABLED,
});

// ============== 详情面板状态 ==============
// 当前选中的 span (OTel Span proto 格式, 包含 trace_id/span_id/status/events 等)
const selectedNode = ref(null);
const showDetail = ref(false);
const detailLogs = ref([]);
// 日志过滤: all | INFO | WARN | ERROR | DEBUG (与 OTel SpanEvent 兼容)
const logFilter = ref('all');

// ============== 展开/收起状态跟踪 ==============
// G6 5.x 不会把运行时 collapsed 状态回写到 node.style.collapsed,
// 因此用 Set 跟踪当前已展开的节点 ID, 解决"展开/收起全部"按钮的判断问题
// 每次 initGraph 时会重新初始化
let expandedSet = new Set();

// ============== 详情面板辅助函数 ==============

// 关闭详情面板
const closeDetail = () => {
  showDetail.value = false;
  selectedNode.value = null;
  detailLogs.value = [];
  logFilter.value = 'all';
};

// OTel Span → UI 派生状态
// 集中调用, 其他地方不重复实现 status 判断逻辑
const statusOf = (span) => span ? deriveEffectiveStatus(span, { slowThresholdMs: SLOW_DURATION_THRESHOLD_MS }) : EFFECTIVE_STATUS.NORMAL;

// selectedNode 派生属性 (供模板直接使用, 避免模板中重复写函数)
const selectedNodeEffectiveStatus = computed(() => statusOf(selectedNode.value));
const selectedNodeTagType         = computed(() => getStatusTagType(selectedNodeEffectiveStatus.value));
const selectedNodeStatusLabel     = computed(() => getStatusText(selectedNodeEffectiveStatus.value));
const selectedNodeStatusColor     = computed(() => getStatusColor(selectedNodeEffectiveStatus.value));

// 状态 -> Element Plus el-tag type (复用企业级常量)
const getStatusTagType = (status) => EFFECTIVE_STATUS_TAG_TYPE[status] || 'info';

// 状态 -> 中文标签 (复用企业级常量)
const getStatusText = (status) => EFFECTIVE_STATUS_LABEL[status] || '未知';

// 状态 -> 颜色 (用于节点 / 进度条 / 状态点)
const getStatusColor = (status) => EFFECTIVE_STATUS_COLOR[status] || EFFECTIVE_STATUS_COLOR[EFFECTIVE_STATUS.NORMAL];

// 状态描述 (根据耗时+状态生成自然语言)
const getStatusDescription = (span) => {
  if (!span) return '';
  const status = statusOf(span);
  const dur = span.duration_ms || 0;
  if (status === EFFECTIVE_STATUS.OK) return `请求处理成功, 总耗时 ${dur}ms, 性能正常`;
  if (status === EFFECTIVE_STATUS.SLOW) return `请求处理成功但耗时 ${dur}ms 超过阈值 (${SLOW_DURATION_THRESHOLD_MS}ms), 建议优化`;
  if (status === EFFECTIVE_STATUS.ERROR) {
    const msg = span.status?.message ? `: ${span.status.message}` : '';
    return `请求处理失败, 耗时 ${dur}ms 后异常退出${msg}, 请检查下游服务`;
  }
  if (status === EFFECTIVE_STATUS.DISABLED) return `服务已被熔断/禁用, 请求被拦截`;
  return `节点状态: ${status || '未知'}`;
};

// 是否有子节点
const hasChildren = (id) => {
  const graph = graphInstance.value;
  if (!graph) return false;
  return graph.getChildrenData(id).length > 0;
};

// 子节点数
const getChildrenCount = (id) => {
  const graph = graphInstance.value;
  if (!graph) return 0;
  return graph.getChildrenData(id).length;
};

// 节点层级 (根=1, 依次递增)
// OTel: 通过 parent_span_id 链向上遍历
const getNodeDepth = (id) => {
  const graph = graphInstance.value;
  if (!graph) return 1;
  const allNodes = graph.getNodeData();
  const node = allNodes.find((n) => n.id === id);
  if (!node) return 1;
  let depth = 1;
  let cur = node;
  const map = new Map(allNodes.map((n) => [n.id, n]));
  while (cur?.data?.parent_span_id || cur?.parentSpanId || cur?.data?.[SPAN_FIELD.PARENT_SPAN_ID]) {
    const pid = cur.data?.parent_span_id
      || cur.parentSpanId
      || cur.data?.[SPAN_FIELD.PARENT_SPAN_ID];
    const parent = map.get(pid);
    if (!parent) break;
    depth += 1;
    cur = parent;
  }
  return depth;
};

// ============== OTel Span Event → UI 日志行 转换 ==============
// 与上一版的硬编码日志模板不同, 这里根据 OTel Span Event 生成.
// 事件示例:
//   { name: 'exception', time_offset_ms: 295, attributes: { 'exception.type': '...', ... } }
//   { name: 'db.query.slow', time_offset_ms: 200, attributes: { 'db.duration_ms': 160 } }
//
// 转换规则:
//   - 日志级别从 event.name 启发式推断: 'exception'→ERROR, 含 'warn'→WARN, 其余 INFO
//   - message: event.name + ' | ' + attributes 中关键字段拼装
//   - time: 基于 span.start_time_unix_nano + time_offset_ms
const deriveLogLevel = (eventName) => {
  if (!eventName) return 'INFO';
  const lower = eventName.toLowerCase();
  if (lower.includes('exception') || lower.includes('error') || lower.includes('fail')) return 'ERROR';
  if (lower.includes('warn') || lower.includes('slow')) return 'WARN';
  if (lower.includes('debug')) return 'DEBUG';
  return 'INFO';
};

// 根据事件名从 attributes 中挑选最关键的描述字段
const pickEventMessage = (eventName, attrs = {}) => {
  const e = eventName || 'event';
  // exception 类事件: 拼接异常类型 + message
  if (attrs['exception.type']) {
    const msg = attrs['exception.message'] || '';
    return `${e}: ${attrs['exception.type']}${msg ? ` - ${msg}` : ''}`;
  }
  // db.slow 类事件: 拼接 SQL 与耗时
  if (e.includes('slow') && attrs['db.statement']) {
    return `${e}: SQL="${attrs['db.statement']}" 耗时 ${attrs['db.duration_ms'] || 0}ms`;
  }
  // 业务警告
  if (attrs['warning']) return `${e}: ${attrs['warning']}`;
  // 默认: event 名 + 第一/二个 attribute 拼接
  const keys = Object.keys(attrs).slice(0, 2);
  if (keys.length === 0) return e;
  const kv = keys.map((k) => `${k}=${attrs[k]}`).join(', ');
  return `${e} (${kv})`;
};

// OTel Span Event → UI 日志行 (兼容旧递归实现, 简单稳定)
// 注: 这里刻意保留简单递归版本, 避免 G6 5.x 自定义节点 + 复杂 spanEventsToLogs
// 链路交互时栈遍历带来的额外开销 (节点渲染与日志生成不在同一调用栈)
const spanEventsToLogs = (root) => {
  if (!root) return [];
  const logs = [];
  const walk = (span, parentStartNs = 0) => {
    const startNs = parentStartNs || span.start_time_unix_nano || 0;
    const spanId = span.span_id || 'unknown';
    const events = Array.isArray(span.events) ? span.events : [];
    events.forEach((ev, idx) => {
      const offsetMs = ev?.time_offset_ms ?? 0;
      const timeNs = startNs + offsetMs * 1_000_000;
      logs.push({
        id: `${spanId}-ev-${idx}`,
        time: formatOtelTime(timeNs),
        level: deriveLogLevel(ev?.name),
        message: pickEventMessage(ev?.name, ev?.attributes || {}),
        attributes: ev?.attributes || {},
        _spanId: spanId,
      });
    });
    if (Array.isArray(span.children)) {
      span.children.forEach((c) => walk(c, span.start_time_unix_nano));
    }
  };
  walk(root);
  return logs;
};

// 日志过滤 (按级别)
const filteredLogs = computed(() => {
  if (logFilter.value === 'all') return detailLogs.value;
  return detailLogs.value.filter((log) => log.level === logFilter.value);
});

// 日志级别 -> el-tag type
const getLogLevelTagType = (level) => {
  const map = { INFO: 'info', DEBUG: '', WARN: 'warning', ERROR: 'danger' };
  return map[level] ?? 'info';
};

// ============== 工具函数 ==============
// 计算 span duration 在根 span 总耗时中的占比 (用于进度条)
// span: 当前 span; rootDuration: 根 span 的 duration_ms; 0/1 之间的比例
const calcDurationRate = (span, rootDuration) => {
  if (!span?.duration_ms || !rootDuration) return 0;
  return Math.min(span.duration_ms / rootDuration, 1);
};

// ============== 自定义节点 ==============
// 节点上所有颜色 (status 点 / 进度条 / 状态文字) 均走 EFFECTIVE_STATUS_COLOR.
// 注意: Rect 内 upsert 的子图形是 G6 canvas 渲染,不走 CSS,所以颜色仍传 hex。
class TraceSpanNode extends Rect {
  get data() {
    return this.context.model.getNodeLikeDatum(this.id);
  }

  get childrenData() {
    return this.context.model.getChildrenData(this.id);
  }

  // 计算 UI 状态颜色 (复用组件级 getStatusColor)
  _statusColor() {
    const span = this.data || {};
    return getStatusColor(statusOf(span));
  }

  getServiceNameStyle(attributes) {
    const [width, height] = this.getSize(attributes);
    return { x: -width / 2 + 8, y: -height / 2 + 16, text: this.data.serviceName || '', fontSize: 13, fontWeight: 'bold', fill: '#333' };
  }

  getOperationStyle(attributes) {
    const [width] = this.getSize(attributes);
    return { x: -width / 2 + 8, y: 2, text: this.data.operationName || this.data.name || '', fontSize: 11, fill: '#666' };
  }

  getDurationStyle(attributes) {
    const [width, height] = this.getSize(attributes);
    const color = this._statusColor();
    return { x: width / 2 - 8, y: -height / 2 + 16, text: `${this.data.duration || this.data.duration_ms || 0}ms`, fontSize: 12, fontWeight: 'bold', textAlign: 'right', fill: color };
  }

  getStatusStyle(attributes) {
    const [width] = this.getSize(attributes);
    const color = this._statusColor();
    return { x: width / 2 - 12, y: -2, width: 8, height: 8, radius: 4, fill: color };
  }

  getProgressBarStyle(attributes) {
    const { radius } = attributes;
    const [width, height] = this.getSize(attributes);
    const rate = this.data.rate || 0;
    const color = this._statusColor();
    return { x: -width / 2, y: height / 2 - 4, width, height: 4, radius: [0, 0, radius, radius], fill: `linear-gradient(to right, ${color} ${rate * 100}%, ${TRACE_GREY_COLOR} ${rate * 100}%)` };
  }

  getCollapseStyle(attributes) {
    if (this.childrenData.length === 0) return false;
    const { collapsed } = attributes;
    const [width] = this.getSize(attributes);
    return { backgroundFill: '#fff', backgroundHeight: 16, backgroundLineWidth: 1, backgroundRadius: 8, backgroundStroke: TRACE_GREY_COLOR, backgroundWidth: 16, cursor: 'pointer', fill: '#666', fontSize: 14, text: collapsed ? '+' : '-', textAlign: 'center', textBaseline: 'middle', x: width / 2, y: 0 };
  }

  drawCollapseShape(attributes, container) {
    const style = this.getCollapseStyle(attributes);
    const btn = this.upsert('collapse', Badge, style, container);
    if (btn && !Reflect.has(btn, '__bindCollapse__')) {
      Reflect.set(btn, '__bindCollapse__', true);
      btn.addEventListener(CommonEvent.CLICK, (e) => {
        e.stopPropagation();
        const { collapsed } = this.attributes;
        const graph = this.context.graph;
        if (collapsed) {
          graph.expandElement(this.id);
          expandedSet.add(this.id);
        } else {
          graph.collapseElement(this.id);
          expandedSet.delete(this.id);
        }
      });
    }
  }

  getKeyStyle(attributes) {
    return { ...super.getKeyStyle(attributes), fill: '#fff', lineWidth: 1, stroke: TRACE_GREY_COLOR, cursor: this.childrenData.length > 0 ? 'pointer' : 'default' };
  }

  render(attributes = this.parsedAttributes, container) {
    super.render(attributes, container);
    this.upsert('serviceName', GText, this.getServiceNameStyle(attributes), container);
    this.upsert('operation', GText, this.getOperationStyle(attributes), container);
    this.upsert('duration', GText, this.getDurationStyle(attributes), container);
    this.upsert('status', GRect, this.getStatusStyle(attributes), container);
    this.upsert('progressBar', GRect, this.getProgressBarStyle(attributes), container);
    this.drawCollapseShape(attributes, container);
  }
}

// 注册自定义节点（只注册一次）
let isNodeRegistered = false;
const registerTraceNode = () => {
  if (isNodeRegistered) return;
  register(ExtensionCategory.NODE, 'trace-span-node', TraceSpanNode);
  isNodeRegistered = true;
};

// ============== 图表初始化 ==============
const initGraph = (data) => {
  const container = containerRef.value;
  if (!container) {
    console.warn('[TraceTreeView] 容器未挂载, 跳过初始化');
    return;
  }

  // 确保节点已注册
  registerTraceNode();

  // 每次初始化都重置 expandedSet (避免旧 graph 的 ID 残留)
  expandedSet = new Set();

  // 获取容器实际尺寸
  const rect = container.getBoundingClientRect();
  const width = rect.width || 800;
  const height = rect.height || 500;
  const rootDuration = data.duration_ms || data.duration || 1;
  const childCount = data?.children?.length || 0;
  console.log(`[TraceTreeView] 初始化 G6, 容器: ${width}x${height}, 数据根节点: ${data?.span_id}, 子节点数: ${childCount}`);

  const graph = new Graph({
    container,
    width,
    height,
    padding: TRACE_PADDING,
    data: treeToGraphData(data, {
      // OTel Span → G6 数据适配
      // G6 5.x 的 idOf() 要求节点/边/Combo 都有 id 字段 (边会自动从 source-target 拼接);
      // OTel proto 用的是 span_id, 这里显式映射 id=span_id.
      // 同时 getEdgeData 必须用 span_id 生成 source/target, 否则
      // isEdgeData() 判别失败, 边数据会进入 toGraphlibData 节点分支, 抛 idOf 错误.
      getNodeData: (datum, depth) => ({
        ...datum,
        id: datum.span_id,                                          // OTel span_id → G6 id (节点)
        serviceName:   datum.resource?.[SEMRES.SERVICE_NAME] || datum.serviceName || '-',
        operationName: datum.name || datum.operationName || '-',
        duration:      datum.duration_ms || datum.duration || 0,
        rate:          calcDurationRate(datum, rootDuration),
        style: { collapsed: depth >= 2 },
      }),
      getEdgeData: (source, target) => ({                            // 边同样需要 OTel→G6 字段映射
        source: source.span_id,
        target: target.span_id,
      }),
    }),
    node: {
      type: 'trace-span-node',
      style: {
        size:  TRACE_NODE_SIZE,
        ports: [{ placement: 'left' }, { placement: 'right' }],
        radius: 8,
      },
    },
    edge: {
      type: 'cubic-horizontal',
      style: { stroke: TRACE_GREY_COLOR, lineWidth: 2 },
    },
    layout: {
      type: 'indented',
      direction: 'LR',
      dropCap: false,
      indent: TRACE_LAYOUT_INDENT,
      getHeight: () => TRACE_NODE_SIZE[1],
    },
    behaviors: [
      { type: 'zoom-canvas', sensitivity: 0.5 },
      'drag-canvas',
      { type: 'hover-activate', degree: 1 },
    ],
    animation: {
      duration: 300,
    },
  });

  // 点击节点卡片: 在下方展示该 span 的详情面板 (含基本信息 + OTel Events 日志)
  graph.on('node:click', (event) => {
    const nodeId = event.target.id;
    const nodeData = graph.getNodeData(nodeId);
    if (!nodeData) return;
    selectedNode.value = nodeData;
    detailLogs.value = spanEventsToLogs(nodeData);
    showDetail.value = true;
  });

  graph.once(GraphEvent.AFTER_RENDER, () => {
    graph.fitView({ padding: TRACE_FIT_PADDING });
  });

  // G6 5.x 必须显式调用 render() 才会真正绘制
  graph.render()
    .then(() => {
      const nodeCount = graph.getNodeData().length;
      const edgeCount = graph.getEdgeData().length;
      console.log('[TraceTreeView] 渲染完成, 节点:', nodeCount, '边:', edgeCount);
      if (nodeCount === 0) {
        console.warn('[TraceTreeView] 警告: 渲染后没有节点, 请检查数据源和筛选条件');
      }
      // 初始化 expandedSet: 收集所有有子节点且初始为展开的节点
      try {
        const allNodes = graph.getNodeData();
        allNodes.forEach((node) => {
          const children = graph.getChildrenData(node.id);
          if (children.length > 0 && !node.style?.collapsed) {
            expandedSet.add(node.id);
          }
        });
      } catch (e) {
        console.warn('[TraceTreeView] 初始化 expandedSet 失败:', e);
      }
    })
    .catch((err) => {
      console.error('[TraceTreeView] G6 render 失败:', err);
    });
  graphInstance.value = graph;
};

// 窗口大小变化处理（带防抖）
const handleResize = debounce(() => {
  const graph = graphInstance.value;
  const container = containerRef.value;
  if (!graph || !container) return;
  const rect = container.getBoundingClientRect();
  graph.setSize(rect.width, rect.height);
  graph.fitView({ padding: TRACE_FIT_PADDING });
}, 200);

// 适应画布
const handleFitView = () => {
  const graph = graphInstance.value;
  if (graph) graph.fitView({ padding: TRACE_FIT_PADDING });
};

// 展开全部 - 展开所有有子节点的收起节点
// 注意: G6 5.x 的 expandElement/collapseElement 只接受单个 id, 不可传数组
const handleExpandAll = () => {
  const graph = graphInstance.value;
  if (!graph) {
    ElMessage.warning('图表未就绪');
    return;
  }
  try {
    const allNodes = graph.getNodeData();
    const toExpand = [];
    allNodes.forEach((node) => {
      if (expandedSet.has(node.id)) return;
      const children = graph.getChildrenData(node.id);
      if (children && children.length > 0) toExpand.push(node.id);
    });
    if (toExpand.length === 0) {
      ElMessage.info('所有节点已展开');
      return;
    }
    toExpand.forEach((id) => {
      graph.expandElement(id, true);
      expandedSet.add(id);
    });
    setTimeout(() => graph.fitView({ padding: TRACE_FIT_PADDING }), 400);
    ElMessage.success(`已展开 ${toExpand.length} 个节点`);
  } catch (e) {
    console.error('[TraceTreeView] 展开失败:', e);
    ElMessage.error('展开失败: ' + (e?.message || e));
  }
};

// 收起全部 - 收起除根节点外的所有展开节点
const handleCollapseAll = () => {
  const graph = graphInstance.value;
  if (!graph) {
    ElMessage.warning('图表未就绪');
    return;
  }
  try {
    const allNodes = graph.getNodeData();
    // OTel 根 span id 即 trace 入口; 同时兼容 props.traceData / MOCK_TRACE_TREE
    const rootId = (props.traceData?.span_id) || MOCK_TRACE_TREE.span_id;
    const toCollapse = [];
    allNodes.forEach((node) => {
      if (!expandedSet.has(node.id)) return;
      if (node.id === rootId) return;
      toCollapse.push(node.id);
    });
    if (toCollapse.length === 0) {
      ElMessage.info('没有可收起的节点');
      return;
    }
    toCollapse.forEach((id) => {
      graph.collapseElement(id, true);
      expandedSet.delete(id);
    });
    setTimeout(() => graph.fitView({ padding: TRACE_FIT_PADDING }), 400);
    ElMessage.success(`已收起 ${toCollapse.length} 个节点`);
  } catch (e) {
    console.error('[TraceTreeView] 收起失败:', e);
    ElMessage.error('收起失败: ' + (e?.message || e));
  }
};

// 重置
const handleReset = () => {
  searchQuery.value = '';
  statusFilter.value = '';
  fetchTraces();
};

// ============== 销毁 / 重试 / 重渲染 ==============

// 销毁当前 graph 实例, 释放资源
const destroyGraph = () => {
  if (graphInstance.value) {
    try {
      graphInstance.value.destroy();
    } catch (e) {
      console.warn('[TraceTreeView] 销毁 graph 失败:', e);
    }
    graphInstance.value = null;
  }
};

// 带重试的初始化, 解决 el-tab-pane 隐藏导致容器尺寸为 0 的问题
const MAX_RETRY = 10;            // 最多重试 10 次
const RETRY_DELAY = 200;          // 每次间隔 200ms
let retryTimer = null;

const tryInitWithRetry = (data, attempt = 1) => {
  if (attempt > MAX_RETRY) {
    console.warn('[TraceTreeView] 初始化重试超过最大次数, 放弃');
    return;
  }
  const container = containerRef.value;
  if (!container) {
    retryTimer = setTimeout(() => tryInitWithRetry(data, attempt + 1), RETRY_DELAY);
    return;
  }
  const rect = container.getBoundingClientRect();
  const width = rect.width;
  const height = rect.height;
  if (width === 0 || height === 0) {
    if (attempt === 1) console.log('[TraceTreeView] 容器尺寸为 0, 启动重试机制 (el-tab-pane 隐藏场景)');
    retryTimer = setTimeout(() => tryInitWithRetry(data, attempt + 1), RETRY_DELAY);
    return;
  }
  console.log(`[TraceTreeView] 容器尺寸就绪 (第 ${attempt} 次尝试): ${width}x${height}`);
  destroyGraph();
  initGraph(data);
};

// 监听容器尺寸变化, 容器从 0 变为有尺寸时自动重渲染
let resizeObserver = null;
const setupResizeObserver = () => {
  if (typeof ResizeObserver === 'undefined') return;
  if (resizeObserver) return;
  resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0 && !graphInstance.value) {
        console.log(`[TraceTreeView] ResizeObserver 触发: ${width}x${height}, 自动初始化`);
        tryInitWithRetry(MOCK_TRACE_TREE, 1);
      }
    }
  });
  if (containerRef.value) {
    resizeObserver.observe(containerRef.value);
  }
};

// 暴露给父组件的方法: 重新加载数据 (data 可选, 不传则用当前数据)
const redraw = (data) => {
  const target = data || props.traceData || MOCK_TRACE_TREE;
  console.log('[TraceTreeView] redraw 被调用, 节点数:', target?.children?.length);
  loading.value = true;
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  destroyGraph();
  nextTick(() => {
    tryInitWithRetry(target, 1);
    loading.value = false;
  });
};

// 暴露给父组件: 适应画布
const fitView = () => {
  const graph = graphInstance.value;
  if (graph) graph.fitView({ padding: TRACE_FIT_PADDING });
};

// 暴露给父组件: 获取 graph 实例
const getGraph = () => graphInstance.value;

// ============== 事件处理 ==============
const fetchTraces = async () => {
  console.log('[TraceTreeView] 搜索条件:', searchQuery.value, statusFilter.value);
  loading.value = true;
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 500));
  destroyGraph();
  await nextTick();
  tryInitWithRetry(MOCK_TRACE_TREE, 1);
  loading.value = false;
  hasData.value = true;
};

// iconfont 加载（防止重复加载）
let iconfontLoaded = false;
const loadIconFont = () => {
  if (iconfontLoaded) return;
  const style = document.createElement('style');
  style.innerHTML = `@import url('${iconfont.css}');`;
  document.head.appendChild(style);
  iconfontLoaded = true;
};

// ============== 生命周期 ==============
onMounted(() => {
  loadIconFont();
  // 启动重试机制 + ResizeObserver, 解决 el-tab-pane 隐藏场景下不显示问题
  tryInitWithRetry(props.traceData || MOCK_TRACE_TREE, 1);
  setupResizeObserver();
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  destroyGraph();
});

// ============== 响应外部 props 数据变化 ==============
watch(
  () => props.traceData,
  (newData) => {
    if (newData) {
      console.log('[TraceTreeView] 监听 props.traceData 变化, 自动重渲染');
      redraw(newData);
    }
  },
);

// ============== 暴露给父组件的 API ==============
defineExpose({
  redraw,         // 重新加载数据, 可传入新数据
  fitView,        // 适应画布
  getGraph,       // 获取 G6 Graph 实例
  destroyGraph,   // 销毁 graph
  fetchTraces,    // 触发搜索 (内部模拟)
});
</script>

<style scoped>
.trace-view {
  height: calc(100vh - 140px);
  display: flex;
  flex-direction: column;
  gap: 16px;
  background-color: var(--bg-color);
}

.search-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: var(--color-white, #fff);
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.search-input {
  width: 280px;
}

.status-select {
  width: 120px;
}

.toolbar-right {
  margin-left: auto;
}

.trace-card-wrapper {
  flex: 1;
  min-height: 300px;
  overflow: hidden;
}

.trace-card {
  height: 100%;
  border-radius: 8px;
  position: relative;
}

.trace-card :deep(.el-card__body) {
  height: 100%;
  padding: 0;
  overflow: hidden;
}

.trace-container {
  width: 100%;
  height: 100%;
  min-height: 500px;
  background: var(--bg-light, #fafbfc);
  position: relative;
  /* 强制 G6 5.x 内部 canvas/svg 元素填满容器, 解决 el-tab-pane 切换后尺寸异常 */
  overflow: hidden;
}

.trace-container :deep(canvas),
.trace-container :deep(svg) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.9);
  gap: 12px;
  color: var(--color-primary, #409eff);
  font-size: 14px;
}

.loading-icon {
  font-size: 32px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.legend-bar {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 12px 20px;
  background: var(--color-white, #fff);
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  font-size: 13px;
  color: var(--text-regular, #606266);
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

.legend-dot.ok {
  background-color: var(--color-health-healthy);
}

.legend-dot.slow {
  background-color: var(--color-health-warning);
}

.legend-dot.error {
  background-color: var(--color-health-error);
}

.legend-info {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary, #909399);
  font-size: 12px;
}

/* ============== 节点详情面板 (参照 TraceTableView) ============== */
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
  display: flex;
  flex-direction: column;
}

.detail-card :deep(.el-card__body) {
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-light, #ebeef5);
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
  color: var(--color-primary, #409eff);
  flex-shrink: 0;
}

.detail-service-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary, #303133);
  flex-shrink: 0;
}

.detail-operation {
  font-size: 12px;
  color: var(--text-secondary, #909399);
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}

.span-id {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 12px;
  color: var(--text-regular, #606266);
  background: var(--bg-color, #f5f7fa);
  padding: 2px 6px;
  border-radius: 3px;
}

.detail-desc :deep(.el-descriptions__label) {
  width: 90px;
  color: var(--text-secondary, #909399);
  font-weight: 500;
}

.detail-desc :deep(.el-descriptions__content) {
  font-size: 13px;
}

/* ============== 日志区域 (logs-header / logs-table) ============== */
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
  color: var(--text-primary, #303133);
}

.logs-title .el-icon {
  color: var(--color-primary, #409eff);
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
  background-color: var(--bg-light, #fafafa);
  color: var(--text-regular, #606266);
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

/* 日志消息列允许换行 (因表格整体高度受限, 这里保持紧凑即可) */
.logs-table :deep(.el-table__cell .cell) {
  word-break: break-word;
  white-space: pre-wrap;
  line-height: 1.5;
}

/* ============== 详情面板整体高度控制 ==============
   图表区域: flex: 1 (TraceTreeView 的 .trace-card-wrapper 已是 flex: 1)
   详情面板: flex-shrink: 0, 内部日志表格 max-height=180
   保证图表和详情面板同时可见, 不会互相挤压
*/
.detail-panel-wrapper .el-card.detail-card {
  max-height: 420px;
}

.detail-panel-wrapper .detail-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
  flex: 1;
  min-height: 0;
}
</style>
