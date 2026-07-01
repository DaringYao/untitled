/**
 * 拓扑图通用工具函数 (前后端无关, 纯函数)
 * --------------------------------------------------------
 * 设计原则:
 *   - 零运行时依赖 (除 lodash 等少数可选)
 *   - 每个函数独立, 不依赖其他拓扑模块
 *   - 单文件可被任意模块 (Vue 组件 / Composable / 其他 utils) 复用
 *
 * 与 topologyConstants.js 的区别:
 *   - constants: 静态枚举 / 预设 / 配置 (无副作用)
 *   - utils:     纯函数 / 转换器 / 格式化 (有返回值, 无副作用)
 */

export function statusText(status) {
    switch (status) {
        case 'normal': return '正常';
        case 'warning': return '高负载';
        case 'offline': return '离线';
        default: return '未知';
    }
}

export function statusTagType(status) {
    switch (status) {
        case 'normal': return 'success';
        case 'warning': return 'warning';
        case 'offline': return 'danger';
        default: return 'info';
    }
}

// ============== 数字与时间格式化 ==============
// 这些格式化函数在工具栏 / 摘要卡 / 详情面板多处复用,
// 集中到此处避免组件内的重复实现.

/**
 * 千分位缩写数字: 1500 -> "1.5k", 1500000 -> "1.5w"
 * @param {number|null|undefined} n
 * @returns {string}
 */
export function formatNumber(n) {
    if (n == null) return '0';
    if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
}

/**
 * 调用速率 (RPM): 数字取整, 超过千自动转汉字单位 (千/万/亿)
 * 设计:
 *   - < 1000   → "X/min"          (例: 27/min, 920/min)
 *   - ≥ 1000   → "X 千/min"       (例: 1500 → 1 千/min, 9999 → 9 千/min)
 *   - ≥ 10000  → "X 万/min"       (例: 15000 → 1 万/min)
 *   - ≥ 1 亿   → "X 亿/min"       (例: 1.5 亿 → 1 亿/min)
 *   - 数字始终向下取整 (Math.floor), 不保留小数
 * @param {number|null|undefined} n
 * @returns {string}
 */
export function formatRate(n) {
    if (n == null || isNaN(n) || n <= 0) return '0';
    if (n >= 100000000) return `${Math.floor(n / 100000000)} 亿/min`;
    if (n >= 10000)     return `${Math.floor(n / 10000)} 万/min`;
    if (n >= 1000)      return `${Math.floor(n / 1000)} 千/min`;
    return `${Math.floor(n)}/min`;
}

/**
 * OTel 时间 (纳秒) → 本地 HH:MM:SS 字符串
 * @param {number|null|undefined} ns 纳秒时间戳
 * @returns {string}
 */
export function formatOtelTime(ns) {
    if (!ns) return '-';
    const ms = Math.floor(ns / 1_000_000);
    const d = new Date(ms);
    return d.toLocaleTimeString('zh-CN', { hour12: false });
}

/**
 * 时间戳 → 相对时间描述 (刚刚 / N 秒前 / N 分钟前 / N 小时前)
 * @param {number|null|undefined} ts 毫秒时间戳
 * @returns {string}
 */
export function formatRelative(ts) {
    if (!ts) return '-';
    const diff = Math.floor((Date.now() - ts) / 1000);
    if (diff < 5) return '刚刚';
    if (diff < 60) return `${diff} 秒前`;
    if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
    return `${Math.floor(diff / 3600)} 小时前`;
}

// ============== 颜色转换 ==============

/**
 * 十六进制颜色 (#RGB / #RRGGBB) → rgba(r,g,b,a) 字符串
 * 用法: hexToRgba('#1890ff', 0.06) → 'rgba(24,144,255,0.06)'
 * @param {string} hex
 * @param {number} alpha 0-1
 * @returns {string}
 */
