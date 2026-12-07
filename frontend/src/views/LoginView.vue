
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  BCard,
  BButton,
  BForm,
  BFormGroup,
  BFormInput,
  BAlert
} from 'bootstrap-vue-next'

const router = useRouter()

const email = ref('')
const password = ref('')
const errorMessage = ref('')
const loading = ref(false)

async function login() {
  errorMessage.value = ''

  if (!email.value.trim() || !password.value) {
    errorMessage.value = 'Please enter your email and password.'
    return
  }

  loading.value = true

  try {
    const response = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: email.value.trim(),
        password: password.value
      })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Login failed.')
    }

    if (!data.user || !data.user.role) {
      throw new Error('The server did not return the user role.')
    }


   // stores the return information. The application needs to know who is logged in when the user moves between pages.
   
    sessionStorage.setItem('token', data.token)
    sessionStorage.setItem('user', JSON.stringify(data.user))

    if (data.user.role === 'store') {
      router.push('/store-dashboard')
    } else if (data.user.role === 'customer') {
      router.push('/customer-dashboard')
    } else {
      throw new Error('Unknown user role.')
    }

  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}
</script>







<!-- vue html template-->
<template>
  <div class="login-container">
    <BCard class="login-card shadow">
      <h2 class="text-center mb-4">Search N' Go</h2>
      <p class="text-center text-secondary">Sign in to your account</p>

      <BAlert
        v-if="errorMessage"
        variant="danger"
        show
      >
        {{ errorMessage }}
      </BAlert>

      <BForm @submit.prevent="login">
        <BFormGroup label="Email address" class="mb-3">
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
            placeholder="Enter your password"
            required
          />
        </BFormGroup>

        <BButton
          type="submit"
          variant="primary"
          class="w-100"
          :disabled="loading"
        >
          {{ loading ? 'Signing in...' : 'Login' }}
        </BButton>
      </BForm>

      <p class="text-center mt-3">
        Don't have an account?
        <RouterLink to="/register">Register here</RouterLink>
      </p>
    </BCard>
  </div>
</template>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #f1f5f9;
  padding: 20px;
}

.login-card {
  width: 100%;
  max-width: 420px;
  padding: 25px;
  border: none;
  border-radius: 12px;
}
</style>
