<template>
  <div class="login-wrapper">
    <!-- 背景 -->
    <div class="bg-grid"></div>
    <div class="glow glow-1"></div>
    <div class="glow glow-2"></div>
    <div class="glow glow-3"></div>
    <div class="login-layout">
      <!-- 左侧 -->
      <section class="login-left">
        <div class="brand">
          <div class="brand-logo">
            <img
                src="/logo/ghost-white.png"
                class="main-logo"
                alt="logo"
            />
          </div>
          <h1>知识管理系统</h1>
          <p>
            Knowledge Management Platform
          </p>
        </div>
        <div class="hero">
          <h2>
            Build Better Knowledge
          </h2>
          <p>
            企业级知识管理平台，支持团队协作、
            文档管理、数据分析、权限控制，
            打造现代化知识中台。
          </p>
        </div>
        <div class="feature-list">
          <div class="feature-item">
            <div class="feature-icon">
              <el-icon>
                <Document/>
              </el-icon>
            </div>
            <div>
              <h3>知识文档</h3>
              <span>统一管理企业文档</span>
            </div>
          </div>
          <div class="feature-item">
            <div class="feature-icon">
              <el-icon>
                <DataAnalysis/>
              </el-icon>
            </div>
            <div>
              <h3>数据分析</h3>
              <span>实时统计分析</span>
            </div>
          </div>
          <div class="feature-item">
            <div class="feature-icon">
              <el-icon>
                <Avatar/>
              </el-icon>
            </div>
            <div>
              <h3>团队协作</h3>
              <span>多人在线协同办公</span>
            </div>
          </div>
        </div>
      </section>
      <!-- 登录 -->
      <section class="login-right">
        <div class="login-card">
          <div class="card-header">
            <h2>
              欢迎回来 👋
            </h2>
            <p>
              登录您的账号继续使用
            </p>
          </div>
          <el-form
              ref="formRef"
              :model="loginForm"
              :rules="rules"
              class="login-form">
            <el-form-item prop="username">
              <el-input
                  v-model="loginForm.username"
                  size="large"
                  placeholder="请输入用户名"
                  clearable>
                <template #prefix>
                  <el-icon>
                    <User/>
                  </el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item prop="password">
              <el-input
                  v-model="loginForm.password"
                  size="large"
                  type="password"
                  show-password
                  placeholder="请输入密码"
                  @keyup.enter="handleLogin">
                <template #prefix>
                  <el-icon>
                    <Lock/>
                  </el-icon>
                </template>
              </el-input>
            </el-form-item>
            <div class="option">
              <el-checkbox v-model="rememberMe">记住密码</el-checkbox>
              <el-link :underline="false">忘记密码？</el-link>
            </div>
            <el-button
                class="login-btn"
                type="primary"
                :loading="loading"
                @click="handleLogin">登录系统
            </el-button>
          </el-form>
          <div class="divider">
            <span>测试账号</span>
          </div>
          <div class="demo-accounts">
            <el-tag
                v-for="acc in DEMO_ACCOUNTS"
                :key="acc.username"
                @click="fillAccount(acc)"
                effect="light"
                round>
              {{ acc.label }}
            </el-tag>
          </div>
          <div class="copyright">
            ©2026 Knowledge Platform
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
<script setup>
import {ref, reactive, onMounted} from 'vue'
import {useRouter, useRoute} from 'vue-router'
import {ElMessage} from 'element-plus'
import {User, Lock, Document, DataAnalysis, Avatar} from '@element-plus/icons-vue'
import {login} from '@/api/auth'
import {useAuthStore} from '@/store/modules/auth'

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
  {label: '管理员', username: 'admin', password: 'admin123', type: 'success'},
  {label: '用户', username: 'user', password: 'user123', type: 'info'}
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
    {required: true, message: '请输入用户名', trigger: 'blur'},
    {min: 3, max: 20, message: '用户名长度在3-20个字符', trigger: 'blur'}
  ],
  password: [
    {required: true, message: '请输入密码', trigger: 'blur'},
    {min: 6, max: 20, message: '密码长度在6-20个字符', trigger: 'blur'}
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

/******************************
 * 全局
 ******************************/
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.login-wrapper {
  position: relative;
  width: 100%;
  min-height: 100vh;
  overflow: hidden;
  background: radial-gradient(circle at 15% 15%, rgba(59, 130, 246, .18), transparent 28%),
  radial-gradient(circle at 90% 10%, rgba(124, 58, 237, .18), transparent 30%),
  radial-gradient(circle at 50% 100%, rgba(6, 182, 212, .12), transparent 35%),
  linear-gradient(
      135deg,
      #020617 0%,
      #0f172a 35%,
      #111827 70%,
      #1e293b 100%);
}

/******************************
 * 科技网格背景
 ******************************/
.bg-grid {
  position: absolute;
  inset: 0;
  background-image: linear-gradient(rgba(255, 255, 255, .04) 1px, transparent 1px),
  linear-gradient(90deg, rgba(255, 255, 255, .04) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, .8), transparent);
  opacity: .5;

}

/******************************
 * Glow
 ******************************/
.glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(130px);
  pointer-events: none;
}

