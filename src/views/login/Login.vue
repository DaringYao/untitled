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
          <el-divider content-position="center">测试账号</el-divider>
          <div class="demo-accounts">
            <el-tag type="success" effect="plain">管理员：admin / admin123</el-tag>
            <el-tag type="info" effect="plain">用户：user / user123</el-tag>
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
.login-wrapper {
  display: flex;
  min-height: 100vh;
  width: 100%;
  overflow: hidden;
}

/* 左侧装饰区域 */
.login-left {
  flex: 1;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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
  margin-bottom: 80px;
  text-align: center;
}

.main-logo {
  width: 180px;
  height: auto;
  margin-bottom: 30px;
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
  font-size: 42px;
  font-weight: 700;
  margin-bottom: 15px;
  text-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.system-desc {
  font-size: 18px;
  opacity: 0.9;
  letter-spacing: 2px;
}

.feature-list {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 20px;
  background: rgba(255, 255, 255, 0.1);
  padding: 25px;
  border-radius: 15px;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.feature-item:hover {
  background: rgba(255, 255, 255, 0.15);
  transform: translateX(10px);
}

.feature-icon {
  font-size: 40px;
  color: white;
  background: rgba(255, 255, 255, 0.2);
  padding: 15px;
  border-radius: 12px;
}

.feature-text h3 {
  font-size: 20px;
  margin-bottom: 8px;
  font-weight: 600;
}

.feature-text p {
  font-size: 14px;
  opacity: 0.85;
}

/* 右侧登录区域 */
.login-right {
  flex: 0 0 550px;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  box-shadow: -10px 0 30px rgba(0, 0, 0, 0.1);
}

.login-container {
  width: 100%;
  max-width: 420px;
}

.form-header {
  text-align: center;
  margin-bottom: 45px;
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
  margin-bottom: 30px;
}

.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.login-btn {
  width: 100%;
  height: 50px;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 2px;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.login-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
}

.demo-info {
  margin-top: 40px;
}

.demo-accounts {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 20px;
}

.demo-accounts .el-tag {
  width: 100%;
  justify-content: center;
  padding: 12px;
  font-size: 13px;
}

.footer-text {
  text-align: center;
  margin-top: 40px;
  padding-top: 30px;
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
  }
  
  .login-wrapper {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  }
  
  .login-right {
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    box-shadow: none;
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