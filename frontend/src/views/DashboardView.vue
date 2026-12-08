
<script setup>
import { useRouter } from 'vue-router'
import { BButton, BCard } from 'bootstrap-vue-next'
import { logoutUser } from '../services/authService'

const router = useRouter()

function logout() {
  logoutUser()
  router.push('/')
}
</script>







<!-- vue html template-->

<template>
  <div class="dashboard-container">

    <BCard class="dashboard-card shadow">

      <h1>Store Dashboard</h1>

      <p class="text-secondary">
        Welcome to your Search N' Go store account.
      </p>

      <div class="d-flex gap-2 mt-4">

        <BButton
          variant="primary"
          @click="router.push('/add-product')"
        >
          Add Product
        </BButton>

        <BButton
          variant="secondary"
          @click="logout"
        >
          Logout
        </BButton>

      </div>

    </BCard>

  </div>
</template>

<style scoped>
.dashboard-container {
  min-height: 100vh;
  padding: 40px 20px;
  background: #f1f5f9;
}

.dashboard-card {
  max-width: 700px;
  margin: 0 auto;
  padding: 25px;
  border: none;
  border-radius: 12px;
}

h1 {
  color: #2563eb;
}
</style>
