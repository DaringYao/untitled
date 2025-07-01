<template>
  <div class="vform-content">
    <v-form-designer ref="formDesign" :designer-config="designerConfig">
      <template>
        <el-button type="text" @click="saveFormJson"><i class="el-icon-finished"/>保存
        </el-button>
      </template>
    </v-form-designer>
  </div>
</template>

<script setup>
import {ref} from 'vue'

const formDesign = ref(null)
const designerConfig = ref({
  //是否显示语言切换菜单
  languageMenu: false,

  //是否显示GitHub、文档等外部链接
  externalLink: false,

  //是否显示表单模板
  formTemplates: false,

  //是否禁止修改唯一名称
  widgetNameReadonly: false,

  //是否显示组件事件属性折叠面板
  eventCollapse: true,

  //是否显示清空设计器按钮
  clearDesignerButton: false,

  //是否显示预览表单按钮
  previewFormButton: true,

  //是否显示导入JSON按钮
  importJsonButton: true,

  //是否显示导出JSON器按钮
  exportJsonButton: false,

  //是否显示导出代码按钮
  exportCodeButton: false,

  //是否显示生成SFC按钮
  generateSFCButton: false,

  //工具按钮栏最大宽度（单位px）
  //如新增按钮后不可见，请调大
  //如右侧空白区域过大，请调小
  toolbarMaxWidth: 420,

  //工具栏按钮最小宽度（单位px）
  //值必须小于toolbarMaxWidth
  toolbarMinWidth: 300,

  //表单设计器预设CSS代码
  presetCssCode: "",

  //表单设计器初始化自动清空内容
  /* 如设置为true，则刷新页面时也会清空设计器画布区域，慎用！*/
  resetFormJson: false,

  //是否显示顶部LOGO条（仅Pro）
  logoHeader: false,
})
const saveFormJson = () => {
}

</script>
<style lang="css" scoped>
body {
  margin: 0 !important;
  /* 如果页面出现垂直滚动条，则加入此行CSS以消除之 */
}

</style>