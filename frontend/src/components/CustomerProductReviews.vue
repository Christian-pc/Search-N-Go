
<script setup>
import { ref, onMounted, watch, computed } from 'vue'

// Receive the product ID from the parent component
const props = defineProps({
  productId: {
    type: Number,
    required: true
  }
})

// Review data
const reviews = ref([])
const rating = ref(0)
const reviewText = ref('')

const loading = ref(false)
const submitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

// Get the JWT token from sessionStorage
const token = sessionStorage.getItem('token')

// Calculate average rating
const averageRating = computed(() => {
  if (reviews.value.length === 0) return 0

  const total = reviews.value.reduce(
    (sum, review) => sum + review.rating, 0
  )

  return (total / reviews.value.length).toFixed(1)
})

// Get all reviews for this product
async function fetchReviews() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(
  `http://localhost:3001/api/reviews?productId=${props.productId}`
)

    if (!response.ok) {
      throw new Error('Could not load reviews.')
    }

    reviews.value = await response.json()
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

// Submit a new review
async function submitReview() {
  errorMessage.value = ''
  successMessage.value = ''

  if (rating.value < 1 || rating.value > 5) {
    errorMessage.value = 'Please select a star rating.'
    return
  }

  if (!reviewText.value.trim()) {
    errorMessage.value = 'Please write a review.'
    return
  }

  if (!token) {
    errorMessage.value = 'Please log in before writing a review.'
    return
  }

  submitting.value = true

  try {
   const response = await fetch('http://localhost:3001/api/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        productId: props.productId,
        rating: rating.value,
        reviewText: reviewText.value.trim()
      })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.errors?.join(', ') ||
        data.error ||
        'Failed to submit review.'
      )
    }

    successMessage.value = 'Your review was submitted successfully!'

    // Clear the form
    rating.value = 0
    reviewText.value = ''

    // Reload the reviews
    await fetchReviews()

  } catch (error) {
    errorMessage.value = error.message
  } finally {
    submitting.value = false
  }
}

// Format the review date
function formatDate(date) {
  return new Date(date).toLocaleDateString()
}

// Load reviews when the component is mounted
onMounted(fetchReviews)

// Reload reviews if another product is selected
watch(() => props.productId, () => {
  reviews.value = []
  fetchReviews()
})
</script>

<template>
  <div class="container my-4">

    <!-- Review Summary -->
    <div class="mb-4">
      <h3>Customer Reviews</h3>

      <h4>
        {{ averageRating }} / 5
        <span class="text-warning">★</span>
      </h4>

      <p class="text-muted">
        {{ reviews.length }} customer review(s)
      </p>
    </div>

    <hr>

    <!-- Write Review Form -->
    <div class="card p-3 mb-4">
      <h4>Write a Review</h4>

      <form @submit.prevent="submitReview">

        <!-- Star Rating -->
        <div class="mb-3">
          <label class="form-label">Your Rating</label>

          <div>
            <button
              v-for="star in 5"
              :key="star"
              type="button"
              class="btn btn-link p-1 fs-3 text-decoration-none"
              :class="star <= rating ? 'text-warning' : 'text-secondary'"
              @click="rating = star"
              :aria-label="`Rate ${star} stars`"
            >
              ★
            </button>
          </div>
        </div>

        <!-- Review Text -->
        <div class="mb-3">
          <label class="form-label">Your Review</label>

          <textarea
            v-model="reviewText"
            class="form-control"
            rows="4"
            placeholder="Share your experience with this product..."
            required
          ></textarea>
        </div>

        <button
          type="submit"
          class="btn btn-primary"
          :disabled="submitting"
        >
          {{ submitting ? 'Submitting...' : 'Submit Review' }}
        </button>

      </form>

      <p v-if="successMessage" class="text-success mt-3">
        {{ successMessage }}
      </p>

      <p v-if="errorMessage" class="text-danger mt-3">
        {{ errorMessage }}
      </p>
    </div>

    <!-- Review Listing -->
    <div>
      <h4>Customer Feedback</h4>

      <p v-if="loading">Loading reviews...</p>

      <p v-else-if="reviews.length === 0">
        No reviews yet. Be the first to review this product!
      </p>

      <div
        v-for="review in reviews"
        :key="review.id"
        class="card p-3 mb-3"
      >
        <div class="d-flex justify-content-between">

          <strong>
            {{ review.user?.firstName || 'Customer' }}
          </strong>

          <small class="text-muted">
            {{ formatDate(review.createdAt) }}
          </small>

        </div>

        <div class="text-warning my-2">
          <span v-for="star in 5" :key="star">
            {{ star <= review.rating ? '★' : '☆' }}
          </span>
        </div>

        <p class="mb-0">
          {{ review.reviewText }}
        </p>

      </div>
    </div>

  </div>
</template>
