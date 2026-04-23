<template>
  <div class="topology-container">
    <!-- 工具栏 -->
    <div class="toolbar">
      <el-button-group size="small">
        <el-button @click="handleZoomIn"><el-icon><ZoomIn /></el-icon></el-button>
        <el-button @click="handleZoomOut"><el-icon><ZoomOut /></el-icon></el-button>
        <el-button @click="handleFitView"><el-icon><FullScreen /></el-icon></el-button>
      </el-button-group>
      <el-select v-model="layoutType" size="small" style="width: 120px; margin-left: 12px;" @change="handleLayoutChange">
        <el-option label="力导向布局" value="force" />
        <el-option label="圆形布局" value="circular" />
        <el-option label="同心圆布局" value="concentric" />
        <el-option label="网格布局" value="grid" />
      </el-select>
    </div>

    <!-- 拓扑图容器 -->
    <div ref="containerRef" class="graph-container"></div>

    <!-- 图例 -->
    <div class="legend">
      <div class="legend-title">服务状态</div>
      <div class="legend-item"><span class="dot" style="background: #52c41a;"></span> 正常</div>
      <div class="legend-item"><span class="dot" style="background: #faad14;"></span> 告警</div>
      <div class="legend-item"><span class="dot" style="background: #f5222d;"></span> 异常</div>
      <div class="legend-divider"></div>
      <div class="legend-title">节点类型</div>
      <div class="legend-item">
        <span class="shape-circle"></span>
        <span>网关</span>
      </div>
      <div class="legend-item">
        <span class="shape-rect"></span>
        <span>微服务</span>
      </div>
      <div class="legend-item">
        <span class="shape-db"></span>
        <span>数据库</span>
      </div>
      <div class="legend-item">
        <span class="shape-ellipse"></span>
        <span>缓存</span>
      </div>
      <div class="legend-item">
        <span class="shape-diamond"></span>
        <span>消息队列</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { Graph, register, ExtensionCategory } from '@antv/g6';
import {FullScreen, ZoomIn, ZoomOut} from '@element-plus/icons-vue';

// ============== 状态颜色配置 ==============
const STATUS_COLORS = {
  healthy: '#52c41a',
  warning: '#faad14',
  error: '#f5222d',
  gateway: '#1890ff',
};

// ============== 获取节点形状 ==============
const getNodeShape = (type) => {
  switch (type) {
    case 'database': return 'rect';      // 数据库
    case 'cache': return 'ellipse';       // 缓存用椭圆
    case 'mq': return 'diamond';         // 消息队列用菱形
    case 'gateway': return 'circle';       // 网关用圆形
    case 'service': return 'rect';         // 微服务用圆角矩形
    default: return 'rect';               // 默认圆角矩形
  }
}

// ============== 获取节点大小 ==============
const getNodeSize = (type) => {
  switch (type) {
    case 'database': return [50, 40];    // 数据库：宽50高40
    case 'cache': return [45, 35];        // 缓存：宽45高35
    case 'mq': return [45, 45];           // 消息队列：菱形45
    case 'gateway': return 50;             // 网关：圆形直径50
    case 'service':
    default: return [60, 40];             // 微服务：宽60高40
  }
}

// ============== 本地SVG图标路径 ==============
const LOCAL_SVG_ICONS = {
  gateway: '/svg/spring-logo_svgstack_com_31401776971627.svg',      // 网关-Spring
  service: '/svg/spring-logo_svgstack_com_31401776971627.svg',        // 微服务-Spring
  database: '/svg/data-icon_svgstack_com_11161776971770.svg',        // 数据库
  cache: '/svg/data-icon_svgstack_com_11161776971770.svg',           // 缓存(暂无专用)
  mq: '/svg/data-icon_svgstack_com_11161776971770.svg',               // 消息队列(暂无专用)
};

// ============== 获取节点图标 ==============
const getNodeIconUrl = (type) => {
  return LOCAL_SVG_ICONS[type] || null;
};

// ============== 获取节点类型标签 ==============
const getNodeTypeLabel = (type) => {
  const labels = {
    gateway: '网关',
    service: '服务',
    database: '数据库',
    cache: '缓存',
    mq: '消息',
  };
  return labels[type] || '';
};

