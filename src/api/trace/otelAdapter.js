/**
 * OpenTelemetry 后端拓扑数据适配器
 * --------------------------------------------------------
 * 设计目标:
 *   把 Jaeger / Zipkin / Tempo / SkyWalking / OTLP-Collector
 *   等不同后端的 API 响应, 统一规整成内部使用的 OTel 拓扑模型:
 *
 *   {
 *     services: [
 *       { resource, serviceType, health, metrics, instances }
 *     ],
 *     edges: [
 *       { source, target, spanKind, protocol, attributes, metrics }
 *     ],
 *     timeRange: { startNs, endNs }
 *   }
 *
 * 用法:
 *   const adapter = createAdapter({ backend: 'jaeger', endpoint: '...' });
 *   const data = await adapter.fetchTopology('shop', { startNs, endNs });
 *
 * 当前已实现:
 *   - MockAdapter:       本地静态数据, 完整可用
 *   - JaegerAdapter:     框架已搭, 真实接口待对接 (TODO)
 *   - ZipkinAdapter:     框架已搭, 真实接口待对接 (TODO)
 *   - TempoAdapter:      框架已搭, 真实接口待对接 (TODO)
 *   - SkyWalkingAdapter: 框架已搭, 真实接口待对接 (TODO)
 *   - OtlpAdapter:       框架已搭, 真实接口待对接 (TODO)
 *
 * 注: 所有 fetch 方法失败时返回 { services: [], edges: [], timeRange, error }
 *     避免单个后端异常让整个拓扑崩溃
 */

import request from '@/utils/request';
import {
  BACKEND_TYPE,
  SPAN_KIND,
  SPAN_KIND_PROTOCOL,
  SPAN_ATTR,
  SERVICE_HEALTH,
  SERVICE_TYPE,
  SEMRES,
} from '@/constants/trace/topologyConstants';
import {
  MOCK_TOPOLOGY_MAP,
  MOCK_SYSTEMS,
} from '@/mock/trace/topologyMockData';

// ============== 工具: 把后端指标转成内部格式 ==============
function normalizeMetrics(raw) {
  if (!raw) return { rate: 0, errorRate: 0, latencyP50: 0, latencyP95: 0, latencyP99: 0 };
  return {
    rate:       Number(raw.rate ?? raw.rpm ?? 0),
    errorRate:  Number(raw.errorRate ?? raw.error_rate ?? 0),
    latencyP50: Number(raw.latencyP50 ?? raw.p50 ?? 0),
    latencyP95: Number(raw.latencyP95 ?? raw.p95 ?? 0),
    latencyP99: Number(raw.latencyP99 ?? raw.p99 ?? 0),
  };
}

// 从 service.name 启发式推断 UI serviceType
function inferServiceType(serviceName, fallback = SERVICE_TYPE.SERVICE) {
  const n = (serviceName || '').toLowerCase();
  // 数据库
  if (n.includes('mysql') || n.includes('mariadb')) return SERVICE_TYPE.MYSQL;
  if (n.includes('postgres') || n.includes('psql')) return SERVICE_TYPE.POSTGRESQL;
  if (n.includes('oracle')) return SERVICE_TYPE.ORACLE;
  if (n.includes('mongo')) return SERVICE_TYPE.MONGODB;
  if (n.includes('redis')) return SERVICE_TYPE.REDIS;
  if (n.includes('elastic') || n.includes('es')) return SERVICE_TYPE.ELASTICSEARCH;
  if (n.includes('clickhouse')) return SERVICE_TYPE.CLICKHOUSE;
  if (n.includes('db') || n.includes('database')) return SERVICE_TYPE.DB;
  // 消息
  if (n.includes('kafka')) return SERVICE_TYPE.KAFKA;
  if (n.includes('rabbit')) return SERVICE_TYPE.RABBITMQ;
  if (n.includes('rocket')) return SERVICE_TYPE.ROCKETMQ;
  if (n.includes('mq') || n.includes('bus')) return SERVICE_TYPE.MQ;
  // 容器/编排
  if (n.includes('docker')) return SERVICE_TYPE.DOCKER;
  if (n.includes('k8s') || n.includes('kubernetes')) return SERVICE_TYPE.K8S;
  // 网关
  if (n.includes('gateway') || n.includes('zuul') || n.includes('kong')) return SERVICE_TYPE.GATEWAY;
  if (n.includes('nginx') || n.includes('haproxy') || n.includes('slb') || n.includes('lb')) return SERVICE_TYPE.LB;
  // 框架
  if (n.includes('spring')) return SERVICE_TYPE.SPRING;
  if (n.includes('dubbo')) return SERVICE_TYPE.DUBBO;
  if (n.includes('grpc')) return SERVICE_TYPE.GRPC;
  if (n.includes('nodejs') || n.includes('node-')) return SERVICE_TYPE.NODEJS;
  // 前端
  if (n.includes('web') || n.includes('frontend') || n.includes('h5')) return SERVICE_TYPE.WEB;
  if (n.includes('app')) return SERVICE_TYPE.APP;
  return fallback;
}

