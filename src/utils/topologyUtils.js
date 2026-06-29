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
 * 调用速率 (RPM): 自动加 "req/min" 或 "w/min" 后缀
 * @param {number|null|undefined} n
 * @returns {string}
 */
export function formatRate(n) {
    if (!n) return '0';
    if (n >= 10000) return `${(n / 10000).toFixed(1)}w/min`;
    return `${n}/min`;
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

// ============== 节流 / 防抖 ==============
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