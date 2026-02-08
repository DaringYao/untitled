<template>
  <el-menu
      class="el-menu-demo"
      mode="horizontal"
      :default-active="$route.path"
      :ellipsis="false"
      @select="handleSelect"
  >
    <!-- Logo区域 -->
    <el-menu-item index="/" class="logo-item">
      <img class="logo-img" src="/logo/ghost-white.png" alt="logo"/>
      <span class="logo-text">知识管理系统</span>
    </el-menu-item>
    
    <!-- 主导航菜单 -->
    <el-menu-item index="/">
      <el-icon><HomeFilled /></el-icon>
      <span>首页</span>
    </el-menu-item>
    
    <el-menu-item index="/knowledgeBase">
      <el-icon><Reading /></el-icon>
      <span>知识社区</span>
    </el-menu-item>
    
    <el-menu-item index="/knowledge">
      <el-icon><Files /></el-icon>
      <span>知识管理</span>
    </el-menu-item>
    
    <el-menu-item index="/manager">
      <el-icon><Monitor /></el-icon>
      <span>应用监测</span>
    </el-menu-item>
    
    <el-menu-item index="/about">
      <el-icon><OfficeBuilding /></el-icon>
      <span>关于</span>
    </el-menu-item>
    
    <div class="flex-spacer"></div>
    
    <!-- 搜索框 -->
    <div class="search-section">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索知识..."
        :prefix-icon="Search"
        clearable
        class="search-input"
        @keyup.enter="handleSearch"
      />
    </div>
    
    <!-- 通知铃铛 -->
    <div class="notification-section">
      <el-badge :value="notificationCount" :max="99" :hidden="notificationCount === 0">
        <el-button 
          circle 
          :icon="Bell" 
          @click="handleNotification"
          class="icon-btn"
        />
      </el-badge>
    </div>
    
    <!-- 快捷操作 -->
    <div class="quick-actions">
      <el-tooltip content="新建知识" placement="bottom">
        <el-button 
          circle 
          :icon="Plus" 
          type="primary"
          @click="handleCreate"
          class="icon-btn"
        />
      </el-tooltip>
    </div>
    
    <!-- 用户信息区域 -->
    <div class="user-section">
      <el-dropdown @command="handleCommand" trigger="click">
        <span class="user-dropdown">
          <el-badge is-dot :hidden="!hasNewMessage">
            <el-avatar :size="36" :src="userInfo.avatar" />
          </el-badge>
          <div class="user-info">
            <span class="username">{{ userInfo.name }}</span>
            <span class="user-role">{{ getRoleLabel(userInfo.role) }}</span>
          </div>
          <el-icon class="arrow-icon"><ArrowDown /></el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item disabled>
              <div class="user-card">
                <el-avatar :size="50" :src="userInfo.avatar" />
                <div class="user-card-info">
                  <div class="user-card-name">{{ userInfo.name }}</div>
                  <div class="user-card-username">@{{ userInfo.username }}</div>
                </div>
              </div>
            </el-dropdown-item>
            <el-dropdown-item divided command="profile">
              <el-icon><User /></el-icon>
              个人中心
            </el-dropdown-item>
            <el-dropdown-item command="mypage">
              <el-icon><Reading /></el-icon>
              我的页面
            </el-dropdown-item>
            <el-dropdown-item command="settings">
              <el-icon><Setting /></el-icon>
              账户设置
            </el-dropdown-item>
            <el-dropdown-item command="theme">
              <el-icon><Sunny /></el-icon>
              主题切换
            </el-dropdown-item>
            <el-dropdown-item divided command="help">
              <el-icon><QuestionFilled /></el-icon>
              帮助中心
            </el-dropdown-item>
            <el-dropdown-item command="feedback">
              <el-icon><ChatDotRound /></el-icon>
              意见反馈
            </el-dropdown-item>
            <el-dropdown-item divided command="logout">
              <el-icon><SwitchButton /></el-icon>
              退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </el-menu>
  
  <!-- 通知抽屉 -->
  <el-drawer
    v-model="notificationDrawer"
    title="通知中心"
    direction="rtl"
    size="400px"
  >
    <el-tabs v-model="notificationTab">
      <el-tab-pane label="全部" name="all">
        <div class="notification-list">
          <div 
            v-for="item in notifications" 
            :key="item.id" 
            class="notification-item"
            :class="{ unread: !item.read }"
          >
            <el-icon :class="'notification-icon ' + item.type">
              <component :is="getNotificationIcon(item.type)" />
            </el-icon>
            <div class="notification-content">
              <div class="notification-title">{{ item.title }}</div>
              <div class="notification-desc">{{ item.desc }}</div>
              <div class="notification-time">{{ item.time }}</div>
            </div>
          </div>
          <el-empty v-if="notifications.length === 0" description="暂无通知" :image-size="80" />
        </div>
      </el-tab-pane>
      <el-tab-pane label="未读" name="unread">
        <div class="notification-list">
          <div 
            v-for="item in unreadNotifications" 
            :key="item.id" 
            class="notification-item unread"
          >
            <el-icon :class="'notification-icon ' + item.type">
              <component :is="getNotificationIcon(item.type)" />
            </el-icon>
            <div class="notification-content">
              <div class="notification-title">{{ item.title }}</div>
              <div class="notification-desc">{{ item.desc }}</div>
              <div class="notification-time">{{ item.time }}</div>
            </div>
          </div>
          <el-empty v-if="unreadNotifications.length === 0" description="暂无未读通知" :image-size="80" />
        </div>
      </el-tab-pane>
    </el-tabs>
    <template #footer>
      <el-button type="primary" @click="markAllAsRead">全部标记为已读</el-button>
    </template>
  </el-drawer>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { logout, clearAuthState } from '@/api/auth'