// 根据 errorRate/latency 推导健康度
function inferHealth(metrics) {
  if (!metrics) return SERVICE_HEALTH.UNKNOWN;
  const { errorRate = 0, latencyP99 = 0 } = metrics;
  if (errorRate >= 5 || latencyP99 >= 2000) return SERVICE_HEALTH.ERROR;
  if (errorRate >= 1 || latencyP99 >= 500)  return SERVICE_HEALTH.WARNING;
  return SERVICE_HEALTH.HEALTHY;
}

// 从 span_kind 名字/数值标准化
function normalizeSpanKind(kind) {
  if (typeof kind === 'number') return kind;
  const k = String(kind || '').toUpperCase();
  if (k === 'SPAN_KIND_SERVER' || k === 'SERVER')   return SPAN_KIND.SERVER;
  if (k === 'SPAN_KIND_CLIENT' || k === 'CLIENT')   return SPAN_KIND.CLIENT;
  if (k === 'SPAN_KIND_PRODUCER' || k === 'PRODUCER') return SPAN_KIND.PRODUCER;
  if (k === 'SPAN_KIND_CONSUMER' || k === 'CONSUMER') return SPAN_KIND.CONSUMER;
  return SPAN_KIND.INTERNAL;
}

// 从 span attributes 推断协议
function inferProtocol(attrs, spanKind) {
  if (!attrs) return SPAN_KIND_PROTOCOL[spanKind] || 'UNKNOWN';
  if (attrs[SPAN_ATTR.DB_SYSTEM]) {
    const sys = String(attrs[SPAN_ATTR.DB_SYSTEM]).toLowerCase();
    return sys.includes('postgres') ? 'pg' : sys;
  }
  if (attrs[SPAN_ATTR.MESSAGING_SYSTEM]) return String(attrs[SPAN_ATTR.MESSAGING_SYSTEM]).toLowerCase();
  if (attrs[SPAN_ATTR.RPC_SYSTEM]) return String(attrs[SPAN_ATTR.RPC_SYSTEM]).toLowerCase();
  if (attrs[SPAN_ATTR.HTTP_METHOD]) return 'http';
  return SPAN_KIND_PROTOCOL[spanKind] || 'UNKNOWN';
}

// ============== 适配器基类 ==============
class BaseOtelAdapter {
  constructor(config = {}) {
    this.backend  = config.backend  || BACKEND_TYPE.MOCK;
    this.endpoint = config.endpoint || '';
    this.token    = config.token    || '';
  }

  /**
   * 拉取拓扑数据 (核心方法)
   * @param {string} systemId
   * @param {{startNs:number,endNs:number}} timeRange
   * @returns {Promise<{services:Array,edges:Array,timeRange:Object}>}
   */
  // eslint-disable-next-line no-unused-vars
  async fetchTopology(systemId, timeRange) {
    throw new Error('fetchTopology must be implemented by subclass');
  }

  /**
   * 拉取服务详情 (用于右侧详情面板)
   * @param {string} serviceName
   * @param {{startNs:number,endNs:number}} timeRange
   */
  // eslint-disable-next-line no-unused-vars
  async fetchServiceDetail(serviceName, timeRange) {
    // 默认实现: 直接返回 topology 里 service 的数据
    return null;
  }

  /**
   * 拉取服务的最新 traces (用于查看链路)
   * @param {string} serviceName
   * @param {{startNs:number,endNs:number}} timeRange
   */
  // eslint-disable-next-line no-unused-vars
  async fetchTraces(serviceName, timeRange) {
    return [];
  }

  /** 健康检查 */
  async healthCheck() {
    return { ok: true, backend: this.backend, endpoint: this.endpoint };
  }
}

