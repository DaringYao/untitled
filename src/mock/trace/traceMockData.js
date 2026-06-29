/**
 * Trace 链路追踪 Mock 数据 (符合 OpenTelemetry 语义约定)
 * --------------------------------------------------------
 * 数据模型 (基于 OTel Span proto):
 * {
 *   trace_id: string,                  // OTel trace_id (16-byte hex)
 *   span_id: string,                   // OTel span_id  (8-byte hex)
 *   parent_span_id: string | null,     // 父 span, 根节点为 null
 *   name: string,                      // 也即 operationName (语义同 OTel Span.name)
 *   kind: SPAN_KIND,                   // INTERNAL / SERVER / CLIENT / PRODUCER / CONSUMER
 *   start_time_unix_nano: number,      // OTel 标准时间戳 (纳秒)
 *   end_time_unix_nano: number,        // OTel 标准时间戳 (纳秒)
 *   duration_ms: number,               // 派生字段: (end - start) / 1_000_000
 *   status: {                          // OTel Status
 *     code: STATUS_CODE,               // UNSET / OK / ERROR
 *     message: string,                 // 仅 ERROR 时使用
 *   },
 *   attributes: { ... },               // OTel Span Attributes
 *   events: [...],                     // OTel Span Events
 *   links: [...],                      // OTel Span Links
 *   resource: {                        // OTel Resource (含 service.name/namespace 等)
 *     [SEMRES.SERVICE_NAME]: string,
 *     [SEMRES.SERVICE_NAMESPACE]: string,
 *     ...
 *   },
 *   children: [...]                    // 内部约定: 树形结构, 非 OTel 原生字段
 * }
 *
 * 与拓扑图 mock 的区别:
 *   - 拓扑图 mock 是"服务聚合"视图 (一个服务一个节点)
 *   - Trace mock 是"单次链路"视图 (一个 span 一个节点)
 */

import {
  SPAN_KIND,
  STATUS_CODE,
  SEMRES,
  SPAN_ATTR,
  SERVICE_TYPE,
} from '@/constants/trace/topologyConstants';

// ============== 工具: 构造 OTel Span 工厂 ==============
// 用法: makeSpan({ name, kind, service, durationMs, status: 'ok'|'error'|'slow', attributes?, events? })
// 内部会自动计算 start_time / end_time / duration_ms
const SPAN_ID_COUNTER = { n: 0 };
const nextSpanId = () => `span-${String(++SPAN_ID_COUNTER.n).padStart(3, '0')}`;

const makeSpan = ({
  name,
  kind = SPAN_KIND.INTERNAL,
  service,
  durationMs = 50,
  status = 'ok',       // 'ok' | 'error' | 'slow' | 'unset'
  statusMessage = '',
  attributes = {},
  events = [],
  links = [],
  parentSpanId = null,
  startOffsetMs = 0,   // 相对于 root start 的偏移
  resourceOverrides = {},
}) => {
  const startNs = (Date.now() - 5 * 60 * 1000 + startOffsetMs) * 1_000_000;
  const endNs   = startNs + durationMs * 1_000_000;
  // 状态码映射
  let code = STATUS_CODE.UNSET;
  if (status === 'ok')    code = STATUS_CODE.OK;
  if (status === 'error') code = STATUS_CODE.ERROR;
  return {
    trace_id: 'trace-demo-001',
    span_id: nextSpanId(),
    parent_span_id: parentSpanId,
    name,
    kind,
    start_time_unix_nano: startNs,
    end_time_unix_nano: endNs,
    duration_ms: durationMs,
    status: { code, message: statusMessage },
    attributes,
    events,
    links,
    resource: {
      [SEMRES.SERVICE_NAME]: service.name,
      [SEMRES.SERVICE_NAMESPACE]: service.namespace || 'order-system',
      [SEMRES.SERVICE_VERSION]: service.version || '1.0.0',
      [SEMRES.DEPLOYMENT_ENV]: service.env || 'production',
      [SEMRES.SERVICE_INSTANCE_ID]: service.instanceId || `${service.name}-01`,
      ...resourceOverrides,
    },
    children: [],
  };
};