.glow-1 {
  width: 420px;
  height: 420px;
  left: -120px;

  top: -120px;

  background: #2563eb;

  animation: float1 9s ease infinite alternate;

}

.glow-2 {

  width: 360px;

  height: 360px;

  right: -80px;

  top: 120px;

  background: #7c3aed;

  animation: float2 12s ease infinite alternate;

}

.glow-3 {

  width: 320px;

  height: 320px;

  bottom: -80px;

  left: 40%;

  background: #06b6d4;

  animation: float3 8s ease infinite alternate;

}

/******************************
 * 主布局
 ******************************/
.login-layout {

  position: relative;

  z-index: 2;

  width: 1600px;

  max-width: 92%;

  margin: auto;

  min-height: 100vh;

  display: flex;

  align-items: center;

  justify-content: space-between;

}

/******************************
 * 左侧
 ******************************/
.login-left {

  width: 52%;

  color: #fff;

}

.brand {

  margin-bottom: 70px;

}

.brand-logo {

  display: flex;

  align-items: center;

  gap: 20px;

  margin-bottom: 24px;

}

.main-logo {

  width: 90px;

  transition: .4s;

  filter: drop-shadow(0 0 20px rgba(99, 102, 241, .35));

}

.main-logo:hover {

  transform: rotate(-6deg) scale(1.05);

}

.brand h1 {

  font-size: 46px;

  font-weight: 700;

  letter-spacing: 2px;

}

.brand p {

  margin-top: 10px;

  color: #9ca3af;

  letter-spacing: 4px;

}

.hero {

  margin-bottom: 70px;

}

