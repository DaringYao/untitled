import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import {ElementPlusResolver} from 'unplugin-vue-components/resolvers'
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import path from "path";

// https://vitejs.dev/config/

function resolve(dir) {
    return path.join(__dirname, dir)
}

export default defineConfig(({mode}) => {
    console.log(mode);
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
                    additionalData: `@import "src/styles/global.scss";`
                }
            }
        },

        plugins: [
            vue(),
            AutoImport({
                resolvers: [ElementPlusResolver()],
            }),
            Components({
                resolvers: [ElementPlusResolver()],
            }),
        ],

        build: {

            /** If you set esmExternals to true, this plugins assumes that
             all external dependencies are ES modules */

            commonjsOptions: {
                esmExternals: true,
                include: /node_modules|lib/  //这里记得把lib目录加进来，否则生产打包会报错！！
            },
        }
    }
})
