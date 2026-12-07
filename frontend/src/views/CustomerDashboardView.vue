
<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const API_URL = 'http://localhost:3001/api'

const products = ref([])
const productRatings = ref({})
const searchTerm = ref('')
const loading = ref(false)
const errorMessage = ref('')
const customer = ref(null)

let searchTimeout = null



function addToCart(product) {
  try {
    const cart = JSON.parse(
      sessionStorage.getItem('cart') || '[]'
    )

    const existingProduct = cart.find(
      item => item.id === product.id
    )

    if (existingProduct) {
      existingProduct.quantity += 1
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        brand: product.brand,
        price: product.price,
        imageUrl: product.imageUrl,
        quantity: 1
      })
    }

    sessionStorage.setItem('cart', JSON.stringify(cart))

    alert(`${product.name} added to your cart!`)
  } catch (error) {
    console.error('Unable to add product to cart:', error)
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

  loadProducts()
})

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

    // Load ratings for the displayed products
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
                :src="product.imageUrl"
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
                {{ product.brand || 'General Product' }}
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
                       @click.stop="addToCart(product)"
                           >
                          <i class="bi bi-cart-plus"></i>
                       Add to Cart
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

<style scoped>

/* General */
.marketplace-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f7f8fc;
  color: #172b4d;
}

/* Navigation */
.marketplace-navbar {
  background: #ffffff;
  border-bottom: 1px solid #e8edf4;
  padding: 15px 0;
}

.navbar-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand-name {
  color: #172b4d;
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -1px;
  text-decoration: none;
}

.brand-name span {
  color: #2457d6;
}

.brand-name:hover {
  color: #172b4d;
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 22px;
}

.welcome-user {
  color: #64748b;
  font-size: 14px;
  font-weight: 500;
}

.logout-button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 15px;
  border: 1px solid #dce3ef;
  border-radius: 8px;
  background: #ffffff;
  color: #334155;
  font-size: 13px;
  font-weight: 600;
  transition: 0.2s ease;
}

.logout-button:hover {
  background: #f1f5f9;
  border-color: #b9c7da;
}

/* Main Content */
.main-content {
  flex: 1;
}

/* Search Section */
.search-section {
  padding: 35px 0 30px;
  border-bottom: 1px solid #e8edf4;
}

.search-heading h1 {
  color: #172b4d;
  font-size: 27px;
  font-weight: 750;
  letter-spacing: -0.7px;
  margin-bottom: 7px;
}

.search-heading p {
  color: #718096;
  font-size: 14px;
  margin-bottom: 20px;
}

.search-container {
  display: flex;
  align-items: center;
  max-width: 750px;
  height: 52px;
  padding: 0 16px;
  background: #ffffff;
  border: 1px solid #dce3ef;
  border-radius: 9px;
  transition: 0.2s ease;
}

.search-container:focus-within {
  border-color: #2457d6;
  box-shadow: 0 0 0 3px rgba(36, 87, 214, 0.10);
}

.search-icon {
  color: #64748b;
  font-size: 18px;
  margin-right: 12px;
}

.search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: #172b4d;
  font-size: 14px;
}

.search-input::placeholder {
  color: #94a3b8;
}

.clear-search {
  border: none;
  background: transparent;
  color: #2457d6;
  font-size: 13px;
  font-weight: 600;
}

/* Product Section */
.product-section {
  padding: 35px 0 65px;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 25px;
}

.section-heading h2 {
  color: #172b4d;
  font-size: 23px;
  font-weight: 750;
  margin-bottom: 5px;
}

.section-heading p {
  color: #718096;
  font-size: 13px;
  margin: 0;
}

.product-count {
  padding: 8px 13px;
  background: #ffffff;
  border: 1px solid #e3e9f2;
  border-radius: 8px;
  color: #52627a;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

/* Product Grid */
.product-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 22px;
}

/* Product Card */
.product-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
  background: #ffffff;
  border: 1px solid #e8edf4;
  border-radius: 11px;
  cursor: pointer;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 25px rgba(29, 48, 82, 0.08);
}

