```vue
<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

import {
  BCard,
  BButton,
  BFormGroup,
  BFormInput,
  BFormSelect,
  BAlert
} from 'bootstrap-vue-next'

const router = useRouter()
const API_URL = 'http://localhost:3001/api'

// Product form fields
const productCode = ref('')
const name = ref('')
const brandName = ref('')
const description = ref('')
const imageUrl = ref('')
const price = ref('')
const quantityAvailable = ref(0)
const categoryId = ref('')

// Categories
const categories = ref([])
const categoryOptions = ref([])

// Messages and loading states
const errorMessage = ref('')
const successMessage = ref('')
const loading = ref(false)
const loadingCategories = ref(false)


// Check store account access
function checkStoreAccess() {
  const user = JSON.parse(sessionStorage.getItem('user') || 'null')

  if (!sessionStorage.getItem('token') || user?.role !== 'store') {
    router.push('/')
    return false
  }

  return true
}


// Load categories
async function loadCategories() {
  loadingCategories.value = true

  try {
    const response = await fetch(`${API_URL}/categories`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Could not load categories.')
    }

    categories.value = data

    categoryOptions.value = [
      { value: '', text: 'Select a category', disabled: true },
      ...data.map(category => ({
        value: String(category.id),
        text: category.name || category.categoryName || `Category ${category.id}`
      }))
    ]

  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loadingCategories.value = false
  }
}


// Add product
async function addProduct() {
  errorMessage.value = ''
  successMessage.value = ''

  // Check required fields
  if (
    !productCode.value.trim() ||
    !name.value.trim() ||
    !brandName.value.trim() ||
    !description.value.trim() ||
    price.value === '' ||
    categoryId.value === ''
  ) {
    errorMessage.value = 'Please complete all required fields.'
    return
  }

  // Validate price
  if (!Number.isFinite(Number(price.value)) || Number(price.value) <= 0) {
    errorMessage.value = 'Price must be greater than zero.'
    return
  }

  // Validate quantity
  if (
    !Number.isInteger(Number(quantityAvailable.value)) ||
    Number(quantityAvailable.value) < 0
  ) {
    errorMessage.value = 'Quantity must be a whole number of zero or greater.'
    return
  }

  // Validate image URL if provided
  if (imageUrl.value.trim()) {
    try {
      const url = new URL(imageUrl.value.trim())

      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error()
      }
    } catch {
      errorMessage.value = 'Please enter a valid image URL.'
      return
    }
  }

  // Get authentication token
  const token = sessionStorage.getItem('token')

  if (!token) {
    errorMessage.value = 'Please log in with your store account first.'
    return
  }

  loading.value = true

  try {
    // Prepare product information
    const productData = {
      productCode: productCode.value.trim(),
      name: name.value.trim(),
      brandName: brandName.value.trim(),
      description: description.value.trim(),
      imageUrl: imageUrl.value.trim() || null,
      price: Number(price.value),
      quantityAvailable: Number(quantityAvailable.value),
      categoryId: Number(categoryId.value)
    }

    // Send product information to the API
    const response = await fetch(`${API_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(productData)
    })

    const data = await response.json()

    if (!response.ok) {
      const message = Array.isArray(data.errors)
        ? data.errors.join(', ')
        : data.error || 'Unable to add product.'

      throw new Error(message)
    }

    // Success message
    successMessage.value = 'Product added successfully!'

    // Clear the form
    productCode.value = ''
    name.value = ''
    brandName.value = ''
    description.value = ''
    imageUrl.value = ''
    price.value = ''
    quantityAvailable.value = 0
    categoryId.value = ''

  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}


// Cancel and return to store dashboard
function cancelAddProduct() {
  router.push('/store-dashboard')
}


// Load categories when the page opens
onMounted(() => {
  if (checkStoreAccess()) {
    loadCategories()
  }
})
</script>


<!-- Vue template -->

