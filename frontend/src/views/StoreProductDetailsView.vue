
<--JavaScript(Vue.js logic) -->


<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import StoreProductReviews from '@/components/StoreProductReviews.vue'  // Import the component that displays product reviews

const route = useRoute()   // Get information about the current URL( such as product id)
const router = useRouter()   // Used to navigate between different pages


const API_URL = 'http://localhost:3001/api'
const product = ref(null)   // Store  the product information received from the API_URL
const loading = ref(false)   // Tracks whether product information is loading
const errorMessage = ref('')  // Stores error message if something goes wrong.
const store = ref(null)   // Stores the logged-in store owner's information



// Load product details
async function loadProductDetails() {
  loading.value = true
  errorMessage.value = ''

  try {

    const token = sessionStorage.getItem('token')

    const response = await fetch(
      `${API_URL}/products/${route.params.id}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to load product details.')
    }

    product.value = data

  } catch (error) {
    console.error(error)
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

// Return to store dashboard
function goBack() {
  router.push('/store-dashboard')
}

// Logout
function logout() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('user')

  router.push('/')
}

onMounted(() => {
  try {
    store.value = JSON.parse(
      sessionStorage.getItem('user') || 'null'
    )
  } catch {
    store.value = null
  }

  loadProductDetails()
})
</script>

















<--Vue html template-->

<template>
  <div class="store-product-page">

    <!-- Navigation -->
    <nav class="navbar store-navbar">
      <div class="container navbar-content">

        <router-link to="/store-dashboard" class="brand-name">
          Search <span>N' Go</span>
        </router-link>

        <div class="nav-right">

          <span class="welcome-user">
            Welcome, {{ store?.firstName || 'Store' }}
          </span>

          <button class="back-button" @click="goBack">
            <i class="bi bi-arrow-left"></i>
            Dashboard
          </button>

          <button class="logout-button" @click="logout">
            <i class="bi bi-box-arrow-right"></i>
            Logout
          </button>

        </div>

      </div>
    </nav>

    <main class="main-content">

      <!-- Loading -->
      <div v-if="loading" class="status-message">
        <div class="spinner"></div>
        <p>Loading product details...</p>
      </div>

      <!-- errorMessage -->
      <div v-else-if="errorMessage" class="error-message">
        <i class="bi bi-exclamation-circle"></i>
        <p>{{ errorMessage }}</p>

        <button class="back-button" @click="goBack">
          Return to Dashboard
        </button>
      </div>

      <!-- Product Details -->
      <template v-else-if="product">

        <div class="breadcrumb">
          <span @click="goBack">Go back</span>
          
        </div>

        <section class="product-card">

          <!-- Product Image -->
          <div class="product-image-section">

            <img
              v-if="product.imageUrl"
              :src="product.imageUrl"
              :alt="product.name"
              class="product-image"
            />

            <div v-else class="image-placeholder">
              <i class="bi bi-image"></i>
              <span>Product Image</span>
              <small>Image coming soon</small>
            </div>

          </div>

          <!-- Product Information -->
          <div class="product-information">

            <div class="product-category">
              {{
                product.category?.name ||
                product.category?.categoryName ||
                'General Product'
              }}
            </div>

            <p class="product-brand">
              {{ product.brandName || product.brand || 'Brand' }}
            </p>

            <h1 class="product-name">
              {{ product.name }}
            </h1>

            <div class="product-price">
              ${{ Number(product.price || 0).toFixed(2) }}
            </div>

            <!-- Stock Status -->
            <div class="stock-status">

              <span
                v-if="Number(product.quantityAvailable) > 0"
                class="in-stock"
              >
                <i class="bi bi-check-circle-fill"></i>
                In Stock
              </span>

              <span v-else class="out-of-stock">
                <i class="bi bi-x-circle-fill"></i>
                Out of Stock
              </span>

              <span
                v-if="Number(product.quantityAvailable) > 0"
                class="stock-quantity"
              >
                {{ product.quantityAvailable }} available
              </span>

            </div>

            <div class="product-divider"></div>

            <!-- Description -->
            <div class="product-description">
              <h3>Product Description</h3>

              <p>
                {{
                  product.description ||
                  'No product description is available.'
                }}
              </p>
            </div>

            <!-- Additional Information -->
            <div class="product-information-list">

              <div class="information-row">
                <span>Product Code</span>
                <strong>{{ product.productCode || 'N/A' }}</strong>
              </div>

              <div class="information-row">
                <span>Brand</span>
                <strong>
                  {{ product.brandName || product.brand || 'N/A' }}
                </strong>
              </div>

              <div class="information-row">
                <span>Category</span>
                <strong>
                  {{
                    product.category?.name ||
                    product.category?.categoryName ||
                    'N/A'
                  }}
                </strong>
              </div>

              <div class="information-row">
                <span>Availability</span>
                <strong>
                  {{
                    Number(product.quantityAvailable) > 0
                      ? 'Available'
                      : 'Out of Stock'
                  }}
                </strong>
              </div>

            </div>

            <!-- Store Information -->
            <div class="store-note">
              <i class="bi bi-shop"></i>
              <span>
                You are viewing your product as a store owner.
              </span>
            </div>

          </div>
        </section>

        <!-- Customer Reviews -->
        <section class="reviews-section">

          <StoreProductReviews
            :product-id="Number(product.id)"
          />

        </section>

      </template>

    </main>

  </div>
</template>




<!-- css link -->
<style src="@/assets/StoreProductDetailsView.css" scoped></style>