// ============== Mock 适配器 (本地静态数据) ==============
export class MockAdapter extends BaseOtelAdapter {
  constructor(config = {}) {
    super({ ...config, backend: BACKEND_TYPE.MOCK });
  }

  async fetchTopology(systemId, timeRange = {}) {
    const data = MOCK_TOPOLOGY_MAP[systemId];
    if (!data) {
      return {
        services: [], edges: [], namespaces: [], timeRange,
        error: `未找到系统 ${systemId} 的 Mock 数据`,
      };
    }
    // 深拷贝避免污染原始数据
    // 注意: 必须把 namespaces 一并返回, 否则前端 combo 缺失会致节点不显示
    return JSON.parse(JSON.stringify({
      services:   data.services,
      edges:      data.edges,
      namespaces: data.namespaces || [],
      timeRange:  timeRange.startNs ? timeRange : data.timeRange,
    }));
  }

  async fetchServiceDetail(serviceName, timeRange) {
    // 遍历所有 mock 系统找到该服务
    for (const sys of Object.keys(MOCK_TOPOLOGY_MAP)) {
      const data = MOCK_TOPOLOGY_MAP[sys];
      const svc = data.services.find((s) => s.resource[SEMRES.SERVICE_NAME] === serviceName);
      if (svc) {
        const relatedEdges = data.edges.filter(
            (e) => e.source === serviceName || e.target === serviceName,
        );
        return { service: svc, edges: relatedEdges, systemId: sys, timeRange };
      }
    }
    return null;
  }

  async fetchTraces() {
    // Mock 不返回真实 trace, 示意
    return [];
  }
}

// ============== Jaeger 适配器 (HTTP JSON) ==============
// Jaeger 服务依赖 API:
//   GET /api/dependencies?endTs=<unix-ms>&lookback=<window-ms>
//   GET /api/services
//   GET /api/traces?service=<name>&startTime=<ns>&endTime=<ns>
// 单服务指标需要从 OTel Collector metrics service 单独拉
export class JaegerAdapter extends BaseOtelAdapter {
  constructor(config = {}) {
    super({ ...config, backend: BACKEND_TYPE.JAEGER });
  }

  async fetchTopology(systemId, timeRange) {
    if (!this.endpoint) {
      return this._emptyWithError('Jaeger endpoint 未配置');
    }
    try {
      const endTs   = Math.floor((timeRange?.endNs   || Date.now() * 1e6) / 1e6);
      const lookback = Math.floor(((timeRange?.endNs || Date.now() * 1e6) - (timeRange?.startNs || (Date.now() - 5 * 60 * 1000) * 1e6)) / 1e6);

      // 1) 拉依赖关系图
      const depResp = await request({
        url: `${this.endpoint}/api/dependencies`,
        method: 'GET',
        params: { endTs, lookback },
      });

      // 2) 拉服务列表 + 指标
      const servicesResp = await request({
        url: `${this.endpoint}/api/services`,
        method: 'GET',
      });

      // TODO: 这里需要根据 Jaeger 返回数据 + 单独 metrics 接口聚合
      //       当前返回空, 提示用户: 真实数据接入待开发
      console.warn('[JaegerAdapter] 真实数据接入待开发, 当前返回空数据');
      return {
        services: (servicesResp?.data || []).map((s) => ({
          resource: { [SEMRES.SERVICE_NAME]: s },
          serviceType: inferServiceType(s),
          health: SERVICE_HEALTH.UNKNOWN,
          metrics: normalizeMetrics(),
          instances: 1,
        })),
        edges: (depResp?.data || []).map((d, idx) => ({
          id: `edge-${idx}`,
          source: d.parent,
          target: d.child,
          spanKind: SPAN_KIND.SERVER,
          protocol: 'http',
          attributes: {},
          metrics: normalizeMetrics({ rate: d.callCount }),
        })),
        timeRange,
      };
    } catch (err) {
      console.error('[JaegerAdapter] fetchTopology failed:', err);
      return this._emptyWithError(err.message);
    }
  }

  _emptyWithError(msg) {
    return {
      services: [], edges: [], timeRange: null,
      error: `[Jaeger] ${msg}`,
    };
  }
}

