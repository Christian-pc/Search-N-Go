<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { addToCart } from '../Services/cartService'
import { imageSrc } from '../Services/imageSrc'


const router = useRouter()

const API_URL = 'http://localhost:3001/api'


// ref() makes each veriable reactive, so vue automatically updates the UI whenever its value changes.

const products = ref([])         // stores the list of product retrieved from the API
const productRatings = ref({})    // stores the rating for each product
const searchTerm = ref('')          // stores the text endered by the customer in the search box
const loading = ref(false)           // tracks whether the application is currently loading data            
const errorMessage = ref('')          // stores an error message if something goes wrong    
const customer = ref(null)             // stores information about the currently logged-in customer (null = no customer data yet)

let searchTimeout = null

// Add product to cart
function handleAddToCart(product) {
  try {
    addToCart(product)
    alert(`${product.name} added to your cart!`)
  } catch (error) {
    console.error('Unable to add product to cart:', error)
    alert('Unable to add product to cart. Please try again.')
  }
}

// Navigate to cart
function viewCart() {
  router.push('/cart')
}

// Load customer information and products
onMounted(() => {
  try {
    customer.value = JSON.parse(
      sessionStorage.getItem('user') || 'null'
    )
  } catch {
    customer.value = null
  }

  loadProducts()
})

// Clear search timer when leaving page
onUnmounted(() => {
  clearTimeout(searchTimeout)
})

// Live search with debounce
function fetchProducts() {
  clearTimeout(searchTimeout)

  searchTimeout = setTimeout(() => {
    loadProducts()
  }, 400)
}

// Load products from API
async function loadProducts() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(
      `${API_URL}/products?q=${encodeURIComponent(searchTerm.value.trim())}`
    )

    if (!response.ok) {
      throw new Error('Unable to load products.')
    }

    const data = await response.json()

    products.value = Array.isArray(data)
      ? data
      : data.products || []

    // Load ratings for displayed products
    await loadProductRatings(products.value)

  } catch (error) {
    console.error('Error loading products:', error)
    errorMessage.value = 'Unable to load products. Please try again.'
    products.value = []
  } finally {
    loading.value = false
  }
}