<template>
  <div class="product-page">

    <div class="page-container">

      <!-- Page Heading -->
      <div class="page-heading">
        <div class="heading-icon">
          <i class="bi bi-box-seam"></i>
        </div>

        <div>
          <h1>Add New Product</h1>
          <p>Add a new item to your store inventory.</p>
        </div>
      </div>

      <!-- Product Form Card -->
      <BCard class="product-card">

        <div class="form-heading">
          <h2>Product Information</h2>
          <p>Enter the details of the product you want to add.</p>
        </div>

        <!-- Error -->
        <BAlert
          v-if="errorMessage"
          variant="danger"
          show
          dismissible
          @dismissed="errorMessage = ''"
        >
          <i class="bi bi-exclamation-circle me-2"></i>
          {{ errorMessage }}
        </BAlert>

        <!-- Success -->
        <BAlert
          v-if="successMessage"
          variant="success"
          show
          dismissible
          @dismissed="successMessage = ''"
        >
          <i class="bi bi-check-circle me-2"></i>
          {{ successMessage }}
        </BAlert>

        <form @submit.prevent="addProduct">

          <!-- Basic Information -->
          <div class="form-section">

            <div class="section-title">
              <i class="bi bi-info-circle"></i>
              Basic Information
            </div>

            <div class="form-grid">

              <BFormGroup label="Product Code" class="custom-group">
                <BFormInput
                  v-model="productCode"
                  placeholder="e.g. PROD-001"
                  required
                />
              </BFormGroup>

              <BFormGroup label="Product Name" class="custom-group">
                <BFormInput
                  v-model="name"
                  placeholder="Enter product name"
                  required
                />
              </BFormGroup>

              <BFormGroup label="Brand Name" class="custom-group">
                <BFormInput
                  v-model="brandName"
                  placeholder="Enter brand name"
                  required
                />
              </BFormGroup>

              <BFormGroup label="Category" class="custom-group">
                <BFormSelect
                  v-model="categoryId"
                  :options="categoryOptions"
                  :disabled="loadingCategories || categories.length === 0"
                  required
                />

                <small v-if="loadingCategories" class="field-note">
                  Loading categories...
                </small>

                <small
                  v-else-if="categories.length === 0"
                  class="text-danger"
                >
                  No categories available.
                </small>
              </BFormGroup>

            </div>

            <!-- Product Description -->
            <BFormGroup
              label="Product Description"
              class="custom-group description-group"
            >
              <textarea
                v-model="description"
                class="form-control"
                rows="4"
                placeholder="Describe the product, its features and details..."
                required
              ></textarea>
            </BFormGroup>

            <!-- Product Image URL -->
            <BFormGroup
              label="Product Image URL (Optional)"
              class="custom-group"
            >
              <BFormInput
                v-model="imageUrl"
                type="url"
                placeholder="https://example.com/product-image.jpg"
              />

              <small class="field-note">
                Paste a direct link to the product image.
              </small>
            </BFormGroup>

          </div>

          <div class="form-divider"></div>

          <!-- Pricing and Inventory -->
          <div class="form-section">

            <div class="section-title">
              <i class="bi bi-currency-dollar"></i>
              Pricing & Inventory
            </div>

            <div class="form-grid">

              <BFormGroup label="Product Price ($)" class="custom-group">
                <BFormInput
                  v-model="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
              </BFormGroup>

              <BFormGroup label="Available Quantity" class="custom-group">
                <BFormInput
                  v-model.number="quantityAvailable"
                  type="number"
                  min="0"
                  step="1"
                  required
                />
              </BFormGroup>

            </div>

          </div>

          <div class="form-divider"></div>

          <!-- Actions -->
          <div class="form-actions">

            <BButton
              type="button"
              class="cancel-button"
              @click="cancelAddProduct"
            >
              Cancel
            </BButton>

            <BButton
              type="submit"
              class="submit-button"
              :disabled="loading || loadingCategories || categories.length === 0"
            >
              <i class="bi bi-plus-lg me-2"></i>
              {{ loading ? 'Adding Product...' : 'Add Product' }}
            </BButton>

          </div>

        </form>

      </BCard>

      <p class="bottom-note">
        <i class="bi bi-shield-check"></i>
        Make sure all product information is accurate before submitting.
      </p>

    </div>
  </div>
</template>


<!-- CSS link -->
<style src="@/assets/AddProductView.css" scoped></style>
