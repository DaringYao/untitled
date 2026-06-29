/**
 * Mock 拓扑数据 (符合 OpenTelemetry 语义约定 - 多 Namespace 版本)
 * --------------------------------------------------------
 * 数据模型:
 * {
 *   namespaces: [
 *     { name, color, label?, description? }
 *   ],
 *   services: [
 *     {
 *       resource: { ... OTel Resource 属性 },
 *       serviceType: 'mysql' | 'redis' | ...,
 *       health, metrics, instances
 *     }
 *   ],
 *   edges: [
 *     {
 *       source: 'name@namespace',   // 跨 namespace 时必须带 namespace
 *       target: 'name@namespace',
 *       spanKind, protocol, attributes, metrics
 *     }
 *   ],
 *   timeRange: { startNs, endNs }
 * }
 *
 * 节点唯一 ID 规则: `service.name@service.namespace`
 *   跨 namespace 调用时, source/target 都需带 namespace 后缀
 *   同 namespace 时可以省略, 兼容旧数据
 */

import {
  SPAN_KIND,
  STATUS_CODE,
  SEMRES,
  SPAN_ATTR,
  SERVICE_HEALTH,
  SERVICE_TYPE,
  buildNodeId,
} from '@/constants/trace/topologyConstants';

// ============== 工厂: Resource ==============
const buildResource = ({
  name,
  namespace = 'default',
  version = '1.0.0',
  env = 'production',
  instanceId = '',
  host = '',
  language = 'java',
  sdk = 'opentelemetry',
  sdkVersion = '1.32.0',
  extra = {},
}) => ({
  [SEMRES.SERVICE_NAME]:        name,
  [SEMRES.SERVICE_NAMESPACE]:   namespace,
  [SEMRES.SERVICE_VERSION]:     version,
  [SEMRES.SERVICE_INSTANCE_ID]: instanceId || `${name}-${Math.random().toString(36).slice(2, 8)}`,
  [SEMRES.DEPLOYMENT_ENV]:      env,
  [SEMRES.HOST_NAME]:           host || `${name}-host`,
  [SEMRES.PROCESS_RUNTIME]:     language,
  [SEMRES.PROCESS_RUNTIME_VER]: '17.0.8',
  [SEMRES.SDK_NAME]:            sdk,
  [SEMRES.SDK_LANGUAGE]:        language,
  [SEMRES.SDK_VERSION]:         sdkVersion,
  ...extra,
});

// 简写: 构造 service (用 buildNodeId 确保 serviceType/data 自动正确)
const svc = (name, namespace, overrides = {}) => ({
  resource: buildResource({ name, namespace, ...overrides.resource }),
  serviceType: overrides.serviceType || SERVICE_TYPE.SERVICE,
  health:      overrides.health      || SERVICE_HEALTH.HEALTHY,
  metrics:     overrides.metrics     || { rate: 0, errorRate: 0, latencyP50: 0, latencyP95: 0, latencyP99: 0 },
  instances:   overrides.instances   ?? 1,
});

const timeRange = () => ({
  startNs: (Date.now() - 5 * 60 * 1000) * 1_000_000,
  endNs:   Date.now() * 1_000_000,
});

// ============== 1. sample-services namespace (应用服务集群) ==============
// 对应 SkyWalking demo 风格的 sample 微服务系统
const SAMPLE_NS = 'sample-services';
const SHOWCASE_NS = 'skywalking-showcase';

const sample_services = [
  svc('gateway', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.WEB,
    resource: { [SEMRES.SDK_LANGUAGE]: 'javascript' },
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 11.8, errorRate: 0, latencyP50: 18, latencyP95: 32, latencyP99: 19.2 },
    instances: 3,
  }),
  svc('app', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.APP,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 11.6, errorRate: 0, latencyP50: 22, latencyP95: 42, latencyP99: 25.7 },
    instances: 4,
  }),
  svc('frontend', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.FRONTEND,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 71.9, errorRate: 0, latencyP50: 8, latencyP95: 14, latencyP99: 8.9 },
    instances: 2,
  }),
  svc('loadgen', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.DOCKER,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 71.9, errorRate: 0, latencyP50: 0, latencyP95: 0, latencyP99: 0 },
    instances: 1,
  }),
  svc('rcmd', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.DOCKER,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 5.9, errorRate: 0, latencyP50: 0, latencyP95: 0, latencyP99: 0 },
    instances: 1,
  }),
  svc('r3-load', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.DOCKER,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 49.8, errorRate: 0, latencyP50: 0, latencyP95: 0, latencyP99: 0 },
    instances: 1,
  }),
  svc('rating', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.SERVICE,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 25.8, errorRate: 0, latencyP50: 1, latencyP95: 3, latencyP99: 1.0 },
    instances: 2,
  }),
  svc('recommendation', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.SERVICE,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 5.8, errorRate: 0, latencyP50: 18, latencyP95: 28, latencyP99: 20.5 },
    instances: 2,
  }),
  svc('activemq', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.MQ,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 5.9, errorRate: 0, latencyP50: 5, latencyP95: 12, latencyP99: 0 },
    instances: 1,
  }),
  svc('songs', SAMPLE_NS, {
    serviceType: SERVICE_TYPE.SERVICE,
    health: SERVICE_HEALTH.WARNING,
    metrics: { rate: 11.7, errorRate: 1.2, latencyP50: 6, latencyP95: 12, latencyP99: 6.6 },
    instances: 2,
  }),
];