export function hexToRgba(hex, alpha = 1) {
    if (!hex) return `rgba(24,144,255,${alpha})`;
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const num = parseInt(h, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r},${g},${b},${alpha})`;
}

// ============================================================
// 层级 BFS 布局 (SkyWalking booster / K8s service-map 风格)
// ============================================================
// 参考 Apache SkyWalking booster-ui 的 service-map 布局算法, 在前端实现
// "按列布局 + 集群分桶" 模式，适合 OTel 微服务调用关系与 K8s 命名空间可视化:
//   1. 从入口节点 (或被引用最多的节点) 开始 BFS
//   2. BFS 沿上下游双向遍历, 节点所在层 (column) = BFS 跳数
//   3. 同列内按 RPM 降序, 重调用保持视觉对齐
//   4. 节点不重叠: 同列上下间隔 = NODE_R * 2 + ROW_GAP
//   5. K8s 场景下以 namespace 为集群 (cluster), 集群间独立 BFS, 互不干扰
//   6. clusterRects() 从实际节点位置动态重算边界框，支持拖拽后实时收缩
//
// 为什么不直接用 G6 的 dagre?
//   - dagre 在跨 namespace 节点上会自动按 namespace 折叠, 层次不直观
//   - 我们的需求是"调用深度优先"而非"边最少的层次", BFS 更符合 OTel 语义
//   - booster-style 是 SkyWalking 多年验证的"按列平铺 + 集群分桶" 体验
//
// 命名: 函数名前缀 booster- 表示沿用 SkyWalking booster-ui 的设计.

// 几何常量 (SkyWalking booster-ui 1:1 对齐)
export const NODE_R         = 32;   // 节点半径 (与 SVG 圈圈一致, 略小使一屏能看到更多节点)
export const COL_GAP        = 220;  // 列间距 (px)
export const ROW_GAP        = Math.round((NODE_R * 2 + 90) * 1.2);  // 行间距 ≈185px (SkyWalking booster 同公式)
export const GROUP_PAD_X    = 36;   // 集群内左右 padding
export const GROUP_PAD_TOP  = 38;   // 集群内顶部 padding (给 alias·value chip)
export const GROUP_PAD_BOTTOM = 28; // 集群内底部 padding
export const GROUP_GAP_X    = 80;   // 集群间距
export const CLUSTER_MARGIN = 36;   // 集群框外圈 breathing room
export const CLUSTER_HEAD_HEIGHT = 32;  // 顶部 chip 预留高度 (alias·value label)
// 下面 HE* 名称保留为别名, 以兼容老代码 (TopologyChart.vue 中某些可能仍使用)
export const HEX_NODE_R         = NODE_R;
export const HEX_COL_GAP        = COL_GAP;
export const HEX_ROW_GAP        = ROW_GAP;
export const HEX_GROUP_PAD_X    = GROUP_PAD_X;
export const HEX_GROUP_PAD_TOP  = GROUP_PAD_TOP;
export const HEX_GROUP_PAD_BOT  = GROUP_PAD_BOTTOM;
export const HEX_GROUP_GAP_X    = GROUP_GAP_X;
export const HEX_LABEL_OFFSET_Y = 56;    // 名称在节点下方的 y 偏移
export const HEX_METRIC_OFFSET_Y = -52;  // 中心指标在节点上方的 y 偏移

// ============== Cluster key 哨兵值 (SkyWalking 一致) ==============
// 以 NUL 起始使该字符串不可能与任何真实集群名冲突 (k8s namespace / mesh group 等)。
// 读取时以 ckeyDec 反解。null key (未聚类节点) 仍可作 Map 键, 同时仍可区分其他真实名。
export const UNCLUSTERED = '\u0000__ungrouped__';
export function ckeyEnc(k) { return k == null ? UNCLUSTERED : String(k); }
export function ckeyDec(s) { return s === UNCLUSTERED ? null : s; }

/**
 * 在 calls 中查找最常出现的节点 (作为 BFS 种子)
 * @param {Array} calls [{source,target}, ...]
 * @param {Array} nodes 节点列表
 * @returns {object|null}
 */
function findMostFrequentInCalls(calls, nodes) {
    if (!calls || calls.length === 0 || !nodes || nodes.length === 0) return null;
    const count = new Map();
    let maxCount = 0;
    let maxId = null;
    for (const c of calls) {
        const s = (count.get(c.source) ?? 0) + 1;
        count.set(c.source, s);
        if (s > maxCount) { maxCount = s; maxId = c.source; }
        const t = (count.get(c.target) ?? 0) + 1;
        count.set(c.target, t);
        if (t > maxCount) { maxCount = t; maxId = c.target; }
    }
    if (!maxId) return null;
    return nodes.find((n) => n.id === maxId) || null;
}

/**
 * BFS 层次布局主函数 (booster 风格)
 * 返回: 节点 id -> { col, row, layerIdx } 映射
 * 设计:
 *   - 选种策略: 名称为 "User" 的节点优先 (入口), 否则用出现频次最高的节点
 *   - BFS 双向: 同时上下游遍历, 优先 target (调用下游)
 *   - 同列内顺序: 按 RPM 降序 (重调用在上)
 *
 * @param {Array} calls [{source, target, ...}]
 * @param {Array} nodes [{id, name, ...}]
 * @param {Array} acc 累积列, 递归时合并
 * @returns {Map<string, {col:number, row:number, layerIdx:number}>}
 */
export function computeBoosterLevels(calls, nodes, acc = []) {
    const pos = new Map();
    if (!nodes || nodes.length === 0) return pos;
    // 1. 排序 + 选种
    const pool = [...nodes].sort((a, b) =>
        String(a.name || a.id || '').localeCompare(String(b.name || b.id || '')),
    );
    let seedIdx = pool.findIndex((n) => (n.name || '').toLowerCase() === 'user');
    if (seedIdx < 0) {
        const most = findMostFrequentInCalls(calls, pool);
        seedIdx = most ? pool.findIndex((n) => n.id === most.id) : 0;
    }
    if (seedIdx < 0) seedIdx = 0;
    const levels = [[pool[seedIdx]]];
    let remaining = pool.filter((_, i) => i !== seedIdx);
    // 2. BFS
    for (let li = 0; li < levels.length; li++) {
        const next = [];
        for (const l of levels[li]) {
            for (const c of calls || []) {
                if (c.target === l.id) {
                    const i = remaining.findIndex((d) => d.id === c.source);
                    if (i > -1) {
                        next.push(remaining[i]);
                        remaining = remaining.filter((_, idx) => idx !== i);
                    }
                }
                if (c.source === l.id) {
                    const i = remaining.findIndex((d) => d.id === c.target);
                    if (i > -1) {
                        next.push(remaining[i]);
                        remaining = remaining.filter((_, idx) => idx !== i);
                    }
                }
            }
        }
        if (next.length > 0) levels.push(next);
    }
    // 3. 合并累积列 (支持递归子图)
    const longer = levels.length > acc.length ? levels : acc;
    const shorter = levels.length > acc.length ? acc : levels;
    const merged = longer.map((sub, idx) =>
        shorter[idx] ? [...sub, ...shorter[idx]] : sub,
    );
    // 4. 写位置: 同列内按 RPM 降序
    merged.forEach((colNodes, colIdx) => {
        const sorted = [...colNodes].sort((a, b) => {
            const ra = a.metrics?.rate || 0;
            const rb = b.metrics?.rate || 0;
            if (rb !== ra) return rb - ra;
            return String(a.name || a.id).localeCompare(String(b.name || b.id));
        });
        sorted.forEach((n, rowIdx) => {
            pos.set(n.id, { col: colIdx, row: rowIdx, layerIdx: colIdx });
        });
    });
    // 5. 递归处理孤岛节点
    if (remaining.length > 0) {
        const remainIds = new Set(remaining.map((n) => n.id));
        const remainCalls = (calls || []).filter(
            (c) => remainIds.has(c.source) || remainIds.has(c.target),
        );
        // 拏起点: 找到 highest level
        const maxCol = merged.length;
        const sub = computeBoosterLevels(remainCalls, remaining, merged);
        // 子图节点 col 推后
        for (const [id, p] of sub.entries()) {
            const existing = pos.get(id);
            if (!existing || p.col > existing.col) {
                pos.set(id, { col: maxCol + p.col, row: p.row, layerIdx: maxCol + p.col });
            }
        }
    }
    return pos;
}

/**
 * 集群分桶: 按 clusterResolver.cluster(name) 拆分
 * 保留 booster-ui 的双层 BFS 逻辑: 内部 BFS + 集群间 BFS 排序
 * SkyWalking K8s service-map 对齐：
 *   - cluster(name) 返回 null 时使用 UNCLUSTERED 哨兵，避免与真实集群名冲突
 *   - inter-cluster BFS 决定 X 轴顺序，未被访问到的集群按出现顺序追加
 *   - 各 bucket 内部 BFS 独立，避受其他 cluster 节点影响
 *   - bucket 内未走 BFS 到的孤立节点追到最后一列保留
 *
 * @param {Array} nodes [{ id, name, ... }]
 * @param {Array} calls [{ source, target, ... }]
 * @param {object} resolver { cluster(name): string, alias: string }
 * @returns {Array<{ key, alias, nodes, cols, maxRowsPerCol, rect, positionMap }>}
 *   其中 rect 为 BFS 锁点（拖拽时不会被使用，拖拽后调用 clusterRects 重算）
 *   positionMap 为该 bucket 内部的 col/row 映射
 */
export function clusterBuckets(nodes, calls, resolver) {
    if (!nodes || nodes.length === 0) return [];
    // 1. 分桶 (使用 ckeyEnc 保证 null 转为稳定哨兵)
    const buckets = new Map();
    for (const n of nodes) {
        const k = ckeyEnc(resolver.cluster(n.name));
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(n);
    }
    // 2. 集群间 BFS 决定左->右顺序
    const clusterOfId = new Map();
    for (const n of nodes) {
        clusterOfId.set(n.id, ckeyEnc(resolver.cluster(n.name)));
    }
    const interCalls = [];
    for (const c of calls || []) {
        const s = clusterOfId.get(c.source);
        const t = clusterOfId.get(c.target);
        if (!s || !t || s === t) continue;
        interCalls.push({ source: s, target: t, id: `${s}->${t}` });
    }
    const allKeys = [...buckets.keys()];
    const metaNodes = allKeys.map((k) => ({ id: k, name: k }));
    const metaLevels = computeBoosterLevels(interCalls, metaNodes, []);
    const ordered = [];
    for (const lvl of metaLevels) for (const n of lvl) ordered.push(n.id);
    for (const k of allKeys) if (!ordered.includes(k)) ordered.push(k);
    // 3. 内部 BFS 每个桶
    const out = [];
    for (const k of ordered) {
        const groupNodes = buckets.get(k) || [];
        if (groupNodes.length === 0) continue;
        const ids = new Set(groupNodes.map((n) => n.id));
        const internalCalls = (calls || []).filter(
            (c) => ids.has(c.source) && ids.has(c.target),
        );
        const levels = computeBoosterLevels(internalCalls, groupNodes, []);
        // 转 col/row 映射
        const colMap = new Map();
        for (const [nid, p] of levels.entries()) {
            if (!colMap.has(p.col)) colMap.set(p.col, []);
            colMap.get(p.col).push({ node: groupNodes.find((n) => n.id === nid), pos: p });
        }
        const sortedCols = [...colMap.keys()].sort((a, b) => a - b);
        const cols = sortedCols.length;
        const maxRows = Math.max(...sortedCols.map((c) => colMap.get(c).length), 1);
        // 将 col/row 映射为平面 positionMap 供 boosterNodePositions 使用
        const positionMap = new Map();
        for (const [nid, p] of levels.entries()) {
            positionMap.set(nid, { col: p.col, row: p.row });
        }
        out.push({
            key: ckeyDec(k),
            alias: resolver.alias || null,
            nodes: groupNodes,
            cols,
            maxRowsPerCol: maxRows,
            rect: { x: 0, y: 0, w: 0, h: 0 },
            positionMap,
        });
    }
    // 4. 计算 BFS 锁点 rect (拖拽前的初始位置)
    //    拖拽后会被 clusterRects() 覆盖, 不再依赖该值
    let cursorX = 40;
    for (const b of out) {
        const innerW = b.cols * COL_GAP;
        const innerH = b.maxRowsPerCol * ROW_GAP;
        const w = innerW + GROUP_PAD_X * 2;
        const h = innerH + GROUP_PAD_TOP + GROUP_PAD_BOTTOM;
        b.rect = { x: cursorX, y: 110, w, h };
        cursorX += w + GROUP_GAP_X;
    }
    return out;
}

/**
 * 根据 clusterBuckets + booster 位置生成实际 (cx, cy)
 * @param {Array} buckets
 * @param {Map<string, {col,row}>} positions booster 给的 col/row (可选, 默认用 bucket.positionMap)
 * @returns {Map<string, {cx, cy}>}
 */
export function boosterNodePositions(buckets, positions) {
    const out = new Map();
    for (const b of buckets) {
        // 优先使用传入的全局 positions (顶重计算时), 否则使用 bucket 内 positionMap
        const sourceMap = positions || b.positionMap;
        if (!sourceMap) continue;
        for (const n of b.nodes) {
            const p = sourceMap.get(n.id);
            if (!p) continue;
            const cx = b.rect.x + GROUP_PAD_X + p.col * COL_GAP + NODE_R + 4;
            const cy = b.rect.y + GROUP_PAD_TOP + p.row * ROW_GAP + NODE_R;
            out.set(n.id, { cx, cy });
        }
    }
    return out;
}

/**
 * 动态边界框计算 (SkyWalking clusterRects 移植)
 * 从实际节点位置推导集群框，使拖拽后框随节点变动, 动态圈住所有节点。
 * 这是与原 BFS 锁点 rect 的关键区别：拖拽后框应自动调大小, 而非固定。
 *
 * 对每个有 key 的 bucket:
 *   - 扫描其下所有节点的 (cx, cy) 实际位置
 *   - 计算上下左右极值 + 节点半径 + 标签 / chip 预留空间
 *   - 得出 (x, y, w, h) 返回
 *
 * 调优空间:
 *   - padTop = NODE_R + CLUSTER_HEAD_HEIGHT  (为顶部 chip 预留)
 *   - padBot = NODE_R + 32                   (为底部 label + RPM 预留)
 *   - padSide = NODE_R + 18                  (左右 label 预留)
 *   - CLUSTER_MARGIN                         (外圈 breathing room)
 *
 * @param {Array} buckets
 * @param {Map<string, {cx, cy}>} positions 拖拽后的实际节点位置
 * @returns {Array<{ key, alias, rect: {x, y, w, h} }>}
 */
export function clusterRects(buckets, positions) {
    const out = [];
    if (!buckets || !positions) return out;
    for (const b of buckets) {
        // null key (unclustered) 不渲染边界框
        if (!b.key) continue;
        let minX = Number.POSITIVE_INFINITY;
        let minY = Number.POSITIVE_INFINITY;
        let maxX = Number.NEGATIVE_INFINITY;
        let maxY = Number.NEGATIVE_INFINITY;
        let count = 0;
        for (const n of b.nodes) {
            const p = positions.get(n.id);
            if (!p) continue;
            count++;
            if (p.cx < minX) minX = p.cx;
            if (p.cy < minY) minY = p.cy;
            if (p.cx > maxX) maxX = p.cx;
            if (p.cy > maxY) maxY = p.cy;
        }
        if (count === 0) continue;
        // 节点圈 + label + chip 预留
        const padTop = NODE_R + CLUSTER_HEAD_HEIGHT;
        const padBot = NODE_R + 32;
        const padSide = NODE_R + 18;
        const x = minX - padSide - CLUSTER_MARGIN;
        const y = minY - padTop - CLUSTER_MARGIN;
        const w = (maxX - minX) + (padSide + CLUSTER_MARGIN) * 2;
        const h = (maxY - minY) + padTop + padBot + CLUSTER_MARGIN * 2;
        out.push({ key: b.key, alias: b.alias, rect: { x, y, w, h } });
    }
    return out;
}

/**
 * 根据节点位置计算画布 (W, H), 含边距
 * @param {Map<string, {cx, cy}>} positions
 * @returns {{W:number, H:number}}
 */
export function boosterCanvasSize(positions) {
    let maxX = 0;
    let maxY = 0;
    for (const p of positions.values()) {
        if (p.cx + NODE_R + 60 > maxX) maxX = p.cx + NODE_R + 60;
        if (p.cy + NODE_R + 80 > maxY) maxY = p.cy + NODE_R + 80;
    }
    return { W: Math.max(820, maxX), H: Math.max(360, maxY) };
}

/**
 * 生成 BFS booster 布局所需的 clusterResolver
 * 默认以 service.namespace 为集群 key (与本项目 OTel 语义一致)
 * @param {Function|null} extractCluster 提取集群 key 的函数 (name -> string)
 * @param {string} alias cluster chip 的别名
 * @returns {object}
 */
export function buildBoosterResolver(extractCluster, alias = 'namespace') {
    return {
        cluster: (name) => {
            if (typeof extractCluster !== 'function') return null;
            return extractCluster(name);
        },
        alias,
    };
}

/**
 * 提取 OTel 集群 key (服务名 -> 集群名)
 * 设计: 优先取 k8s.namespace.name (K8s 场景), 回退到 service.namespace (传统 OTel).
 * 这样 SkyWalking booster K8s service-map 可以无改造接上现有 OTel 后端.
 *
 * @param {string} serviceName 服务的 service.name
 * @param {object} resource OTel Resource 属性表 (可从 service.resource 取)
 * @returns {string|null} 集群 key, 无可推断的集群时返回 null
 */
export function pickClusterKey(serviceName, resource) {
    if (!resource) return null;
    // 1. K8s: k8s.namespace.name (OTel semconv 1.27+)
    const k8sNs = resource['k8s.namespace.name'];
    if (k8sNs) return String(k8sNs);
    // 2. 传统: service.namespace
    const svcNs = resource['service.namespace'];
    if (svcNs) return String(svcNs);
    // 3. 部署环境名 (拼上 env 避免不同环境混入同一集群)
    const env = resource['deployment.environment.name'] || resource['deployment.environment'];
    if (env) return String(env);
    return null;
}

// ============== 节流 / 防抖 =============
// 简易实现, 无外部依赖. 性能足够拓扑图这种 <100 节点场景使用.

/**
 * 节流: 在 wait 时间内最多触发一次 leading 回调
 * @param {Function} fn
 * @param {number} wait 毫秒
 * @returns {Function}
 */
export function throttle(fn, wait) {
    let lastTime = 0;
    let timer = null;
    return function (...args) {
        const now = Date.now();
        const remain = wait - (now - lastTime);
        if (remain <= 0) {
            if (timer) { clearTimeout(timer); timer = null; }
            lastTime = now;
            fn.apply(this, args);
        } else if (!timer) {
            timer = setTimeout(() => {
                lastTime = Date.now();
                timer = null;
                fn.apply(this, args);
            }, remain);
        }
    };
}

/**
 * 防抖: 在最后一次调用 wait 毫秒后才真正触发
 * @param {Function} fn
 * @param {number} wait 毫秒
 * @returns {Function}
 */
export function debounce(fn, wait) {
    let timer = null;
    return function (...args) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
            timer = null;
            fn.apply(this, args);
        }, wait);
    };
}