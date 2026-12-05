import { createApp } from 'vue'
import './assets/main.css'
import './assets/p5.css'
import App from './App.vue'
import { router } from './router'

createApp(App).use(router).mount('#app')
