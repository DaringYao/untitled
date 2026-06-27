<template>
  <div class="login-wrapper">
    <!-- 左侧装饰区域 -->
    <div class="login-left">
      <div class="left-content">
        <div class="logo-section">
          <img src="/logo/ghost-white.png" alt="Logo" class="main-logo" />
          <h1 class="system-title">知识管理系统</h1>
          <p class="system-desc">Knowledge Management System</p>
        </div>
        <div class="feature-list">
          <div class="feature-item">
            <el-icon class="feature-icon"><Document /></el-icon>
            <div class="feature-text">
              <h3>知识管理</h3>
              <p>高效管理您的知识文档</p>
            </div>
          </div>
          <div class="feature-item">
            <el-icon class="feature-icon"><DataAnalysis /></el-icon>
            <div class="feature-text">
              <h3>数据分析</h3>
              <p>实时掌握知识库动态</p>
            </div>
          </div>
          <div class="feature-item">
            <el-icon class="feature-icon"><Avatar /></el-icon>
            <div class="feature-text">
              <h3>协作共享</h3>
              <p>团队知识轻松共享</p>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 右侧登录表单 -->
    <div class="login-right">
      <div class="login-container">
        <div class="form-header">
          <h2>账号登录</h2>
          <p>Welcome Back</p>
        </div>
        
        <el-form 
          @submit.prevent="handleLogin" 
          class="login-form" 
          :model="loginForm" 
          :rules="rules" 
          ref="formRef"
        >
          <el-form-item prop="username">
            <el-input 
              v-model.trim="loginForm.username" 
              placeholder="请输入用户名"
              :prefix-icon="User"
              size="large"
              clearable
            >
              <template #prefix>
                <el-icon><User /></el-icon>
              </template>
            </el-input>
          </el-form-item>
          
          <el-form-item prop="password">
            <el-input 
              v-model.trim="loginForm.password" 
              type="password"
              placeholder="请输入密码"
              size="large"
              show-password
              clearable
              @keyup.enter="handleLogin"
            >
              <template #prefix>
                <el-icon><Lock /></el-icon>
              </template>
            </el-input>
          </el-form-item>
          
          <div class="form-options">
            <el-checkbox v-model="rememberMe">记住密码</el-checkbox>
            <el-link type="primary" :underline="false">忘记密码？</el-link>
          </div>

          <el-button 
            type="primary" 
            size="large"
            class="login-btn" 
            :loading="loading"
            @click="handleLogin"
          >
            <span v-if="!loading">登 录</span>
            <span v-else>登录中...</span>
          </el-button>
        </el-form>
        
        <div class="demo-info">
          <el-divider content-position="center">测试账号（点击自动填充）</el-divider>
          <div class="demo-accounts">
            <el-tag
              v-for="acc in DEMO_ACCOUNTS"
              :key="acc.username"
              :type="acc.type"
              effect="plain"
              class="demo-account-tag"
              :title="`点击填充 ${acc.username} / ${acc.password}`"
              @click="fillAccount(acc)"
            >
              {{ acc.label }}：{{ acc.username }} / {{ acc.password }}
            </el-tag>
          </div>
        </div>
        
        <div class="footer-text">
          <p>© 2026 知识管理系统. All rights reserved.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Document, DataAnalysis, Avatar } from '@element-plus/icons-vue'
import { login } from '@/api/auth'
import { useAuthStore } from '@/store/modules/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const formRef = ref(null)

// 表单数据
const loginForm = reactive({
  username: '',
  password: ''
})

const rememberMe = ref(false)
const loading = ref(false)

/**
 * 测试账号列表：点击账号标签即可一键填充到表单
 * 说明：与模板中 v-for="acc in DEMO_ACCOUNTS" 联动
 */
const DEMO_ACCOUNTS = [
  { label: '管理员', username: 'admin', password: 'admin123', type: 'success' },
  { label: '用户',   username: 'user',  password: 'user123',  type: 'info'    }
]

/**
 * 点击账号标签时的填充逻辑
 * 1. 同步写入 loginForm（reactive 会自动更新输入框 v-model）
 * 2. 调用 clearValidate 清除可能残留的表单校验错误状态
 * 3. 给出轻量反馈
 */
function fillAccount(acc) {
  loginForm.username = acc.username
  loginForm.password = acc.password
  formRef.value?.clearValidate?.(['username', 'password'])
  ElMessage.success(`已填充${acc.label}账号：${acc.username}`)
}

