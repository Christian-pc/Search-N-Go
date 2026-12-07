<script setup>
import { ref, onMounted, watch } from 'vue'

const props = defineProps({
  productId: {
    type: Number,
    required: true
  }
})

const API_URL = 'http://localhost:3001/api'

const reviews = ref([])
const loading = ref(false)
const errorMessage = ref('')
const replyTexts = ref({})
const submitting = ref({})

const token = sessionStorage.getItem('token')

// Load all customer reviews for this product
async function loadReviews() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(
      `${API_URL}/reviews?productId=${props.productId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to load customer reviews.')
    }

    reviews.value = Array.isArray(data)
      ? data
      : data.reviews || []

    // Display existing replies in the text boxes
    reviews.value.forEach(review => {
      replyTexts.value[review.id] = review.storeReply || ''
    })

  } catch (error) {
    console.error('Review loading error:', error)
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

// Get customer name
function getCustomerName(review) {
  const customer = review.customer || review.user

  if (customer?.firstName) {
    return `${customer.firstName} ${customer.lastName || ''}`.trim()
  }

  return review.customerName || 'Customer'
}

// Get the written customer feedback
function getReviewComment(review) {
  return (
    review.reviewText ||
    review.comment ||
    review.review ||
    review.description ||
    'No written comment provided.'
  )
}

// Format review date
function formatDate(date) {
  if (!date) return ''

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return ''
  }

  return parsedDate.toLocaleDateString()
}

// Display rating stars
function getStars(rating) {
  return Array.from(
    { length: 5 },
    (_, index) => index < Number(rating)
  )
}

// Post a new reply or update an existing reply
async function saveReply(review) {
  const reply = (replyTexts.value[review.id] || '').trim()

  if (!reply) {
    alert('Please enter a reply.')
    return
  }

  submitting.value[review.id] = true

  try {
    const hasReply = Boolean(review.storeReply)

    const response = await fetch(
      `${API_URL}/reviews/${review.id}/reply`,
      {
        method: hasReply ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reply })
      }
    )

    const data = response.status === 204
      ? {}
      : await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to save your reply.')
    }

    review.storeReply = data.storeReply || reply
    replyTexts.value[review.id] = review.storeReply

    alert('Your reply has been saved.')

  } catch (error) {
    console.error('Reply error:', error)
    alert(error.message)
  } finally {
    submitting.value[review.id] = false
  }
}

// Delete an existing store reply
async function deleteReply(review) {
  const confirmed = confirm(
    'Are you sure you want to delete your reply?'
  )

  if (!confirmed) return

  submitting.value[review.id] = true

  try {
    const response = await fetch(
      `${API_URL}/reviews/${review.id}/reply`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    const data = response.status === 204
      ? {}
      : await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to delete your reply.')
    }

    review.storeReply = null
    replyTexts.value[review.id] = ''

    alert('Your reply has been deleted.')

  } catch (error) {
    console.error('Delete reply error:', error)
    alert(error.message)
  } finally {
    submitting.value[review.id] = false
  }
}

// Load reviews when component opens
onMounted(loadReviews)

// Reload reviews if a different product is selected
watch(
  () => props.productId,
  () => {
    loadReviews()
  }
)
</script>

<template>
  <div class="store-reviews">

    <!-- Section Heading -->
    <div class="reviews-heading">
      <div>
        <h2>Customer Reviews & Comments</h2>
        <p>
          Read customer feedback and reply to their reviews.
        </p>
      </div>

      <span class="review-total">
        {{ reviews.length }}
        {{ reviews.length === 1 ? 'Review' : 'Reviews' }}
      </span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="review-status">
      <div class="spinner"></div>
      <p>Loading customer reviews...</p>
    </div>

    <!-- Error -->
    <div v-else-if="errorMessage" class="review-error">
      <i class="bi bi-exclamation-circle"></i>
      <p>{{ errorMessage }}</p>

      <button @click="loadReviews">
        Try Again
      </button>
    </div>

    <!-- No Reviews -->
    <div v-else-if="reviews.length === 0" class="no-reviews">
      <i class="bi bi-chat-square-text"></i>

      <h3>No customer reviews yet</h3>

      <p>
        Customer reviews and comments will appear here when
        someone reviews this product.
      </p>
    </div>

    <!-- Customer Reviews -->
    <div v-else class="reviews-list">

      <article
        v-for="review in reviews"
        :key="review.id"
        class="review-card"
      >

        <!-- Customer Information -->
        <div class="review-top">

          <div class="customer-info">
            <div class="customer-avatar">
              <i class="bi bi-person-fill"></i>
            </div>

            <div>
              <h4>{{ getCustomerName(review) }}</h4>

              <small>
                {{ formatDate(review.createdAt) }}
              </small>
            </div>
          </div>

          <!-- Star Rating -->
          <div class="review-rating">
            <span
              v-for="(filled, index) in getStars(review.rating)"
              :key="index"
              :class="{ filled: filled }"
            >
              ★
            </span>
          </div>

        </div>

        <!-- Customer's Written Review -->
        <div class="customer-comment-section">

          <div class="comment-heading">
            <i class="bi bi-chat-left-text"></i>
            <strong>Customer's Review</strong>
          </div>

          <p class="review-comment">
            {{ getReviewComment(review) }}
          </p>

        </div>

        <div class="review-divider"></div>

        <!-- Store's Existing Reply -->
        <div
          v-if="review.storeReply"
          class="existing-reply"
        >
          <div class="reply-heading">
            <i class="bi bi-shop"></i>
            <strong>Store Response</strong>
          </div>

          <p>{{ review.storeReply }}</p>
        </div>

        <!-- Store Reply Form -->
        <div class="reply-form">

          <label :for="`reply-${review.id}`">
            {{ review.storeReply ? 'Edit Your Response' : 'Reply to This Review' }}
          </label>

          <textarea
            :id="`reply-${review.id}`"
            v-model="replyTexts[review.id]"
            rows="3"
            placeholder="Write your response to this customer..."
          ></textarea>

          <div class="reply-actions">

            <button
              v-if="review.storeReply"
              class="delete-reply-btn"
              :disabled="submitting[review.id]"
              @click="deleteReply(review)"
            >
              <i class="bi bi-trash"></i>
              Delete
            </button>

            <button
              class="send-reply-btn"
              :disabled="submitting[review.id]"
              @click="saveReply(review)"
            >
              <i class="bi bi-send"></i>

              {{
                submitting[review.id]
                  ? 'Saving...'
                  : review.storeReply
                    ? 'Update Response'
                    : 'Post Response'
              }}
            </button>

          </div>

        </div>

      </article>

    </div>

  </div>
</template>

<style src="@/assets/StoreProductReviews.css" scoped></style>