// ============== 模拟微服务拓扑数据 ==============
const topologyData = {
  nodes: [
    { id: 'api-gateway', data: { label: 'API Gateway', type: 'gateway', status: 'healthy', qps: 1520, latency: 12, errorRate: 0.1 }},
    { id: 'user-service', data: { label: 'User Service', type: 'service', status: 'healthy', qps: 820, latency: 25, errorRate: 0.2 }},
    { id: 'auth-service', data: { label: 'Auth Service', type: 'service', status: 'healthy', qps: 650, latency: 18, errorRate: 0.1 }},
    { id: 'order-service', data: { label: 'Order Service', type: 'service', status: 'warning', qps: 420, latency: 85, errorRate: 1.5 }},
    { id: 'payment-service', data: { label: 'Payment Service', type: 'service', status: 'healthy', qps: 380, latency: 120, errorRate: 0.3 }},
    { id: 'inventory-service', data: { label: 'Inventory Service', type: 'service', status: 'healthy', qps: 290, latency: 35, errorRate: 0.2 }},
    { id: 'notification-service', data: { label: 'Notification', type: 'service', status: 'error', qps: 150, latency: 250, errorRate: 5.2 }},
    { id: 'search-service', data: { label: 'Search Service', type: 'service', status: 'healthy', qps: 560, latency: 45, errorRate: 0.1 }},
    { id: 'recommend-service', data: { label: 'Recommend', type: 'service', status: 'healthy', qps: 320, latency: 65, errorRate: 0.4 }},
    { id: 'mysql', data: { label: 'MySQL', type: 'database', status: 'healthy', qps: 2100, latency: 8, errorRate: 0.01 }},
    { id: 'redis', data: { label: 'Redis', type: 'cache', status: 'healthy', qps: 5600, latency: 2, errorRate: 0.001 }},
    { id: 'elasticsearch', data: { label: 'Elasticsearch', type: 'database', status: 'healthy', qps: 890, latency: 15, errorRate: 0.05 }},
    { id: 'kafka', data: { label: 'Kafka', type: 'mq', status: 'healthy', qps: 3200, latency: 5, errorRate: 0.02 }},
  ],
  edges: [
    { source: 'api-gateway', target: 'user-service', data: { calls: 820, latency: 25, errorRate: 0.2 }},
    { source: 'api-gateway', target: 'auth-service', data: { calls: 650, latency: 18, errorRate: 0.1 }},
    { source: 'api-gateway', target: 'order-service', data: { calls: 420, latency: 85, errorRate: 1.5 }},
    { source: 'api-gateway', target: 'search-service', data: { calls: 560, latency: 45, errorRate: 0.1 }},
    { source: 'user-service', target: 'mysql', data: { calls: 1200, latency: 8, errorRate: 0.01 }},
    { source: 'user-service', target: 'redis', data: { calls: 2400, latency: 2, errorRate: 0.001 }},
    { source: 'auth-service', target: 'redis', data: { calls: 1800, latency: 2, errorRate: 0.001 }},
    { source: 'order-service', target: 'payment-service', data: { calls: 380, latency: 120, errorRate: 0.3 }},
    { source: 'order-service', target: 'inventory-service', data: { calls: 290, latency: 35, errorRate: 0.2 }},
    { source: 'order-service', target: 'mysql', data: { calls: 850, latency: 10, errorRate: 0.02 }},
    { source: 'order-service', target: 'kafka', data: { calls: 420, latency: 5, errorRate: 0.02 }},
    { source: 'payment-service', target: 'mysql', data: { calls: 450, latency: 12, errorRate: 0.02 }},
    { source: 'inventory-service', target: 'mysql', data: { calls: 320, latency: 8, errorRate: 0.01 }},
    { source: 'inventory-service', target: 'redis', data: { calls: 580, latency: 2, errorRate: 0.001 }},
    { source: 'kafka', target: 'notification-service', data: { calls: 150, latency: 250, errorRate: 5.2 }},
    { source: 'notification-service', target: 'mysql', data: { calls: 80, latency: 15, errorRate: 0.5 }},
    { source: 'search-service', target: 'elasticsearch', data: { calls: 890, latency: 15, errorRate: 0.05 }},
    { source: 'search-service', target: 'recommend-service', data: { calls: 320, latency: 65, errorRate: 0.4 }},
    { source: 'recommend-service', target: 'redis', data: { calls: 640, latency: 3, errorRate: 0.002 }},
  ],
};

// ============== 响应式数据 ==============
const containerRef = ref(null);
const graphInstance = shallowRef(null);
const layoutType = ref('force');

// ============== 布局配置 ==============
const getLayoutConfig = (type) => {
  const layouts = {
    force: { type: 'd3-force', preventOverlap: true, nodeSize: 60, linkDistance: 150, nodeStrength: -300 },
    circular: { type: 'circular', radius: 250 },
    concentric: { type: 'concentric', minNodeSpacing: 60, preventOverlap: true },
    grid: { type: 'grid', rows: 4, cols: 4, preventOverlap: true },
  };
  return layouts[type] || layouts.force;
};

