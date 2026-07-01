/**
 * OpenTelemetry 语义约定常量
 * --------------------------------------------------------
 * 参考:
 *   - General: https://opentelemetry.io/docs/specs/semconv/
 *   - Resource: https://opentelemetry.io/docs/specs/semconv/resource/
 *   - Trace:   https://opentelemetry.io/docs/specs/semconv/trace/
 *
 * 本文件只放静态常量/枚举/映射, 不放任何运行时数据或方法
 * (工具方法统一放到 topologyUtils.js, 避免常量被业务污染)
 *
 * 依赖关系:
 *   - topologyUtils.js (无外部依赖, 纯函数)
 *   - topologyConstants.js  →  topologyUtils.js  (单向引用, 不形成循环)
 */
import { pickClusterKey } from '@/utils/topologyUtils';

// ============== 1. OpenTelemetry SpanKind ==============
// 数值与 otel proto 定义保持一致
export const SPAN_KIND = Object.freeze({
  INTERNAL: 0,
  SERVER:   1,
  CLIENT:   2,
  PRODUCER: 3,
  CONSUMER: 4,
});

export const SPAN_KIND_LABEL = Object.freeze({
  [SPAN_KIND.SERVER]:   'SERVER',
  [SPAN_KIND.CLIENT]:   'CLIENT',
  [SPAN_KIND.PRODUCER]: 'PRODUCER',
  [SPAN_KIND.CONSUMER]: 'CONSUMER',
  [SPAN_KIND.INTERNAL]: 'INTERNAL',
});

// 用于根据 SPAN_KIND 推断边类型
export const SPAN_KIND_PROTOCOL = Object.freeze({
  [SPAN_KIND.SERVER]:   'HTTP',
  [SPAN_KIND.CLIENT]:   'HTTP',
  [SPAN_KIND.PRODUCER]: 'MQ',
  [SPAN_KIND.CONSUMER]: 'MQ',
  [SPAN_KIND.INTERNAL]: 'INTERNAL',
});

// ============== 2. OpenTelemetry StatusCode ==============
export const STATUS_CODE = Object.freeze({
  UNSET: 0,
  OK:    1,
  ERROR: 2,
});

export const STATUS_CODE_LABEL = Object.freeze({
  [STATUS_CODE.UNSET]: 'UNSET',
  [STATUS_CODE.OK]:    'OK',
  [STATUS_CODE.ERROR]: 'ERROR',
});

// ============== 3. Resource 语义属性 (semconv) ==============
// https://opentelemetry.io/docs/specs/semconv/resource/
export const SEMRES = Object.freeze({
  SERVICE_NAME:        'service.name',
  SERVICE_NAMESPACE:   'service.namespace',
  SERVICE_VERSION:     'service.version',
  SERVICE_INSTANCE_ID: 'service.instance.id',
  DEPLOYMENT_ENV_NAME: 'deployment.environment.name',
  DEPLOYMENT_ENV:      'deployment.environment',     // 兼容老版本
  HOST_NAME:           'host.name',
  HOST_TYPE:           'host.type',
  OS_TYPE:             'os.type',
  PROCESS_PID:         'process.pid',
  PROCESS_RUNTIME:     'process.runtime.name',
  PROCESS_RUNTIME_VER: 'process.runtime.version',
  SDK_NAME:            'telemetry.sdk.name',
  SDK_LANGUAGE:        'telemetry.sdk.language',
  SDK_VERSION:         'telemetry.sdk.version',
  CLOUD_PROVIDER:      'cloud.provider',
  CLOUD_REGION:        'cloud.region',
  K8S_CLUSTER_NAME:    'k8s.cluster.name',
  K8S_NAMESPACE_NAME:  'k8s.namespace.name',
  K8S_POD_NAME:        'k8s.pod.name',
});

// ============== 4. Span 属性 (semconv) ==============
export const SPAN_ATTR = Object.freeze({
  // HTTP
  HTTP_METHOD:        'http.request.method',          // 新规范
  HTTP_METHOD_OLD:    'http.method',                 // 旧规范 (兼容)
  HTTP_STATUS_CODE:   'http.response.status_code',
  HTTP_ROUTE:         'http.route',
  HTTP_URL:           'url.full',
  // Database
  DB_SYSTEM:          'db.system',
  DB_NAME:            'db.namespace',
  DB_OPERATION:       'db.operation.name',
  DB_STATEMENT:       'db.query.text',
  // RPC
  RPC_SYSTEM:         'rpc.system',
  RPC_SERVICE:        'rpc.service',
  RPC_METHOD:         'rpc.method',
  // Messaging
  MESSAGING_SYSTEM:        'messaging.system',
  MESSAGING_DESTINATION:   'messaging.destination.name',
  MESSAGING_OPERATION:     'messaging.operation',
  MESSAGING_MESSAGE_ID:    'messaging.message.id',
});

