<template>
  <div class="system-settings">
    <el-card class="settings-card">
      <template #header>
        <div class="card-header">
          <span>系统设置</span>
        </div>
      </template>
      
      <el-tabs v-model="activeTab">
        <!-- 基本设置 -->
        <el-tab-pane label="基本设置" name="basic">
          <el-form :model="basicForm" label-width="120px" style="max-width: 600px;">
            <el-form-item label="系统名称">
              <el-input v-model="basicForm.systemName" placeholder="请输入系统名称" />
            </el-form-item>
            <el-form-item label="系统描述">
              <el-input 
                v-model="basicForm.systemDesc" 
                type="textarea" 
                :rows="3"
                placeholder="请输入系统描述" 
              />
            </el-form-item>
            <el-form-item label="系统Logo">
              <el-upload
                class="logo-uploader"
                action="/api/upload"
                :show-file-list="false"
                :on-success="handleLogoSuccess"
              >
                <img v-if="basicForm.logo" :src="basicForm.logo" class="logo-preview" />
                <el-icon v-else class="logo-uploader-icon"><Plus /></el-icon>
              </el-upload>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveBasicSettings" :loading="loading">保存设置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        
        <!-- 安全设置 -->
        <el-tab-pane label="安全设置" name="security">
          <el-form :model="securityForm" label-width="120px" style="max-width: 600px;">
            <el-form-item label="登录失败次数">
              <el-input-number 
                v-model="securityForm.maxLoginAttempts" 
                :min="3" 
                :max="10" 
              />
              <span class="form-tip">次后锁定账号</span>
            </el-form-item>
            <el-form-item label="锁定时长">
              <el-input-number 
                v-model="securityForm.lockDuration" 
                :min="15" 
                :max="120" 
              />
              <span class="form-tip">分钟</span>
            </el-form-item>
            <el-form-item label="Token有效期">
              <el-select v-model="securityForm.tokenExpire" style="width: 200px;">
                <el-option label="12小时" :value="12" />
                <el-option label="24小时" :value="24" />
                <el-option label="7天" :value="168" />
                <el-option label="30天" :value="720" />
              </el-select>
            </el-form-item>
            <el-form-item label="双因素认证">
              <el-switch v-model="securityForm.enable2FA" />
              <span class="form-tip">启用后登录需要验证码</span>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveSecuritySettings" :loading="loading">保存设置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        
        <!-- 通知设置 -->
        <el-tab-pane label="通知设置" name="notification">
          <el-form :model="notificationForm" label-width="120px" style="max-width: 600px;">
            <el-form-item label="邮件通知">
              <el-switch v-model="notificationForm.enableEmail" />
            </el-form-item>
            <el-form-item label="系统通知">
              <el-switch v-model="notificationForm.enableSystem" />
            </el-form-item>
            <el-form-item label="通知频率">
              <el-radio-group v-model="notificationForm.frequency">
                <el-radio :label="'realtime'">实时</el-radio>
                <el-radio :label="'daily'">每日汇总</el-radio>
                <el-radio :label="'weekly'">每周汇总</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveNotificationSettings" :loading="loading">保存设置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        
        <!-- 备份设置 -->
        <el-tab-pane label="备份设置" name="backup">
          <el-form :model="backupForm" label-width="120px" style="max-width: 600px;">
            <el-form-item label="自动备份">
              <el-switch v-model="backupForm.enableAutoBackup" />
            </el-form-item>
            <el-form-item label="备份频率">
              <el-select v-model="backupForm.frequency" style="width: 200px;">
                <el-option label="每天" :value="'daily'" />
                <el-option label="每周" :value="'weekly'" />
                <el-option label="每月" :value="'monthly'" />
              </el-select>
            </el-form-item>
            <el-form-item label="保留份数">
              <el-input-number 
                v-model="backupForm.retentionCount" 
                :min="1" 
                :max="30" 
              />
              <span class="form-tip">份</span>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveBackupSettings" :loading="loading">保存设置</el-button>
              <el-button @click="backupNow" :disabled="loading">立即备份</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { 
  getSystemSettings, 
  saveSystemSettings,
  saveSettingsByGroup 
} from '@/api/system'

const activeTab = ref('basic')
const loading = ref(false)

// 基本设置
const basicForm = ref({
  systemName: '知识管理系统',
  systemDesc: 'Knowledge Management System',
  logo: ''
})

