
// this file controls navigation between pages. the router connects each url to its correspoinding view component. 
// Vue Router decides which page to display, while the navigation guard checks whether the user is allowed to visit that page.
// for example, when the user navigates to /register, the RegisterView component will be displayed.





import { createRouter, createWebHistory } from 'vue-router'

// displays the login page
import LoginView from '../views/LoginView.vue'

// displays the registration page
import RegisterView from '../views/RegisterView.vue'
import StoreDashboardView from '../views/StoreDashboardView.vue'
import CustomerDashboardView from '../views/CustomerDashboardView.vue'
import AddProductView from '../views/AddProductView.vue'
import CustomerProductDetailsView from '../views/CustomerProductDetailsView.vue'
import CartView from '../views/CartView.vue'
import StoreProductDetailsView from '@/views/StoreProductDetailsView.vue'


const routes = [
  {
    path: '/',
    name: 'login',
    component: LoginView
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterView
  },
  {
    path: '/store-dashboard',
    name: 'store-dashboard',
    component: StoreDashboardView,
    meta: { requiresAuth: true, role: 'store' }
  },
  {
    path: '/customer-dashboard',
    name: 'customer-dashboard',
    component: CustomerDashboardView,
    meta: { requiresAuth: true, role: 'customer' }
  },
  {
    path: '/add-product',
    name: 'add-product',
    component: AddProductView,
    meta: { requiresAuth: true, role: 'store' }
  },
  {
    path: '/products',
    name: 'products',
    redirect: '/customer-dashboard'
  },
  {
    path: '/products/:id',
    name: 'product-details',
    component: CustomerProductDetailsView,
    meta: { requiresAuth: true }
  },
  {
    path: '/cart',
    name: 'cart',
    component: CartView,
    meta: { requiresAuth: true, role: 'customer' }
  },
  {
  path: '/store/products/:id',
  name: 'StoreProductDetails',
  component: StoreProductDetailsView
}
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const token = sessionStorage.getItem('token')
  const user = JSON.parse(sessionStorage.getItem('user') || 'null')

  if (to.meta.requiresAuth && !token) {
    return '/'
  }

  if (to.meta.role && user?.role !== to.meta.role) {
    if (user?.role === 'store') return '/store-dashboard'
    if (user?.role === 'customer') return '/customer-dashboard'
    return '/'
  }

  if (to.name === 'login' && token) {
    if (user?.role === 'store') return '/store-dashboard'
    if (user?.role === 'customer') return '/customer-dashboard'
  }
})

export default router
