<template>
  <div class="department-container">
    <el-row :gutter="20">
      <!-- 左侧：部门树 -->
      <el-col :span="6">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>部门列表</span>
              <div class="header-actions">
                <el-button size="small" @click="expandAll">
                  <el-icon><ArrowDown /></el-icon>
                  展开全部
                </el-button>
                <el-button size="small" @click="collapseAll">
                  <el-icon><ArrowRight /></el-icon>
                  折叠全部
                </el-button>
                <el-button type="primary" size="small" @click="handleAdd(null)">
                  <el-icon><Plus /></el-icon>
                  新增
                </el-button>
              </div>
            </div>
          </template>
          
          <el-tree
            ref="treeRef"
            :data="deptTree"
            :props="treeProps"
            node-key="id"
            default-expand-all
            highlight-current
            :expand-on-click-node="false"
            @node-click="handleNodeClick"
          >
            <template #default="{ node, data }">
              <span class="custom-tree-node">
                <span class="node-label">
                  <el-icon><OfficeBuilding /></el-icon>
                  {{ node.label }}
                </span>
                <span class="node-actions">
                  <el-tooltip content="添加子部门" placement="top">
                    <el-button link type="primary" size="small" @click.stop="handleAdd(data)">
                      <el-icon><Plus /></el-icon>
                    </el-button>
                  </el-tooltip>
                  <el-tooltip content="编辑" placement="top">
                    <el-button link type="primary" size="small" @click.stop="handleEdit(data)">
                      <el-icon><Edit /></el-icon>
                    </el-button>
                  </el-tooltip>
                  <el-tooltip content="删除" placement="top">
                    <el-button link type="danger" size="small" @click.stop="handleDelete(data)">
                      <el-icon><Delete /></el-icon>
                    </el-button>
                  </el-tooltip>
                </span>
              </span>
            </template>
          </el-tree>
        </el-card>
      </el-col>

      <!-- 右侧：部门信息 + 用户列表 -->
      <el-col :span="18">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>{{ selectedNode ? selectedNode.name : '部门信息' }}</span>
            </div>
          </template>
          
          <el-tabs v-model="activeTab" type="border-card">
            <!-- Tab 1: 部门信息 -->
            <el-tab-pane label="部门信息" name="info">
              <div v-if="!selectedNode && !isEdit" class="empty-tip">
                <el-empty description="请选择或新增部门" />
              </div>
              <el-form v-else :model="form" :rules="rules" ref="formRef" label-width="100px" style="max-width: 600px">
                <el-form-item label="上级部门" prop="parentId">
                  <el-tree-select
                    v-model="form.parentId"
                    :data="deptTree"
                    :props="treeProps"
                    node-key="id"
                    check-strictly
                    placeholder="请选择上级部门（不选则为顶级部门）"
                    clearable
                    style="width: 100%"
                  />
                </el-form-item>
                
                <el-form-item label="部门名称" prop="name">
                  <el-input v-model="form.name" placeholder="请输入部门名称" />
                </el-form-item>
                
                <el-form-item label="部门编码" prop="code">
                  <el-input v-model="form.code" placeholder="请输入部门编码" :disabled="isEdit" />
                </el-form-item>
                
                <el-form-item label="部门描述" prop="description">
                  <el-input 
                    v-model="form.description" 
                    type="textarea" 
                    :rows="4"
                    placeholder="请输入部门描述" 
                  />
                </el-form-item>
                
                <el-form-item>
                  <el-button type="primary" @click="submitForm" :loading="submitLoading">
                    {{ submitLoading ? '提交中...' : '提交' }}
                  </el-button>
                  <el-button @click="resetForm">重置</el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>
            
            <!-- Tab 2: 部门用户 -->
            <el-tab-pane label="部门用户" name="users">
              <div v-if="!selectedNode" class="empty-tip">
                <el-empty description="请先选择部门" />
              </div>
              <div v-else>
                <div class="user-list-header">
                  <span>共 {{ userList.length }} 个用户</span>
                  <el-button type="primary" size="small" @click="openAddUserDialog">
                    <el-icon><Plus /></el-icon>
                    添加用户
                  </el-button>
                </div>
                <ghost-table
                  :data="userList"
                  :columns="userListColumns"
                  :loading="userLoading"
                  :border="true"
                  :stripe="true"
                  :pagination="false"
                  :row-key="'id'"
                  empty-text="该部门暂无用户"
                  @action-click="onUserListAction"
                >
                  <template #column-positionNames="{ row }">
                    <el-button type="primary" link @click="openPositionDialog(row)">
                      {{ row.positionNames || '配置岗位' }}
                    </el-button>
                  </template>
                  <template #column-actions="{ row }">
                    <el-button
                      v-permission="'dept:removeUser'"
                      type="danger"
                      link
                      size="small"
                      @click="onUserListAction({ action: 'remove', row })"
                    >
                      移除
                    </el-button>
                  </template>
                </ghost-table>
              </div>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
    </el-row>

    <!-- 岗位配置弹窗 -->
    <el-dialog
      v-model="positionDialogVisible"
      title="配置岗位"
      width="500px"
      @close="handlePositionDialogClose"
    >
      <div v-if="currentUser" class="position-dialog-content">
        <div class="user-info">
          <el-descriptions :column="1" border>
            <el-descriptions-item label="用户名">{{ currentUser.username }}</el-descriptions-item>
            <el-descriptions-item label="邮箱">{{ currentUser.email || '-' }}</el-descriptions-item>
            <el-descriptions-item label="手机">{{ currentUser.phone || '-' }}</el-descriptions-item>
          </el-descriptions>
        </div>
        
        <div class="position-select">
          <div class="label">选择岗位：</div>
          <el-select
            v-model="selectedPositionIds"
            placeholder="请选择岗位"
            multiple
            collapse-tags
            collapse-tags-tooltip
            style="width: 100%"
          >
            <el-option
              v-for="pos in deptPositionList"
              :key="pos.id"
              :label="pos.name"
              :value="pos.id"
            />
          </el-select>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="positionDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSavePosition" :loading="positionSaving">
          {{ positionSaving ? '保存中...' : '保存' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 添加用户弹窗 -->
    <el-dialog
      v-model="addUserDialogVisible"
      title="添加用户到部门"
      width="600px"
      @close="handleAddUserDialogClose"
    >
      <div class="add-user-content">
        <div class="search-bar">
          <el-input
            v-model="userSearchKeyword"
            placeholder="搜索用户名、邮箱或手机"
            clearable
            @input="handleSearchUsers"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>
        
        <ghost-table
          :data="availableUsers"
          :columns="availableUserColumns"
          :loading="searchingUsers"
          :selection="true"
          :border="true"
          :stripe="true"
          :pagination="false"
          max-height="400"
          style="width: 100%; margin-top: 16px"
          @selection-change="(rows) => (selectedUsersToAdd = rows.map(r => r.id))"
        />
        
        <div class="selected-info" v-if="selectedUsersToAdd.length > 0">
          已选择 {{ selectedUsersToAdd.length }} 个用户
        </div>
      </div>
      
      <template #footer>
        <el-button @click="addUserDialogVisible = false">取消</el-button>
        <el-button 
          type="primary" 
          @click="handleAddUsersToDepartment" 
          :loading="addingUsers"
          :disabled="selectedUsersToAdd.length === 0"
        >
          {{ addingUsers ? '添加中...' : `添加 (${selectedUsersToAdd.length})` }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, OfficeBuilding, ArrowDown, ArrowRight, Search } from '@element-plus/icons-vue'
import { 
  getDepartmentList, 
  createDepartment, 
  updateDepartment, 
  deleteDepartment,
  checkDepartmentCode 
} from '@/api/department'
import { getUserList, updateUser, getAllUsers } from '@/api/user'
import { getAllPositions, getPositionsByDept } from '@/api/position'

// 树形配置
const treeProps = {
  children: 'children',
  label: 'name'
}

const deptTree = ref([])
const treeRef = ref(null)  // 树形组件引用
const formRef = ref(null)
const submitLoading = ref(false)
const isEdit = ref(false)
const selectedNode = ref(null)  // 当前选中的节点
const activeTab = ref('info')  // 当前激活的 Tab
const userList = ref([])  // 部门用户列表
const userLoading = ref(false)  // 用户列表加载状态
const positionList = ref([])  // 所有岗位列表
const deptPositionList = ref([])  // 当前部门的岗位列表

// 岗位配置弹窗
const positionDialogVisible = ref(false)
const currentUser = ref(null)
const selectedPositionIds = ref([])
const positionSaving = ref(false)

// 添加用户弹窗
const addUserDialogVisible = ref(false)
const userSearchKeyword = ref('')
const availableUsers = ref([])  // 可添加的用户列表
const searchingUsers = ref(false)
const selectedUsersToAdd = ref([])  // 选中的要添加的用户
const addingUsers = ref(false)
const allUsersList = ref([])  // 所有用户列表（用于搜索）

// 部门用户列表列定义
const userListColumns = [
  { prop: 'username', label: '用户名', width: 150 },
  { prop: 'email', label: '邮箱', width: 200 },
  { prop: 'phone', label: '手机', width: 150 },
  { prop: 'positionNames', label: '岗位', minWidth: 300 },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    type: 'tag',
    tagMap: {
      1: { type: 'success', text: '启用' },
      0: { type: 'danger', text: '禁用' }
    }
  },
  {
    prop: 'createdAt',
    label: '创建时间',
    width: 180,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  {
    label: '操作',
    width: 100,
    fixed: 'right',
    type: 'actions',
    actions: [
      { key: 'remove', text: '移除', type: 'danger', permission: 'dept:removeUser' }
    ]
  }
]

// 可添加用户列定义
const availableUserColumns = [
  { prop: 'username', label: '用户名', width: 150 },
  { prop: 'email', label: '邮箱', width: 200 },
  { prop: 'phone', label: '手机', width: 150 },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    type: 'tag',
    tagMap: {
      1: { type: 'success', text: '启用' },
      0: { type: 'danger', text: '禁用' }
    }
  }
]

// 部门用户列表操作事件
function onUserListAction({ action, row }) {
  if (action === 'remove') {
    handleRemoveUser(row)
  }
}

const form = reactive({
  id: null,
  name: '',
  code: '',
  parentId: null,
  description: ''
})

const rules = {
  name: [
    { required: true, message: '请输入部门名称', trigger: 'blur' },
    { min: 2, max: 50, message: '长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入部门编码', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9_]+$/, message: '编码只能包含字母、数字和下划线', trigger: 'blur' },
    { min: 2, max: 50, message: '长度在 2 到 50 个字符', trigger: 'blur' }
  ]
}

