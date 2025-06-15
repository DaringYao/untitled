<template>
  <div class="topology-container">
    <h2>微服务拓扑图</h2>
    <div id="mountNode" class="graph"></div>

    <!-- 实例详情弹窗 -->
    <el-drawer v-model="drawerVisible" title="服务详情" size="30%">
      <div class="drawer-content" v-if="selectedNode">
        <p><strong>名称：</strong>{{ selectedNode.data.name }}</p>
        <p><strong>IP地址：</strong>{{ selectedNode.data.ip }}</p>
        <p><strong>端口：</strong>{{ selectedNode.data.port }}</p>
        <p><strong>状态：</strong>
          <el-tag :type="statusTagType(selectedNode.data.status)">
            {{ statusText(selectedNode.data.status) }}
          </el-tag>
        </p>
        <p><strong>调用接口数：</strong>{{ selectedNode.data.apiCount }}</p>
        <p><strong>调用延迟：</strong>{{ selectedNode.data.latency }}ms</p>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { Graph } from '@antv/g6';

// 拓扑图实例
let graph = null;

// 当前选中节点
const drawerVisible = ref(false);
const selectedNode = ref(null);

// 示例数据（可替换为接口获取）
const topologyData = {
  nodes: [
    { id: 'user-service', name: '用户服务', ip: '192.168.1.10', port: 8080, status: 'normal', apiCount: 12, latency: 45 },
    { id: 'order-service', name: '订单服务', ip: '192.168.1.11', port: 8081, status: 'warning', apiCount: 8, latency: 120 },
    { id: 'payment-service', name: '支付服务', ip: '192.168.1.12', port: 8082, status: 'offline', apiCount: 5, latency: '-' },
    { id: 'gateway', name: '网关服务', ip: '192.168.1.13', port: 80, status: 'normal', apiCount: 0, latency: 0 }
  ],
  edges: [
    { source: 'gateway', target: 'user-service' },
    { source: 'gateway', target: 'order-service' },
    { source: 'gateway', target: 'payment-service' },
    { source: 'order-service', target: 'user-service' },
    { source: 'payment-service', target: 'order-service' }
  ]
};

// 状态转义
function statusText(status) {
  switch (status) {
    case 'normal': return '正常';
    case 'warning': return '高负载';
    case 'offline': return '离线';
    default: return '未知';
  }
}

function statusTagType(status) {
  switch (status) {
    case 'normal': return 'success';
    case 'warning': return 'warning';
    case 'offline': return 'danger';
    default: return 'info';
  }
}

// 初始化拓扑图
onMounted(() => {
  const width = document.getElementById('mountNode').clientWidth;
  const height = window.innerHeight - 100;

  graph = new Graph.Graph({
    container: 'mountNode',
    modes: {
      default: ['drag-canvas', 'zoom-canvas']
    },
    layout: {
      type: 'dagre',
      rankdir: 'LR', // 左到右布局
      nodesep: 50,
      ranksep: 70
    },
    defaultNode: {
      size: [120, 40],
      style: (node) => {
        let color = '#409EFF'; // 默认蓝色
        if (node.status === 'warning') color = '#E6A23C';
        if (node.status === 'offline') color = '#F56C6C';
        return {
          fill: color,
          stroke: '#fff',
          lineWidth: 2
        };
      },
      labelCfg: {
        style: {
          fill: '#fff',
          fontSize: 12
        }
      }
    },
    defaultEdge: {
      style: {
        stroke: '#ccc'
      }
    }
  });

  graph.data(topologyData);
  graph.render();

  // 节点点击事件
  graph.on('node:click', (evt) => {
    const node = evt.item.getModel();
    selectedNode.value = node;
    drawerVisible.value = true;
  });
});
</script>

<style scoped>
.topology-container {
  padding: 20px;
}

.graph {
  width: 100%;
  height: 80vh;
  border: 1px solid #eee;
  border-radius: 8px;
  background-color: #f9f9f9;
}

.drawer-content p {
  margin-bottom: 10px;
}
</style>