// ============== 1. 根 span: api-gateway ==============
const ROOT = makeSpan({
  name: 'POST /api/order/create',
  kind: SPAN_KIND.SERVER,
  service: { name: 'api-gateway', namespace: 'shop', serviceType: SERVICE_TYPE.GATEWAY },
  durationMs: 538,
  status: 'ok',
  attributes: {
    [SPAN_ATTR.HTTP_METHOD]: 'POST',
    [SPAN_ATTR.HTTP_ROUTE]: '/api/order/create',
    [SPAN_ATTR.HTTP_STATUS_CODE]: 200,
  },
  events: [
    { name: 'request.received', time_offset_ms: 0,
      attributes: { 'http.client_ip': '10.0.5.123', 'user_agent': 'Mozilla/5.0' } },
    { name: 'request.forwarded', time_offset_ms: 5,
      attributes: { 'downstream.service': 'order-service' } },
    { name: 'response.sent', time_offset_ms: 538,
      attributes: { 'http.status_code': 200, 'response.size_bytes': 1024 } },
  ],
});

// ============== 2. order-service.createOrder ==============
const ORDER = makeSpan({
  name: 'createOrder',
  kind: SPAN_KIND.INTERNAL,
  service: { name: 'order-service', namespace: 'shop', serviceType: SERVICE_TYPE.SERVICE },
  durationMs: 320,
  status: 'ok',
  parentSpanId: ROOT.span_id,
  startOffsetMs: 8,
  attributes: { 'order.id': 'ORD-20240115-001', 'order.amount_cny': 599.00 },
  events: [
    { name: 'order.validated', time_offset_ms: 8,
      attributes: { 'validation.passed': true } },
    { name: 'order.persisted', time_offset_ms: 320,
      attributes: { 'db.duration_ms': 45 } },
  ],
});

// 2.1 inventory.checkStock
ORDER.children.push(makeSpan({
  name: 'checkStock',
  kind: SPAN_KIND.CLIENT,
  service: { name: 'inventory-service', namespace: 'shop', serviceType: SERVICE_TYPE.SERVICE },
  durationMs: 45,
  status: 'ok',
  parentSpanId: ORDER.span_id,
  startOffsetMs: 12,
  attributes: {
    [SPAN_ATTR.RPC_SYSTEM]: 'grpc',
    [SPAN_ATTR.RPC_SERVICE]: 'InventoryService',
    [SPAN_ATTR.RPC_METHOD]: 'CheckStock',
  },
  events: [
    { name: 'grpc.client.start', time_offset_ms: 12 },
    { name: 'grpc.client.end', time_offset_ms: 57,
      attributes: { 'grpc.status_code': 'OK' } },
  ],
}));

// 2.2 payment.processPayment (SLOW)
ORDER.children.push(makeSpan({
  name: 'processPayment',
  kind: SPAN_KIND.CLIENT,
  service: { name: 'payment-service', namespace: 'shop', serviceType: SERVICE_TYPE.SERVICE },
  durationMs: 280,
  status: 'ok',
  parentSpanId: ORDER.span_id,
  startOffsetMs: 35,
  attributes: {
    [SPAN_ATTR.RPC_SYSTEM]: 'grpc',
    [SPAN_ATTR.RPC_SERVICE]: 'PaymentService',
    [SPAN_ATTR.RPC_METHOD]: 'ProcessPayment',
    'payment.amount_cny': 599.00,
    'payment.method': 'alipay',
  },
  events: [
    { name: 'payment.authorized', time_offset_ms: 35,
      attributes: { 'bank.response_code': '0000' } },
    { name: 'db.query.slow', time_offset_ms: 200,
      attributes: {
        'db.system': 'mysql',
        'db.statement': 'SELECT * FROM orders WHERE id=?',
        'db.duration_ms': 160,
        'warning': '建议优化: 增加索引 idx_user_id, 当前扫描行数 10000+',
      },
    },
  ],
}));

