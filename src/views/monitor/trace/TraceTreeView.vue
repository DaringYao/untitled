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
import { Search, Refresh, FullScreen, Expand, Fold, Loading, InfoFilled } from '@element-plus/icons-vue';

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

  // 获取容器实际尺寸
  const rect = container.getBoundingClientRect();
  const width = rect.width || 800;
  const height = rect.height || 500;
  const rootDuration = data.duration || 1;

  const graph = new Graph({
    container,
    width,
    height,
    autoFit: 'view',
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
    graph.fitView({ padding: 60 });
  });

  graph.render();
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

// 展开全部 - 使用批量操作
const handleExpandAll = () => {
  const graph = graphInstance.value;
  if (!graph) return;
  
  try {
    // 获取所有节点数据
    const allNodes = graph.getNodeData();
    const collapsedIds = [];
    
    // 找出所有收起的节点
    allNodes.forEach(node => {
      if (node.style?.collapsed) {
        collapsedIds.push(node.id);
      }
    });
    
    // 批量展开
    if (collapsedIds.length > 0) {
      graph.expandElement(collapsedIds, true);
      setTimeout(() => graph.fitView({ padding: 60 }), 350);
    }
  } catch (e) {
    console.error('展开失败:', e);
  }
};

// 收起全部 - 只收起根节点的直接子节点
const handleCollapseAll = () => {
  const graph = graphInstance.value;
  if (!graph) return;
  
  try {
    // 获取所有节点数据
    const allNodes = graph.getNodeData();
    const expandedIds = [];
    
    // 找出所有展开的且有子节点的节点
    allNodes.forEach(node => {
      const children = graph.getChildrenData(node.id);
      if (children && children.length > 0 && !node.style?.collapsed) {
        expandedIds.push(node.id);
      }
    });
    
    // 批量收起
    if (expandedIds.length > 0) {
      graph.collapseElement(expandedIds, true);
      setTimeout(() => graph.fitView({ padding: 60 }), 350);
    }
  } catch (e) {
    console.error('收起失败:', e);
  }
};

// 重置
const handleReset = () => {
  searchQuery.value = '';
  statusFilter.value = '';
  fetchTraces();
};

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
  console.log('搜索条件:', searchQuery.value, statusFilter.value);
  loading.value = true;
  
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 500));
  
  if (graphInstance.value) {
    graphInstance.value.destroy();
    graphInstance.value = null;
  }
  
  await nextTick();
  initGraph(mockTraceData);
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
  min-height: 500px;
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
</style>