// 表单验证规则
const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在3-20个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在6-20个字符', trigger: 'blur' }
  ]
}

// 登录处理
const handleLogin = async () => {
  if (!formRef.value) return
  
  try {
    // 等待表单验证
    await formRef.value.validate()
    
    loading.value = true
    
    // 调用真实的登录 API
    const response = await login({
      username: loginForm.username,
      password: loginForm.password
    })
    
    // 检查 token 是否存在
    if (!response.accessToken) {
      console.error('登录响应数据异常:', response)
      ElMessage.error('登录响应数据异常')
      return
    }
    
    // 登录成功
    ElMessage.success(response.message || '登录成功！')
    
    // 使用 Store 管理认证状态
    authStore.setAuth({
      token: response.accessToken,
      userInfo: {
        userId: response.userId,
        username: response.username,
        email: response.email,
        phone: response.phone,
        roles: response.roles || [],
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        tokenType: response.tokenType,
        expiresIn: response.expiresIn
      }
    })
    
    // 如果选择了记住密码
    if (rememberMe.value) {
      localStorage.setItem('rememberMe', 'true')
      localStorage.setItem('savedUsername', loginForm.username)
    } else {
      localStorage.removeItem('rememberMe')
      localStorage.removeItem('savedUsername')
    }
    
    loading.value = false
    
    // 跳转到登录前的页面或首页
    const redirectPath = route.query.redirect || '/'
    router.push(redirectPath)
  } catch (error) {
    loading.value = false
    
    // 表单验证失败
    if (error === false || (error && !error.response)) {
      console.warn('⚠️ 表单验证未通过')
      console.warn('错误对象:', error)
      console.warn('登录表单数据:', loginForm)
      
      // 打印具体的验证错误
      if (error && typeof error === 'object') {
        console.warn('验证失败字段:', Object.keys(error))
        Object.entries(error).forEach(([field, errors]) => {
          console.warn(`${field} 的错误:`, errors)
        })
      }
      
      // Element Plus 的表单验证失败时：
      // - 返回 false 或验证错误对象
      // - 表单字段会自动显示红色的验证提示文字
      // - 不需要手动显示 ElMessage
      return
    }
    
    console.error('❌ 登录失败:', error)
    console.error('error.message:', error.message)
    
    // 显示错误信息
    // error.message 就是后端返回的错误消息
    let errorMsg = error.message || '登录失败，请检查用户名和密码'
    
    ElMessage.error(errorMsg)
  }
}

// 初始化 - 检查是否有记住的用户名
const initRememberMe = () => {
  const remembered = localStorage.getItem('rememberMe')
  const savedUsername = localStorage.getItem('savedUsername')
  
  if (remembered === 'true' && savedUsername) {
    loginForm.username = savedUsername
    rememberMe.value = true
  }
}

initRememberMe()
</script>

<style scoped>
/* 整体背景统一为紫蓝渐变 —— 只有“账号登录”卡片为白色 */
.login-wrapper {
  display: flex;
  min-height: 100vh;
  width: 100%;
  overflow: hidden;
  position: relative;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

/* 左侧装饰区域：背景透明，沿用外层渐变 */
.login-left {
  flex: 1;
  background: transparent;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.login-left::before {
  content: '';
  position: absolute;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.1) 2px, transparent 2px);
  background-size: 60px 60px;
  animation: backgroundMove 30s linear infinite;
}

@keyframes backgroundMove {
  0% {
    transform: translate(0, 0) rotate(0deg);
  }
  100% {
    transform: translate(60px, 60px) rotate(360deg);
  }
}

.left-content {
  position: relative;
  z-index: 1;
  color: white;
  padding: 60px;
  max-width: 600px;
}

.logo-section {
  margin-bottom: 64px;
  text-align: center;
}

.main-logo {
  width: 168px;
  height: auto;
  margin-bottom: 26px;
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.2));
  animation: logoFloat 3s ease-in-out infinite;
}