// ============== 2. skywalking-showcase namespace (监控自身) ==============
const showcase_services = [
  svc('skywalking-demo-ingres', SHOWCASE_NS, {
    serviceType: SERVICE_TYPE.GATEWAY,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 28.4, errorRate: 0, latencyP50: 12, latencyP95: 25, latencyP99: 18 },
    instances: 2,
  }),
  svc('grafana', SHOWCASE_NS, {
    serviceType: SERVICE_TYPE.WEB,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 12.6, errorRate: 0, latencyP50: 35, latencyP95: 65, latencyP99: 45 },
    instances: 1,
  }),
  svc('demo-satellite', SHOWCASE_NS, {
    serviceType: SERVICE_TYPE.OTEL_COLLECTOR,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 188.5, errorRate: 0, latencyP50: 8, latencyP95: 18, latencyP99: 12 },
    instances: 3,
  }),
  svc('demo-oap', SHOWCASE_NS, {
    serviceType: SERVICE_TYPE.OTEL_COLLECTOR,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 142.3, errorRate: 0, latencyP50: 22, latencyP95: 48, latencyP99: 32 },
    instances: 2,
  }),
  svc('psql', SHOWCASE_NS, {
    serviceType: SERVICE_TYPE.POSTGRESQL,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 56.7, errorRate: 0, latencyP50: 4, latencyP95: 9, latencyP99: 6 },
    instances: 1,
  }),
  svc('demo-ui', SHOWCASE_NS, {
    serviceType: SERVICE_TYPE.WEB,
    health: SERVICE_HEALTH.HEALTHY,
    metrics: { rate: 8.4, errorRate: 0, latencyP50: 45, latencyP95: 85, latencyP99: 62 },
    instances: 1,
  }),
];

