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

/**
 * 提交审核
 * @param {Number} id - 文章ID
 */
export function submitArticleForReview(id) {
    return request.post(`/api/knowledge/article/${id}/submit-review`)
}

/**
 * 审核文章（管理员）
 * @param {Number} id - 文章ID
 * @param {Boolean} approved - 是否通过
 * @param {String} remark - 审核备注
 */
export function reviewArticle(id, approved, remark = '') {
    return request.post(`/api/knowledge/article/${id}/review`, null, { 
        params: { approved, remark } 
    })
}

/**
 * 获取待审核文章列表（管理员）
 * @param {Object} params - { current, size }
 */
export function getPendingReviewArticles(params) {
    return request.get('/api/knowledge/article/pending-review', params)
}

/**
 * 分享文章
 * @param {Number} id - 文章ID
 */
export function shareArticle(id) {
    return request.post(`/api/knowledge/article/${id}/share`)
}

/**
 * 记录阅读时长
 * @param {Number} id - 文章ID
 * @param {Number} duration - 阅读时长（秒）
 */
export function recordReadDuration(id, duration) {
    return request.post(`/api/knowledge/article/${id}/read-duration`, null, { 
        params: { duration } 
    })
}

/**
 * 获取当前用户的文章列表（包括草稿）
 * @param {Object} params - { current, size }
 */
export function getMyArticles(params) {
    return request.get('/api/knowledge/article/my', params)
}

/**
 * 获取关注用户的文章列表
 * @param {Object} params - { current, size }
 */
export function getFollowingArticles(params) {
    return request.get('/api/knowledge/article/following', params)
}

/**
 * 获取圈子文章列表
 * @param {Number} circleId - 圈子ID
 * @param {Object} params - { current, size }
 */
export function getCircleArticles(circleId, params) {
    return request.get(`/api/knowledge/article/circle/${circleId}`, params)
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

// ==================== 关注 API ====================

/**
 * 关注/取消关注用户
 * @param {Number} userId - 被关注用户ID
 */
export function toggleFollowUser(userId) {
    return request.post(`/api/knowledge/follow/toggle/${userId}`)
}

/**
 * 检查是否已关注
 * @param {Number} userId - 用户ID
 */
export function checkFollowUser(userId) {
    return request.get(`/api/knowledge/follow/check/${userId}`)
}

/**
 * 获取关注列表
 * @param {Number} userId - 用户ID
 */
export function getFollowingList(userId) {
    return request.get(`/api/knowledge/follow/following/${userId}`)
}

/**
 * 获取粉丝列表
 * @param {Number} userId - 用户ID
 */
export function getFollowerList(userId) {
    return request.get(`/api/knowledge/follow/followers/${userId}`)
}

/**
 * 获取关注统计
 * @param {Number} userId - 用户ID
 */
export function getFollowStats(userId) {
    return request.get(`/api/knowledge/follow/stats/${userId}`)
}

/**
 * 获取当前用户关注的用户ID列表
 */
export function getMyFollowingIds() {
    return request.get('/api/knowledge/follow/my-following-ids')
}

// ==================== 圈子 API ====================

/**
 * 获取热门圈子
 * @param {Number} limit - 数量限制
 */
export function getHotCircles(limit = 6) {
    return request.get('/api/knowledge/circle/hot', { limit })
}

/**
 * 获取推荐圈子
 * @param {Number} limit - 数量限制
 */
export function getRecommendCircles(limit = 6) {
    return request.get('/api/knowledge/circle/recommend', { limit })
}

/**
 * 获取我加入的圈子
 */
export function getMyCircles() {
    return request.get('/api/knowledge/circle/my')
}

/**
 * 加入圈子
 * @param {Number} circleId - 圈子ID
 */
export function joinCircle(circleId) {
    return request.post(`/api/knowledge/circle/join/${circleId}`)
}

/**
 * 退出圈子
 * @param {Number} circleId - 圈子ID
 */
export function leaveCircle(circleId) {
    return request.post(`/api/knowledge/circle/leave/${circleId}`)
}

/**
 * 检查是否已加入圈子
 * @param {Number} circleId - 圈子ID
 */
export function checkCircleMember(circleId) {
    return request.get(`/api/knowledge/circle/check/${circleId}`)
}

/**
 * 获取圈子文章列表（圈子模块）
 * @param {Number} circleId - 圈子ID
 * @param {Object} params - { current, size }
 */
export function getCircleArticleList(circleId, params) {
    return request.get(`/api/knowledge/article/circle/${circleId}`, params)
}

// ==================== 圈子管理 API ====================

/**
 * 分页查询圈子列表
 * @param {Object} params - { current, size, status }
 */
export function getCirclePage(params) {
    return request.get('/api/knowledge/circle/page', params)
}

/**
 * 创建圈子
 * @param {Object} data - 圈子数据
 */
export function createCircle(data) {
    return request.post('/api/knowledge/circle', data)
}

/**
 * 更新圈子
 * @param {Object} data - 圈子数据
 */
export function updateCircle(data) {
    return request.put('/api/knowledge/circle', data)
}

/**
 * 删除圈子
 * @param {Number} circleId - 圈子ID
 */
export function deleteCircle(circleId) {
    return request.delete(`/api/knowledge/circle/${circleId}`)
}

/**
 * 获取圈子详情
 * @param {Number} circleId - 圈子ID
 */
export function getCircleDetail(circleId) {
    return request.get(`/api/knowledge/circle/${circleId}`)
}

/**
 * 获取圈子成员列表
 * @param {Number} circleId - 圈子ID
 */
export function getCircleMembers(circleId) {
    return request.get(`/api/knowledge/circle/${circleId}/members`)
}

/**
 * 移除圈子成员
 * @param {Number} circleId - 圈子ID
 * @param {Number} memberId - 成员ID
 */
export function removeCircleMember(circleId, memberId) {
    return request.post(`/api/knowledge/circle/${circleId}/members/${memberId}/remove`)
}

/**
 * 设置成员角色
 * @param {Number} circleId - 圈子ID
 * @param {Number} memberId - 成员ID
 * @param {Number} role - 角色：0-普通成员，1-管理员，2-圈主
 */
export function setCircleMemberRole(circleId, memberId, role) {
    return request.post(`/api/knowledge/circle/${circleId}/members/${memberId}/role`, null, { params: { role } })
}

/**
 * 转让圈主
 * @param {Number} circleId - 圈子ID
 * @param {Number} newOwnerId - 新圈主ID
 */
export function transferCircleOwnership(circleId, newOwnerId) {
    return request.post(`/api/knowledge/circle/${circleId}/transfer`, null, { params: { newOwnerId } })
}

/**
 * 审核圈子（管理员）
 * @param {Number} circleId - 圈子ID
 * @param {Boolean} approved - 是否通过
 */
export function reviewCircle(circleId, approved) {
    return request.post(`/api/knowledge/circle/${circleId}/review`, null, { params: { approved } })
}

/**
 * 获取待审核圈子列表（管理员）
 * @param {Object} params - { current, size }
 */
export function getPendingReviewCircles(params) {
    return request.get('/api/knowledge/circle/pending-review', params)
}