@keyframes logoFloat {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

.system-title {
  font-size: 38px;
  font-weight: 700;
  margin-bottom: 12px;
  letter-spacing: 1px;
  text-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.system-desc {
  font-size: 16px;
  opacity: 0.9;
  letter-spacing: 3px;
  font-weight: 500;
}

.feature-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 左侧 feature 卡片：与右侧 .login-container 共享同一套设计 token
   - 18px / hover 26px 圆角
   - cubic-bezier(0.175, 0.885, 0.32, 1.275) 弹性过渡
   - inset 高光 + drop shadow 三重叠加 */
.feature-item {
  display: flex;
  align-items: center;
  gap: 22px;
  background: rgba(255, 255, 255, 0.12);
  padding: 24px 28px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 18px;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  transition: border-radius 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              background 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              box-shadow 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              border-color 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28),
              0 0.3em 1.2em rgba(0, 0, 0, 0.18);
}

.feature-item:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.35);
  border-radius: 26px;
  transform: translateX(8px) translateY(-2px);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4),
              0 0.5em 1.8em rgba(0, 0, 0, 0.28);
}

.feature-icon {
  font-size: 36px;
  color: white;
  background: rgba(255, 255, 255, 0.2);
  padding: 14px;
  border-radius: 12px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.feature-text h3 {
  font-size: 20px;
  margin-bottom: 6px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.feature-text p {
  font-size: 14px;
  opacity: 0.85;
  letter-spacing: 0.3px;
}

/* 右侧登录区域：背景透明，沿用外层渐变；只有中间的 .login-container 为白色 */
.login-right {
  flex: 0 0 560px;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  position: relative;
}

/* Uiverse 风格登录卡片（absoluteSTrange）
   关键点：
   1. inset + 2px 实线边 + drop shadow 三重阴影叠加
   2. cubic-bezier(0.175, 0.885, 0.32, 1.275) 弹性过渡曲线
   3. hover 时圆角变大、阴影变深，呈现“悬浮、轻盈”的观感
   4. 背景是紫蓝渐变时需要加深阴影，才能让白卡明显“浮”出 */
.login-container {
  width: 100%;
  max-width: 420px;
  padding: 40px 32px 28px;
  background: #ffffff;
  border-radius: 18px;
  transition: border-radius 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              box-shadow 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  box-shadow: inset 0 -3em 3em rgba(102, 126, 234, 0.04),
              0 0 0 1px rgba(255, 255, 255, 0.5),
              0 0.8em 2.5em rgba(102, 126, 234, 0.35),
              0 0.3em 1em rgba(0, 0, 0, 0.18);
}

.login-container:hover {
  border-radius: 26px;
  transform: translateY(-3px);
  box-shadow: inset 0 -3em 3em rgba(102, 126, 234, 0.06),
              0 0 0 1px rgba(255, 255, 255, 0.6),
              0 1em 3.5em rgba(102, 126, 234, 0.45),
              0 0.4em 1.2em rgba(0, 0, 0, 0.22);
}

.form-header {
  text-align: center;
  margin-bottom: 36px;
}

.form-header h2 {
  font-size: 32px;
  font-weight: 700;
  color: #2c3e50;
  margin-bottom: 10px;
}

.form-header p {
  font-size: 16px;
  color: #95a5a6;
  font-weight: 500;
}

.login-form {
  margin-bottom: 24px;
}

.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 28px;
}

.login-btn {
  width: 100%;
  height: 50px;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 2px;
  border-radius: 10px;
  transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.login-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.35);
}

.demo-info {
  margin-top: 28px;
}

.demo-accounts {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 18px;
}

.demo-account-tag {
  width: 100%;
  justify-content: center;
  padding: 12px;
  font-size: 13px;
  cursor: pointer;
  user-select: none;
  transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              box-shadow 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              filter 0.3s ease;
}

.demo-account-tag:hover {
  transform: translateY(-2px);
  filter: brightness(1.05);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.25);
}

.demo-account-tag:active {
  transform: translateY(0);
  filter: brightness(0.98);
}

.footer-text {
  text-align: center;
  margin-top: 28px;
  padding-top: 22px;
  border-top: 1px solid #eee;
}

.footer-text p {
  font-size: 13px;
  color: #95a5a6;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .left-content {
    padding: 40px;
  }
  
  .login-right {
    flex: 0 0 480px;
  }
}

@media (max-width: 992px) {
  .login-left {
    display: none;
  }

  .login-right {
    flex: 1;
    /* 桌面/移动端同一套背景；白卡 .login-container 自己负责悬浮 */
    background: transparent;
  }
}

@media (max-width: 576px) {
  .login-right {
    padding: 20px;
  }
  
  .form-header h2 {
    font-size: 26px;
  }
  
  .login-btn {
    height: 45px;
    font-size: 16px;
  }
}
</style>