// ============== 获取节点颜色 ==============
const getNodeColor = (data) => {
  const statusColor = STATUS_COLORS[data.status] || STATUS_COLORS.healthy;
  // 根据节点类型添加不同的色调
  const typeBaseColors = {
    gateway: '#1890ff',   // 蓝色 - 网关
    service: '#52c41a',   // 绿色 - 微服务
    database: '#722ed1',  // 紫色 - 数据库
    cache: '#eb2f96',     // 粉色 - 缓存
    mq: '#fa8c16',        // 橙色 - 消息队列
  };
  const baseColor = typeBaseColors[data.type] || typeBaseColors.service;
  
  // 根据状态调整颜色（异常状态用红色边框）
  if (data.status === 'error') return '#f5222d';
  if (data.status === 'warning') return '#faad14';
  return baseColor;
};

// ============== 获取边颜色 ==============
const getEdgeColor = (data) => {
  if (data.errorRate > 1) return '#f5222d';
  if (data.errorRate > 0.5) return '#faad14';
  return '#91caff';
};

// ============== Tooltip 管理 ==============
let tooltipEl = null;

const createTooltipEl = () => {
  if (tooltipEl) return tooltipEl;
  tooltipEl = document.createElement('div');
  tooltipEl.className = 'topology-tooltip';
  tooltipEl.style.cssText = `
    position: fixed;
    padding: 12px 16px;
    background: rgba(0, 0, 0, 0.85);
    color: #fff;
    border-radius: 6px;
    font-size: 12px;
    line-height: 1.8;
    pointer-events: none;
    z-index: 9999;
    max-width: 280px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    display: none;
  `;
  document.body.appendChild(tooltipEl);
  return tooltipEl;
};

const showNodeTooltip = (event, nodeData) => {
  const el = createTooltipEl();
  const data = nodeData.data || {};
  const statusColor = getNodeColor(data);
  const typeLabel = getNodeTypeLabel(data.type);
  
  el.innerHTML = `
    <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; color: #fff;">
      ${data.label || nodeData.id}
    </div>
    <div style="display: grid; grid-template-columns: auto auto; gap: 4px 16px;">
      <span style="color: #999;">类型:</span><span>${typeLabel}</span>
      <span style="color: #999;">QPS:</span><span>${data.qps || 0}</span>
      <span style="color: #999;">延迟:</span><span>${data.latency || 0}ms</span>
      <span style="color: #999;">错误率:</span><span style="color: ${data.errorRate > 1 ? '#f5222d' : '#52c41a'};">${data.errorRate || 0}%</span>
      <span style="color: #999;">状态:</span><span style="color: ${statusColor};">● ${data.status === 'healthy' ? '正常' : data.status === 'warning' ? '告警' : '异常'}</span>
    </div>
  `;
  positionTooltip(event, el);
};

const showEdgeTooltip = (event, edgeData) => {
  const el = createTooltipEl();
  const data = edgeData.data || {};
  
  el.innerHTML = `
    <div style="font-weight: bold; font-size: 13px; margin-bottom: 8px; color: #fff;">
      ${edgeData.source} → ${edgeData.target}
    </div>
    <div style="display: grid; grid-template-columns: auto auto; gap: 4px 16px;">
      <span style="color: #999;">调用次数:</span><span>${data.calls || 0}/s</span>
      <span style="color: #999;">平均延迟:</span><span>${data.latency || 0}ms</span>
      <span style="color: #999;">错误率:</span><span style="color: ${data.errorRate > 1 ? '#f5222d' : '#52c41a'};">${data.errorRate || 0}%</span>
    </div>
  `;
  positionTooltip(event, el);
};

const positionTooltip = (event, el) => {
  let x = event.clientX || event.client?.x || 0;
  let y = event.clientY || event.client?.y || 0;
  x += 15; y += 15;
  
  el.style.display = 'block';
  const rect = el.getBoundingClientRect();
  el.style.left = `${x + rect.width > window.innerWidth ? x - rect.width - 30 : x}px`;
  el.style.top = `${y + rect.height > window.innerHeight ? y - rect.height - 30 : y}px`;
};

const hideTooltip = () => {
  if (tooltipEl) tooltipEl.style.display = 'none';
};

