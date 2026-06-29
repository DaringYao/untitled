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
        <el-option label="全部" value="" />
        <el-option label="正常" value="success" />
        <el-option label="错误" value="error" />
        <el-option label="慢请求" value="slow" />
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
              <el-tag :type="getStatusTagType(selectedNode.status)" size="small" effect="dark">
                {{ getStatusText(selectedNode.status) }}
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
              <el-descriptions-item label="耗时">
                <span :style="{ color: STATUS_COLORS[selectedNode.status] || STATUS_COLORS.normal, fontWeight: 'bold' }">
                  {{ selectedNode.duration }}ms
                </span>
              </el-descriptions-item>
              <el-descriptions-item label="占比">
                {{ ((selectedNode.rate || 0) * 100).toFixed(1) }}%
              </el-descriptions-item>
              <el-descriptions-item label="开始时间">
                {{ selectedNode.startTime || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="子节点数">
                <el-tag size="small" :type="hasChildren(selectedNode.id) ? 'primary' : 'info'">
                  {{ getChildrenCount(selectedNode.id) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="节点层级">
                第 {{ getNodeDepth(selectedNode.id) }} 层
              </el-descriptions-item>
              <el-descriptions-item label="状态描述" :span="2">
                {{ getStatusDescription(selectedNode) }}
              </el-descriptions-item>
            </el-descriptions>

            <!-- 日志列表 -->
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
        <span class="legend-dot success"></span>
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
        <span>提示：点击节点可展开/收起，拖拽可平移画布，滚轮可缩放</span>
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

// ============== Props 外部数据注入 ==============
const props = defineProps({
  /** 外部传入的 trace 树形数据 (与 mockTraceData 同构), 缺省时使用内置 mock */
  traceData: {
    type: Object,
    default: null,
  },
});

// ============== 常量配置 ==============
const STATUS_COLORS = {
  success: '#52c41a',
  error: '#ff4d4f',
  slow: '#faad14',
  normal: '#1890ff',
  disabled: '#d9d9d9',
};
const STATUS_TEXT = {
  success: '正常',
  error: '错误',
  slow: '慢请求',
  normal: '正常',
  disabled: '禁用',
};
const GREY_COLOR = '#e8e8e8';
const NODE_SIZE = [240, 65];
const LAYOUT_INDENT = 300;

// ============== 响应式数据 ==============
const searchQuery = ref('');
const statusFilter = ref('');
const containerRef = ref(null);
const graphInstance = shallowRef(null);
const loading = ref(false);
const hasData = ref(true);

// ============== 详情面板状态 ==============
// 当前选中的节点数据 (来自 graph.getNodeData(nodeId))
const selectedNode = ref(null);
// 详情面板显示控制
const showDetail = ref(false);
// 当前选中节点的 mock 日志
const detailLogs = ref([]);
// 日志过滤: all | INFO | WARN | ERROR
const logFilter = ref('all');

// ============== 展开/收起状态跟踪 ==============
// G6 5.x 不会把运行时 collapsed 状态回写到 node.style.collapsed,
// 因此用 Set 跟踪当前已展开的节点 ID, 解决"展开/收起全部"按钮的判断问题
// 每次 initGraph 时会重新初始化
let expandedSet = new Set();

// ============== 模拟数据 ==============
const mockTraceData = {
  id: 'span-001',
  serviceName: 'api-gateway',
  operationName: 'POST /api/order/create',
  duration: 538,
  status: 'success',
  startTime: '2024-01-15 10:30:00',
  children: [
    {
      id: 'span-002',
      serviceName: 'order-service',
      operationName: 'createOrder',
      duration: 320,
      status: 'success',
      children: [
        { id: 'span-003', serviceName: 'inventory-service', operationName: 'checkStock', duration: 45, status: 'success', children: [] },
        {
          id: 'span-004',
          serviceName: 'payment-service',
          operationName: 'processPayment',
          duration: 180,
          status: 'slow',
          children: [
            { id: 'span-005', serviceName: 'bank-gateway', operationName: 'transfer', duration: 150, status: 'success', children: [] }
          ]
        },
        { id: 'span-006', serviceName: 'notification-service', operationName: 'sendEmail', duration: 25, status: 'error', children: [] }
      ]
    },
    { id: 'span-007', serviceName: 'user-service', operationName: 'getUserInfo', duration: 35, status: 'success', children: [] },
    { id: 'span-008', serviceName: 'log-service', operationName: 'recordLog', duration: 12, status: 'success', children: [] }
  ]
};

// ============== 详情面板辅助函数 ==============

// 关闭详情面板
const closeDetail = () => {
  showDetail.value = false;
  selectedNode.value = null;
  detailLogs.value = [];
  logFilter.value = 'all';
  console.log('[TraceTreeView] 详情面板已关闭');
};

// 根据节点数据生成 mock 日志 (状态不同, 日志内容不同)
const generateMockLogs = (nodeData) => {
  const status = nodeData?.status || 'normal';
  const op = nodeData?.operationName || 'unknown';
  const svc = nodeData?.serviceName || 'unknown-service';
  const dur = nodeData?.duration || 0;
  const baseTime = nodeData?.startTime || '2024-01-15 10:30:00';
  // 不同状态生成不同日志模板
  const templates = {
    success: [
      { level: 'INFO', message: `开始执行 ${op}` },
      { level: 'INFO', message: `服务 ${svc} 接收请求, 参数校验通过` },
      { level: 'DEBUG', message: `查询缓存: hit ratio=85%, key=svc:${svc}` },
      { level: 'INFO', message: `${op} 业务逻辑执行完成, 耗时 ${dur}ms` },
      { level: 'INFO', message: `响应已返回, status=200, 字节数=1024` },
    ],
    slow: [
      { level: 'INFO', message: `开始执行 ${op}` },
      { level: 'WARN', message: `服务 ${svc} 检测到慢调用, 当前耗时 ${Math.round(dur * 0.6)}ms` },
      { level: 'WARN', message: `数据库查询耗时异常: SQL="SELECT * FROM orders WHERE id=?" 耗时 ${Math.round(dur * 0.4)}ms` },
      { level: 'WARN', message: `建议优化: 增加索引 idx_user_id, 当前扫描行数 10000+` },
      { level: 'INFO', message: `${op} 最终完成, 总耗时 ${dur}ms (超过阈值 200ms)` },
    ],
    error: [
      { level: 'INFO', message: `开始执行 ${op}` },
      { level: 'INFO', message: `服务 ${svc} 接收请求, 参数校验通过` },
      { level: 'ERROR', message: `调用下游服务失败: connection timeout after 3000ms` },
      { level: 'ERROR', message: `java.net.SocketTimeoutException: Read timed out` },
      { level: 'ERROR', message: `回滚事务: undo log id=tx_20240115_103005_001` },
      { level: 'ERROR', message: `${op} 执行失败, 响应 500 Internal Server Error` },
    ],
    normal: [
      { level: 'INFO', message: `开始执行 ${op}` },
      { level: 'INFO', message: `${op} 完成, 耗时 ${dur}ms` },
    ],
    disabled: [
      { level: 'WARN', message: `服务 ${svc} 已被禁用, 请求被熔断` },
      { level: 'INFO', message: `触发熔断规则: failure rate > 50% in 10s` },
    ],
  };
  const list = templates[status] || templates.normal;
  // 给每条日志加上递增时间戳
  return list.map((item, idx) => {
    const t = new Date(baseTime.replace(/-/g, '/'));
    t.setMilliseconds(t.getMilliseconds() + idx * Math.max(1, Math.floor(dur / list.length)));
    const pad = (n) => String(n).padStart(2, '0');
    const timeStr = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}.${String(t.getMilliseconds()).padStart(3, '0')}`;
    return { id: `${nodeData.id}-log-${idx}`, time: timeStr, ...item };
  });
};

// 日志过滤 (按级别)
const filteredLogs = computed(() => {
  if (logFilter.value === 'all') return detailLogs.value;
  return detailLogs.value.filter((log) => log.level === logFilter.value);
});

// 状态 -> Element Plus el-tag type
const getStatusTagType = (status) => {
  const map = { success: 'success', error: 'danger', slow: 'warning', normal: 'info', disabled: 'info' };
  return map[status] || 'info';
};

// 状态 -> 中文
const getStatusText = (status) => STATUS_TEXT[status] || '未知';

// 日志级别 -> el-tag type
const getLogLevelTagType = (level) => {
  const map = { INFO: 'info', DEBUG: '', WARN: 'warning', ERROR: 'danger' };
  return map[level] ?? 'info';
};

// 状态描述 (根据耗时+状态生成自然语言)
const getStatusDescription = (node) => {
  if (!node) return '';
  const { status, duration } = node;
  if (status === 'success') return `请求处理成功, 总耗时 ${duration}ms, 性能正常`;
  if (status === 'slow') return `请求处理成功但耗时 ${duration}ms 超过阈值 (200ms), 建议优化`;
  if (status === 'error') return `请求处理失败, 耗时 ${duration}ms 后异常退出, 请检查下游服务`;
  if (status === 'disabled') return `服务已被熔断/禁用, 请求被拦截`;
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
const getNodeDepth = (id) => {
  const graph = graphInstance.value;
  if (!graph) return 1;
  const allNodes = graph.getNodeData();
  const node = allNodes.find((n) => n.id === id);
  if (!node) return 1;
  // 通过 parentId 链向上遍历
  let depth = 1;
  let cur = node;
  const map = new Map(allNodes.map((n) => [n.id, n]));
  while (cur?.data?.parentId || cur?.parentId) {
    const pid = cur.data?.parentId || cur.parentId;
    const parent = map.get(pid);
    if (!parent) break;
    depth += 1;
    cur = parent;
  }
  return depth;
};

// ============== 工具函数 ==============
const calcDurationRate = (duration, rootDuration) => Math.min(duration / rootDuration, 1);

// 防抖函数
const debounce = (fn, delay = 200) => {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};

// ============== 自定义节点 ==============
class TraceSpanNode extends Rect {
  get data() {
    return this.context.model.getNodeLikeDatum(this.id);
  }

  get childrenData() {
    return this.context.model.getChildrenData(this.id);
  }

  getServiceNameStyle(attributes) {
    const [width, height] = this.getSize(attributes);
    return { x: -width / 2 + 8, y: -height / 2 + 16, text: this.data.serviceName || '', fontSize: 13, fontWeight: 'bold', fill: '#333' };
  }

  getOperationStyle(attributes) {
    const [width] = this.getSize(attributes);
    return { x: -width / 2 + 8, y: 2, text: this.data.operationName || '', fontSize: 11, fill: '#666' };
  }

  getDurationStyle(attributes) {
    const [width, height] = this.getSize(attributes);
    const color = STATUS_COLORS[this.data.status] || STATUS_COLORS.normal;
    return { x: width / 2 - 8, y: -height / 2 + 16, text: `${this.data.duration || 0}ms`, fontSize: 12, fontWeight: 'bold', textAlign: 'right', fill: color };
  }

  getStatusStyle(attributes) {
    const [width] = this.getSize(attributes);
    const color = STATUS_COLORS[this.data.status] || STATUS_COLORS.normal;
    return { x: width / 2 - 12, y: -2, width: 8, height: 8, radius: 4, fill: color };
  }

  getProgressBarStyle(attributes) {
    const { radius } = attributes;
    const [width, height] = this.getSize(attributes);
    const rate = this.data.rate || 0;
    const color = STATUS_COLORS[this.data.status] || STATUS_COLORS.normal;
    return { x: -width / 2, y: height / 2 - 4, width, height: 4, radius: [0, 0, radius, radius], fill: `linear-gradient(to right, ${color} ${rate * 100}%, ${GREY_COLOR} ${rate * 100}%)` };
  }

  getCollapseStyle(attributes) {
    if (this.childrenData.length === 0) return false;
    const { collapsed } = attributes;
    const [width] = this.getSize(attributes);
    return { backgroundFill: '#fff', backgroundHeight: 16, backgroundLineWidth: 1, backgroundRadius: 8, backgroundStroke: GREY_COLOR, backgroundWidth: 16, cursor: 'pointer', fill: '#666', fontSize: 14, text: collapsed ? '+' : '-', textAlign: 'center', textBaseline: 'middle', x: width / 2, y: 0 };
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
    return { ...super.getKeyStyle(attributes), fill: '#fff', lineWidth: 1, stroke: GREY_COLOR, shadowColor: 'rgba(0,0,0,0.1)', shadowBlur: 4, shadowOffsetY: 2, cursor: this.childrenData.length > 0 ? 'pointer' : 'default' };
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
  const rootDuration = data.duration || 1;
  const childCount = data?.children?.length || 0;
  console.log(`[TraceTreeView] 初始化 G6, 容器: ${width}x${height}, 数据根节点: ${data?.id}, 子节点数: ${childCount}`);

  const graph = new Graph({
    container,
    width,
    height,
    // G6 5.x: fitView 是实例方法, render 内部会自动 autoFit, 不再需要 autoFit 构造参数
    padding: [60, 100, 60, 100],
    data: treeToGraphData(data, {
      getNodeData: (datum, depth) => ({
        ...datum,
        rate: calcDurationRate(datum.duration, rootDuration),
        style: { collapsed: depth >= 2 }
      }),
    }),
    node: {
      type: 'trace-span-node',
      style: { size: NODE_SIZE, ports: [{ placement: 'left' }, { placement: 'right' }], radius: 8 },
    },
    edge: {
      type: 'cubic-horizontal',
      style: { stroke: GREY_COLOR, lineWidth: 2 },
    },
    layout: {
      type: 'indented',
      direction: 'LR',
      dropCap: false,
      indent: LAYOUT_INDENT,
      getHeight: () => NODE_SIZE[1],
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

  // 添加 tooltip 显示
  graph.on('node:pointerenter', (event) => {
    const nodeId = event.target.id;
    const nodeData = graph.getNodeData(nodeId);
    if (!nodeData) return;
    showTooltip(event.nativeEvent || event, nodeData);
  });

  graph.on('node:pointerleave', () => {
    hideTooltip();
  });

  graph.on('canvas:drag', () => {
    hideTooltip();
  });

  // 点击节点卡片: 在下方展示该节点的详情面板 (含基本信息 + 执行日志)
  // 注意: 节点上的 + / - 折叠按钮有 stopPropagation, 不会触发此事件, 由折叠按钮单独控制展开/收起
  graph.on('node:click', (event) => {
    const nodeId = event.target.id;
    const nodeData = graph.getNodeData(nodeId);
    if (!nodeData) return;
    console.log('[TraceTreeView] 节点被点击:', nodeId, nodeData.serviceName);
    // 1. 设置当前选中节点
    selectedNode.value = nodeData;
    // 2. 生成该节点的 mock 日志
    detailLogs.value = generateMockLogs(nodeData);
    // 3. 显示详情面板
    showDetail.value = true;
  });

  graph.once(GraphEvent.AFTER_RENDER, () => {
    graph.fitView({ padding: 60 });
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
      // (初始 data 中 style.collapsed=false 的是展开的)
      try {
        const allNodes = graph.getNodeData();
        allNodes.forEach((node) => {
          const children = graph.getChildrenData(node.id);
          if (children.length > 0 && !node.style?.collapsed) {
            expandedSet.add(node.id);
          }
        });
        console.log('[TraceTreeView] 初始展开节点:', [...expandedSet]);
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
  graph.fitView({ padding: 60 });
}, 200);

// 适应画布
const handleFitView = () => {
  const graph = graphInstance.value;
  if (graph) {
    graph.fitView({ padding: 60 });
  }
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
      // 跳过已经展开的
      if (expandedSet.has(node.id)) return;
      // 跳过没有子节点的
      const children = graph.getChildrenData(node.id);
      if (children && children.length > 0) {
        toExpand.push(node.id);
      }
    });

    console.log('[TraceTreeView] 展开全部, 目标节点:', toExpand);

    if (toExpand.length === 0) {
      ElMessage.info('所有节点已展开');
      return;
    }

    // 逐个调用 (G6 5.x 不支持批量, 传数组会静默失败)
    toExpand.forEach((id) => {
      graph.expandElement(id, true); // true = 启用动画
      expandedSet.add(id);
    });

    // 动画结束后重新适应画布
    setTimeout(() => graph.fitView({ padding: 60 }), 400);
    ElMessage.success(`已展开 ${toExpand.length} 个节点`);
  } catch (e) {
    console.error('[TraceTreeView] 展开失败:', e);
    ElMessage.error('展开失败: ' + (e?.message || e));
  }
};

// 收起全部 - 收起除根节点外的所有展开节点
// 注意: G6 5.x 的 expandElement/collapseElement 只接受单个 id, 不可传数组
// 注意: graph.getRootsData() 是 DataController 上的方法, Graph 类上没有, 这里改用根节点 ID 排除
const handleCollapseAll = () => {
  const graph = graphInstance.value;
  if (!graph) {
    ElMessage.warning('图表未就绪');
    return;
  }

  try {
    const allNodes = graph.getNodeData();

    // 找出需要收起的节点: 在 expandedSet 中, 但不是根节点
    // 用 mockTraceData.id (或 props.traceData.id) 作为根节点 ID 排除
    const rootId = (props.traceData?.id) || mockTraceData.id;
    const toCollapse = [];
    allNodes.forEach((node) => {
      if (!expandedSet.has(node.id)) return;       // 已收起
      if (node.id === rootId) return;              // 跳过根节点
      toCollapse.push(node.id);
    });

    console.log('[TraceTreeView] 收起全部, 目标节点:', toCollapse, '根节点:', rootId);

    if (toCollapse.length === 0) {
      ElMessage.info('没有可收起的节点');
      return;
    }

    // 逐个调用 (G6 5.x 不支持批量, 传数组会静默失败)
    toCollapse.forEach((id) => {
      graph.collapseElement(id, true); // true = 启用动画
      expandedSet.delete(id);
    });

    // 动画结束后重新适应画布
    setTimeout(() => graph.fitView({ padding: 60 }), 400);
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
  // 容器尺寸仍为 0 (很可能是 el-tab-pane 隐藏), 等待后重试
  if (width === 0 || height === 0) {
    if (attempt === 1) {
      console.log('[TraceTreeView] 容器尺寸为 0, 启动重试机制 (el-tab-pane 隐藏场景)');
    }
    retryTimer = setTimeout(() => tryInitWithRetry(data, attempt + 1), RETRY_DELAY);
    return;
  }
  console.log(`[TraceTreeView] 容器尺寸就绪 (第 ${attempt} 次尝试): ${width}x${height}`);
  // 销毁旧实例 (如果有)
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
      // 仅在尺寸从 0 变为有尺寸时, 且当前没有 graph 实例, 才自动初始化
      if (width > 0 && height > 0 && !graphInstance.value) {
        console.log(`[TraceTreeView] ResizeObserver 触发: ${width}x${height}, 自动初始化`);
        tryInitWithRetry(mockTraceData, 1);
      }
    }
  });
  if (containerRef.value) {
    resizeObserver.observe(containerRef.value);
  }
};

// 暴露给父组件的方法: 重新加载数据 (data 可选, 不传则用当前数据)
const redraw = (data) => {
  const target = data || props.traceData || mockTraceData;
  console.log('[TraceTreeView] redraw 被调用, 节点数:', target?.children?.length);
  loading.value = true;
  // 清理残留重试 timer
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
  if (graph) {
    graph.fitView({ padding: 60 });
  }
};

// 暴露给父组件: 获取 graph 实例
const getGraph = () => graphInstance.value;

// ============== Tooltip 管理 ==============
let tooltipEl = null;

const createTooltipEl = () => {
  if (tooltipEl) return tooltipEl;
  
  tooltipEl = document.createElement('div');
  tooltipEl.className = 'trace-tooltip';
  tooltipEl.style.cssText = `
    position: fixed;
    padding: 12px 16px;
    background: rgba(0, 0, 0, 0.85);
    color: #fff;
    border-radius: 6px;
    font-size: 12px;
    line-height: 1.6;
    pointer-events: none;
    z-index: 9999;
    max-width: 320px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    display: none;
  `;
  document.body.appendChild(tooltipEl);
  return tooltipEl;
};

const showTooltip = (event, data) => {
  const el = createTooltipEl();
  const statusColor = STATUS_COLORS[data.status] || STATUS_COLORS.normal;
  const statusText = STATUS_TEXT[data.status] || '未知';
  const rate = ((data.rate || 0) * 100).toFixed(1);
  
  el.innerHTML = `
    <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; color: #fff;">
      ${data.serviceName || '-'}
    </div>
    <div style="color: #ccc; margin-bottom: 6px;">
      <span style="color: #999;">接口:</span> ${data.operationName || '-'}
    </div>
    <div style="display: flex; gap: 16px; margin-top: 8px;">
      <div>
        <span style="color: #999;">耗时:</span>
        <span style="color: ${statusColor}; font-weight: bold;">${data.duration || 0}ms</span>
      </div>
      <div>
        <span style="color: #999;">占比:</span>
        <span style="color: #fff;">${rate}%</span>
      </div>
      <div>
        <span style="color: #999;">状态:</span>
        <span style="color: ${statusColor};">● ${statusText}</span>
      </div>
    </div>
    ${data.startTime ? `<div style="color: #999; margin-top: 8px; font-size: 11px;">开始时间: ${data.startTime}</div>` : ''}
  `;
  
  // 获取鼠标位置 - 兼容多种事件格式
  let x, y;
  if (event.clientX !== undefined) {
    x = event.clientX;
    y = event.clientY;
  } else if (event.client) {
    x = event.client.x;
    y = event.client.y;
  } else {
    x = event.x || 0;
    y = event.y || 0;
  }
  
  x += 15;
  y += 15;
  
  // 防止超出屏幕
  el.style.display = 'block';
  const rect = el.getBoundingClientRect();
  const finalX = x + rect.width > window.innerWidth ? x - rect.width - 30 : x;
  const finalY = y + rect.height > window.innerHeight ? y - rect.height - 30 : y;
  
  el.style.left = `${finalX}px`;
  el.style.top = `${finalY}px`;
};

const hideTooltip = () => {
  if (tooltipEl) {
    tooltipEl.style.display = 'none';
  }
};

// ============== 事件处理 ==============
const fetchTraces = async () => {
  console.log('[TraceTreeView] 搜索条件:', searchQuery.value, statusFilter.value);
  loading.value = true;

  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 500));

  destroyGraph();
  await nextTick();
  // 走重试机制, 防止 el-tab-pane 隐藏场景下尺寸仍为 0
  tryInitWithRetry(mockTraceData, 1);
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
  tryInitWithRetry(props.traceData || mockTraceData, 1);
  setupResizeObserver();
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  hideTooltip();
  if (tooltipEl) {
    document.body.removeChild(tooltipEl);
    tooltipEl = null;
  }
  // 清理残留 timer 和 observer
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
  { deep: true }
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
  background-color: #f5f7fa;
}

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
  background: #fafbfc;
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
  color: #409eff;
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

.legend-dot.success {
  background-color: #52c41a;
}

.legend-dot.slow {
  background-color: #faad14;
}

.legend-dot.error {
  background-color: #ff4d4f;
}

.legend-info {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  color: #909399;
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

.detail-operation {
  font-size: 12px;
  color: #909399;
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