.product-card:focus-visible {
  outline: 3px solid rgba(36, 87, 214, 0.35);
  outline-offset: 3px;
}

/* Product Image */
.product-image-container {
  height: 195px;
  padding: 15px;
  background: #f2f5fa;
  display: flex;
  align-items: center;
  justify-content: center;
}

.product-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.no-image {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 9px;
  width: 100%;
  height: 100%;
  color: #9aa8bc;
}

.no-image i {
  font-size: 38px;
}

.no-image span {
  font-size: 12px;
}

/* Product Information */
.product-content {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 17px;
}

.product-brand {
  color: #2457d6;
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.7px;
  text-transform: uppercase;
  margin-bottom: 7px;
}

.product-name {
  color: #172b4d;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.4;
  margin-bottom: 8px;
  overflow-wrap: anywhere;
}

.product-description {
  color: #718096;
  font-size: 12px;
  line-height: 1.6;
  min-height: 38px;
  margin-bottom: 14px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Product Price */
.product-price {
  color: #172b4d;
  font-size: 19px;
  font-weight: 800;
  margin-bottom: 10px;
}

/* Product Rating */
.product-rating {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  padding-top: 11px;
  border-top: 1px solid #edf0f5;
  font-size: 12px;
}

.rating-stars {
  display: flex;
  gap: 2px;
  color: #f5a623;
  font-size: 12px;
}

.product-rating strong {
  color: #172b4d;
  font-size: 12px;
}

.review-count {
  color: #8290a5;
  font-size: 11px;
}

.no-reviews {
  color: #94a3b8;
  font-size: 12px;
}

/* Card Action */
.card-action {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #2457d6;
  font-size: 12px;
  font-weight: 650;
  margin-top: 13px;
}

.product-card:hover .card-action {
  color: #1945b3;
}

/* Loading and Empty States */
.status-message,
.empty-state {
  padding: 55px 20px;
  text-align: center;
  background: #ffffff;
  border: 1px solid #e8edf4;
  border-radius: 11px;
}

.status-message p {
  margin-top: 13px;
  color: #718096;
  font-size: 14px;
}

.empty-state i {
  display: block;
  color: #94a3b8;
  font-size: 40px;
  margin-bottom: 14px;
}

.empty-state h4 {
  color: #172b4d;
  font-weight: 700;
}

.empty-state p {
  max-width: 430px;
  margin: 10px auto 20px;
  color: #718096;
  font-size: 13px;
  line-height: 1.6;
}

.primary-button {
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background: #2457d6;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
}

.primary-button:hover {
  background: #1945b3;
}


.add-cart-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin-top: 15px;
  padding: 11px 14px;
  border: none;
  border-radius: 8px;
  background: #2457d6;
  color: #ffffff;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  transition: background 0.2s ease;
}

.add-cart-button:hover {
  background: #1945b3;
}

.add-cart-button i {
  font-size: 16px;
}

/* Footer */
.marketplace-footer {
  background: #ffffff;
  border-top: 1px solid #e8edf4;
  padding: 24px 0;
}

.footer-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.footer-content h5 {
  color: #172b4d;
  font-size: 15px;
  font-weight: 750;
  margin-bottom: 5px;
}

.footer-content p {
  color: #8290a5;
  font-size: 12px;
  margin: 0;
}

.footer-content > span {
  color: #8290a5;
  font-size: 11px;
}

/* Responsive Design */
@media (max-width: 1199px) {
  .product-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }

  .welcome-user {
    display: none;
  }

  .product-image-container {
    height: 165px;
  }

  .product-content {
    padding: 13px;
  }

  .product-name {
    font-size: 14px;
  }
}

@media (max-width: 480px) {
  .brand-name {
    font-size: 21px;
  }

  .search-heading h1 {
    font-size: 23px;
  }

  .product-grid {
    grid-template-columns: 1fr;
  }

  .product-image-container {
    height: 210px;
  }

  .footer-content {
    flex-direction: column;
    align-items: flex-start;
  }
}

</style>