// ============== 5. 内部 UI 健康度 ==============
// OTel 没有定义"服务健康度", 这是前端聚合指标后派生的展示用状态
export const SERVICE_HEALTH = Object.freeze({
  HEALTHY:  'healthy',
  WARNING:  'warning',
  ERROR:    'error',
  UNKNOWN:  'unknown',
});

export const HEALTH_COLORS = Object.freeze({
  [SERVICE_HEALTH.HEALTHY]: '#52c41a',
  [SERVICE_HEALTH.WARNING]: '#faad14',
  [SERVICE_HEALTH.ERROR]:   '#f5222d',
  [SERVICE_HEALTH.UNKNOWN]: '#bfbfbf',
});

export const HEALTH_LABELS = Object.freeze({
  [SERVICE_HEALTH.HEALTHY]: '正常',
  [SERVICE_HEALTH.WARNING]: '告警',
  [SERVICE_HEALTH.ERROR]:   '异常',
  [SERVICE_HEALTH.UNKNOWN]: '未知',
});

// ============== 6. 时间窗口预设 ==============
export const TIME_RANGES = Object.freeze({
  '5m':  { key: '5m',  label: '最近 5 分钟',  ms: 5 * 60 * 1000 },
  '15m': { key: '15m', label: '最近 15 分钟', ms: 15 * 60 * 1000 },
  '1h':  { key: '1h',  label: '最近 1 小时',  ms: 60 * 60 * 1000 },
  '6h':  { key: '6h',  label: '最近 6 小时',  ms: 6 * 60 * 60 * 1000 },
  '24h': { key: '24h', label: '最近 24 小时', ms: 24 * 60 * 60 * 1000 },
});

// ============== 7. SPAN_KIND → 边样式 ==============
export const SPAN_KIND_EDGE_STYLE = Object.freeze({
  [SPAN_KIND.SERVER]:   { color: '#91caff', dash: [4, 4], arrow: true,  label: 'HTTP' },
  [SPAN_KIND.CLIENT]:   { color: '#5b8ff9', dash: [],     arrow: true,  label: 'HTTP' },
  [SPAN_KIND.PRODUCER]: { color: '#faad14', dash: [6, 4], arrow: true,  label: 'PRODUCE' },
  [SPAN_KIND.CONSUMER]: { color: '#ffc53d', dash: [6, 4], arrow: true,  label: 'CONSUME' },
  [SPAN_KIND.INTERNAL]: { color: '#d9d9d9', dash: [2, 2], arrow: false, label: 'INTERNAL' },
});

// ============== 8. 服务类型 (前端语义, 用于决定 Logo 与节点形状颜色) ==============
// 注: OTel Resource 中无 "service.type" 字段, 这里由前端根据 service.name 启发式推断,
//     也可通过自定义 Resource 属性 service.ui.type 显式指定
export const SERVICE_TYPE = Object.freeze({
  // 基础设施
  POSTGRESQL:    'postgresql',
  MYSQL:         'mysql',
  MARIADB:       'mariadb',
  ORACLE:        'oracle',
  MONGODB:       'mongodb',
  MONGO:         'mongo',
  REDIS:         'redis',
  ELASTICSEARCH: 'elasticsearch',
  CLICKHOUSE:    'clickhouse',
  DB:            'database',
  // 缓存
  CACHE:         'cache',
  // 消息队列
  MQ:            'mq',
  KAFKA:         'kafka',
  RABBITMQ:      'rabbitmq',
  ROCKETMQ:      'rocketmq',
  // 容器/编排
  DOCKER:        'docker',
  K8S:           'k8s',
  // 微服务框架
  SERVICE:       'service',
  SPRING:        'spring',
  SPRING_CLOUD:  'springcloud',
  DUBBO:         'dubbo',
  GRPC:          'grpc',
  NODEJS:        'nodejs',
  // 网关/配置
  GATEWAY:       'gateway',
  CONFIG:        'config',
  NACOS:         'nacos',
  // 其他
  LB:            'lb',
  WEB:           'web',
  FRONTEND:      'frontend',
  APP:           'app',
  USER:          'user',
  THIRDPARTY:    'thirdparty',
  EXTERNAL:      'external',
  // 监控自身
  OTEL_COLLECTOR: 'otel-collector',
});

