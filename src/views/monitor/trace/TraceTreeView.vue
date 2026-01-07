<template>
  <div class="trace-view">
    <!-- 搜索栏 -->
    <el-row :gutter="20" class="search-bar">
      <el-col :span="6">
        <el-input v-model="searchQuery" placeholder="输入服务名或Trace ID查询" clearable />
      </el-col>
      <el-col :span="2">
        <el-button type="primary" @click="fetchTraces">搜索</el-button>
      </el-col>
    </el-row>
    <div class="trace-card-wrapper">
      <el-card shadow="hover" class="trace-card">
        <div ref="containerRef" class="trace-container"></div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick, shallowRef } from 'vue';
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

// ============== 常量配置 ==============
const STATUS_COLORS = {
  success: '#60C42D',
  error: '#F46649',
  slow: '#DB9D0D',
  normal: '#1783FF',
  disabled: '#A7A7A7',
};
const STATUS_TEXT = {
  success: '正常',
  error: '错误',
  slow: '慢请求',
  normal: '正常',
  disabled: '禁用',
};
const GREY_COLOR = '#CED4D9';
const NODE_SIZE = [220, 60];
const LAYOUT_INDENT = 280;

// ============== 响应式数据 ==============
const searchQuery = ref('');
const containerRef = ref(null);
const graphInstance = shallowRef(null);  // 使用 shallowRef 避免深度响应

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
        collapsed ? graph.expandElement(this.id) : graph.collapseElement(this.id);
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
  if (!container) return;

  // 确保节点已注册
  registerTraceNode();

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 600;
  const rootDuration = data.duration || 1;

  const graph = new Graph({
    container,
    width,
    height,
    autoFit: 'view',
    padding: [20, 50, 20, 50],
    data: treeToGraphData(data, {
      getNodeData: (datum, depth) => ({
        ...datum,
        rate: calcDurationRate(datum.duration, rootDuration),
        style: { collapsed: depth >= 2 }
      }),
    }),
    node: {
      type: 'trace-span-node',
      style: { size: NODE_SIZE, ports: [{ placement: 'left' }, { placement: 'right' }], radius: 6 },
    },
    edge: {
      type: 'cubic-horizontal',
      style: { stroke: GREY_COLOR },
    },
    layout: {
      type: 'indented',
      direction: 'LR',
      dropCap: false,
      indent: LAYOUT_INDENT,
      getHeight: () => NODE_SIZE[1],
    },
    behaviors: [
      'zoom-canvas', 
      'drag-canvas',
      {
        type: 'hover-activate',
        degree: 1,
      },
    ],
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

  // 点击节点切换展开/收起
  graph.on('node:click', (event) => {
    const nodeId = event.target.id;
    const nodeData = graph.getNodeData(nodeId);
    if (!nodeData) return;
    const children = graph.getChildrenData(nodeId);
    if (children.length === 0) return;
    nodeData.style?.collapsed ? graph.expandElement(nodeId) : graph.collapseElement(nodeId);
  });

  graph.once(GraphEvent.AFTER_RENDER, () => {
    graph.fitView({ padding: 20 });
  });

  graph.render();
  graphInstance.value = graph;
};

// 窗口大小变化处理（带防抖）
const handleResize = debounce(() => {
  const graph = graphInstance.value;
  const container = containerRef.value;
  if (!graph || !container) return;
  
  graph.setSize(container.clientWidth, container.clientHeight);
  graph.fitView({ padding: 20 });
}, 200);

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
  console.log('搜索条件:', searchQuery.value);
  // TODO: const res = await request.get('/trace/search', { query: searchQuery.value });
  
  if (graphInstance.value) {
    graphInstance.value.destroy();
    graphInstance.value = null;
  }
  // 延迟初始化确保容器尺寸正确
  await nextTick();
  initGraph(mockTraceData);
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
  // 使用 setTimeout 确保容器尺寸已计算
  setTimeout(() => initGraph(mockTraceData), 100);
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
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
</script>

<style scoped>
.trace-view {
  padding: 15px;
  background-color: #f9fafb;
  height: 100%;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.search-bar {
  flex-shrink: 0;
  margin-bottom: 15px;
}

.trace-card-wrapper {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.trace-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.trace-card :deep(.el-card__body) {
  flex: 1;
  padding: 10px;
  min-height: 0;
  overflow: hidden;
}

.trace-container {
  width: 100%;
  height: 100%;
}
</style>
