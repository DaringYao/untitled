// 二分查找问题节点
const {parse, compileTemplate} = require('@vue/compiler-sfc');
const fs = require('fs');

const file = 'E:/idea-workspace/yaolsa/1/untitled-ghost/web/untitled-ghost-web/src/components/Table/index.vue';
const source = fs.readFileSync(file, 'utf8');
const {descriptor} = parse(source);
const tpl = descriptor.template.content;

// 把模板按 </template> 分割，分段测试
// 先按大段落切
const sections = [];
let depth = 0;
let current = '';
let line = 1;
let startLine = 1;
for (let i = 0; i < tpl.length; i++) {
  current += tpl[i];
  if (tpl[i] === '\n') line++;
  if (current.trim() && current.length > 100) {
    // 检查是否遇到 </template> 边界
  }
}

// 简单方式：每 50 行一段，分别测试
const lines = tpl.split('\n');
let out = '';
for (let start = 0; start < lines.length; start += 30) {
  const end = Math.min(start + 30, lines.length);
  const slice = lines.slice(start, end).join('\n');
  // 包一层 template
  const testSrc = '<template>' + slice + '</template>';
  try {
    compileTemplate({
      source: testSrc,
      filename: file,
      id: 'test_' + start
    });
    out += 'Lines ' + (start+1) + '-' + end + ': OK\n';
  } catch (err) {
    out += 'Lines ' + (start+1) + '-' + end + ': ERROR - ' + err.message + '\n';
  }
}

fs.writeFileSync('E:/idea-workspace/yaolsa/1/untitled-ghost/web/untitled-ghost-web/_verify_output.txt', out);
process.stdout.write(out);