export const SERVICE_TYPE_LABELS = Object.freeze({
  [SERVICE_TYPE.SERVICE]:        '微服务',
  [SERVICE_TYPE.GATEWAY]:        'API 网关',
  [SERVICE_TYPE.WEB]:            '前端应用',
  [SERVICE_TYPE.FRONTEND]:       '前端',
  [SERVICE_TYPE.APP]:            '应用',
  [SERVICE_TYPE.DATABASE]:       '数据库',
  [SERVICE_TYPE.MYSQL]:          'MySQL',
  [SERVICE_TYPE.POSTGRESQL]:     'PostgreSQL',
  [SERVICE_TYPE.MARIADB]:        'MariaDB',
  [SERVICE_TYPE.REDIS]:          'Redis',
  [SERVICE_TYPE.CACHE]:          '缓存',
  [SERVICE_TYPE.MQ]:             '消息队列',
  [SERVICE_TYPE.KAFKA]:          'Kafka',
  [SERVICE_TYPE.RABBITMQ]:       'RabbitMQ',
  [SERVICE_TYPE.ROCKETMQ]:       'RocketMQ',
  [SERVICE_TYPE.DOCKER]:         'Docker',
  [SERVICE_TYPE.K8S]:            'Kubernetes',
  [SERVICE_TYPE.SPRING]:         'Spring',
  [SERVICE_TYPE.SPRING_CLOUD]:   'Spring Cloud',
  [SERVICE_TYPE.DUBBO]:          'Dubbo',
  [SERVICE_TYPE.GRPC]:           'gRPC',
  [SERVICE_TYPE.NODEJS]:         'Node.js',
  [SERVICE_TYPE.CONFIG]:         '配置中心',
  [SERVICE_TYPE.NACOS]:          'Nacos',
  [SERVICE_TYPE.LB]:             '负载均衡',
  [SERVICE_TYPE.USER]:           '用户',
  [SERVICE_TYPE.THIRDPARTY]:     '第三方 API',
  [SERVICE_TYPE.EXTERNAL]:       '外部系统',
  [SERVICE_TYPE.OTEL_COLLECTOR]: 'OTel Collector',
  [SERVICE_TYPE.MONGODB]:        'MongoDB',
  [SERVICE_TYPE.MONGO]:          'MongoDB',
  [SERVICE_TYPE.ORACLE]:         'Oracle',
  [SERVICE_TYPE.ELASTICSEARCH]:  'Elasticsearch',
  [SERVICE_TYPE.CLICKHOUSE]:     'ClickHouse',
  [SERVICE_TYPE.DB]:             '数据库',
});

// ============== 8.5 ServiceType → Logo URL ==============
// 前端 UI 用: 根据 service.serviceType 找到对应 logo 资源路径
// OTel Resource 没有"图标"这种语义, 因此这一层放在 UI 适配层
//
// 优先使用 /svg/ 下的矢量资源(无锯齿、便于染色);
// 若没有再回退到 /logo/ 下的 PNG; 兜底为 /logo/ghost.png
export const DEFAULT_LOGO = '/logo/ghost.png';

export const TYPE_TO_LOGO = Object.freeze({
  // 基础设施 (DB)
  [SERVICE_TYPE.POSTGRESQL]:    '/svg/postgre-sql.svg',
  [SERVICE_TYPE.MYSQL]:         '/logo/mysqlpng.png',
  [SERVICE_TYPE.MARIADB]:       '/svg/mariadb.svg',
  [SERVICE_TYPE.ORACLE]:        '/svg/oracle.svg',
  [SERVICE_TYPE.MONGODB]:       '/svg/mongo-db.svg',
  [SERVICE_TYPE.MONGO]:         '/svg/mongo-db.svg',
  [SERVICE_TYPE.ELASTICSEARCH]: '/svg/elastic.svg',
  [SERVICE_TYPE.CLICKHOUSE]:    '/logo/clickhouse.png',
  [SERVICE_TYPE.DB]:            '/logo/db.png',
  // 缓存
  [SERVICE_TYPE.CACHE]:         '/logo/redis.png',
  [SERVICE_TYPE.REDIS]:         '/logo/redis.png',
  // 消息队列
  [SERVICE_TYPE.MQ]:            '/logo/kafka.png',
  [SERVICE_TYPE.KAFKA]:         '/logo/kafka.png',
  [SERVICE_TYPE.RABBITMQ]:      '/logo/kafka.png',
  [SERVICE_TYPE.ROCKETMQ]:      '/logo/kafka.png',
  // 容器 / 编排
  [SERVICE_TYPE.DOCKER]:        '/logo/docker.png',
  [SERVICE_TYPE.K8S]:           '/logo/k8s.png',
  [SERVICE_TYPE.LB]:            '/logo/k8s.png',
  // 微服务框架
  [SERVICE_TYPE.SERVICE]:       '/logo/ghost.png',
  [SERVICE_TYPE.SPRING]:        '/logo/spring.png',
  [SERVICE_TYPE.SPRING_CLOUD]:  '/logo/springcloud.png',
  [SERVICE_TYPE.DUBBO]:         '/logo/dubbo.png',
  [SERVICE_TYPE.GRPC]:          '/logo/dubbo.png',
  [SERVICE_TYPE.NODEJS]:        '/logo/nodejs.png',
  // 网关 / 配置
  [SERVICE_TYPE.GATEWAY]:       '/logo/nacos.png',
  [SERVICE_TYPE.CONFIG]:        '/logo/nacos.png',
  [SERVICE_TYPE.NACOS]:         '/logo/nacos.png',
  // 应用 / 端
  [SERVICE_TYPE.WEB]:           '/logo/ghost.png',
  [SERVICE_TYPE.FRONTEND]:      '/logo/ghost.png',
  [SERVICE_TYPE.APP]:           '/logo/ghost.png',
  [SERVICE_TYPE.USER]:          '/logo/user.png',
  // 第三方 / 外部
  [SERVICE_TYPE.THIRDPARTY]:    '/logo/ghost.png',
  [SERVICE_TYPE.EXTERNAL]:      '/logo/ghost.png',
  // 监控自身
  [SERVICE_TYPE.OTEL_COLLECTOR]: '/svg/data-icon.svg',
});

