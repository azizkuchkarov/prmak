<template>
  <div class="page page--mesh tests-list-page">
    <div class="page-noise" aria-hidden="true" />

    <header class="topbar topbar-sticky">
      <a-row justify="space-between" align="middle" :gutter="[12, 12]">
        <a-col flex="auto">
          <RouterLink to="/" class="brand brand-link">
            <span class="brand-badge">PM</span>
            <div>
              <strong>PRMAK TEST</strong>
              <p>Chop etilgan testlar</p>
            </div>
          </RouterLink>
        </a-col>
        <a-col>
          <a-space wrap>
            <RouterLink to="/" class="auth-back-link">Bosh sahifa</RouterLink>
            <template v-if="auth.user">
              <span class="nav-user-pill">{{ auth.user.firstName }} {{ auth.user.lastName }}</span>
            </template>
            <a-button v-else type="primary" @click="goKirish">Kirish</a-button>
          </a-space>
        </a-col>
      </a-row>
    </header>

    <main class="content-wrap">
      <a-typography-title :level="2" class="section-title">Testlar</a-typography-title>
      <a-typography-paragraph type="secondary" class="tests-lead">
        Ro'yxatdan o'tib kirganingizdan keyin testni boshlashingiz va natijani ko'rishingiz mumkin.
      </a-typography-paragraph>

      <a-spin :spinning="loading">
        <a-empty v-if="!loading && tests.length === 0" description="Hozircha chop etilgan test yo'q" />
        <a-row v-else :gutter="[16, 16]">
          <a-col v-for="t in tests" :key="t.id" :xs="24" :sm="12" :lg="8">
            <a-card :bordered="false" class="test-card glass-card">
              <a-typography-title :level="4">{{ t.title }}</a-typography-title>
              <p v-if="t.description" class="test-card-desc">{{ t.description }}</p>
              <p class="test-card-meta">{{ t.question_count }} ta savol</p>
              <a-button type="primary" block @click="startTest(t.id)">Boshlash</a-button>
            </a-card>
          </a-col>
        </a-row>
      </a-spin>
    </main>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { message } from "ant-design-vue";
import { api } from "../api/client.js";
import { useAuthStore } from "../stores/auth.js";

const router = useRouter();
const auth = useAuthStore();
const tests = ref([]);
const loading = ref(false);

onMounted(load);

async function load() {
  loading.value = true;
  try {
    const data = await api("/api/tests");
    tests.value = data.tests || [];
  } catch (e) {
    message.error(e.message || "Yuklash xatosi");
  } finally {
    loading.value = false;
  }
}

function goKirish() {
  router.push({ name: "kirish", query: { redirect: "/testlar" } });
}

function startTest(id) {
  if (!auth.token) {
    router.push({ name: "kirish", query: { redirect: `/test/${id}` } });
    return;
  }
  router.push({ name: "test-take", params: { id: String(id) } });
}
</script>
