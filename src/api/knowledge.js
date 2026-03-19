import request from '@/utils/request'

// ==================== 文章 API ====================

/**
 * 分页查询文章
 * @param {Object} params - { current, size, categoryId, status, keyword }
 */
export function getArticlePage(params) {
    return request.get('/api/knowledge/article/page', params)
}

/**
 * 获取文章详情
 * @param {Number} id - 文章ID
 */
export function getArticleDetail(id) {
    return request.get(`/api/knowledge/article/${id}`)
}

/**
 * 创建文章
 * @param {Object} data - 文章数据
 */
export function createArticle(data) {
    return request.post('/api/knowledge/article', data)
}

/**
 * 更新文章
 * @param {Object} data - 文章数据
 */
export function updateArticle(data) {
    return request.put('/api/knowledge/article', data)
}

/**
 * 删除文章
 * @param {Number} id - 文章ID
 */
export function deleteArticle(id) {
    return request.delete(`/api/knowledge/article/${id}`)
}

/**
 * 发布文章
 * @param {Number} id - 文章ID
 */
export function publishArticle(id) {
    return request.post(`/api/knowledge/article/${id}/publish`)
}

/**
 * 下架文章
 * @param {Number} id - 文章ID
 */
export function unpublishArticle(id) {
    return request.post(`/api/knowledge/article/${id}/unpublish`)
}

/**
 * 点赞/取消点赞
 * @param {Number} id - 文章ID
 */
export function toggleLikeArticle(id) {
    return request.post(`/api/knowledge/article/${id}/like`)
}

/**
 * 收藏/取消收藏
 * @param {Number} id - 文章ID
 */
export function toggleCollectArticle(id) {
    return request.post(`/api/knowledge/article/${id}/collect`)
}

/**
 * 获取热门文章
 * @param {Number} limit - 数量限制
 */
export function getHotArticles(limit = 10) {
    return request.get('/api/knowledge/article/hot', { limit })
}

/**
 * 获取推荐文章
 * @param {Number} id - 当前文章ID
 * @param {Number} limit - 数量限制
 */
export function getRecommendArticles(id, limit = 5) {
    return request.get(`/api/knowledge/article/${id}/recommend`, { limit })
}

// ==================== 分类 API ====================

/**
 * 获取分类树
 */
export function getCategoryTree() {
    return request.get('/api/knowledge/category/tree')
}

/**
 * 获取所有启用的分类
 */
export function getCategoryList() {
    return request.get('/api/knowledge/category/list')
}

/**
 * 获取分类详情
 * @param {Number} id - 分类ID
 */
export function getCategoryDetail(id) {
    return request.get(`/api/knowledge/category/${id}`)
}

/**
 * 创建分类
 * @param {Object} data - 分类数据
 */
export function createCategory(data) {
    return request.post('/api/knowledge/category', data)
}

/**
 * 更新分类
 * @param {Object} data - 分类数据
 */
export function updateCategory(data) {
    return request.put('/api/knowledge/category', data)
}

/**
 * 删除分类
 * @param {Number} id - 分类ID
 */
export function deleteCategory(id) {
    return request.delete(`/api/knowledge/category/${id}`)
}

// ==================== 评论 API ====================

/**
 * 分页查询评论（管理端）
 * @param {Object} params - { current, size, status, articleId }
 */
export function getCommentPage(params) {
    return request.get('/api/knowledge/comment/page', params)
}

/**
 * 获取文章评论
 * @param {Number} articleId - 文章ID
 */
export function getArticleComments(articleId) {
    return request.get(`/api/knowledge/comment/article/${articleId}`)
}

/**
 * 获取评论列表（别名，兼容旧代码）
 * @param {Number} articleId - 文章ID
 */
export const getCommentList = getArticleComments

/**
 * 发表评论
 * @param {Object} data - { articleId, content, parentId }
 */
export function createComment(data) {
    return request.post('/api/knowledge/comment', data)
}

/**
 * 发表评论（别名，兼容旧代码）
 * @param {Object} data - { articleId, content, parentId }
 */
export const addComment = createComment

/**
 * 审核通过
 * @param {Number} id - 评论ID
 */
export function approveComment(id) {
    return request.post(`/api/knowledge/comment/${id}/approve`)
}

/**
 * 审核拒绝
 * @param {Number} id - 评论ID
 * @param {String} reason - 拒绝原因
 */
export function rejectComment(id, reason) {
    return request.post(`/api/knowledge/comment/${id}/reject`, null, { params: { reason } })
}

/**
 * 批量审核通过
 * @param {Array} ids - 评论ID数组
 */
export function batchApproveComments(ids) {
    return request.post('/api/knowledge/comment/batch/approve', { ids })
}

/**
 * 批量审核拒绝
 * @param {Array} ids - 评论ID数组
 * @param {String} rejectReason - 拒绝原因
 */
export function batchRejectComments(ids, rejectReason) {
    return request.post('/api/knowledge/comment/batch/reject', { ids, rejectReason })
}

/**
 * 删除评论
 * @param {Number} id - 评论ID
 */
export function deleteComment(id) {
    return request.delete(`/api/knowledge/comment/${id}`)
}

/**
 * 获取待审核评论数
 */
export function getPendingCommentCount() {
    return request.get('/api/knowledge/comment/pending/count')
}

// ==================== 统计 API ====================

/**
 * 获取概览统计数据
 */
export function getStatisticsOverview() {
    return request.get('/api/knowledge/statistics/overview')
}