// 根据 serviceType 解析 logo 路径; 接受 serviceType 或 service 对象
// 调用方: 节点 iconSrc / 侧边栏头像 / 悬浮头像
export function resolveLogo(serviceOrType) {
  if (!serviceOrType) return DEFAULT_LOGO;
  // 既支持传入 service 对象, 也支持直接传 serviceType 字符串
  const type = typeof serviceOrType === 'string'
    ? serviceOrType
    : serviceOrType.serviceType;
  if (!type) return DEFAULT_LOGO;
  return TYPE_TO_LOGO[type] || DEFAULT_LOGO;
}

// ============== 9. 后端类型 ==============
export const BACKEND_TYPE = Object.freeze({
  MOCK:          'mock',
  JAEGER:        'jaeger',
  ZIPKIN:        'zipkin',
  TEMPO:         'tempo',
  SKYWALKING:    'skywalking',
  OTLP_HTTP:     'otlp-http',
  OTLP_GRPC:     'otlp-grpc',
});

export const BACKEND_LABELS = Object.freeze({
  [BACKEND_TYPE.MOCK]:       'Mock 数据',
  [BACKEND_TYPE.JAEGER]:     'Jaeger',
  [BACKEND_TYPE.ZIPKIN]:     'Zipkin',
  [BACKEND_TYPE.TEMPO]:      'Grafana Tempo',
  [BACKEND_TYPE.SKYWALKING]: 'Apache SkyWalking',
  [BACKEND_TYPE.OTLP_HTTP]:  'OTLP/HTTP (Collector)',
  [BACKEND_TYPE.OTLP_GRPC]:  'OTLP/gRPC (Collector)',
});

// ============== 10. 布局预设 ==============
export const LAYOUT_TYPE = Object.freeze({
  FORCE:      'force',
  CIRCULAR:   'circular',
  CONCENTRIC: 'concentric',
  GRID:       'grid',
  DAGRE:      'dagre',
});

export const LAYOUT_LABELS = Object.freeze({
  [LAYOUT_TYPE.FORCE]:      '力导向布局',
  [LAYOUT_TYPE.CIRCULAR]:   '圆形布局',
  [LAYOUT_TYPE.CONCENTRIC]: '同心圆布局',
  [LAYOUT_TYPE.GRID]:       '网格布局',
  [LAYOUT_TYPE.DAGRE]:      '层次布局 (Dagre)',
});

// ============== 11. 节点 status 字段 → UI 颜色 ==============
export const HEALTH_BORDER_COLOR = Object.freeze({
  [SERVICE_HEALTH.HEALTHY]: '#52c41a',
  [SERVICE_HEALTH.WARNING]: '#faad14',
  [SERVICE_HEALTH.ERROR]:   '#f5222d',
  [SERVICE_HEALTH.UNKNOWN]: '#8c8c8c',
});

// ============== 12. Namespace 分组颜色 (SkyWalking 风格) ==============
// OTel Resource 中的 service.namespace 字段在前端 UI 上表现为"逻辑分组",
// 用于把多个服务名重名或跨业务线的服务隔离到独立区域
//
// 预设颜色: 按业务线/团队预设高辨识度颜色
// fallback: 使用 namespace 名称哈希到调色板, 保证同名 namespace 颜色稳定
export const NAMESPACE_PRESET_COLORS = Object.freeze({
  'sample-services':     '#1890ff', // 蓝
  'skywalking-showcase': '#722ed1', // 紫
  'shop':                '#1890ff',
  'payment':             '#722ed1',
  'user':                '#13c2c2',
  'monitoring':          '#fa8c16',
  'external':            '#8c8c8c',
  'production':          '#13c2c2',
  'staging':             '#fa8c16',
  'development':         '#52c41a',
  'dev':                 '#52c41a',
  'infra':               '#2f54eb',
  'data':                '#eb2f96',
});