// 辅助函数：根据 ID 查找节点
const findNodeById = (nodes, id) => {
  for (const node of nodes) {
    if (node.id === id) return node
    if (node.children) {
      const found = findNodeById(node.children, id)
      if (found) return found
    }
  }
  return null
}

// 加载部门树
const loadDeptTree = async () => {
  try {
    const res = await getDepartmentList()
    deptTree.value = res || []
  } catch (error) {
    ElMessage.error('加载部门树失败: ' + error.message)
  }
}

// 展开全部节点
const expandAll = () => {
  if (treeRef.value) {
    const expandNode = (data) => {
      data.forEach(item => {
        treeRef.value.store.nodesMap[item.id].expanded = true
        if (item.children && item.children.length > 0) {
          expandNode(item.children)
        }
      })
    }
    expandNode(deptTree.value)
  }
}

// 折叠全部节点
const collapseAll = () => {
  if (treeRef.value) {
    const collapseNode = (data) => {
      data.forEach(item => {
        treeRef.value.store.nodesMap[item.id].expanded = false
        if (item.children && item.children.length > 0) {
          collapseNode(item.children)
        }
      })
    }
    collapseNode(deptTree.value)
  }
}

// 加载岗位列表
const loadPositionList = async () => {
  try {
    const res = await getAllPositions()
    positionList.value = res || []
  } catch (error) {
    console.error('加载岗位列表失败:', error)
    positionList.value = []
  }
}

