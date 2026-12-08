<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import StoreProductReviews from '@/components/StoreProductReviews.vue'
import { imageSrc, isValidImageLocation, checkImageFile } from '../Services/imageSrc'

const route = useRoute()
const router = useRouter()

const API_URL = 'http://localhost:3001/api'

const product = ref(null)
const loading = ref(false)
const errorMessage = ref('')
const store = ref(null)

// Edit and delete states
const isEditing = ref(false)
const saving = ref(false)
const deleting = ref(false)

// Categories for the edit form
const categories = ref([])

// Editable product information
const editForm = ref({
  productCode: '',
  name: '',
  brandName: '',
  description: '',
  imageUrl: '',
  price: '',
  quantityAvailable: 0,
  categoryId: ''
})

// New picture file chosen in the edit form (replaces the current picture when saved)
const editImageFile = ref(null)
const editImagePreview = ref('')
const editImageInput = ref(null)


// Called when a picture file is chosen: checks it and shows a preview
function onEditImageSelected(event) {
  const file = event.target.files[0] || null
  errorMessage.value = ''

  if (file) {
    const problem = checkImageFile(file)
    if (problem) {
      errorMessage.value = problem
      clearEditImageFile()
      return
    }
  }

  setEditPreview(file)
  editImageFile.value = file
}

// Shows a preview of the chosen file, freeing the previous preview's memory
function setEditPreview(file) {
  if (editImagePreview.value) URL.revokeObjectURL(editImagePreview.value)
  editImagePreview.value = file ? URL.createObjectURL(file) : ''
}

// Removes the chosen file and empties the file input
function clearEditImageFile() {
  editImageFile.value = null
  setEditPreview(null)
  if (editImageInput.value) editImageInput.value.value = ''
}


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


// Load categories for editing
async function loadCategories() {
  try {
    const response = await fetch(`${API_URL}/categories`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to load categories.')
    }

    categories.value = data

  } catch (error) {
    console.error('Category loading error:', error)
    errorMessage.value = error.message
  }
}


// Open edit form and fill it with existing product information
async function editProduct() {
  await loadCategories()

  if (!product.value) return

  editForm.value = {
    productCode: product.value.productCode || '',
    name: product.value.name || '',
    brandName: product.value.brandName || product.value.brand || '',
    description: product.value.description || '',
    imageUrl: product.value.imageUrl || '',
    price: product.value.price ?? '',
    quantityAvailable: product.value.quantityAvailable ?? 0,
    categoryId: String(
      product.value.category?.id ||
      product.value.categoryId ||
      ''
    )
  }

  clearEditImageFile()
  isEditing.value = true
  errorMessage.value = ''
}


// Cancel editing
function cancelEdit() {
  clearEditImageFile()
  isEditing.value = false
  errorMessage.value = ''
}