// 调色板 (用于未预定义的 namespace)
export const NS_COLOR_PALETTE = Object.freeze([
  '#1890ff', '#722ed1', '#13c2c2', '#52c41a',
  '#fa8c16', '#eb2f96', '#2f54eb', '#faad14',
  '#a0d911', '#08979c', '#f759ab', '#ffc53d',
]);

// 名字 → 颜色: 优先 preset, 其次根据哈希值从 palette 取
export function resolveNamespaceColor(namespace) {
  if (!namespace || namespace === '-') return '#bfbfbf';
  if (NAMESPACE_PRESET_COLORS[namespace]) return NAMESPACE_PRESET_COLORS[namespace];
  // 哈希: djb2
  let hash = 5381;
  for (let i = 0; i < namespace.length; i++) {
    hash = (hash * 33) ^ namespace.charCodeAt(i);
  }
  const idx = Math.abs(hash) % NS_COLOR_PALETTE.length;
  return NS_COLOR_PALETTE[idx];
}

// ============== 13. 节点 ID 辅助 ==============
// OTel Resource 中 service.name 在同一 backend 下唯一, 但跨 namespace 时可能重名
// (例如 gateway / auth-service / mysql 几乎每个系统都有)
// 因此节点唯一 ID 采用 `service.name@service.namespace` 拼接
const NS_SEP = '@';
const UNKNOWN_NS = 'default';

/**
 * 提取服务所在 namespace / cluster key (SkyWalking K8s service-map 对齐).
 * 优先级:
 *   1. k8s.namespace.name       (OTel semconv 1.27+, K8s 场景)
 *   2. service.namespace        (传统 OTel 语义)
 *   3. deployment.environment(.name)  (兜底, 避免无 namespace 时所有节点归入同一 cluster)
 *   4. 默认值: 'default'        (SkyWalking 一致, 避免 null 干扰 clusterRects / BFS 排序)
 *
 * 与 pickClusterKey() 的区别: 本函数多一层 `getServiceName()` 调用以兼容历史签名,
 *   且固定返回值不会是 null (保证下游 buildNodeId / buildComboId / isCrossNamespaceEdge 等
 *   不会因为 null 导致 Map key 异常).
 *
 * @param {object|null|undefined} service OTel 服务对象 (含 resource)
 * @returns {string} namespace 名称 (恒为非空字符串)
 */
export function getServiceNamespace(service) {
  if (!service) return UNKNOWN_NS;
  const resource = service.resource || {};
  // 1. 优先 K8s namespace (SkyWalking booster K8s service-map 关键)
  const k8s = resource[SEMRES.K8S_NAMESPACE_NAME];
  if (k8s) return String(k8s);
  // 2. OTel service.namespace
  const svc = resource[SEMRES.SERVICE_NAMESPACE];
  if (svc) return String(svc);
  // 3. 部署环境 (按 pickClusterKey 一致, 避免同环境服务被拆散)
  const env = resource[SEMRES.DEPLOYMENT_ENV_NAME] || resource[SEMRES.DEPLOYMENT_ENV];
  if (env) return String(env);
  // 4. 默认: 'default'
  return UNKNOWN_NS;
}

/**
 * 仅返回 cluster key (可为 null), 用于 booster BFS 聚类.
 *   - 不会强制默认值, 保留 null 以便 clusterRects 不渲染未聚类节点
 *   - 与 pickClusterKey() 完全等价, 此处 re-export 仅为了在该文件中调用方便
 */
export function getServiceClusterKey(service) {
  if (!service) return null;
  return pickClusterKey(getServiceName(service), service.resource);
}

export function getServiceName(service) {
  return service?.resource?.[SEMRES.SERVICE_NAME] || service?.id || '';
}

// 构造节点唯一 ID: gateway@sample-services
export function buildNodeId(serviceOrName, namespace) {
  if (typeof serviceOrName === 'string') {
    if (serviceOrName.includes(NS_SEP)) return serviceOrName; // 已是 id
    return namespace ? `${serviceOrName}${NS_SEP}${namespace}` : serviceOrName;
  }
  const name = getServiceName(serviceOrName);
  const ns   = getServiceNamespace(serviceOrName);
  return buildNodeId(name, ns);
}

// 从 ID 解析 service.name
export function parseNodeId(nodeId) {
  if (!nodeId) return { name: '', namespace: '' };
  const idx = nodeId.lastIndexOf(NS_SEP);
  if (idx < 0) return { name: nodeId, namespace: '' };
  return {
    name:      nodeId.substring(0, idx),
    namespace: nodeId.substring(idx + 1),
  };
}

// 判断两个 ID 是否在同一 namespace
export function isSameNamespace(idA, idB) {
  const nsA = parseNodeId(idA).namespace;
  const nsB = parseNodeId(idB).namespace;
  return nsA && nsA === nsB;
}