// ============== 初始化图表 ==============
const initGraph = () => {
  const container = containerRef.value;
  if (!container) return;

  // 确保容器有有效尺寸
  const width = container.clientWidth || 800;
  const height = container.clientHeight || 600;

  const graph = new Graph({
    container,
    width,
    height,
    autoFit: 'view',
    padding: [60, 60, 60, 60],
    data: topologyData,
    layout: getLayoutConfig(layoutType.value),
    node: {
      type: 'circle',
      style: {
        size: 44,
        fill: 'transparent',
        stroke: 'transparent',
        iconSrc: (d) => getNodeIconUrl(d.data?.type) || '',
        iconWidth: 40,
        iconHeight: 40,
        labelText: (d) => d.data?.label || d.id,
        labelFill: '#333',
        labelFontSize: 12,
        labelFontWeight: 500,
        labelPlacement: 'bottom',
        labelOffsetY: 6,
      },
    },
    edge: {
      style: {
        stroke: (d) => getEdgeColor(d.data || {}),
        lineWidth: (d) => Math.max(1, Math.min(4, (d.data?.calls || 100) / 500)),
        endArrow: true,
        endArrowSize: 8,
        lineDash: (d) => (d.data?.errorRate > 1 ? [5, 5] : [8, 4]),
      },
    },
    behaviors: [
      'zoom-canvas',
      'drag-canvas',
      'drag-element',
      { type: 'hover-activate', degree: 1 },
    ],
  });

  // 节点悬停事件
  graph.on('node:pointerenter', (event) => {
    const nodeId = event.target.id;
    const nodeData = graph.getNodeData(nodeId);
    if (nodeData) showNodeTooltip(event.nativeEvent || event, nodeData);
  });
  graph.on('node:pointerleave', hideTooltip);

  // 边悬停事件
  graph.on('edge:pointerenter', (event) => {
    const edgeId = event.target.id;
    const edgeData = graph.getEdgeData(edgeId);
    if (edgeData) showEdgeTooltip(event.nativeEvent || event, edgeData);
  });
  graph.on('edge:pointerleave', hideTooltip);

  graph.on('canvas:drag', hideTooltip);

  // 渲染完成后居中展示
  graph.once('afterrender', () => {
    graph.fitView({ padding: 60 });
    graph.fitCenter();
  });

  // 动态流动效果
  graph.render().then(() => {
    let offset = 0;
    const animateEdges = () => {
      graph.getAllEdgesData().forEach((edge) => {
        graph.updateEdgeData([{
          id: edge.id,
          style: { lineDashOffset: offset }
        }]);
      });
      offset = (offset + 1) % 12;
      requestAnimationFrame(animateEdges);
    };
    animateEdges();
  });
  graphInstance.value = graph;
};

// ============== 交互方法 ==============
const handleZoomIn = () => graphInstance.value?.zoomBy(1.2);
const handleZoomOut = () => graphInstance.value?.zoomBy(0.8);
const handleFitView = () => graphInstance.value?.fitView({ padding: 20 });

const handleLayoutChange = async () => {
  const graph = graphInstance.value;
  if (!graph) return;
  graph.setLayout(getLayoutConfig(layoutType.value));
  await graph.layout();
};

// ============== 窗口大小变化 ==============
const handleResize = () => {
  const graph = graphInstance.value;
  const container = containerRef.value;
  if (!graph || !container) return;
  graph.setSize(container.clientWidth, container.clientHeight);
  graph.fitView({ padding: 20 });
};

// ============== 生命周期 ==============
onMounted(() => {
  nextTick(() => setTimeout(initGraph, 150));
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
.topology-container {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 600px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8eb 100%);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.toolbar {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  display: flex;
  align-items: center;
  background: #fff;
  padding: 6px 12px;
  border-radius: 6px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.graph-container {
  flex: 1;
  width: 100%;
  min-height: 0;
}

.legend {
  position: absolute;
  bottom: 12px;
  right: 12px;
  background: #fff;
  padding: 12px 16px;
  border-radius: 6px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  font-size: 12px;
}

.legend-title {
  font-weight: bold;
  margin-bottom: 8px;
  color: #333;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  color: #666;
}

.legend-item .dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.legend-divider {
  height: 1px;
  background: #e4e7ed;
  margin: 8px 0;
}

/* 节点类型形状 */
.legend-item .shape-circle {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #1890ff;
}

.legend-item .shape-rect {
  width: 14px;
  height: 10px;
  border-radius: 3px;
  background: #52c41a;
}

.legend-item .shape-db {
  width: 14px;
  height: 10px;
  border-radius: 3px;
  background: #722ed1;
}

.legend-item .shape-ellipse {
  width: 14px;
  height: 10px;
  border-radius: 50%;
  background: #eb2f96;
}

.legend-item .shape-diamond {
  width: 12px;
  height: 12px;
  background: #fa8c16;
  transform: rotate(45deg);
}
</style>
