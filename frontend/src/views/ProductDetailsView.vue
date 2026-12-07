
<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ProductReviews from '@/components/ProductReviews.vue'

const route = useRoute()
const router = useRouter()

const API_URL = 'http://localhost:3001/api'

const product = ref(null)
const loading = ref(false)
const errorMessage = ref('')
const quantity = ref(1)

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
    const cart = JSON.parse(sessionStorage.getItem('cart') || '[]')

    const existingProduct = cart.find(
      item => Number(item.id) === Number(product.value.id)
    )

    if (existingProduct) {
      const currentQuantity = Number(existingProduct.quantity || 0)

      if (currentQuantity + quantity.value > available) {
        alert('Requested quantity exceeds available stock.')
        return
      }

      existingProduct.quantity = currentQuantity + quantity.value
    } else {
      cart.push({
        id: product.value.id,
        name: product.value.name,
        brand: product.value.brandName || product.value.brand || '',
        price: Number(product.value.price),
        imageUrl: product.value.imageUrl || '',
        quantity: quantity.value
      })
    }

    sessionStorage.setItem('cart', JSON.stringify(cart))

    alert(`${product.value.name} added to your cart!`)

    quantity.value = 1
  } catch (error) {
    console.error('Unable to add product to cart:', error)
    alert('Unable to add product to your cart.')
  }
}

onMounted(() => {
  loadProductDetails()
})
</script>

<template>
  <div class="product-details-page">

    <!-- Navigation Bar -->
    <nav class="navbar">
      <div class="navbar-inner">
        <div class="brand-logo" @click="goBack">
          Search N' Go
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
          <ProductReviews :product-id="Number(product.id)" />
        </section>

      </template>

    </main>
  </div>
</template>

<style scoped>
/* General Page */
.product-details-page {
  min-height: 100vh;
  background: #f5f7fb;
  color: #172b4d;
  font-family: Arial, sans-serif;
}

/* Navigation */
.navbar {
  background: #ffffff;
  border-bottom: 1px solid #e9edf3;
  padding: 0 6%;
}

.navbar-inner {
  max-width: 1400px;
  min-height: 76px;
  margin: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand-logo {
  color: #172b4d;
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -1px;
  cursor: pointer;
}

.brand-logo span {
  color: #3563dc;
}

.navbar-actions {
  display: flex;
  align-items: center;
}

.back-button {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 17px;
  border: 1px solid #e5e9f1;
  border-radius: 8px;
  background: #ffffff;
  color: #34435c;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  transition: all 0.2s ease;
}

.back-button:hover {
  background: #edf3ff;
  border-color: #d5e1fb;
  color: #2457d6;
}

/* Main Content */
.main-content {
  max-width: 1200px;
  width: 90%;
  margin: 35px auto 60px;
}

/* Breadcrumb */
.breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 22px;
  color: #8490a3;
  font-size: 13px;
}

.breadcrumb span {
  cursor: pointer;
}

.breadcrumb span:hover {
  color: #2457d6;
}

.breadcrumb i {
  font-size: 10px;
}

.breadcrumb strong {
  color: #34435c;
  font-weight: 600;
}

/* Product Card */
.product-card {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 45px;
  padding: 35px;
  background: #ffffff;
  border: 1px solid #e9edf3;
  border-radius: 13px;
  box-shadow: 0 5px 20px rgba(25, 42, 70, 0.04);
}