// 边是否跨 namespace
export function isCrossNamespaceEdge(edge) {
  const a = parseNodeId(edge.source);
  const b = parseNodeId(edge.target);
  return !!a.namespace && !!b.namespace && a.namespace !== b.namespace;
}

// 用于 G6 combo 的 namespace group ID
export function buildComboId(namespace) {
  return `ns:${namespace}`;
}

// ============================================================
// 15. OTel Span 完整字段名 (与 otel proto / spec 对齐)
// ============================================================
// 参考: https://opentelemetry.io/docs/specs/otel/trace/api/#span
// 这些是标准化字段名, 与后端是否返回该字段无关, 用于接入不同后端时的
//   字段映射 (如 Jaeger 的 'operationName' 映射到 SPAN_FIELD.NAME)。
export const SPAN_FIELD = Object.freeze({
  TRACE_ID:               'trace_id',
  SPAN_ID:                'span_id',
  PARENT_SPAN_ID:         'parent_span_id',
  NAME:                   'name',                       // 也即 operationName
  KIND:                   'kind',
  START_TIME_UNIX_NANO:  'start_time_unix_nano',
  END_TIME_UNIX_NANO:    'end_time_unix_nano',
  DURATION_MS:            'duration_ms',                // 派生字段 (end - start)
  STATUS:                 'status',
  ATTRIBUTES:             'attributes',
  EVENTS:                 'events',
  LINKS:                  'links',
  // 以下为后端适配时可识别的别名映射
  TRACE_ID_ALIASES:       ['traceID', 'traceId'],
  SPAN_ID_ALIASES:        ['spanID', 'spanId'],
  PARENT_SPAN_ID_ALIASES: ['parentSpanID', 'parentSpanId', 'parent_id'],
});

// ============================================================
// 16. UI 派生状态 (基于 OTel StatusCode + 业务规则)
// ============================================================
// OTel 原生仅定义 UNSET/OK/ERROR 三种 StatusCode, 但 UI 还需要:
//   - SLOW:     慢调用 (由 duration_ms 超出阈值判定)
//   - NORMAL:   UNSET 且 未超阈值 (不需要提示)
//   - DISABLED: 服务被熔断/禁用 (由 service.status='disabled' 外部标记)
// 因此这里增加 EFFECTIVE_STATUS 作为 UI 侧的派生状态,
// 转换函数 deriveEffectiveStatus() 见同文件末尾。
export const EFFECTIVE_STATUS = Object.freeze({
  OK:       'ok',
  SLOW:     'slow',
  ERROR:    'error',
  NORMAL:   'normal',
  DISABLED: 'disabled',
});

// UI 状态 -> 中文标签 (用户可见)
export const EFFECTIVE_STATUS_LABEL = Object.freeze({
  [EFFECTIVE_STATUS.OK]:       '正常',
  [EFFECTIVE_STATUS.SLOW]:     '慢请求',
  [EFFECTIVE_STATUS.ERROR]:    '错误',
  [EFFECTIVE_STATUS.NORMAL]:   '正常',
  [EFFECTIVE_STATUS.DISABLED]: '禁用',
});

// UI 状态 -> Element Plus el-tag type (success/warning/danger/info/primary)
export const EFFECTIVE_STATUS_TAG_TYPE = Object.freeze({
  [EFFECTIVE_STATUS.OK]:       'success',
  [EFFECTIVE_STATUS.SLOW]:     'warning',
  [EFFECTIVE_STATUS.ERROR]:    'danger',
  [EFFECTIVE_STATUS.NORMAL]:   'info',
  [EFFECTIVE_STATUS.DISABLED]: 'info',
});

// UI 状态 -> 颜色 (用于节点 / tooltip / 进度条)
// 与 global.scss 中 --color-health-* 对齐
export const EFFECTIVE_STATUS_COLOR = Object.freeze({
  [EFFECTIVE_STATUS.OK]:       '#52c41a', // 与 --color-health-healthy 一致
  [EFFECTIVE_STATUS.SLOW]:     '#faad14', // 与 --color-health-warning 一致
  [EFFECTIVE_STATUS.ERROR]:    '#ff4d4f', // Element Plus danger-5
  [EFFECTIVE_STATUS.NORMAL]:   '#1890ff', // 与 --color-primary 一致
  [EFFECTIVE_STATUS.DISABLED]: '#d9d9d9', // 与 --color-disabled 一致
});

// 慢调用阈值: 默认 200ms, 业务可根据 P99 SLA 调整
// 不同业务阈值不一样, 这里提供一个可被配置的默认值。
export const SLOW_DURATION_THRESHOLD_MS = 200;

