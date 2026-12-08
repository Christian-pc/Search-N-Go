
<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

import {
  getCart,
  removeFromCart,
  updateQuantity
} from '../Services/cartService'

const router = useRouter()

const cartItems = ref([])

function loadCart() {
  cartItems.value = getCart()
}

onMounted(() => {
  loadCart()
  window.addEventListener('cart-updated', loadCart)
})

onUnmounted(() => {
  window.removeEventListener('cart-updated', loadCart)
})

function removeItem(id) {
  removeFromCart(id)
  loadCart()
}

function changeQuantity(id, quantity) {
  updateQuantity(id, Number(quantity))
  loadCart()
}

const totalItems = computed(() =>
  cartItems.value.reduce((total, item) => total + item.quantity, 0)
)

const totalPrice = computed(() =>
  cartItems.value.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )
)

function getImageUrl(imageUrl) {
  if (!imageUrl) return ''

  if (imageUrl.startsWith('http')) {
    return imageUrl
  }

  return `http://localhost:3001${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`
}
</script>











<!--Vue html template-->

<template>
  <div class="container py-4">
    <h2 class="mb-4">My Shopping Cart</h2>

    <div v-if="cartItems.length === 0" class="text-center py-5">
      <h4>Your cart is empty</h4>
      <p class="text-muted">You haven't added any products yet.</p>

      <button
        class="btn btn-primary"
        @click="router.push('/customer-dashboard')"
      >
        Continue Shopping
      </button>
    </div>

    <div v-else class="row">
      <!-- Cart products -->
      <div class="col-lg-8">
        <div
          v-for="item in cartItems"
          :key="item.id"
          class="card mb-3"
        >
          <div class="card-body">
            <div class="row align-items-center">
              <div class="col-3">
                <img
                  v-if="item.imageUrl"
                  :src="getImageUrl(item.imageUrl)"
                  :alt="item.name"
                  class="img-fluid rounded product-image"
                />
                <div
                  v-else
                  class="image-placeholder"
                >
                  No Image
                </div>
              </div>

              <div class="col-9 col-md-5">
                <h5>{{ item.name }}</h5>
                <p class="text-muted mb-1">
                  {{ item.brand }}
                </p>
                <strong>${{ item.price.toFixed(2) }}</strong>
              </div>

              <div class="col-7 col-md-2 mt-3 mt-md-0">
                <label class="form-label">Quantity</label>
                <input
                  type="number"
                  min="1"
                  class="form-control"
                  :value="item.quantity"
                  @change="changeQuantity(
                    item.id,
                    $event.target.value
                  )"
                />
              </div>

              <div class="col-5 col-md-2 mt-3 mt-md-0 text-end">
                <strong>
                  ${{ (item.price * item.quantity).toFixed(2) }}
                </strong>

                <button
                  class="btn btn-sm btn-outline-danger d-block mt-2 ms-auto"
                  @click="removeItem(item.id)"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          class="btn btn-outline-secondary"
          @click="router.push('/customer-dashboard')"
        >
          Continue Shopping
        </button>
      </div>

      <!-- Order summary -->
      <div class="col-lg-4 mt-4 mt-lg-0">
        <div class="card">
          <div class="card-body">
            <h5 class="mb-3">Order Summary</h5>

            <div class="d-flex justify-content-between mb-2">
              <span>Total items:</span>
              <span>{{ totalItems }}</span>
            </div>

            <div class="d-flex justify-content-between mb-3">
              <strong>Total:</strong>
              <strong>${{ totalPrice.toFixed(2) }}</strong>
            </div>

            <button
              class="btn btn-primary w-100"
              disabled
            >
              Checkout (Coming Soon)
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.product-image {
  width: 110px;
  height: 100px;
  object-fit: contain;
}

.image-placeholder {
  width: 110px;
  height: 100px;
  background: #f1f1f1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #777;
  border-radius: 6px;
  font-size: 13px;
}
</style>
