// vite.config.js
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function resolve(dir) {
    return path.join(__dirname, dir)
}

export default defineConfig(({ mode }) => {
    console.log(mode)
    return {
        resolve: {
            alias: {
                '@': resolve('src')
            }
        },
        css: {
            preprocessorOptions: {
                less: {
                    modifyVars: {},
                    javascriptEnabled: true
                },
                scss: {
                    // 使用 dart-sass 推荐的 @use 取代废弃的 @import
                    // @use ... as * 将 global.scss 的变量作为顶级变量暴露，避免 $xxx 变量需带命名空间引用
                    additionalData: `@use "${resolve('src/styles/global.scss').replace(/\\/g, '/')}" as *;`,
                    silenceDeprecations: ['import'] // 兜底：静默项目内残留的 @import 废弃警告（Dart Sass 3.0 移除前过渡）
                }
            }
        },
        plugins: [
            vue(),
            AutoImport({
                resolvers: [ElementPlusResolver()]
            }),
            Components({
                resolvers: [ElementPlusResolver()]
            })
        ],
        server: {
            port: 5173,
            host: '0.0.0.0',
            strictPort: false, // 如果端口被占用，自动尝试下一个可用端口
            open: true, // 自动打开浏览器
            // ✅ 关键配置：解决 history 模式直接访问 404
            historyApiFallback: {
                rewrites: [
                    { from: /^\/api\//, to: '/index.html' },
                    { from: /^\/internal\//, to: '/index.html' },
                    { from: /.*/, to: '/index.html' }
                ]
            },
            // 代理配置：解决跨域问题
            proxy: {
                '/api': {
                    target: process.env.API_TARGET || 'http://127.0.0.1:18080',
                    changeOrigin: true,
                    secure: false
                },
                '/internal': {
                    target: process.env.API_TARGET || 'http://127.0.0.1:18080',
                    changeOrigin: true,
                    secure: false
                }
            }
        },
        build: {
            commonjsOptions: {
                esmExternals: true,
                include: /node_modules|lib/
            }
        }
    }
})