import { 
  OfficeBuilding, 
  UserFilled, 
  User, 
  SwitchButton, 
  ArrowDown,
  HomeFilled,
  Files,
  DataAnalysis,
  EditPen,
  Grid,
  Monitor,
  Search,
  Bell,
  Plus,
  Sunny,
  QuestionFilled,
  ChatDotRound,
  WarningFilled,
  SuccessFilled,
  InfoFilled,
  Message,
  Reading,
  TrendCharts,
  DataBoard,
  Setting
} from "@element-plus/icons-vue"

export default {
  components: { 
    OfficeBuilding, 
    UserFilled, 
    User, 
    SwitchButton, 
    ArrowDown,
    HomeFilled,
    Files,
    DataAnalysis,
    EditPen,
    Grid,
    Monitor,
    Search,
    Bell,
    Plus,
    Sunny,
    QuestionFilled,
    ChatDotRound,
    WarningFilled,
    SuccessFilled,
    InfoFilled,
    Message,
    Reading,
    TrendCharts,
    DataBoard,
    Setting
  },
  setup() {
    const router = useRouter()
    const searchKeyword = ref('')
    const notificationDrawer = ref(false)
    const notificationTab = ref('all')
    const hasNewMessage = ref(true)
    
    // 用户信息
    const userInfo = ref({
      username: 'guest',
      name: '访客',
      avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
      role: 'user'
    })
    
    // 通知数据
    const notifications = ref([
      {
        id: 1,
        type: 'success',
        title: '知识发布成功',
        desc: '您的知识《Vue 3 最佳实践》已成功发布',
        time: '5分钟前',
        read: false
      },
      {
        id: 2,
        type: 'info',
        title: '系统通知',
        desc: '系统将于今晚23:00进行维护，预计1小时',
        time: '1小时前',
        read: false
      },
      {
        id: 3,
        type: 'warning',
        title: '权限变更',
        desc: '您的账户权限已更新，请注意查看',
        time: '2小时前',
        read: true
      },
      {
        id: 4,
        type: 'message',
        title: '收到新评论',
        desc: '用户「张三」评论了您的文章',
        time: '3小时前',
        read: true
      }
    ])
    
    // 未读通知数量
    const notificationCount = computed(() => {
      return notifications.value.filter(n => !n.read).length
    })
    
    // 未读通知列表
    const unreadNotifications = computed(() => {
      return notifications.value.filter(n => !n.read)
    })
    
    // 加载用户信息
    onMounted(() => {
      const savedUserInfo = localStorage.getItem('userInfo')
      if (savedUserInfo) {
        const parsed = JSON.parse(savedUserInfo)
        // 适配登录时存储的格式
        userInfo.value = {
          username: parsed.username || 'guest',
          name: parsed.username || '访客',
          avatar: parsed.avatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
          role: parsed.roles && parsed.roles.length > 0 ? parsed.roles[0] : 'user',
          email: parsed.email,
          phone: parsed.phone
        }
      }
    })

    const handleSelect = (key) => {
      router.push(key)
    }
    
    // 获取角色标签
    const getRoleLabel = (role) => {
      const roleMap = {
        admin: '管理员',
        user: '普通用户',
        vip: 'VIP用户'
      }
      return roleMap[role] || '访客'
    }
    
    // 获取通知图标
    const getNotificationIcon = (type) => {
      const iconMap = {
        success: 'SuccessFilled',
        warning: 'WarningFilled',
        info: 'InfoFilled',
        message: 'Message'
      }
      return iconMap[type] || 'InfoFilled'
    }
    
    // 搜索处理
    const handleSearch = () => {
      if (searchKeyword.value.trim()) {
        ElMessage.success(`搜索: ${searchKeyword.value}`)
        // TODO: 实现搜索功能
      }
    }
    
    // 通知处理
    const handleNotification = () => {
      notificationDrawer.value = true
    }
    
    // 标记全部已读
    const markAllAsRead = () => {
      notifications.value.forEach(n => n.read = true)
      ElMessage.success('已全部标记为已读')
    }
    
    // 新建知识
    const handleCreate = () => {
      router.push('/knowledge/manage')
      ElMessage.success('跳转到知识管理页面')
    }
    
    // 处理下拉菜单命令
    const handleCommand = (command) => {
      switch (command) {
        case 'profile':
          ElMessage.info('个人中心功能开发中')
          break
        case 'mypage':
          router.push('/readme')
          break
        case 'settings':
          ElMessage.info('设置功能开发中')
          break
        case 'theme':
          ElMessage.info('主题切换功能开发中')
          break
        case 'help':
          ElMessage.info('帮助中心功能开发中')
          break
        case 'feedback':
          ElMessage.info('意见反馈功能开发中')
          break
        case 'logout':
          handleLogout()
          break
      }
    }
    
    // 退出登录
    const handleLogout = () => {
      ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(async () => {
        try {
          // 调用后端登出接口
          await logout()
        } catch (error) {
          console.log('登出接口调用异常', error)
        } finally {
          // 无论接口是否成功，都清除本地状态
          clearAuthState()
          ElMessage.success('退出成功')
          router.push('/login')
        }
      }).catch(() => {
        // 取消退出
      })
    }

    return {
      handleSelect,
      userInfo,
      handleCommand,
      searchKeyword,
      handleSearch,
      notificationCount,
      notificationDrawer,
      notificationTab,
      notifications,
      unreadNotifications,
      handleNotification,
      markAllAsRead,
      handleCreate,
      hasNewMessage,
      getRoleLabel,
      getNotificationIcon
    }
  }
}
</script>