/* Product Image */
.product-image-section {
  min-width: 0;
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.product-image {
  width: 100%;
  height: 430px;
  object-fit: contain;
  border-radius: 10px;
  background: #f8f9fc;
}

.image-placeholder {
  width: 100%;
  height: 430px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: #f5f7fb;
  border: 1px dashed #d6deea;
  border-radius: 10px;
  color: #8490a3;
}

.image-placeholder i {
  font-size: 55px;
  color: #b5c0d0;
}

.image-placeholder span {
  font-size: 16px;
  font-weight: 650;
  color: #52627a;
}

.image-placeholder small {
  font-size: 12px;
}

/* Product Information */
.product-information {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.product-category {
  display: inline-block;
  padding: 6px 11px;
  margin-bottom: 17px;
  background: #edf3ff;
  border-radius: 5px;
  color: #2457d6;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.product-brand {
  margin: 0 0 8px;
  color: #8490a3;
  font-size: 13px;
  font-weight: 600;
}

.product-name {
  margin: 0;
  color: #172b4d;
  font-size: 29px;
  line-height: 1.3;
  font-weight: 750;
}

.product-price {
  margin-top: 18px;
  color: #2457d6;
  font-size: 27px;
  font-weight: 750;
}

/* Stock Status */
.stock-status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 15px;
  font-size: 12px;
}

.in-stock {
  color: #16834a;
  font-weight: 700;
}

.out-of-stock {
  color: #d04444;
  font-weight: 700;
}

.stock-quantity {
  color: #8490a3;
}

/* Divider */
.product-divider {
  width: 100%;
  height: 1px;
  margin: 23px 0;
  background: #edf0f5;
}

/* Description */
.product-description {
  width: 100%;
}

.product-description h3 {
  margin: 0 0 10px;
  color: #263954;
  font-size: 15px;
  font-weight: 700;
}

.product-description p {
  margin: 0;
  color: #68778e;
  font-size: 13px;
  line-height: 1.8;
}

/* Product Information List */
.product-information-list {
  width: 100%;
  margin-top: 22px;
}

.information-row {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  padding: 11px 0;
  border-bottom: 1px solid #f0f2f6;
  font-size: 13px;
}

.information-row span {
  color: #8490a3;
}

.information-row strong {
  color: #34435c;
  font-weight: 650;
  text-align: right;
}

/* Cart Section */
.cart-section {
  width: 100%;
  margin-top: 22px;
  padding-top: 20px;
  border-top: 1px solid #edf0f5;
}

.quantity-label {
  display: block;
  margin-bottom: 10px;
  color: #34435c;
  font-size: 13px;
  font-weight: 650;
}

.cart-controls {
  display: flex;
  gap: 12px;
}

.quantity-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 125px;
  height: 48px;
  border: 1px solid #e2e7ef;
  border-radius: 8px;
}

.quantity-control button {
  width: 38px;
  height: 100%;
  border: none;
  background: transparent;
  color: #34435c;
  cursor: pointer;
}

.quantity-control button:disabled {
  color: #c3cbd7;
  cursor: not-allowed;
}

.quantity-control span {
  font-size: 14px;
  font-weight: 650;
}

.add-cart-button {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  height: 48px;
  border: none;
  border-radius: 8px;
  background: #2457d6;
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}

.add-cart-button:hover:not(:disabled) {
  background: #1945b3;
  transform: translateY(-1px);
}

.add-cart-button:disabled {
  background: #aab4c4;
  cursor: not-allowed;
}

.add-cart-button i {
  font-size: 17px;
}

/* Shopping Note */
.shopping-note {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 18px;
  color: #8490a3;
  font-size: 11px;
}

.shopping-note i {
  color: #16834a;
  font-size: 16px;
}

/* Reviews */
.reviews-section {
  margin-top: 30px;
  padding: 30px;
  background: #ffffff;
  border: 1px solid #e9edf3;
  border-radius: 13px;
  box-shadow: 0 5px 20px rgba(25, 42, 70, 0.04);
}

/* Loading */
.status-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 300px;
  gap: 15px;
  color: #68778e;
  font-size: 14px;
}

.spinner {
  width: 35px;
  height: 35px;
  border: 3px solid #e5eaf2;
  border-top-color: #2457d6;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Error */
.error-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 300px;
  gap: 15px;
  color: #d04444;
  text-align: center;
}

.error-message > i {
  font-size: 35px;
}

.error-message p {
  font-size: 14px;
}

/* Responsive Design */
@media (max-width: 850px) {
  .product-card {
    grid-template-columns: 1fr;
    gap: 30px;
    padding: 25px;
  }

  .product-image,
  .image-placeholder {
    height: 350px;
  }

  .product-information {
    width: 100%;
  }
}

@media (max-width: 550px) {
  .navbar {
    padding: 0 5%;
  }

  .navbar-inner {
    min-height: 65px;
  }

  .brand-logo {
    font-size: 21px;
  }

  .back-button {
    padding: 9px 11px;
    font-size: 11px;
  }

  .main-content {
    width: 92%;
    margin-top: 22px;
  }

  .product-card {
    padding: 18px;
    gap: 22px;
  }

  .product-image,
  .image-placeholder {
    height: 260px;
  }

  .product-name {
    font-size: 23px;
  }

  .product-price {
    font-size: 24px;
  }

  .cart-controls {
    flex-direction: column;
  }

  .quantity-control {
    width: 125px;
  }

  .add-cart-button {
    width: 100%;
    flex: none;
  }

  .reviews-section {
    padding: 18px;
  }
}
</style>