// Get ratings and review counts for each product
async function loadProductRatings(productList) {
  const ratings = {}

  await Promise.all(
    productList.map(async (product) => {
      try {
        const response = await fetch(
          `${API_URL}/reviews?productId=${product.id}`
        )

        if (!response.ok) {
          throw new Error('Unable to load reviews.')
        }

        const data = await response.json()

        const reviews = Array.isArray(data)
          ? data
          : data.reviews || []

        const totalReviews = reviews.length

        const averageRating = totalReviews > 0
          ? reviews.reduce(
              (total, review) => total + Number(review.rating || 0),
              0
            ) / totalReviews
          : 0

        ratings[product.id] = {
          averageRating,
          reviewCount: totalReviews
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

// Get rating information
function getRating(productId) {
  return productRatings.value[productId] || {
    averageRating: 0,
    reviewCount: 0
  }
}

// Display rating stars
function getStars(productId) {
  const rating = getRating(productId).averageRating
  const roundedRating = Math.round(rating)

  return Array.from(
    { length: 5 },
    (_, index) => index < roundedRating
  )
}

// Clear search
function clearSearch() {
  clearTimeout(searchTimeout)
  searchTerm.value = ''
  loadProducts()
}

// Navigate to product details
function viewProduct(productId) {
  router.push(`/products/${productId}`)
}

// Logout
function logout() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('user')
  router.push('/')
}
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
    <main class="container main-content">

      <!-- Search Section -->
      <section class="search-section">

        <div class="search-heading">
          <h1>Find what you're looking for</h1>
          <p>Explore products and discover great deals.</p>
        </div>

        <div class="search-container">
          <i class="bi bi-search search-icon"></i>

          <input
            v-model="searchTerm"
            @input="fetchProducts"
            type="text"
            class="search-input"
            placeholder="Search products or brands..."
            aria-label="Search products"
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

      <!-- Products Section -->
      <section class="product-section">

        <div class="section-heading">
          <div>
            <h2>Discover Products</h2>
            <p>Browse our collection of available products.</p>
          </div>

          <span class="product-count">
            {{ products.length }}
            {{ products.length === 1 ? 'Product' : 'Products' }}
          </span>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="status-message">
          <div class="spinner-border text-primary" role="status"></div>
          <p>Loading products...</p>
        </div>

        <!-- Error -->
        <div v-else-if="errorMessage" class="empty-state">
          <i class="bi bi-exclamation-circle"></i>
          <h4>Unable to load products</h4>
          <p>{{ errorMessage }}</p>

          <button class="primary-button" @click="loadProducts">
            Try Again
          </button>
        </div>

        <!-- Product Grid -->
        <div v-else-if="products.length > 0" class="product-grid">

          <article
            v-for="product in products"
            :key="product.id"
            class="product-card"
            role="button"
            tabindex="0"
            :aria-label="`View details for ${product.name}`"
            @click="viewProduct(product.id)"
            @keydown.enter="viewProduct(product.id)"
          >

            <!-- Product Image -->
            <div class="product-image-container">

              <img
                v-if="product.imageUrl"
                :src="imageSrc(product.imageUrl)"
                :alt="product.name"
                class="product-image"
              />

              <div v-else class="no-image">
                <i class="bi bi-image"></i>
                <span>Image coming soon</span>
              </div>

            </div>

            <!-- Product Information -->
            <div class="product-content">

              <span class="product-brand">
                {{ product.brandName || product.brand || 'General Product' }}
              </span>

              <h3 class="product-name">
                {{ product.name }}
              </h3>

              <p class="product-description">
                {{ product.description || 'Discover more about this product.' }}
              </p>

              <!-- Price -->
              <div class="product-price">
                ${{ Number(product.price || 0).toFixed(2) }}
              </div>

              <!-- Customer Rating -->
              <div class="product-rating">

                <template v-if="getRating(product.id).reviewCount > 0">

                  <div class="rating-stars">
                    <i
                      v-for="(filled, index) in getStars(product.id)"
                      :key="index"
                      class="bi"
                      :class="filled ? 'bi-star-fill' : 'bi-star'"
                    ></i>
                  </div>

                  <strong>
                    {{ getRating(product.id).averageRating.toFixed(1) }}
                  </strong>

                  <span class="review-count">
                    ({{ getRating(product.id).reviewCount }}
                    {{ getRating(product.id).reviewCount === 1 ? 'review' : 'reviews' }})
                  </span>

                </template>

                <span v-else class="no-reviews">
                  No reviews yet
                </span>

              </div>

              <!-- Add to Cart Button -->
              <button
                class="add-cart-button"
                @click.stop="handleAddToCart(product)"
                :disabled="Number(product.quantityAvailable) <= 0"
              >
                <i class="bi bi-cart-plus"></i>

                {{
                  Number(product.quantityAvailable) <= 0
                    ? 'Out of Stock'
                    : 'Add to Cart'
                }}
              </button>

            </div>

          </article>

        </div>

        <!-- No Products -->
        <div v-else class="empty-state">
          <i class="bi bi-search"></i>
          <h4>No products found</h4>
          <p>
            We couldn't find any products matching your search.
            Try another keyword.
          </p>

          <button class="primary-button" @click="clearSearch">
            View All Products
          </button>
        </div>

      </section>

    </main>

    <!-- Footer -->
    <footer class="marketplace-footer">
      <div class="container footer-content">

        <div>
          <h5>Search N' Go</h5>
          <p>Your convenient destination for discovering products.</p>
        </div>

        <span>
          © {{ new Date().getFullYear() }} Search N' Go. All rights reserved.
        </span>

      </div>
    </footer>

  </div>
</template>

<!--css link-->

<style src="@/assets/customerDashboard.css" scoped></style>