// 2.2.1 bank.transfer
ORDER.children[1].children.push(makeSpan({
  name: 'transfer',
  kind: SPAN_KIND.CLIENT,
  service: { name: 'bank-gateway', namespace: 'external', serviceType: SERVICE_TYPE.EXTERNAL },
  durationMs: 150,
  status: 'ok',
  parentSpanId: ORDER.children[1].span_id,
  startOffsetMs: 50,
  attributes: {
    [SPAN_ATTR.RPC_SYSTEM]: 'http',
    'bank.endpoint': 'https://api.bank.example/transfer',
  },
}));

// 2.3 notification.sendEmail (ERROR)
ORDER.children.push(makeSpan({
  name: 'sendEmail',
  kind: SPAN_KIND.CLIENT,
  service: { name: 'notification-service', namespace: 'shop', serviceType: SERVICE_TYPE.SERVICE },
  durationMs: 25,
  status: 'error',
  statusMessage: 'connection timeout',
  parentSpanId: ORDER.span_id,
  startOffsetMs: 295,
  attributes: {
    [SPAN_ATTR.RPC_SYSTEM]: 'http',
    'smtp.host': 'smtp.example.com',
    'email.to': 'user@example.com',
  },
  events: [
    { name: 'exception', time_offset_ms: 295,
      attributes: {
        'exception.type': 'java.net.SocketTimeoutException',
        'exception.message': 'Read timed out after 3000ms',
        'exception.stacktrace': 'java.net.SocketTimeoutException: Read timed out\n\tat java.base/sun.nio.ch...',
      },
    },
    { name: 'circuit_breaker.opened', time_offset_ms: 320,
      attributes: { 'circuit.failure_rate': 0.51, 'circuit.window_s': 10 } },
  ],
}));

// ============== 3. user-service.getUserInfo ==============
const USER = makeSpan({
  name: 'getUserInfo',
  kind: SPAN_KIND.CLIENT,
  service: { name: 'user-service', namespace: 'shop', serviceType: SERVICE_TYPE.SERVICE },
  durationMs: 35,
  status: 'ok',
  parentSpanId: ROOT.span_id,
  startOffsetMs: 15,
  attributes: {
    [SPAN_ATTR.RPC_SYSTEM]: 'grpc',
    [SPAN_ATTR.RPC_SERVICE]: 'UserService',
    [SPAN_ATTR.RPC_METHOD]: 'GetUserInfo',
  },
});
ROOT.children.push(USER);

// ============== 4. log-service.recordLog ==============
ROOT.children.push(makeSpan({
  name: 'recordLog',
  kind: SPAN_KIND.PRODUCER,
  service: { name: 'log-service', namespace: 'monitoring', serviceType: SERVICE_TYPE.SERVICE },
  durationMs: 12,
  status: 'ok',
  parentSpanId: ROOT.span_id,
  startOffsetMs: 500,
  attributes: {
    [SPAN_ATTR.MESSAGING_SYSTEM]: 'kafka',
    [SPAN_ATTR.MESSAGING_DESTINATION]: 'audit.logs',
    [SPAN_ATTR.MESSAGING_OPERATION]: 'publish',
  },
}));

// 把 order-service 作为 root 的子节点
ROOT.children.push(ORDER);

// ============== 5. 演示数据导出 ==============
// 根节点 (供 TraceTreeView 作为 props.traceData 使用)
export const MOCK_TRACE_TREE = ROOT;

// Span 扁平列表 (供其他模块如 trace 搜索结果使用)
export const MOCK_TRACE_FLAT = (function flatten(span, acc = []) {
  acc.push(span);
  if (span.children) for (const c of span.children) flatten(c, acc);
  return acc;
})(ROOT, []);

// 备用场景 (慢链路专项演示)
export const MOCK_TRACE_SLOW = (() => {
  const slow = JSON.parse(JSON.stringify(ROOT));
  // 模拟一个更慢的调用, 方便演示 SLOW 状态
  slow.duration_ms = 1850;
  slow.children[0].duration_ms = 1200;
  return slow;
})();

// 备用场景 (错误链路专项演示)
export const MOCK_TRACE_ERROR = (() => {
  const err = JSON.parse(JSON.stringify(ROOT));
  err.status.code = STATUS_CODE.ERROR;
  err.status.message = 'downstream service unavailable';
  return err;
})();