// Save updated product information
async function saveProduct() {
  errorMessage.value = ''

  if (
    !editForm.value.productCode.trim() ||
    !editForm.value.name.trim() ||
    !editForm.value.brandName.trim() ||
    !editForm.value.description.trim() ||
    editForm.value.price === '' ||
    editForm.value.categoryId === ''
  ) {
    errorMessage.value = 'Please complete all required fields.'
    return
  }

  if (
    !Number.isFinite(Number(editForm.value.price)) ||
    Number(editForm.value.price) <= 0
  ) {
    errorMessage.value = 'Price must be greater than zero.'
    return
  }

  if (
    !Number.isInteger(Number(editForm.value.quantityAvailable)) ||
    Number(editForm.value.quantityAvailable) < 0
  ) {
    errorMessage.value = 'Quantity must be a whole number of zero or greater.'
    return
  }

  // Validate the image link if one is kept (a chosen file replaces it).
  // Uploaded pictures are stored as /uploads/... paths, which are also allowed.
  if (
    !editImageFile.value &&
    editForm.value.imageUrl.trim() &&
    !isValidImageLocation(editForm.value.imageUrl.trim())
  ) {
    errorMessage.value = 'Please enter a valid image URL.'
    return
  }

  const token = sessionStorage.getItem('token')

  if (!token) {
    errorMessage.value = 'Please log in again.'
    return
  }

  saving.value = true

  try {
    // Sent as a form, so a new picture file can be included
    const updatedProduct = new FormData()
    updatedProduct.append('productCode', editForm.value.productCode.trim())
    updatedProduct.append('name', editForm.value.name.trim())
    updatedProduct.append('brandName', editForm.value.brandName.trim())
    updatedProduct.append('description', editForm.value.description.trim())
    updatedProduct.append('price', String(Number(editForm.value.price)))
    updatedProduct.append('quantityAvailable', String(Number(editForm.value.quantityAvailable)))
    updatedProduct.append('categoryId', String(Number(editForm.value.categoryId)))

    // A new file replaces the picture; otherwise the link is kept (blank removes the picture)
    if (editImageFile.value) {
      updatedProduct.append('image', editImageFile.value)
    } else {
      updatedProduct.append('imageUrl', editForm.value.imageUrl.trim())
    }

    // No Content-Type header: the browser sets it for forms, including the file boundary
    const response = await fetch(
      `${API_URL}/products/${route.params.id}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: updatedProduct
      }
    )

    const data = await response.json()

    if (!response.ok) {
      const message = Array.isArray(data.errors)
        ? data.errors.join(', ')
        : data.error || 'Unable to update product.'

      throw new Error(message)
    }

    isEditing.value = false
    clearEditImageFile()

    // Reload the latest product information
    await loadProductDetails()

  } catch (error) {
    console.error(error)
    errorMessage.value = error.message
  } finally {
    saving.value = false
  }
}


// Delete product
async function deleteProduct() {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${product.value.name}"? This action cannot be undone.`
  )

  if (!confirmed) return

  const token = sessionStorage.getItem('token')

  if (!token) {
    errorMessage.value = 'Please log in again.'
    return
  }

  deleting.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(
      `${API_URL}/products/${route.params.id}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.error || 'Unable to delete product.')
    }

    // Return to store dashboard
    router.push('/store-dashboard')

  } catch (error) {
    console.error(error)
    errorMessage.value = error.message
  } finally {
    deleting.value = false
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


// Load initial information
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

// Free the preview's memory when leaving the page
onUnmounted(() => {
  setEditPreview(null)
})
</script>


<!-- Vue Template -->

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


      <!-- Error -->
      <div v-else-if="errorMessage && !product" class="error-message">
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


        <!-- Error message -->
        <div v-if="errorMessage" class="error-message">
          <i class="bi bi-exclamation-circle"></i>
          {{ errorMessage }}
        </div>


        <!-- Edit Product Form -->
        <section v-if="isEditing" class="edit-product-card">

          <div class="edit-heading">
            <h2>
              <i class="bi bi-pencil-square"></i>
              Edit Product
            </h2>
            <p>Update your product information below.</p>
          </div>


          <form @submit.prevent="saveProduct">

            <div class="edit-form-grid">

              <div class="edit-form-group">
                <label>Product Code</label>
                <input
                  v-model="editForm.productCode"
                  type="text"
                  required
                />
              </div>

              <div class="edit-form-group">
                <label>Product Name</label>
                <input
                  v-model="editForm.name"
                  type="text"
                  required
                />
              </div>

              <div class="edit-form-group">
                <label>Brand Name</label>
                <input
                  v-model="editForm.brandName"
                  type="text"
                  required
                />
              </div>

              <div class="edit-form-group">
                <label>Category</label>
                <select
                  v-model="editForm.categoryId"
                  required
                >
                  <option value="" disabled>
                    Select a category
                  </option>

                  <option
                    v-for="category in categories"
                    :key="category.id"
                    :value="String(category.id)"
                  >
                    {{ category.name }}
                  </option>
                </select>
              </div>

              <div class="edit-form-group full-width">
                <label>Description</label>
                <textarea
                  v-model="editForm.description"
                  rows="4"
                  required
                ></textarea>
              </div>

              <div class="edit-form-group full-width">
                <label>Product Image (Optional)</label>

                <!-- The new file's preview, or else the current picture -->
                <img
                  v-if="editImagePreview || editForm.imageUrl"
                  :src="editImagePreview || imageSrc(editForm.imageUrl)"
                  alt="Product image"
                  style="max-width: 200px; max-height: 150px; object-fit: contain; border-radius: 6px;"
                />

                <input
                  ref="editImageInput"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  @change="onEditImageSelected"
                />
                <small>
                  Choose a new picture (JPG, PNG, WEBP or GIF, up to 2 MB) to replace the current one.
                  <button
                    v-if="editImageFile"
                    type="button"
                    class="btn btn-link btn-sm p-0 align-baseline"
                    @click="clearEditImageFile"
                  >
                    Keep the current picture
                  </button>
                </small>

                <!-- type="text", not "url": uploaded pictures are /uploads/... paths -->
                <input
                  v-model="editForm.imageUrl"
                  type="text"
                  placeholder="Or paste a link: https://example.com/product-image.jpg"
                  :disabled="!!editImageFile"
                />
                <small>Clear this link (with no file chosen) to remove the picture.</small>
              </div>

              <div class="edit-form-group">
                <label>Price ($)</label>
                <input
                  v-model="editForm.price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                />
              </div>

              <div class="edit-form-group">
                <label>Available Quantity</label>
                <input
                  v-model.number="editForm.quantityAvailable"
                  type="number"
                  min="0"
                  step="1"
                  required
                />
              </div>

            </div>


            <!-- Edit Form Buttons -->
            <div class="edit-form-actions">

              <button
                type="button"
                class="cancel-edit-button"
                @click="cancelEdit"
                :disabled="saving"
              >
                Cancel
              </button>

              <button
                type="submit"
                class="save-product-button"
                :disabled="saving"
              >
                <i class="bi bi-check-lg"></i>
                {{ saving ? 'Saving...' : 'Save Changes' }}
              </button>

            </div>

          </form>

        </section>


        <!-- Normal Product Details -->
        <section v-else class="product-card">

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


            <!-- Edit and Delete Buttons -->
            <div class="product-action-buttons">

              <button
                class="edit-product-button"
                @click="editProduct"
                :disabled="deleting"
              >
                <i class="bi bi-pencil-square"></i>
                Edit Product
              </button>

              <button
                class="delete-product-button"
                @click="deleteProduct"
                :disabled="deleting"
              >
                <i class="bi bi-trash"></i>
                {{ deleting ? 'Deleting...' : 'Delete Product' }}
              </button>

            </div>

          </div>

        </section>


        <!-- Customer Reviews -->
        <section v-if="!isEditing" class="reviews-section">

          <StoreProductReviews
            :product-id="Number(product.id)"
          />

        </section>

      </template>

    </main>

  </div>
</template>


<!-- CSS -->
<style src="@/assets/StoreProductDetailsView.css" scoped></style>

<style scoped>
/* Edit Product Card */
.edit-product-card {
  background: white;
  padding: 30px;
  border-radius: 14px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
  margin-bottom: 30px;
}

.edit-heading {
  margin-bottom: 25px;
}

.edit-heading h2 {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 8px;
}

.edit-heading p {
  color: #777;
}

.edit-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.edit-form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.edit-form-group label {
  font-weight: 600;
  color: #333;
}

.edit-form-group input,
.edit-form-group select,
.edit-form-group textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 7px;
  font-size: 14px;
  outline: none;
}

.edit-form-group input:focus,
.edit-form-group select:focus,
.edit-form-group textarea:focus {
  border-color: #2878d0;
}

.edit-form-group small {
  color: #777;
}

.full-width {
  grid-column: 1 / -1;
}

.edit-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 25px;
}

.edit-form-actions button,
.product-action-buttons button {
  padding: 11px 18px;
  border: none;
  border-radius: 7px;
  cursor: pointer;
  font-weight: 600;
}

.cancel-edit-button {
  background: #eee;
  color: #333;
}

.save-product-button,
.edit-product-button {
  background: #2878d0;
  color: white;
}

.delete-product-button {
  background: #dc3545;
  color: white;
}

.product-action-buttons {
  display: flex;
  gap: 12px;
  margin-top: 25px;
}

.product-action-buttons button:disabled,
.edit-form-actions button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 650px) {
  .edit-form-grid {
    grid-template-columns: 1fr;
  }

  .full-width {
    grid-column: auto;
  }

  .product-action-buttons,
  .edit-form-actions {
    flex-direction: column;
  }

  .product-action-buttons button,
  .edit-form-actions button {
    width: 100%;
  }
}
</style>
