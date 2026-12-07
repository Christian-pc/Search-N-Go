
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

const productCode = ref('')
const name = ref('')
const brandName = ref('')
const description = ref('')
const price = ref('')
const quantityAvailable = ref(0)
const categoryId = ref('')

const categories = ref([])
const categoryOptions = ref([])

const errorMessage = ref('')
const successMessage = ref('')
const loading = ref(false)
const loadingCategories = ref(false)

// Check whether the logged-in user is a store account
function checkStoreAccess() {
  const user = JSON.parse(sessionStorage.getItem('user') || 'null')

  if (!sessionStorage.getItem('token') || user?.role !== 'store') {
    router.push('/')
    return false
  }

  return true
}

// Load existing categories from the backend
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

// Add a new product
async function addProduct() {
  errorMessage.value = ''
  successMessage.value = ''

  // Client-side validation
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

  if (Number(price.value) <= 0) {
    errorMessage.value = 'Price must be greater than zero.'
    return
  }

  if (
    !Number.isInteger(Number(quantityAvailable.value)) ||
    Number(quantityAvailable.value) < 0
  ) {
    errorMessage.value = 'Quantity must be a whole number of zero or greater.'
    return
  }

  const token = sessionStorage.getItem('token')

  if (!token) {
    errorMessage.value = 'Please log in with your store account first.'
    return
  }

  loading.value = true

  try {
    const productData = {
      productCode: productCode.value.trim(),
      name: name.value.trim(),
      brandName: brandName.value.trim(),
      description: description.value.trim(),
      price: Number(price.value),
      quantityAvailable: Number(quantityAvailable.value),
      categoryId: Number(categoryId.value)
    }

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

    successMessage.value = 'Product added successfully!'

    // Clear the form after successful submission
    productCode.value = ''
    name.value = ''
    brandName.value = ''
    description.value = ''
    price.value = ''
    quantityAvailable.value = 0
    categoryId.value = ''

  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (checkStoreAccess()) {
    loadCategories()
  }
})


</script>

<template>
  <div class="product-container">

    <BCard class="product-card shadow">

      <div class="mb-4">
        <h2 class="fw-bold">Add New Product</h2>
        <p class="text-secondary">
          Enter the product information below.
        </p>
      </div>

      <!-- Error message -->
      <BAlert
        v-if="errorMessage"
        variant="danger"
        show
        dismissible
        @dismissed="errorMessage = ''"
      >
        {{ errorMessage }}
      </BAlert>

      <!-- Success message -->
      <BAlert
        v-if="successMessage"
        variant="success"
        show
        dismissible
        @dismissed="successMessage = ''"
      >
        {{ successMessage }}
      </BAlert>

      <form @submit.prevent="addProduct">

        <!-- Product code -->
        <BFormGroup
          label="Product Code"
          class="mb-3"
        >
          <BFormInput
            v-model="productCode"
            placeholder="Enter product code"
            required
          />
        </BFormGroup>

        <!-- Product name -->
        <BFormGroup
          label="Product Name"
          class="mb-3"
        >
          <BFormInput
            v-model="name"
            placeholder="Enter product name"
            required
          />
        </BFormGroup>

        <!-- Brand -->
        <BFormGroup
          label="Brand Name"
          class="mb-3"
        >
          <BFormInput
            v-model="brandName"
            placeholder="Enter brand name"
            required
          />
        </BFormGroup>

        <!-- Description -->
        <BFormGroup
          label="Description"
          class="mb-3"
        >
          <textarea
            v-model="description"
            class="form-control"
            rows="3"
            placeholder="Enter product description"
            required
          ></textarea>
        </BFormGroup>

        <!-- Price -->
        <BFormGroup
          label="Price ($)"
          class="mb-3"
        >
          <BFormInput
            v-model="price"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Enter price"
            required
          />
        </BFormGroup>

        <!-- Quantity -->
        <BFormGroup
          label="Available Quantity"
          class="mb-3"
        >
          <BFormInput
            v-model.number="quantityAvailable"
            type="number"
            min="0"
            step="1"
            required
          />
        </BFormGroup>

        <!-- Category -->
        <BFormGroup
          label="Category"
          class="mb-4"
        >
          <BFormSelect
            v-model="categoryId"
            :options="categoryOptions"
            :disabled="loadingCategories || categories.length === 0"
            required
          />

          <small v-if="loadingCategories" class="text-secondary">
            Loading categories...
          </small>

          <small
            v-else-if="categories.length === 0"
            class="text-danger"
          >
            No categories available. Please add a category first.
          </small>
        </BFormGroup>

        <!-- Buttons -->
        <div class="d-flex gap-2">

          <BButton
            type="submit"
            variant="primary"
            :disabled="loading || loadingCategories || categories.length === 0"
          >
            {{ loading ? 'Adding Product...' : 'Add Product' }}
          </BButton>

          <BButton
            type="button"
            variant="secondary"
            @click="router.push('/dashboard')"
          >
            Cancel
          </BButton>

        </div>

      </form>

    </BCard>

  </div>
</template>

<style scoped>
.product-container {
  min-height: 100vh;
  background-color: #f1f5f9;
  padding: 40px 20px;
}

.product-card {
  max-width: 650px;
  margin: 0 auto;
  border: none;
  border-radius: 12px;
}

h2 {
  color: #1e293b;
}
</style>