.hero h2 {

  font-size: 68px;

  line-height: 80px;

  font-weight: 800;

  background: linear-gradient(
      90deg,
      #fff,
      #8ec5ff,
      #b794f4);

  -webkit-background-clip: text;

  color: transparent;

}

.hero p {

  margin-top: 30px;

  width: 640px;

  color: #bfc8d7;

  line-height: 34px;

  font-size: 18px;

}

/******************************
 * Feature
 ******************************/
.feature-list {

  width: 700px;

  display: grid;

  grid-template-columns:repeat(2, 1fr);

  gap: 22px;

}

.feature-item {

  display: flex;

  align-items: center;

  gap: 18px;

  padding: 24px;

  border-radius: 24px;

  background: rgba(255, 255, 255, .06);

  border: 1px solid rgba(255, 255, 255, .08);

  backdrop-filter: blur(18px);

  transition: .35s;

}

.feature-item:hover {

  transform: translateY(-6px) scale(1.02);

  background: rgba(255, 255, 255, .09);

  box-shadow: 0 20px 45px rgba(0, 0, 0, .35);

}

.feature-icon {

  width: 58px;

  height: 58px;

  display: flex;

  align-items: center;

  justify-content: center;

  border-radius: 16px;

  background: linear-gradient(
      135deg,
      #3b82f6,
      #8b5cf6);

  font-size: 24px;

  color: #fff;

}

.feature-item h3 {

  font-size: 18px;

  margin-bottom: 8px;

}

.feature-item span {

  color: #cbd5e1;

  font-size: 14px;

}

/******************************
 * 动画
 ******************************/
@keyframes float1 {

  from {

    transform: translateY(-30px);

  }

  to {

    transform: translateY(20px);

  }

}

@keyframes float2 {

  from {

    transform: translateY(20px);

  }

  to {

    transform: translateY(-40px);

  }

}

@keyframes float3 {

  from {

    transform: translate(-20px, 20px);

  }

  to {

    transform: translate(30px, -20px);

  }

}

/***********************************
 * 登录区域
 ***********************************/
.login-right {

  width: 460px;

  display: flex;

  justify-content: center;

  align-items: center;

}

/***********************************
 * Glass Login Card
 ***********************************/
.login-card {

  position: relative;

  width: 100%;

  padding: 48px;

  border-radius: 30px;

  overflow: hidden;

  backdrop-filter: blur(30px);

  -webkit-backdrop-filter: blur(30px);

  background: linear-gradient(
      180deg,
      rgba(255, 255, 255, .10),
      rgba(255, 255, 255, .04)
  );

  border: 1px solid rgba(255, 255, 255, .12);

  box-shadow: 0 35px 80px rgba(0, 0, 0, .45),
  inset 0 1px 1px rgba(255, 255, 255, .18);

  animation: loginShow .8s ease;

}

.login-card::before {

  content: "";

  position: absolute;

  inset: 0;

  background: linear-gradient(
      135deg,
      rgba(255, 255, 255, .15),
      transparent 40%
  );

  pointer-events: none;

}

/***********************************
 * Header
 ***********************************/
.card-header {

  text-align: center;

  margin-bottom: 38px;

}

.card-header h2 {

  color: #fff;

  font-size: 34px;

  font-weight: 700;

  margin-bottom: 12px;

}

.card-header p {

  color: #cbd5e1;

  font-size: 15px;

}

/***********************************
 * Form
 ***********************************/
.login-form {

  width: 100%;

}

:deep(.el-form-item) {

  margin-bottom: 24px;

}

/***********************************
 * Input
 ***********************************/
:deep(.el-input__wrapper) {

  height: 54px;

  border-radius: 14px;

  background: rgba(255, 255, 255, .08);

  border: 1px solid rgba(255, 255, 255, .08);

  box-shadow: none;

  transition: .35s;

}

:deep(.el-input__inner) {

  color: #fff;

  font-size: 15px;

}

:deep(.el-input__inner::placeholder) {

  color: #94a3b8;

}

:deep(.el-input__prefix) {

  color: #9ca3af;

}

:deep(.el-input__wrapper:hover) {

  border-color: #5b8cff;

}

:deep(.el-input__wrapper.is-focus) {

  border-color: #5b8cff;

  box-shadow: 0 0 0 1px #5b8cff,
  0 0 25px rgba(91, 140, 255, .35);

}

/***********************************
 * option
 ***********************************/
.option {

  display: flex;

  justify-content: space-between;

  align-items: center;

  margin-bottom: 28px;

}

.option :deep(.el-checkbox) {

  color: #d1d5db;

}

.option :deep(.el-link) {

  color: #7dd3fc;

}

/***********************************
 * Login Button
 ***********************************/
.login-btn {

  width: 100%;

  height: 54px;

  border: none;

  border-radius: 14px;

  font-size: 16px;

  font-weight: 700;

  letter-spacing: 2px;

  background: linear-gradient(
      90deg,
      #3b82f6,
      #6366f1,
      #8b5cf6
  );

  transition: .35s;

}

.login-btn:hover {

  transform: translateY(-3px);

  box-shadow: 0 15px 40px rgba(99, 102, 241, .45);

}

.login-btn:active {

  transform: scale(.98);

}

/***********************************
 * Divider
 ***********************************/
.divider {

  margin: 36px 0 24px;

  text-align: center;

  position: relative;

}

.divider span {

  color: #94a3b8;

  padding: 0 18px;

  background: rgba(15, 23, 42, .75);

  position: relative;

  z-index: 2;

}

.divider::before {

  content: "";

  position: absolute;

  left: 0;

  right: 0;

  top: 50%;

  height: 1px;

  background: rgba(255, 255, 255, .08);

}

/***********************************
 * Demo Accounts
 ***********************************/
.demo-accounts {

  display: flex;

  justify-content: center;

  gap: 14px;

  flex-wrap: wrap;

}

.demo-accounts .el-tag {

  cursor: pointer;

  border: none;

  color: #fff;

  background: rgba(255, 255, 255, .08);

  transition: .3s;

}

.demo-accounts .el-tag:hover {

  transform: translateY(-3px);

  background: linear-gradient(
      90deg,
      #3b82f6,
      #8b5cf6
  );

}

/***********************************
 * Footer
 ***********************************/
.copyright {

  margin-top: 38px;

  text-align: center;

  color: #94a3b8;

  font-size: 13px;

}

/***********************************
 * Animation
 ***********************************/
@keyframes loginShow {

  0% {

    opacity: 0;

    transform: translateX(80px) scale(.94);

  }

  100% {

    opacity: 1;

    transform: none;

  }

}

/***********************************
 * Data Flow
 ***********************************/
.login-left {
  position: relative;
}

.login-left::before {

  content: "";

  position: absolute;

  left: -120px;

  top: 0;

  width: 120%;

  height: 100%;

  pointer-events: none;

  opacity: .35;

  background-image: linear-gradient(
      90deg,
      transparent,
      rgba(59, 130, 246, .9),
      transparent);

  background-size: 220px 2px;

  background-repeat: repeat-y;

  animation: dataFlow 9s linear infinite;

}

@keyframes dataFlow {

  from {

    background-position: -300px 0;

  }

  to {

    background-position: 1600px 0;

  }

}

/***********************************
 * Logo Animation
 ***********************************/
.main-logo {

  animation: logoFloat 6s ease-in-out infinite;

}

@keyframes logoFloat {

  0% {

    transform: translateY(0);

  }

  50% {

    transform: translateY(-8px);

  }

  100% {

    transform: translateY(0);

  }

}

/***********************************
 * Hero
 ***********************************/
.hero {

  animation: heroShow 1.2s ease;

}

@keyframes heroShow {

  from {

    opacity: 0;

    transform: translateX(-60px);

  }

  to {

    opacity: 1;

    transform: none;

  }

}

/***********************************
 * Feature Card Animation
 ***********************************/
.feature-item:nth-child(1) {

  animation: floatCard 5s ease infinite;

}

.feature-item:nth-child(2) {

  animation: floatCard 5s ease infinite .5s;

}

.feature-item:nth-child(3) {

  animation: floatCard 5s ease infinite 1s;

}

.feature-item:nth-child(4) {

  animation: floatCard 5s ease infinite 1.5s;

}

@keyframes floatCard {

  0% {

    transform: translateY(0);

  }

  50% {

    transform: translateY(-8px);

  }

  100% {

    transform: translateY(0);

  }

}

/***********************************
 * Login Card Hover
 ***********************************/
.login-card:hover {

  transform: translateY(-6px);

  transition: .4s;

  box-shadow: 0 40px 90px rgba(0, 0, 0, .55),
  0 0 80px rgba(99, 102, 241, .15);

}

/***********************************
 * Input Icon
 ***********************************/
:deep(.el-input__prefix) {

  transition: .35s;

}

:deep(.el-input__wrapper.is-focus .el-input__prefix) {

  color: #60a5fa;

}

/***********************************
 * Scroll Animation
 ***********************************/
.feature-item {

  animation-fill-mode: both;

}

/***********************************
 * Copyright
 ***********************************/
.copyright {

  opacity: .7;

  transition: .35s;

}

.copyright:hover {

  opacity: 1;

}

/***********************************
 * Responsive
 ***********************************/
@media (max-width: 1400px) {

  .login-layout {

    width: 95%;

  }

  .hero h2 {

    font-size: 52px;

    line-height: 62px;

  }

  .feature-list {

    width: 100%;

  }

}

@media (max-width: 1100px) {

  .login-layout {

    flex-direction: column;

    justify-content: center;

    gap: 50px;

    padding: 50px 0;

  }

  .login-left {

    width: 100%;

    text-align: center;

  }

  .hero p {

    width: 100%;

  }

  .feature-list {

    width: 100%;

  }

  .login-right {

    width: 480px;

  }

}

@media (max-width: 768px) {

  .login-right {

    width: 95%;

  }

  .hero {

    display: none;

  }

  .feature-list {

    grid-template-columns:1fr;

  }

  .brand h1 {

    font-size: 34px;

  }

}

/***********************************
 * Smooth
 ***********************************/
* {

  transition: color .3s,
  background .3s,
  border-color .3s,
  box-shadow .3s,
  transform .3s;

}
</style>