// 加载部门岗位列表
const loadDeptPositions = async (departmentId) => {
  try {
    const res = await getPositionsByDept(departmentId)
    deptPositionList.value = res || []
  } catch (error) {
    console.error('加载部门岗位列表失败:', error)
    deptPositionList.value = []
  }
}

// 岗位变更
const handlePositionChange = async (user) => {
  try {
    // 取第一个岗位作为主岗位
    const mainPositionId = user.positionIds && user.positionIds.length > 0 
      ? user.positionIds[0] 
      : null
    
    await updateUser(user.id, {
      positionId: mainPositionId
    })
    ElMessage.success('岗位更新成功')
  } catch (error) {
    ElMessage.error('岗位更新失败: ' + error.message)
    // 恢复原来的值
    loadDepartmentUsers(selectedNode.value.id)
  }
}

// 打开岗位配置弹窗
const openPositionDialog = (user) => {
  currentUser.value = user
  // 将用户的岗位ID转换为数组
  selectedPositionIds.value = user.positionIds || []
  positionDialogVisible.value = true
}

// 关闭岗位配置弹窗
const handlePositionDialogClose = () => {
  currentUser.value = null
  selectedPositionIds.value = []
}

// 保存岗位配置
const handleSavePosition = async () => {
  if (!currentUser.value) return
  
  positionSaving.value = true
  try {
    // TODO: 调用后端API保存用户岗位关联
    // 目前先更新本地数据
    const positionNames = selectedPositionIds.value
      .map(id => {
        const pos = deptPositionList.value.find(p => p.id === id)
        return pos ? pos.name : ''
      })
      .filter(name => name)
    
    // 更新用户列表中的岗位信息
    const userIndex = userList.value.findIndex(u => u.id === currentUser.value.id)
    if (userIndex !== -1) {
      userList.value[userIndex].positionIds = selectedPositionIds.value
      userList.value[userIndex].positionNames = positionNames.join(', ')
    }
    
    ElMessage.success('岗位配置已保存')
    positionDialogVisible.value = false
  } catch (error) {
    ElMessage.error('保存失败: ' + error.message)
  } finally {
    positionSaving.value = false
  }
}

