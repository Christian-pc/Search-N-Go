
<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BButton, BCard } from 'bootstrap-vue-next'

const router = useRouter()

const products = ref([])
const searchTerm = ref('')
const loading = ref(false)
const errorMessage = ref('')

const API_URL = 'http://localhost:3001/api'

let searchTimeout = null

function logout() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('user')
  router.push('/')
}

async function fetchProducts() {
  loading.value = true
  errorMessage.value = ''

  try {
    const token = sessionStorage.getItem('token')

    const response = await fetch(
      `${API_URL}/products?q=${encodeURIComponent(searchTerm.value)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    if (!response.ok) {
      throw new Error('Failed to load products.')
    }

    const data = await response.json()

    products.value = Array.isArray(data)
      ? data
      : data.products || data.data || []

  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

// Search products after the user stops typing
watch(searchTerm, () => {
  clearTimeout(searchTimeout)

  searchTimeout = setTimeout(() => {
    fetchProducts()
  }, 400)
})

function clearSearch() {
  searchTerm.value = ''
}

function viewProduct(product) {
  router.push(`/products/${product.id}`)
}

onMounted(() => {
  fetchProducts()
})

onUnmounted(() => {
  clearTimeout(searchTimeout)
})
</script>

<template>
  <div class="container mt-5">

    <!-- Dashboard Header -->
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h1>Store Dashboard</h1>
        <p>Welcome to your Search N' Go store account.</p>
      </div>

      <div>
        <BButton
          variant="primary"
          @click="router.push('/add-product')"
        >
          + Add Product
        </BButton>

        <BButton
          variant="secondary"
          class="ms-2"
          @click="logout"
        >
          Logout
        </BButton>
      </div>
    </div>

    <!-- Search Products -->
    <BCard class="mb-4">
      <h4 class="mb-3">Find Products</h4>

      <div class="input-group">
        <input
          v-model="searchTerm"
          type="text"
          class="form-control"
          placeholder="Search by product name or code..."
        />

        <BButton
          variant="outline-secondary"
          @click="clearSearch"
          :disabled="!searchTerm"
        >
          Clear
        </BButton>
      </div>
    </BCard>

    <!-- Product List -->
    <h3 class="mb-3">Your Products</h3>

    <div v-if="loading" class="text-center my-5">
      <p>Loading products...</p>
    </div>

    <div v-else-if="errorMessage" class="alert alert-danger">
      {{ errorMessage }}

      <BButton
        size="sm"
        variant="outline-danger"
        @click="fetchProducts"
      >
        Try Again
      </BButton>
    </div>

    <div
      v-else-if="products.length === 0"
      class="alert alert-info text-center"
    >
      No products found. Try another search or add a new product.
    </div>

    <!-- Product Cards -->
    <div v-else class="row">
      <div
        v-for="product in products"
        :key="product.id"
        class="col-md-4 col-lg-3 mb-4"
      >
        <BCard class="h-100 shadow-sm">

          <img
            v-if="product.imageUrl"
            :src="product.imageUrl"
            :alt="product.name"
            class="card-img-top mb-3"
            style="height: 180px; object-fit: contain;"
          />

          <div
            v-else
            class="bg-light d-flex align-items-center justify-content-center mb-3"
            style="height: 180px;"
          >
            <span class="text-muted">No Image Available</span>
          </div>

          <h5>{{ product.name }}</h5>

          <p class="text-muted mb-1">
            {{ product.brand || 'No brand specified' }}
          </p>

          <h5 class="text-primary">
            ${{ Number(product.price || 0).toFixed(2) }}
          </h5>

          <p class="small text-muted">
            {{ product.description }}
          </p>

          <BButton
            variant="outline-primary"
            class="mt-auto"
            @click="viewProduct(product)"
          >
            View Details
          </BButton>

        </BCard>
      </div>
    </div>

  </div>
</template>