// ============================================================
// 17. SPAN_KIND → UI 徽标颜色
// ============================================================
// 用于 TraceTreeView 节点上方的 kind badge (SERVER / CLIENT / ...)
// 与 SPAN_KIND_EDGE_STYLE 颜色保持一致但用于背景填充。
export const SPAN_KIND_BADGE_COLOR = Object.freeze({
  [SPAN_KIND.SERVER]:   '#91caff',
  [SPAN_KIND.CLIENT]:   '#5b8ff9',
  [SPAN_KIND.PRODUCER]: '#faad14',
  [SPAN_KIND.CONSUMER]: '#ffc53d',
  [SPAN_KIND.INTERNAL]: '#d9d9d9',
});

// ============================================================
// 18. 节点其他 UI 常量 (TraceTreeView 专用)
// ============================================================
// 节点卡片尺寸 / 缩进 / 颜色
export const TRACE_NODE_SIZE    = [240, 65]; // 节点宽高 (TraceTreeView 自定义节点用)
export const TRACE_LAYOUT_INDENT = 300;       // indented layout indent
export const TRACE_NODE_RADIUS  = 8;          // 圆角
export const TRACE_GREY_COLOR   = '#e8e8e8';  // 节点背景 / 边线底色
export const TRACE_PADDING      = [60, 100, 60, 100]; // 画布 padding
export const TRACE_FIT_PADDING  = 60;          // fitView padding
export const TRACE_PROGRESS_GREY = '#e8e8e8';  // 进度条背景色

// 节点文本颜色 (供自定义节点 Rect 使用, G6 canvas 渲染不能读 CSS 变量, 走常量)
export const TRACE_TEXT_COLOR       = '#333333'; // 节点主文本颜色 (服务名)
export const TRACE_TEXT_MUTED_COLOR = '#666666'; // 节点次文本颜色 (operation)
export const TRACE_NODE_BG_COLOR    = '#ffffff'; // 节点卡片背景色
export const TRACE_SHADOW_COLOR     = 'rgba(0, 0, 0, 0.10)'; // 卡片阴影颜色

// ============================================================
// 19. UI 派生函数: 从 OTel Span 推导 effectiveStatus
// ============================================================
// 优先级: DISABLED (外部标记) > ERROR > SLOW > OK > NORMAL
// 使用方式: deriveEffectiveStatus(span, opts?) 返回 EFFECTIVE_STATUS 枚举值
//
// 参数:
//   span: OTel Span 数据 (含 status.code / duration_ms)
//   opts: { slowThresholdMs?: number, serviceDisabled?: boolean }
// 返回: EFFECTIVE_STATUS 枚举值
export function deriveEffectiveStatus(span, opts = {}) {
  if (!span) return EFFECTIVE_STATUS.NORMAL;
  // 1. 服务熔断 / 禁用 优先级最高
  if (opts.serviceDisabled || span?.serviceDisabled === true) {
    return EFFECTIVE_STATUS.DISABLED;
  }
  // 2. OTel StatusCode.ERROR
  if (span?.status?.code === STATUS_CODE.ERROR) {
    return EFFECTIVE_STATUS.ERROR;
  }
  // 3. 慢调用 阈值检测 (默认 200ms)
  const threshold = opts.slowThresholdMs ?? SLOW_DURATION_THRESHOLD_MS;
  const dur = span?.duration_ms ?? 0;
  if (dur >= threshold) {
    return EFFECTIVE_STATUS.SLOW;
  }
  // 4. StatusCode.OK
  if (span?.status?.code === STATUS_CODE.OK) {
    return EFFECTIVE_STATUS.OK;
  }
  // 5. 默认
  return EFFECTIVE_STATUS.NORMAL;
}

// ============================================================
// 20. OTel 服务命名规则 (Naming Rule)
// ============================================================
// 参考 Apache SkyWalking OAP 的命名规则: service.name 可以采用
//   `<group>::<base>` 格式, 其中:
//     - group: 业务/团队/集群等分组 (例如 kubernetes namespace / mesh group)
//     - base:  实际服务名
// 解析后的 display 字段是 UI 显示的"短名", group 字段可用于集群分组.
//
// 启用条件 (按顺序, 命中即停):
//   1. 当显式配置了 namingRule.mode='group-prefix' 且 name 包含 '::' 时
//   2. 当显式配置了 namingRule.separator (默认 '::') 且 name 包含该分隔符时
//   3. 当显式配置了 namingRule.pattern (正则) 且匹配时
//   4. 默认关闭: 只有显式开启 namingRule.mode 才解析, 避免误伤普通服务名
//
// UI 用法:
//   - 节点主标签: identity(name).display  (短名 base)
//   - 集群分组:   identity(name).group    (用于 clusterBuckets)
//   - 详情面板:   同时显示 group + base (可选)
export const NAMING_MODE = Object.freeze({
  OFF:          'off',          // 不解析, 整个字符串作为 display
  GROUP_PREFIX: 'group-prefix', // `<group>::<base>` 格式
  PATTERN:      'pattern',      // 自定义正则
});

