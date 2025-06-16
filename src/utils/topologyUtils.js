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
