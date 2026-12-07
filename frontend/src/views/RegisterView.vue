
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  BButton,
  BCard,
  BFormGroup,
  BFormInput,
  BAlert
} from 'bootstrap-vue-next'

import { registerUser } from '../services/authService'

const router = useRouter()

const firstName = ref('')
const lastName = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')

const errorMessage = ref('')
const successMessage = ref('')
const loading = ref(false)

async function handleRegister() {
  errorMessage.value = ''
  successMessage.value = ''

  if (!firstName.value.trim() || !lastName.value.trim()) {
    errorMessage.value = 'Please enter your first and last name.'
    return
  }

  if (password.value.length < 8) {
    errorMessage.value = 'Password must contain at least 8 characters.'
    return
  }

  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match.'
    return
  }

  loading.value = true

  try {
    await registerUser({
      firstName: firstName.value,
      lastName: lastName.value,
      email: email.value,
      password: password.value
    })

    successMessage.value = 'Account created successfully!'

    setTimeout(() => {
      router.push('/')
    }, 1200)
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}
</script>




<!--vue html template-->

<template>
  <div class="register-page">
    <BCard class="register-card shadow" body-class="p-4 p-md-5">
      <h2 class="text-center text-primary fw-bold">Create Account</h2>
      <p class="text-center text-secondary mb-4">
        Join Search N' Go
      </p>

      <BAlert v-if="errorMessage" variant="danger" show>
        {{ errorMessage }}
      </BAlert>

      <BAlert v-if="successMessage" variant="success" show>
        {{ successMessage }}
      </BAlert>

      <form @submit.prevent="handleRegister">
        <BFormGroup label="First Name" class="mb-3">
          <BFormInput v-model="firstName" required />
        </BFormGroup>

        <BFormGroup label="Last Name" class="mb-3">
          <BFormInput v-model="lastName" required />
        </BFormGroup>

        <BFormGroup label="Email" class="mb-3">
          <BFormInput
            v-model="email"
            type="email"
            placeholder="Enter your email"
            required
          />
        </BFormGroup>

        <BFormGroup label="Password" class="mb-3">
          <BFormInput
            v-model="password"
            type="password"
            minlength="8"
            required
          />
        </BFormGroup>

        <BFormGroup label="Confirm Password" class="mb-4">
          <BFormInput
            v-model="confirmPassword"
            type="password"
            required
          />
        </BFormGroup>

        <BButton
          type="submit"
          variant="primary"
          class="w-100"
          :disabled="loading"
        >
          {{ loading ? 'Creating account...' : 'Register' }}
        </BButton>
      </form>

      <p class="text-center mt-4 mb-0">
        Already have an account?
        <RouterLink to="/">Login</RouterLink>
      </p>
    </BCard>
  </div>
</template>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f1f5f9;
  padding: 20px;
}

.register-card {
  width: 100%;
  max-width: 460px;
  border: none;
  border-radius: 12px;
}
</style>