// 节点点击 - 加载到右侧表单
const handleNodeClick = async (data) => {
  console.log('========== 点击树节点 ==========')
  console.log('data:', data)
  console.log('data.id:', data.id)
  console.log('data.name:', data.name)
  
  selectedNode.value = data
  isEdit.value = true
  form.id = data.id
  form.name = data.name
  form.code = data.code
  form.parentId = data.parentId === 0 ? null : data.parentId
  form.description = data.description || ''
  activeTab.value = 'info'  // 切换到部门信息 Tab
  
  console.log('selectedNode:', selectedNode.value)
  console.log('form:', form)
  console.log('activeTab:', activeTab.value)
  
  // 加载部门用户列表
  loadDepartmentUsers(data.id)
  
  // 加载部门岗位列表
  await loadDeptPositions(data.id)
}

// 编辑 - 与节点点击相同
const handleEdit = (data) => {
  handleNodeClick(data)
}

// 加载部门用户列表
const loadDepartmentUsers = async (departmentId) => {
  userLoading.value = true
  try {
    const res = await getUserList({
      departmentId: departmentId,
      pageNum: 1,
      pageSize: 1000  // 加载所有用户
    })
    console.log('加载部门用户 - 响应数据:', res)
    console.log('加载部门用户 - records:', res?.records)
    
    // 处理用户数据，将 positionId 转换为 positionIds 数组
    userList.value = (res?.records || []).map(user => {
      // 如果有岗位信息，生成岗位名称
      const positionNames = user.positionName ? [user.positionName] : []
      return {
        ...user,
        positionIds: user.positionId ? [user.positionId] : [],
        positionNames: positionNames.join(', ')
      }
    })
  } catch (error) {
    console.error('加载用户列表失败:', error)
    ElMessage.error('加载用户列表失败: ' + error.message)
    userList.value = []
  } finally {
    userLoading.value = false
  }
}

// 新增
const handleAdd = (parentData) => {
  selectedNode.value = null  // 清除选中状态
  resetForm()
  if (parentData) {
    form.parentId = parentData.id
  }
}