export const DEFAULT_NAMING_RULE = Object.freeze({
  mode:      NAMING_MODE.OFF,
  separator: '::',
  pattern:   null,           // 仅 mode='pattern' 时使用
  alias:     null,           // 集群 chip 的标签别名 (如 'namespace')
});

/**
 * 解析单个服务名, 返回 { raw, display, group, hasGroup }
 *   - raw:      原始字符串
 *   - display:  UI 显示名 (base 部分, 或 raw)
 *   - group:    集群分组名 (无 group 时为 null)
 *   - hasGroup: 是否包含 group 前缀
 *
 * @param {string} name 服务名
 * @param {object} [rule] 命名规则配置
 * @returns {{raw:string, display:string, group:string|null, hasGroup:boolean}}
 */
export function resolveServiceIdentity(name, rule = null) {
  const raw = name == null ? '' : String(name);
  const r = rule || DEFAULT_NAMING_RULE;
  if (!raw) return { raw, display: '', group: null, hasGroup: false };

  // 模式 1: <group>::<base> (默认分隔符或自定义)
  if (r.mode === NAMING_MODE.GROUP_PREFIX || (!r.mode && r.separator)) {
    const sep = r.separator || '::';
    const idx = raw.lastIndexOf(sep);
    if (idx > 0 && idx < raw.length - sep.length) {
      return {
        raw,
        display: raw.substring(idx + sep.length),
        group:   raw.substring(0, idx),
        hasGroup: true,
      };
    }
    return { raw, display: raw, group: null, hasGroup: false };
  }

  // 模式 2: 自定义正则
  if (r.mode === NAMING_MODE.PATTERN && r.pattern) {
    try {
      const re = r.pattern instanceof RegExp ? r.pattern : new RegExp(r.pattern);
      const m = re.exec(raw);
      if (m && m.groups) {
        return {
          raw,
          display: m.groups.base || m.groups.display || raw,
          group:   m.groups.group || null,
          hasGroup: Boolean(m.groups.group),
        };
      }
    } catch (err) {
      // 正则非法时退化为 OFF
      console.debug('[resolveServiceIdentity] 命名规则正则非法, 已退化:', err);
    }
    return { raw, display: raw, group: null, hasGroup: false };
  }

  // OFF 或未配置: 整名作为 display, 无 group
  return { raw, display: raw, group: null, hasGroup: false };
}

/**
 * 批量解析: 从一组服务中聚合 group → services
 * @param {Array<{resource?:object,name?:string}>} services
 * @param {object} rule
 * @returns {Map<string, Array>} group -> services
 */
export function groupServicesByNaming(services, rule = null) {
  const m = new Map();
  if (!services) return m;
  for (const s of services) {
    const name = getServiceName(s);
    const ident = resolveServiceIdentity(name, rule);
    const g = ident.group || UNKNOWN_NS;
    if (!m.has(g)) m.set(g, []);
    m.get(g).push(s);
  }
  return m;
}

// ============================================================
// 21. UI 派生健康度的环颜色 (SkyWalking ringColor 移植)
// ============================================================
// 用于节点外环的 4 段颜色梯度: ok / mid / warn / err
// 与 HEALTH_COLORS 不同的是, 这里使用一致的 4 段绿黄橙红,
// 而非只区分 healthy/warning/error 三态.
//
// 默认阈值 (errorRate %): 0.1 / 1 / 5
// 可由调用方通过 thresholds 覆盖 (SkyWalking 的 ringDef.thresholds)
export const RING_THRESHOLDS = Object.freeze({
  ok:     0.1,
  warn:   1,
  danger: 5,
});

/**
 * 根据 ring metric 值 + 阈值返回 4 段色.
 * 若 value=null/undefined, 返回默认中性色.
 *
 * @param {number|null|undefined} value
 * @param {object} [opts]
 * @param {number} [opts.ok=0.1]     健康阈值
 * @param {number} [opts.warn=1]     警告阈值
 * @param {number} [opts.danger=5]   异常阈值
 * @param {boolean} [opts.invertHealth=false] SLA/Apdex 风格 (值越高越健康)
 * @param {number} [opts.invertBase=100] invertHealth 时的"满分"
 * @returns {string} HEX 颜色
 */
export function ringColor(value, opts = {}) {
  const ok     = opts.ok     ?? RING_THRESHOLDS.ok;
  const warn   = opts.warn   ?? RING_THRESHOLDS.warn;
  const danger = opts.danger ?? RING_THRESHOLDS.danger;
  if (value == null) return '#bfbfbf';
  let v = value;
  if (opts.invertHealth) {
    const base = opts.invertBase ?? 100;
    v = Math.max(0, base - value);
  }
  if (v > danger) return '#f5222d'; // err
  if (v > warn)   return '#fa8c16'; // warn
  if (v > ok)     return '#faad14'; // mid (yellow)
  return '#52c41a';                 // ok
}