// ============== 3. 边: 包含 namespace 内 + 跨 namespace 调用 ==============
const edges = [
  // ---- namespace 内 (sample-services) ----
  {
    source: buildNodeId('gateway', SAMPLE_NS), target: buildNodeId('app', SAMPLE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'http',
    attributes: { [SPAN_ATTR.HTTP_METHOD]: 'GET', [SPAN_ATTR.HTTP_ROUTE]: '/app' },
    metrics: { rate: 11.8, errorRate: 0, latencyP50: 8 },
  },
  {
    source: buildNodeId('app', SAMPLE_NS), target: buildNodeId('frontend', SAMPLE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'http',
    attributes: { [SPAN_ATTR.HTTP_METHOD]: 'GET', [SPAN_ATTR.HTTP_ROUTE]: '/' },
    metrics: { rate: 11.6, errorRate: 0, latencyP50: 4 },
  },
  {
    source: buildNodeId('frontend', SAMPLE_NS), target: buildNodeId('loadgen', SAMPLE_NS),
    spanKind: SPAN_KIND.SERVER, protocol: 'http',
    metrics: { rate: 71.9, errorRate: 0, latencyP50: 0 },
  },
  {
    source: buildNodeId('frontend', SAMPLE_NS), target: buildNodeId('songs', SAMPLE_NS),
    spanKind: SPAN_KIND.SERVER, protocol: 'http',
    attributes: { [SPAN_ATTR.HTTP_METHOD]: 'GET', [SPAN_ATTR.HTTP_ROUTE]: '/songs' },
    metrics: { rate: 11.7, errorRate: 1.2, latencyP50: 6 },
  },
  {
    source: buildNodeId('gateway', SAMPLE_NS), target: buildNodeId('rating', SAMPLE_NS),
    spanKind: SPAN_KIND.SERVER, protocol: 'http',
    attributes: { [SPAN_ATTR.HTTP_METHOD]: 'GET', [SPAN_ATTR.HTTP_ROUTE]: '/rating' },
    metrics: { rate: 25.8, errorRate: 0, latencyP50: 1 },
  },
  {
    source: buildNodeId('gateway', SAMPLE_NS), target: buildNodeId('recommendation', SAMPLE_NS),
    spanKind: SPAN_KIND.SERVER, protocol: 'http',
    attributes: { [SPAN_ATTR.HTTP_METHOD]: 'GET', [SPAN_ATTR.HTTP_ROUTE]: '/recommend' },
    metrics: { rate: 5.8, errorRate: 0, latencyP50: 20 },
  },
  {
    source: buildNodeId('rating', SAMPLE_NS), target: buildNodeId('r3-load', SAMPLE_NS),
    spanKind: SPAN_KIND.SERVER, protocol: 'http',
    metrics: { rate: 49.8, errorRate: 0, latencyP50: 0 },
  },
  {
    source: buildNodeId('rating', SAMPLE_NS), target: buildNodeId('rcmd', SAMPLE_NS),
    spanKind: SPAN_KIND.SERVER, protocol: 'http',
    metrics: { rate: 5.9, errorRate: 0, latencyP50: 0 },
  },
  {
    source: buildNodeId('recommendation', SAMPLE_NS), target: buildNodeId('songs', SAMPLE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'grpc',
    metrics: { rate: 5.8, errorRate: 0, latencyP50: 4 },
  },
  {
    source: buildNodeId('songs', SAMPLE_NS), target: buildNodeId('activemq', SAMPLE_NS),
    spanKind: SPAN_KIND.PRODUCER, protocol: 'mq',
    attributes: {
      [SPAN_ATTR.MESSAGING_SYSTEM]: 'activemq',
      [SPAN_ATTR.MESSAGING_DESTINATION]: 'songs.queue',
      [SPAN_ATTR.MESSAGING_OPERATION]: 'publish',
    },
    metrics: { rate: 5.9, errorRate: 0, latencyP50: 5 },
  },
  {
    source: buildNodeId('activemq', SAMPLE_NS), target: buildNodeId('songs', SAMPLE_NS),
    spanKind: SPAN_KIND.CONSUMER, protocol: 'mq',
    attributes: {
      [SPAN_ATTR.MESSAGING_SYSTEM]: 'activemq',
      [SPAN_ATTR.MESSAGING_DESTINATION]: 'songs.queue',
      [SPAN_ATTR.MESSAGING_OPERATION]: 'receive',
    },
    metrics: { rate: 5.9, errorRate: 0, latencyP50: 5 },
  },

  // ---- 跨 namespace 调用 (sample-services → skywalking-showcase) ----
  {
    source: buildNodeId('gateway', SAMPLE_NS),     target: buildNodeId('demo-satellite', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'grpc',
    attributes: { [SPAN_ATTR.RPC_SYSTEM]: 'grpc', [SPAN_ATTR.RPC_SERVICE]: 'demo-satellite' },
    metrics: { rate: 11.8, errorRate: 0, latencyP50: 12 },
  },
  {
    source: buildNodeId('app', SAMPLE_NS),         target: buildNodeId('demo-satellite', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'grpc',
    metrics: { rate: 11.6, errorRate: 0, latencyP50: 12 },
  },
  {
    source: buildNodeId('frontend', SAMPLE_NS),    target: buildNodeId('demo-oap', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'http',
    metrics: { rate: 71.9, errorRate: 0, latencyP50: 22 },
  },
  {
    source: buildNodeId('loadgen', SAMPLE_NS),     target: buildNodeId('demo-oap', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'http',
    metrics: { rate: 71.9, errorRate: 0, latencyP50: 22 },
  },
  {
    source: buildNodeId('rating', SAMPLE_NS),      target: buildNodeId('demo-satellite', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'grpc',
    metrics: { rate: 25.8, errorRate: 0, latencyP50: 8 },
  },
  {
    source: buildNodeId('recommendation', SAMPLE_NS), target: buildNodeId('demo-satellite', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'grpc',
    metrics: { rate: 5.8, errorRate: 0, latencyP50: 8 },
  },
  {
    source: buildNodeId('songs', SAMPLE_NS),       target: buildNodeId('demo-oap', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'http',
    metrics: { rate: 11.7, errorRate: 1.2, latencyP50: 22 },
  },
  {
    source: buildNodeId('activemq', SAMPLE_NS),    target: buildNodeId('demo-oap', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'http',
    metrics: { rate: 5.9, errorRate: 0, latencyP50: 22 },
  },
  {
    source: buildNodeId('r3-load', SAMPLE_NS),     target: buildNodeId('demo-satellite', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'grpc',
    metrics: { rate: 49.8, errorRate: 0, latencyP50: 8 },
  },

  // ---- showcase namespace 内部 ----
  {
    source: buildNodeId('skywalking-demo-ingres', SHOWCASE_NS), target: buildNodeId('demo-ui', SHOWCASE_NS),
    spanKind: SPAN_KIND.SERVER, protocol: 'http',
    metrics: { rate: 8.4, errorRate: 0, latencyP50: 12 },
  },
  {
    source: buildNodeId('skywalking-demo-ingres', SHOWCASE_NS), target: buildNodeId('demo-satellite', SHOWCASE_NS),
    spanKind: SPAN_KIND.SERVER, protocol: 'grpc',
    metrics: { rate: 28.4, errorRate: 0, latencyP50: 12 },
  },
  {
    source: buildNodeId('skywalking-demo-ingres', SHOWCASE_NS), target: buildNodeId('demo-oap', SHOWCASE_NS),
    spanKind: SPAN_KIND.SERVER, protocol: 'http',
    metrics: { rate: 28.4, errorRate: 0, latencyP50: 22 },
  },
  {
    source: buildNodeId('demo-satellite', SHOWCASE_NS), target: buildNodeId('demo-oap', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'grpc',
    metrics: { rate: 188.5, errorRate: 0, latencyP50: 22 },
  },
  {
    source: buildNodeId('demo-oap', SHOWCASE_NS),   target: buildNodeId('psql', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'pg',
    attributes: {
      [SPAN_ATTR.DB_SYSTEM]: 'postgresql', [SPAN_ATTR.DB_OPERATION]: 'INSERT',
      [SPAN_ATTR.DB_NAME]: 'sw_metrics',
    },
    metrics: { rate: 56.7, errorRate: 0, latencyP50: 4 },
  },
  {
    source: buildNodeId('grafana', SHOWCASE_NS),    target: buildNodeId('demo-oap', SHOWCASE_NS),
    spanKind: SPAN_KIND.CLIENT, protocol: 'http',
    metrics: { rate: 12.6, errorRate: 0, latencyP50: 22 },
  },
];

// ============== 4. 多 Namespace 全局拓扑 (default 系统) ==============
// 默认展示: 全局拓扑, 包含所有 namespace 与跨 namespace 边
const GLOBAL_TOPOLOGY = {
  timeRange: timeRange(),
  namespaces: [
    { name: SAMPLE_NS,   label: 'Sample 应用服务',     description: '业务应用微服务集群' },
    { name: SHOWCASE_NS, label: 'SkyWalking 展示中心', description: 'APM 监控自身组件' },
  ],
  services: [...sample_services, ...showcase_services],
  edges,
};

// ============== 5. 单 namespace 视图 (用于 systemId 切换) ==============
const SINGLE_NS_VIEW = (namespace, label) => ({
  timeRange: timeRange(),
  namespaces: [{ name: namespace, label: label || namespace }],
  services: [...sample_services, ...showcase_services].filter((s) => s.resource[SEMRES.SERVICE_NAMESPACE] === namespace),
  edges: edges.filter((e) => {
    const a = e.source.includes('@') ? e.source.split('@')[1] : '';
    const b = e.target.includes('@') ? e.target.split('@')[1] : '';
    return a === namespace || b === namespace;
  }),
});

// ============== 6. 旧 system 视图 (单系统, 保持向后兼容) ==============
const SAMPLE_ONLY = {
  timeRange: timeRange(),
  namespaces: [{ name: SAMPLE_NS, label: 'sample-services' }],
  services: sample_services,
  edges: edges.filter((e) => {
    const src = e.source.includes('@') ? e.source.split('@')[1] === SAMPLE_NS : true;
    const dst = e.target.includes('@') ? e.target.split('@')[1] === SAMPLE_NS : true;
    return src && dst;
  }),
};

const SHOWCASE_ONLY = {
  timeRange: timeRange(),
  namespaces: [{ name: SHOWCASE_NS, label: 'skywalking-showcase' }],
  services: showcase_services,
  edges: edges.filter((e) => {
    const src = e.source.includes('@') ? e.source.split('@')[1] === SHOWCASE_NS : false;
    const dst = e.target.includes('@') ? e.target.split('@')[1] === SHOWCASE_NS : false;
    return src && dst;
  }),
};

// ============== 7. 导出 ==============
// 系统元信息 (用于系统选择器)
export const MOCK_SYSTEMS = [
  { id: 'global',  name: '全局拓扑 (跨命名空间)', namespace: '',                   env: 'all',        backend: 'mock', color: '#1890ff' },
  { id: SAMPLE_NS,   name: 'Sample 应用服务',       namespace: SAMPLE_NS,           env: 'production', backend: 'mock', color: '#1890ff' },
  { id: SHOWCASE_NS, name: 'SkyWalking 展示中心',   namespace: SHOWCASE_NS,         env: 'production', backend: 'mock', color: '#722ed1' },
];

export const MOCK_TOPOLOGY_MAP = {
  global:     GLOBAL_TOPOLOGY,
  [SAMPLE_NS]:   SAMPLE_ONLY,
  [SHOWCASE_NS]: SHOWCASE_ONLY,
};

// 重新导出状态码常量
export { STATUS_CODE };