// 删除
const handleDelete = async (data) => {
  try {
    // 检查是否有子部门
    const hasChildren = data.children && data.children.length > 0
    if (hasChildren) {
      ElMessage.warning('请先删除子部门')
      return
    }
    
    // 检查是否有用户
    if (userList.value.length > 0 && selectedNode.value?.id === data.id) {
      ElMessage.warning('请先移除部门下的所有用户')
      return
    }
    
    await ElMessageBox.confirm(
      `确认删除部门 "${data.name}" 吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await deleteDepartment(data.id)
    ElMessage.success('删除成功')
    await loadDeptTree()
    
    // 如果删除的是当前选中的部门，重置表单
    if (selectedNode.value?.id === data.id) {
      resetForm()
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败: ' + (error.message || '未知错误'))
    }
  }
}

// 提交表单
const submitForm = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        // 检查编码是否已存在
        if (!isEdit.value) {
          const exists = await checkDepartmentCode(form.code)
          if (exists) {
            ElMessage.error('部门编码已存在')
            submitLoading.value = false
            return
          }
        }
        
        if (isEdit.value) {
          await updateDepartment(form.id, form)
          ElMessage.success('更新成功')
        } else {
          await createDepartment(form)
          ElMessage.success('创建成功')
        }
        
        await loadDeptTree()
        
        // 如果是编辑模式，重新选中该节点
        if (isEdit.value && form.id) {
          // 重新加载后，找到并选中该节点
          setTimeout(() => {
            const updatedNode = findNodeById(deptTree.value, form.id)
            if (updatedNode) {
              selectedNode.value = updatedNode
              // 重新加载部门用户和岗位
              loadDepartmentUsers(form.id)
              loadDeptPositions(form.id)
            }
          }, 100)
        } else {
          // 新增模式，重置表单
          resetForm()
        }
      } catch (error) {
        ElMessage.error('操作失败: ' + (error.message || '未知错误'))
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// 重置表单
const resetForm = () => {
  isEdit.value = false
  selectedNode.value = null  // 清除选中状态
  activeTab.value = 'info'  // 重置到信息 Tab
  userList.value = []  // 清空用户列表
  form.id = null
  form.name = ''
  form.code = ''
  form.parentId = null
  form.description = ''
  if (formRef.value) {
    formRef.value.resetFields()
  }
}

// 加载所有用户（用于添加用户到部门）
const loadAllUsers = async () => {
  try {
    const res = await getAllUsers()
    allUsersList.value = res || []
  } catch (error) {
    console.error('加载用户列表失败:', error)
    allUsersList.value = []
  }
}

// 打开添加用户弹窗
const openAddUserDialog = async () => {
  addUserDialogVisible.value = true
  userSearchKeyword.value = ''
  selectedUsersToAdd.value = []
  
  // 加载所有用户
  if (allUsersList.value.length === 0) {
    await loadAllUsers()
  }
  
  // 过滤掉已经在该部门的用户
  filterAvailableUsers()
}

// 过滤可添加的用户（排除已在部门的用户）
const filterAvailableUsers = () => {
  const currentUserIds = new Set(userList.value.map(u => u.id))
  availableUsers.value = allUsersList.value.filter(u => !currentUserIds.has(u.id))
}

// 搜索用户
const handleSearchUsers = () => {
  if (!userSearchKeyword.value) {
    filterAvailableUsers()
    return
  }
  
  const keyword = userSearchKeyword.value.toLowerCase()
  availableUsers.value = allUsersList.value.filter(u => {
    // 排除已在部门的用户
    const currentUserIds = new Set(userList.value.map(u => u.id))
    if (currentUserIds.has(u.id)) return false
    
    // 搜索匹配
    return (
      (u.username && u.username.toLowerCase().includes(keyword)) ||
      (u.email && u.email.toLowerCase().includes(keyword)) ||
      (u.phone && u.phone.includes(keyword))
    )
  })
}

// 关闭添加用户弹窗
const handleAddUserDialogClose = () => {
  userSearchKeyword.value = ''
  availableUsers.value = []
  selectedUsersToAdd.value = []
}

// 添加用户到部门
const handleAddUsersToDepartment = async () => {
  if (selectedUsersToAdd.value.length === 0 || !selectedNode.value) return
  
  addingUsers.value = true
  try {
    // TODO: 调用后端API批量添加用户到部门
    // 目前先更新本地数据
    const usersToAdd = selectedUsersToAdd.value.map(userId => {
      return allUsersList.value.find(u => u.id === userId)
    }).filter(Boolean)
    
    // 添加到用户列表
    userList.value.push(...usersToAdd)
    
    ElMessage.success(`成功添加 ${usersToAdd.length} 个用户到部门`)
    addUserDialogVisible.value = false
  } catch (error) {
    ElMessage.error('添加用户失败: ' + error.message)
  } finally {
    addingUsers.value = false
  }
}

// 从部门移除用户
const handleRemoveUser = async (user) => {
  try {
    await ElMessageBox.confirm(
      `确认从部门 "${selectedNode.value.name}" 移除用户 "${user.username}" 吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // TODO: 调用后端API移除用户部门关联
    // 目前先更新本地数据
    userList.value = userList.value.filter(u => u.id !== user.id)
    
    ElMessage.success('移除成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('移除失败: ' + error.message)
    }
  }
}

onMounted(() => {
  loadDeptTree()
  loadPositionList()
})
</script>

<style scoped>
.department-container {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.custom-tree-node {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  padding-right: 8px;
}

.node-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: background-color 0.2s;
  flex: 1;
}

.node-label:hover {
  background-color: #f5f7fa;
}

.node-actions {
  display: none;
}

.custom-tree-node:hover .node-actions {
  display: inline-block;
}

.empty-tip {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 300px;
}

.user-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  font-size: 14px;
  color: #606266;
}

.position-dialog-content {
  .user-info {
    margin-bottom: 20px;
  }
  
  .position-select {
    .label {
      font-size: 14px;
      font-weight: 500;
      margin-bottom: 8px;
      color: #606266;
    }
  }
}

.add-user-content {
  .search-bar {
    margin-bottom: 16px;
  }
  
  .selected-info {
    margin-top: 16px;
    padding: 12px;
    background-color: #f5f7fa;
    border-radius: 4px;
    font-size: 14px;
    color: #606266;
    text-align: center;
  }
}
</style>

<style>
/* 全局样式：调整 el-tree 展开图标 */
.el-tree-node__expand-icon {
  padding: 4px;
  cursor: pointer;
}

.el-tree-node__content {
  height: auto;
  padding: 2px 0;
}
</style>