<style scoped>
/* Logo区域 */
.logo-item {
  padding: 0 20px !important;
  margin-right: 20px;
  cursor: pointer;
}

.logo-img {
  width: 40px;
  height: 40px;
  margin-right: 12px;
  vertical-align: middle;
}

.logo-text {
  font-size: 18px;
  font-weight: 700;
  color: #303133;
  vertical-align: middle;
}

/* 弹性空间 */
.flex-spacer {
  flex: 1;
}

/* 搜索区域 */
.search-section {
  display: flex;
  align-items: center;
  padding: 0 15px;
}

.search-input {
  width: 250px;
}

.search-input :deep(.el-input__wrapper) {
  border-radius: 20px;
  background-color: #f5f7fa;
  box-shadow: none;
  transition: all 0.3s;
}

.search-input :deep(.el-input__wrapper:hover) {
  background-color: #e9ecef;
}

.search-input :deep(.el-input__wrapper.is-focus) {
  background-color: #fff;
  box-shadow: 0 0 0 1px var(--el-color-primary) inset;
}

/* 通知区域 */
.notification-section {
  display: flex;
  align-items: center;
  padding: 0 10px;
}

.icon-btn {
  border: none;
  background: transparent;
  transition: all 0.3s;
}

.icon-btn:hover {
  background: rgba(0, 0, 0, 0.05);
  transform: scale(1.1);
}

/* 快捷操作 */
.quick-actions {
  display: flex;
  align-items: center;
  padding: 0 10px;
}

/* 用户区域 */
.user-section {
  display: flex;
  align-items: center;
  padding: 0 20px;
}

.user-dropdown {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 8px 16px;
  border-radius: 8px;
  transition: all 0.3s;
}

.user-dropdown:hover {
  background: rgba(0, 0, 0, 0.05);
}

.user-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.3;
}

.username {
  font-size: 14px;
  color: #303133;
  font-weight: 600;
}

.user-role {
  font-size: 12px;
  color: #909399;
}

.arrow-icon {
  transition: transform 0.3s;
}

.user-dropdown:hover .arrow-icon {
  transform: rotate(180deg);
}

/* 用户卡片 */
.user-card {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 10px 0;
}

.user-card-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.user-card-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.user-card-username {
  font-size: 13px;
  color: #909399;
}

/* 通知列表 */
.notification-list {
  max-height: 500px;
  overflow-y: auto;
}

.notification-item {
  display: flex;
  gap: 15px;
  padding: 15px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: all 0.3s;
}

.notification-item:hover {
  background: #f5f7fa;
}

.notification-item.unread {
  background: #ecf5ff;
}

.notification-icon {
  font-size: 24px;
  margin-top: 3px;
}

.notification-icon.success {
  color: #67c23a;
}

.notification-icon.warning {
  color: #e6a23c;
}

.notification-icon.info {
  color: #409eff;
}

.notification-icon.message {
  color: #909399;
}

.notification-content {
  flex: 1;
}

.notification-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 5px;
}

.notification-desc {
  font-size: 13px;
  color: #606266;
  margin-bottom: 5px;
  line-height: 1.5;
}

.notification-time {
  font-size: 12px;
  color: #909399;
}

/* 菜单图标和文字对齐 */
:deep(.el-menu-item),
:deep(.el-sub-menu__title) {
  display: flex;
  align-items: center;
  gap: 5px;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .search-input {
    width: 180px;
  }
  
  .logo-text {
    display: none;
  }
}

@media (max-width: 992px) {
  .search-section {
    display: none;
  }
  
  .user-info {
    display: none;
  }
}
</style>
