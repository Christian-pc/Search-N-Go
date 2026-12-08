<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CustomerProductReviews from '@/components/CustomerProductReviews.vue'
import { addToCart as addCartItem, getCart } from '../Services/cartService'
import { imageSrc } from '../Services/imageSrc'


const route = useRoute()
const router = useRouter()

const API_URL = 'http://localhost:3001/api'

const product = ref(null)
const loading = ref(false)
const errorMessage = ref('')
const quantity = ref(1)
const customer = ref(null)

// Load product details from the API
async function loadProductDetails() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(
      `${API_URL}/products/${route.params.id}`
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to load product details.')
    }

    product.value = data
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

// Return to the customer dashboard
function goBack() {
  router.push('/customer-dashboard')
}

// Navigate to cart
function viewCart() {
  router.push('/cart')
}

// Logout
function logout() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('user')
  router.push('/')
}

// Increase product quantity
function increaseQuantity() {
  const available = Number(product.value?.quantityAvailable)

  if (quantity.value < available) {
    quantity.value++
  }
}

// Decrease product quantity
function decreaseQuantity() {
  if (quantity.value > 1) {
    quantity.value--
  }
}

// Add product to shopping cart
function addToCart() {
  if (!product.value) return

  const available = Number(product.value.quantityAvailable)

  if (!Number.isFinite(available) || available <= 0) {
    alert('This product is out of stock.')
    return
  }

  try {
    const existingProduct = getCart().find(
      item => Number(item.id) === Number(product.value.id)
    )

    const cartQuantity = Number(existingProduct?.quantity || 0)

    if (cartQuantity + quantity.value > available) {
      alert('Requested quantity exceeds available stock.')
      return
    }

    addCartItem({
      ...product.value,
      brand: product.value.brandName || product.value.brand || ''
    }, quantity.value)

    alert(`${product.value.name} added to your cart!`)

    quantity.value = 1
  } catch (error) {
    console.error('Unable to add product to cart:', error)
    alert('Unable to add product to your cart.')
  }
}
onMounted(() => {
  try {
    customer.value = JSON.parse(
      sessionStorage.getItem('user') || 'null'
    )
  } catch {
    customer.value = null
  }

  loadProductDetails()
})
</script>







<!-- vue html template-->

<template>
  <div class="marketplace-page">

    <!-- Navigation Bar -->
    <nav class="navbar marketplace-navbar">
      <div class="container navbar-content">

        <router-link to="/customer-dashboard" class="brand-name">
          Search <span>N' Go</span>
        </router-link>

        <div class="nav-right">

          <span class="welcome-user">
            Welcome, {{ customer?.firstName || 'Customer' }}
          </span>

          <!-- View Cart Button -->
          <button class="cart-button" @click="viewCart">
            <i class="bi bi-cart3"></i>
            View Cart
          </button>

          <!-- Logout Button -->
          <button class="logout-button" @click="logout">
            <i class="bi bi-box-arrow-right"></i>
            Logout
          </button>

        </div>

      </div>
    </nav>

    <!-- Main Content -->
    <main class="main-content">

      <!-- Loading -->
      <div v-if="loading" class="status-message">
        <div class="spinner"></div>
        <p>Loading product details...</p>
      </div>

      <!-- Error -->
      <div v-else-if="errorMessage" class="error-message">
        <i class="bi bi-exclamation-circle"></i>
        <p>{{ errorMessage }}</p>

        <button class="back-button" @click="goBack">
          Return to Products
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
              :src="imageSrc(product.imageUrl)"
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
              {{ product.category?.name ||
                 product.category?.categoryName ||
                 'General Product' }}
            </div>

            <p class="product-brand">
              {{ product.brandName || product.brand || 'Brand' }}
            </p>

            <h1 class="product-name">
              {{ product.name }}
            </h1>

            <div class="product-price">
              ${{ Number(product.price).toFixed(2) }}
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
                {{ product.description ||
                   'No product description is available.' }}
              </p>
            </div>

            <!-- Additional Information -->
            <div class="product-information-list">

              <div class="information-row">
                <span>Brand</span>
                <strong>
                  {{ product.brandName || product.brand || 'N/A' }}
                </strong>
              </div>

              <div class="information-row">
                <span>Category</span>
                <strong>
                  {{ product.category?.name ||
                     product.category?.categoryName ||
                     'N/A' }}
                </strong>
              </div>

              <div class="information-row">
                <span>Availability</span>
                <strong>
                  {{ Number(product.quantityAvailable) > 0
                    ? 'Available'
                    : 'Out of Stock' }}
                </strong>
              </div>

            </div>

            <!-- Quantity and Add to Cart -->
            <div class="cart-section">

              <label class="quantity-label">
                Quantity
              </label>

              <div class="cart-controls">

                <div class="quantity-control">

                  <button
                    type="button"
                    :disabled="quantity <= 1"
                    @click="decreaseQuantity"
                    aria-label="Decrease quantity"
                  >
                    <i class="bi bi-dash"></i>
                  </button>

                  <span>{{ quantity }}</span>

                  <button
                    type="button"
                    :disabled="
                      quantity >= Number(product.quantityAvailable)
                    "
                    @click="increaseQuantity"
                    aria-label="Increase quantity"
                  >
                    <i class="bi bi-plus"></i>
                  </button>

                </div>

                <button
                  class="add-cart-button"
                  :disabled="Number(product.quantityAvailable) <= 0"
                  @click="addToCart"
                >
                  <i class="bi bi-cart-plus"></i>

                  {{
                    Number(product.quantityAvailable) > 0
                      ? 'Add to Cart'
                      : 'Out of Stock'
                  }}
                </button>

              </div>
            </div>

            <!-- Shopping Note -->
            <div class="shopping-note">
              <i class="bi bi-shield-check"></i>
              <span>Browse products and shop with confidence.</span>
            </div>

          </div>
        </section>

        <!-- Product Reviews -->
        <section class="reviews-section">
          <CustomerProductReviews :product-id="Number(product.id)" />
        </section>

      </template>

    </main>
  </div>
</template>

<!--css link -->
<style src="@/assets/CustomerProductDetailsView.css" scoped></style>