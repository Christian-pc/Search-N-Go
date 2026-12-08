<!-- JavaScript (Vue.js logic) -->


<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { imageSrc } from '../Services/imageSrc'

const router = useRouter()

const API_URL = 'http://localhost:3001/api'

const products = ref([])
const productRatings = ref({})
const searchTerm = ref('')
const loading = ref(false)
const errorMessage = ref('')

let searchTimer = null

// Get the logged-in user's token
const getToken = () => {
  return sessionStorage.getItem('token')
}

// Fetch products from the API
const fetchProducts = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const token = getToken()

    const response = await fetch(
      `${API_URL}/products?q=${encodeURIComponent(searchTerm.value)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    if (!response.ok) {
      throw new Error('Unable to load products.')
    }

    const data = await response.json()

    products.value = Array.isArray(data)
      ? data
      : data.products || data.data || []

    // Load ratings after products are loaded
    await loadProductRatings(products.value)

  } catch (error) {
    console.error('Error fetching products:', error)
    errorMessage.value = error.message || 'Something went wrong.'
  } finally {
    loading.value = false
  }
}

// Load reviews and calculate ratings for each product
const loadProductRatings = async (productList) => {
  const ratings = {}

  await Promise.all(
    productList.map(async (product) => {
      try {
        const response = await fetch(
          `${API_URL}/reviews?productId=${product.id}`
        )

        if (!response.ok) {
          ratings[product.id] = {
            averageRating: 0,
            reviewCount: 0
          }
          return
        }

        const data = await response.json()

        const reviews = Array.isArray(data)
          ? data
          : data.reviews || []

        const reviewCount = reviews.length

        const totalRating = reviews.reduce(
          (total, review) => total + Number(review.rating || 0),
          0
        )

        const averageRating =
          reviewCount > 0 ? totalRating / reviewCount : 0

        ratings[product.id] = {
          averageRating,
          reviewCount
        }

      } catch (error) {
        console.error(
          `Error loading reviews for product ${product.id}:`,
          error
        )

        ratings[product.id] = {
          averageRating: 0,
          reviewCount: 0
        }
      }
    })
  )

  productRatings.value = ratings
}

// Get rating information for a product
const getRating = (productId) => {
  return productRatings.value[productId] || {
    averageRating: 0,
    reviewCount: 0
  }
}

// Generate five stars based on the average rating
const getStars = (productId) => {
  const rating = getRating(productId)

  const roundedRating = Math.round(rating.averageRating)

  return Array.from(
    { length: 5 },
    (_, index) => index < roundedRating
  )
}

// Navigate to store product details
const viewProduct = (product) => {
  if (!product?.id) {
    console.error('Product ID is missing:', product)
    return
  }

  router.push(`/store/products/${product.id}`)
}

// Navigate to Add Product page
const goToAddProduct = () => {
  router.push('/add-product')
}

// Search products
watch(searchTerm, () => {
  clearTimeout(searchTimer)

  searchTimer = setTimeout(() => {
    fetchProducts()
  }, 400)
})

// Clear search
const clearSearch = () => {
  searchTerm.value = ''
}

// Logout
const logout = () => {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('user')

  router.push('/')
}

// Load products when page opens
onMounted(() => {
  fetchProducts()
})

// Clear search timer when leaving the page
onUnmounted(() => {
  clearTimeout(searchTimer)
})
</script>


















<!-- Vue html template -->

<template>
  <div class="store-dashboard">

    <!-- Navigation -->
    <nav class="dashboard-navbar">
      <div class="navbar-content">

        <div class="brand">
          <h2>Search N' Go</h2>
          <span>Store Dashboard</span>
        </div>

        <div class="navbar-actions">
          <button
            class="add-product-btn"
            @click="goToAddProduct"
          >
            + Add Product
          </button>

          <button
            class="logout-btn"
            @click="logout"
          >
            Logout
          </button>
        </div>

      </div>
    </nav>

    <!-- Main Content -->
    <main class="dashboard-container">

      <!-- Page Heading -->
      <section class="page-heading">
        <div>
          <h1>Manage Your Products</h1>
          <p>
            View your products, check customer ratings, and manage your inventory.
          </p>
        </div>

        <div class="product-count">
          {{ products.length }} Products
        </div>
      </section>

      <!-- Search -->
      <section class="search-section">
        <div class="search-box">
          <span class="search-icon">⌕</span>

          <input
            v-model="searchTerm"
            type="text"
            placeholder="Search products by name, brand, or description..."
          />

          <button
            v-if="searchTerm"
            class="clear-search"
            @click="clearSearch"
          >
            Clear
          </button>
        </div>
      </section>

      <!-- Loading -->
      <div v-if="loading" class="message">
        <p>Loading products...</p>
      </div>

      <!-- Error -->
      <div v-else-if="errorMessage" class="error-message">
        {{ errorMessage }}

        <button @click="fetchProducts">
          Try Again
        </button>
      </div>

      <!-- No Products -->
      <div
        v-else-if="products.length === 0"
        class="empty-state"
      >
        <h3>No products found</h3>

        <p>
          There are no products to display. Try another search or add a new product.
        </p>

        <button
          class="add-product-btn"
          @click="goToAddProduct"
        >
          Add Your First Product
        </button>
      </div>

      <!-- Product List -->
      <section v-else class="products-grid">

        <article
          v-for="product in products"
          :key="product.id"
          class="product-card"
        >

          <!-- Clickable Product Image -->
          <div
            class="product-image"
            @click="viewProduct(product)"
          >
            <img
              :src="imageSrc(product.imageUrl) || '/placeholder.png'"
              :alt="product.name"
            />
          </div>

          <!-- Product Information -->
          <div class="product-info">

            <!-- Clickable Brand -->
            <p
              class="product-brand clickable-text"
              @click="viewProduct(product)"
            >
              {{ product.brandName || product.brand || 'No Brand' }}
            </p>

            <!-- Clickable Product Name -->
            <h3
              class="product-name clickable-text"
              @click="viewProduct(product)"
            >
              {{ product.name }}
            </h3>

            <p class="product-description">
              {{ product.description }}
            </p>

            <!-- Price -->
            <p class="product-price">
              ${{ Number(product.price || 0).toFixed(2) }}
            </p>

            <!-- Customer Ratings -->
            <div class="rating-section">

              <div
                v-if="getRating(product.id).reviewCount > 0"
                class="rating-content"
              >
                <div class="stars">
                  <span
                    v-for="(filled, index) in getStars(product.id)"
                    :key="index"
                    :class="{ filled: filled }"
                  >
                    ★
                  </span>
                </div>

                <span class="rating-number">
                  {{ getRating(product.id).averageRating.toFixed(1) }}
                </span>

                <span class="review-count">
                  ({{ getRating(product.id).reviewCount }}
                  {{ getRating(product.id).reviewCount === 1 ? 'review' : 'reviews' }})
                </span>
              </div>

              <p v-else class="no-reviews">
                No reviews yet
              </p>

            </div>

            <!-- Stock Information -->
            <div class="stock-section">
              <span
                :class="Number(product.quantityAvailable) > 0
                  ? 'in-stock'
                  : 'out-of-stock'"
              >
                {{
                  Number(product.quantityAvailable) > 0
                    ? `In Stock (${product.quantityAvailable})`
                    : 'Out of Stock'
                }}
              </span>
            </div>

            <!-- View Details -->
            <button
              class="view-details-btn"
              @click="viewProduct(product)"
            >
              View Details
            </button>

          </div>
        </article>

      </section>

    </main>

  </div>
</template>


<!-- css link-->

<style src="@/assets/StoreDashboard.css" scoped></style>