// ============== Zipkin 适配器 ==============
// Zipkin API:
//   GET /api/v2/services
//   GET /api/v2/dependencies?endTs=<ms>&lookback=<ms>
//   GET /api/v2/traces?serviceName=<name>
export class ZipkinAdapter extends BaseOtelAdapter {
  constructor(config = {}) {
    super({ ...config, backend: BACKEND_TYPE.ZIPKIN });
  }

  async fetchTopology(systemId, timeRange) {
    console.warn('[ZipkinAdapter] 真实数据接入待开发');
    return { services: [], edges: [], timeRange, error: 'ZipkinAdapter 尚未实现' };
  }
}

// ============== Grafana Tempo 适配器 ==============
// Tempo API:
//   GET /api/search?tags=service.name&start=<ns>&end=<ns>
//   GET /api/traces/<traceID>
// 服务依赖需要通过 TraceQL 查询, 较复杂
export class TempoAdapter extends BaseOtelAdapter {
  constructor(config = {}) {
    super({ ...config, backend: BACKEND_TYPE.TEMPO });
  }

  async fetchTopology(systemId, timeRange) {
    console.warn('[TempoAdapter] 真实数据接入待开发');
    return { services: [], edges: [], timeRange, error: 'TempoAdapter 尚未实现' };
  }
}

// ============== Apache SkyWalking 适配器 ==============
// SkyWalking GraphQL API:
//   POST /graphql  query: { topology: { nodes: [], calls: [] } }
// Query: queryTopo(params: { serviceId, startTimeBucket, endTimeBucket, ... })
export class SkyWalkingAdapter extends BaseOtelAdapter {
  constructor(config = {}) {
    super({ ...config, backend: BACKEND_TYPE.SKYWALKING });
  }

  async fetchTopology(systemId, timeRange) {
    console.warn('[SkyWalkingAdapter] 真实数据接入待开发');
    return { services: [], edges: [], timeRange, error: 'SkyWalkingAdapter 尚未实现' };
  }
}

// ============== OTLP-Collector 适配器 ==============
// 推荐方案: 通过 Collector 暴露 Prometheus metrics + Jaeger trace,
// 然后用上面两个 Adapter 组合使用
// 这里预留 direct OTLP 调用入口
export class OtlpAdapter extends BaseOtelAdapter {
  constructor(config = {}) {
    super({ ...config, backend: config.backend || BACKEND_TYPE.OTLP_HTTP });
  }

  async fetchTopology(systemId, timeRange) {
    console.warn('[OtlpAdapter] OTLP-Collector 直连需要 Collector 端聚合, 当前尚未实现');
    return { services: [], edges: [], timeRange, error: 'OtlpAdapter 尚未实现, 推荐使用 Collector 聚合 + Jaeger/Tempo' };
  }
}

// ============== 工厂: 根据配置创建适配器 ==============
export function createAdapter(config = {}) {
  switch (config.backend) {
    case BACKEND_TYPE.JAEGER:     return new JaegerAdapter(config);
    case BACKEND_TYPE.ZIPKIN:     return new ZipkinAdapter(config);
    case BACKEND_TYPE.TEMPO:      return new TempoAdapter(config);
    case BACKEND_TYPE.SKYWALKING: return new SkyWalkingAdapter(config);
    case BACKEND_TYPE.OTLP_HTTP:
    case BACKEND_TYPE.OTLP_GRPC:  return new OtlpAdapter(config);
    case BACKEND_TYPE.MOCK:
    default:                       return new MockAdapter(config);
  }
}

// ============== 系统配置 (运行时, 来自 props/localStorage) ==============
// 真实部署时这里应该从配置文件/管理后台加载
export const BACKEND_PRESETS = [
  { id: 'mock',     backend: BACKEND_TYPE.MOCK,       name: 'Mock 数据',         endpoint: '' },
  { id: 'jaeger',   backend: BACKEND_TYPE.JAEGER,     name: 'Jaeger (生产)',     endpoint: '/api/jaeger' },
  { id: 'tempo',    backend: BACKEND_TYPE.TEMPO,      name: 'Tempo (Grafana)',   endpoint: '/api/tempo' },
  { id: 'skywalking', backend: BACKEND_TYPE.SKYWALKING, name: 'SkyWalking',     endpoint: '/api/skywalking' },
  { id: 'otlp',     backend: BACKEND_TYPE.OTLP_HTTP,  name: 'OTLP/Collector',    endpoint: '/api/otlp' },
];

// 暴露系统列表方便外部引用
export { MOCK_SYSTEMS };