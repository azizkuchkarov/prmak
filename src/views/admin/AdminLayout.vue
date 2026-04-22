<template>
  <div class="admin-root page page--mesh">
    <a-layout class="admin-layout">
      <a-layout-sider v-model:collapsed="collapsed" collapsible breakpoint="lg" class="admin-sider">
        <div class="admin-logo">PRMAK · Admin</div>
        <a-menu v-model:selected-keys="selectedKeys" theme="light" mode="inline">
          <a-menu-item key="tests">
            <RouterLink class="admin-menu-link" to="/admin/tests">Testlar boshqaruvi</RouterLink>
          </a-menu-item>
        </a-menu>
      </a-layout-sider>
      <a-layout>
        <a-layout-header class="admin-header">
          <a-space wrap>
            <RouterLink to="/" class="auth-back-link">← Saytga qaytish</RouterLink>
            <RouterLink to="/testlar" class="auth-back-link">Testlar (o'quvchi)</RouterLink>
          </a-space>
        </a-layout-header>
        <a-layout-content class="admin-content">
          <router-view />
        </a-layout-content>
      </a-layout>
    </a-layout>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";

const route = useRoute();
const collapsed = ref(false);
const selectedKeys = ref(["tests"]);

watch(
  () => route.path,
  (p) => {
    if (p.startsWith("/admin/tests")) selectedKeys.value = ["tests"];
  },
  { immediate: true }
);
</script>
