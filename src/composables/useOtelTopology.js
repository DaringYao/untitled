/**
 * 拓扑图数据加载 Composable (基于 OTel 适配器 - 多 Namespace)
 * --------------------------------------------------------
 * 职责:
 *   1. 管理当前 backend + systemId + timeRange
 *   2. 拉取原始 topology (services + edges + namespaces)
 *   3. 派生过滤后的视图数据 (按状态/搜索词/namespace 过滤)
 *   4. 暴露汇总指标 + namespace 分组统计
 *   5. 提供基于 `service.name@service.namespace` 的 Map 索引
 *
 * 输入: backend 配置 (默认 mock)
 * 输出: 一组响应式 ref/computed, 组件直接消费
 */

import { ref, computed, shallowRef, watch } from 'vue';
import { createAdapter, BACKEND_PRESETS, MOCK_SYSTEMS } from '@/api/trace/otelAdapter';
import {
  BACKEND_TYPE,
  TIME_RANGES,
  SEMRES,
  buildNodeId,
  getServiceName,
  getServiceNamespace,
  parseNodeId,
  isCrossNamespaceEdge,
} from '@/constants/trace/topologyConstants';

export function useOtelTopology(options = {}) {
  const {
    defaultBackend   = BACKEND_TYPE.MOCK,
    defaultSystemId  = 'global',
    defaultTimeRange = '5m',
  } = options;

  // ============== 当前选择 ==============
  const currentBackend   = ref(defaultBackend);
  const currentSystemId  = ref(defaultSystemId);
  const currentTimeRange = ref(defaultTimeRange);
  const endpoint         = ref('');
  const token            = ref('');

  // ============== 数据状态 ==============
  const services   = shallowRef([]); // 原始 services
  const edges      = shallowRef([]); // 原始 edges
  const namespaces = shallowRef([]); // 原始 namespace 元信息 [{name, label, color}]
  const loading    = ref(false);
  const lastError  = ref('');
  const lastUpdate = ref(null);
  const timeRange  = ref(null);

  // 搜索/筛选 (响应式)
  const searchKeyword = ref('');
  const statusFilters = ref(['healthy', 'warning', 'error', 'unknown']);
  // namespace 显隐控制 (空集合 = 显示全部)
  const visibleNamespaces = ref(new Set());

  // ============== 适配器 ==============
  const adapter = computed(() => {
    const preset = BACKEND_PRESETS.find((p) => p.backend === currentBackend.value);
    return createAdapter({
      backend:  currentBackend.value,
      endpoint: endpoint.value || preset?.endpoint || '',
      token:    token.value,
    });
  });

  // ============== 系统列表 ==============
  const systems = ref(MOCK_SYSTEMS);

  // ============== 加载拓扑 ==============
  const fetchTopology = async () => {
    loading.value = true;
    lastError.value = '';
    try {
      const tr = TIME_RANGES[currentTimeRange.value]
        ? {
            startNs: (Date.now() - TIME_RANGES[currentTimeRange.value].ms) * 1_000_000,
            endNs:   Date.now() * 1_000_000,
          }
        : null;
      const data = await adapter.value.fetchTopology(currentSystemId.value, tr);
      if (data.error) lastError.value = data.error;
      services.value   = data.services   || [];
      edges.value      = data.edges      || [];
      namespaces.value = data.namespaces || [];
      timeRange.value  = data.timeRange  || tr;
      lastUpdate.value = Date.now();
    } catch (err) {
      console.error('[useOtelTopology] fetchTopology error:', err);
      lastError.value = err.message || String(err);
      services.value = [];
      edges.value = [];
      namespaces.value = [];
    } finally {
      loading.value = false;
    }
  };

  // 后端或系统切换时自动重拉
  watch([currentBackend, currentSystemId, currentTimeRange], () => {
    fetchTopology();
  }, { immediate: true });

  // ============== 派生: nodeId → service 索引 ==============
  // 用 buildNodeId(name, namespace) 作为 key, 避免同名服务冲突
  const serviceMap = computed(() => {
    const m = new Map();
    for (const s of services.value) {
      const id = buildNodeId(s);
      if (id) m.set(id, s);
    }
    return m;
  });

  // ============== 派生: 过滤后的服务 (按 namespace / 状态 / 搜索) ==============
  const filteredServices = computed(() => {
    const kw = searchKeyword.value.trim().toLowerCase();
    const nsFilter = visibleNamespaces.value;
    const hasNsFilter = nsFilter && nsFilter.size > 0;
    return services.value.filter((s) => {
      const ns = getServiceNamespace(s);
      if (hasNsFilter && !nsFilter.has(ns)) return false;
      if (!statusFilters.value.includes(s.health)) return false;
      if (kw) {
        const name    = (getServiceName(s) || '').toLowerCase();
        const nsLower = (ns || '').toLowerCase();
        const version = (s.resource?.[SEMRES.SERVICE_VERSION] || '').toLowerCase();
        if (!name.includes(kw) && !nsLower.includes(kw) && !version.includes(kw)) return false;
      }
      return true;
    });
  });

  const filteredServiceIds = computed(() => {
    const set = new Set();
    for (const s of filteredServices.value) {
      set.add(buildNodeId(s));
    }
    return set;
  });

  // ============== 派生: 过滤后的边 ==============
  // 注意: 边的 source/target 在 mock 中已是 name@namespace 格式,
  // 直接和 filteredServiceIds 集合比对即可
  const filteredEdges = computed(() => {
    const ids = filteredServiceIds.value;
    return edges.value.filter((e) => ids.has(e.source) && ids.has(e.target));
  });

  // 跨 namespace 边 (用 isCrossNamespaceEdge 判断)
  const crossNamespaceEdges = computed(() =>
      filteredEdges.value.filter(isCrossNamespaceEdge),
  );

  // ============== 派生: Namespace 分组 ==============
  // 根据当前过滤后的服务, 聚合出 namespace 列表
  // 即使 visibleNamespaces 没勾选某个 ns, 也保留其元信息 (用于统计)
  const namespaceGroups = computed(() => {
    const map = new Map();
    // 先初始化 namespace 元信息
    for (const ns of namespaces.value) {
      map.set(ns.name, {
        name: ns.name,
        label: ns.label || ns.name,
        description: ns.description || '',
        color: ns.color || null,
        services: [],
        serviceCount: 0,
        healthy: 0,
        warning: 0,
        error: 0,
        unknown: 0,
        totalRate: 0,
      });
    }
    // 再把过滤后的服务归类
    for (const s of filteredServices.value) {
      const ns = getServiceNamespace(s);
      let g = map.get(ns);
      if (!g) {
        // 数据中存在但 namespaces 没声明的 ns (fallback)
        g = {
          name: ns,
          label: ns,
          description: '',
          color: null,
          services: [],
          serviceCount: 0,
          healthy: 0, warning: 0, error: 0, unknown: 0,
          totalRate: 0,
        };
        map.set(ns, g);
      }
      g.services.push(s);
      g.serviceCount += 1;
      g.totalRate += s.metrics?.rate || 0;
      switch (s.health) {
        case 'healthy': g.healthy++; break;
        case 'warning': g.warning++; break;
        case 'error':   g.error++;   break;
        default:        g.unknown++;
      }
    }
    return Array.from(map.values());
  });

  // ============== 派生: 汇总指标 (顶部摘要卡) ==============
  const summary = computed(() => {
    const total = services.value.length;
    let healthy = 0, warning = 0, error = 0, unknown = 0;
    let totalRate = 0, totalErr = 0;
    for (const s of services.value) {
      switch (s.health) {
        case 'healthy': healthy++; break;
        case 'warning': warning++; break;
        case 'error':   error++;   break;
        default:        unknown++;
      }
      totalRate += s.metrics?.rate || 0;
      totalErr  += s.metrics?.errorRate || 0;
    }
    return {
      total,
      healthy,
      warning,
      error,
      unknown,
      totalRate,
      avgErrorRate: total ? +(totalErr / total).toFixed(2) : 0,
      edgeCount: edges.value.length,
      crossNamespaceEdgeCount: edges.value.filter(isCrossNamespaceEdge).length,
      namespaceCount: namespaceGroups.value.length,
    };
  });

  // ============== 健康度统计 ==============
  const healthCounts = computed(() => ({
    healthy: services.value.filter((s) => s.health === 'healthy').length,
    warning: services.value.filter((s) => s.health === 'warning').length,
    error:   services.value.filter((s) => s.health === 'error').length,
    unknown: services.value.filter((s) => s.health === 'unknown').length,
  }));

  // ============== 方法: namespace 显隐切换 ==============
  const toggleNamespace = (nsName) => {
    const next = new Set(visibleNamespaces.value);
    if (next.has(nsName)) next.delete(nsName);
    else next.add(nsName);
    visibleNamespaces.value = next;
  };

  const showAllNamespaces = () => {
    visibleNamespaces.value = new Set();
  };

  // ============== API: 暴露给组件 ==============
  return {
    // 状态
    currentBackend,
    currentSystemId,
    currentTimeRange,
    endpoint,
    token,
    loading,
    lastError,
    lastUpdate,
    timeRange,
    searchKeyword,
    statusFilters,
    visibleNamespaces,

    // 数据
    services,
    edges,
    namespaces,
    systems,
    serviceMap,

    // 派生
    filteredServices,
    filteredEdges,
    filteredServiceIds,
    crossNamespaceEdges,
    namespaceGroups,
    summary,
    healthCounts,

    // 方法
    fetchTopology,
    refresh: fetchTopology,
    toggleNamespace,
    showAllNamespaces,
  };
}