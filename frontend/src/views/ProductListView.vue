
<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { BCard, BButton, BAlert } from 'bootstrap-vue-next'

const router = useRouter()

const API_URL = 'http://localhost:3001/api'

const products = ref([])
const errorMessage = ref('')
const loading = ref(false)

async function loadProducts() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(`${API_URL}/products`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to load products.')
    }

    products.value = data

  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

function viewProduct(productId) {
  router.push(`/products/${productId}`)
}

function goBack() {
  const user = JSON.parse(sessionStorage.getItem('user') || 'null')

  if (user?.role === 'store') {
    router.push('/store-dashboard')
  } else {
    router.push('/customer-dashboard')
  }
}

onMounted(() => {
  loadProducts()
})
</script>

<template>
  <div class="container py-5">

    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h2 class="fw-bold">Available Products</h2>
        <p class="text-secondary">
          Browse products available in Search N' Go.
        </p>
      </div>

      <BButton variant="secondary" @click="goBack">
        Back to Dashboard
      </BButton>
    </div>

    <BAlert v-if="errorMessage" variant="danger" show>
      {{ errorMessage }}
    </BAlert>

    <div v-if="loading" class="text-center py-5">
      Loading products...
    </div>

    <div
      v-else-if="products.length === 0 && !errorMessage"
      class="text-center py-5"
    >
      <h5>No products available.</h5>
    </div>

    <div v-else class="row g-4">

      <div
        v-for="product in products"
        :key="product.id"
        class="col-md-6 col-lg-4"
      >
        <BCard class="h-100 shadow-sm">

          <h5 class="fw-bold">{{ product.name }}</h5>

          <p class="text-secondary mb-2">
            Brand: {{ product.brandName }}
          </p>

          <p class="mb-2">
            Category:
            {{ product.category?.name || product.category?.categoryName || 'N/A' }}
          </p>

          <h5 class="text-primary">
            ${{ Number(product.price).toFixed(2) }}
          </h5>

          <p class="text-secondary">
            Available quantity: {{ product.quantityAvailable }}
          </p>

          <BButton
            variant="primary"
            class="mt-auto"
            @click="viewProduct(product.id)"
          >
            View Details
          </BButton>

        </BCard>
      </div>

    </div>

  </div>
</template>