// 安全设置
const securityForm = ref({
  maxLoginAttempts: 5,
  lockDuration: 30,
  tokenExpire: 24,
  enable2FA: false
})

// 通知设置
const notificationForm = ref({
  enableEmail: true,
  enableSystem: true,
  frequency: 'realtime'
})

// 备份设置
const backupForm = ref({
  enableAutoBackup: false,
  frequency: 'daily',
  retentionCount: 7
})

// 保存基本设置
const saveBasicSettings = async () => {
  try {
    loading.value = true
    await saveSettingsByGroup('basic', basicForm.value)
    ElMessage.success('基本设置已保存')
  } catch (error) {
    console.error('保存基本设置失败:', error)
    ElMessage.error('保存失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 保存安全设置
const saveSecuritySettings = async () => {
  try {
    loading.value = true
    await saveSettingsByGroup('security', securityForm.value)
    ElMessage.success('安全设置已保存')
  } catch (error) {
    console.error('保存安全设置失败:', error)
    ElMessage.error('保存失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 保存通知设置
const saveNotificationSettings = async () => {
  try {
    loading.value = true
    await saveSettingsByGroup('notification', notificationForm.value)
    ElMessage.success('通知设置已保存')
  } catch (error) {
    console.error('保存通知设置失败:', error)
    ElMessage.error('保存失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 保存备份设置
const saveBackupSettings = async () => {
  try {
    loading.value = true
    await saveSettingsByGroup('backup', backupForm.value)
    ElMessage.success('备份设置已保存')
  } catch (error) {
    console.error('保存备份设置失败:', error)
    ElMessage.error('保存失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 保存所有设置
const saveAllSettings = async () => {
  try {
    loading.value = true
    await saveSystemSettings({
      basic: basicForm.value,
      security: securityForm.value,
      notification: notificationForm.value,
      backup: backupForm.value
    })
    ElMessage.success('所有设置已保存')
  } catch (error) {
    console.error('保存所有设置失败:', error)
    ElMessage.error('保存失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

// 立即备份
const backupNow = async () => {
  try {
    await ElMessageBox.confirm('确定要立即备份吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    loading.value = true
  } catch (error) {
    if (error !== 'cancel') {
      console.error('创建备份失败:', error)
      ElMessage.error('备份创建失败')
    }
  } finally {
    loading.value = false
  }
}

// Logo 上传成功
const handleLogoSuccess = (response, file) => {
  basicForm.value.logo = response.url
  ElMessage.success('Logo 上传成功')
}

// 加载系统设置
const loadSettings = async () => {
  try {
    loading.value = true
    const response = await getSystemSettings()
    
    if (response) {
      const { basic, security, notification, backup } = response
      
      // 填充基本设置
      if (basic) {
        basicForm.value = {
          systemName: basic.systemName || '知识管理系统',
          systemDesc: basic.systemDesc || 'Knowledge Management System',
          logo: basic.logo || ''
        }
      }
      
      // 填充安全设置
      if (security) {
        securityForm.value = {
          maxLoginAttempts: security.maxLoginAttempts || 5,
          lockDuration: security.lockDuration || 30,
          tokenExpire: security.tokenExpire || 24,
          enable2FA: security.enable2FA || false
        }
      }
      
      // 填充通知设置
      if (notification) {
        notificationForm.value = {
          enableEmail: notification.enableEmail !== undefined ? notification.enableEmail : true,
          enableSystem: notification.enableSystem !== undefined ? notification.enableSystem : true,
          frequency: notification.frequency || 'realtime'
        }
      }
      
      // 填充备份设置
      if (backup) {
        backupForm.value = {
          enableAutoBackup: backup.enableAutoBackup !== undefined ? backup.enableAutoBackup : false,
          frequency: backup.frequency || 'daily',
          retentionCount: backup.retentionCount || 7
        }
      }
    }
  } catch (error) {
    console.warn('加载系统设置失败:', error.message)
    // 静默失败，使用默认配置
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadSettings()
})
</script>

<style scoped>
.system-settings {
  padding: 20px;
}

.settings-card {
  max-width: 1200px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 18px;
  font-weight: 600;
}

.form-tip {
  margin-left: 10px;
  color: #909399;
  font-size: 14px;
}

.logo-uploader {
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
}

.logo-uploader:hover {
  border-color: #409eff;
}

.logo-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 100px;
  height: 100px;
  text-align: center;
  line-height: 100px;
}

.logo-preview {
  width: 100px;
  height: 100px;
  display: block;
  object-fit: cover;
}
</style>
