<template>
  <div class="auth-page page page--mesh">
    <div class="page-noise" aria-hidden="true" />

    <header class="topbar auth-topbar">
      <a-row justify="space-between" align="middle">
        <a-col>
          <RouterLink to="/" class="brand brand-link">
            <span class="brand-badge">PM</span>
            <div>
              <strong>PRMAK TEST</strong>
              <p>4-sinf · Profilga kirish</p>
            </div>
          </RouterLink>
        </a-col>
        <a-col>
          <RouterLink to="/" class="auth-back-link">← Bosh sahifa</RouterLink>
        </a-col>
      </a-row>
    </header>

    <main class="auth-main">
      <a-card class="auth-card" :bordered="false">
        <a-typography-title :level="3" class="auth-title">Hisobingiz</a-typography-title>
        <a-typography-paragraph class="auth-lead">
          Telefon raqamingiz (+998) va parol bilan kiring yoki yangi profil yarating. Reyting uchun ism, familiya va
          viloyat majburiy.
        </a-typography-paragraph>

        <a-tabs v-model:activeKey="tab" class="auth-tabs">
          <a-tab-pane key="login" tab="Kirish">
            <a-form :model="loginForm" layout="vertical" @finish="onLogin">
              <a-form-item label="Mobil telefon" name="phoneLocal" :rules="phoneFieldRules">
                <a-input
                  :value="loginForm.phoneLocal"
                  addon-before="+998"
                  placeholder="901234567"
                  maxlength="9"
                  inputmode="numeric"
                  autocomplete="tel-national"
                  @update:value="setLoginPhone"
                />
              </a-form-item>
              <a-form-item
                label="Parol"
                name="password"
                :rules="[{ required: true, message: 'Parolni kiriting' }]"
              >
                <a-input-password v-model:value="loginForm.password" autocomplete="current-password" />
              </a-form-item>
              <a-form-item>
                <a-button type="primary" html-type="submit" block size="large" :loading="loading">
                  Profilga kirish
                </a-button>
              </a-form-item>
            </a-form>
          </a-tab-pane>

          <a-tab-pane key="register" tab="Ro'yxatdan o'tish">
            <a-form :model="registerForm" layout="vertical" @finish="onRegister">
              <a-form-item
                label="Ism"
                name="firstName"
                :rules="[{ required: true, message: 'Ismingizni kiriting' }]"
              >
                <a-input v-model:value="registerForm.firstName" autocomplete="given-name" />
              </a-form-item>
              <a-form-item
                label="Familiya"
                name="lastName"
                :rules="[{ required: true, message: 'Familiyangizni kiriting' }]"
              >
                <a-input v-model:value="registerForm.lastName" autocomplete="family-name" />
              </a-form-item>
              <a-form-item
                label="Viloyat"
                name="region"
                :rules="[{ required: true, message: 'Viloyatni tanlang' }]"
              >
                <a-select
                  v-model:value="registerForm.region"
                  placeholder="Viloyatingizni tanlang"
                  :options="regionOptions"
                  show-search
                  option-filter-prop="label"
                />
              </a-form-item>
              <a-form-item label="Mobil telefon" name="phoneLocal" :rules="phoneFieldRules">
                <a-input
                  :value="registerForm.phoneLocal"
                  addon-before="+998"
                  placeholder="901234567"
                  maxlength="9"
                  inputmode="numeric"
                  autocomplete="tel-national"
                  @update:value="setRegisterPhone"
                />
              </a-form-item>
              <a-form-item label="Parol" name="password" :rules="registerPasswordRules">
                <a-input-password v-model:value="registerForm.password" autocomplete="new-password" />
              </a-form-item>
              <a-form-item
                label="Parolni tasdiqlash"
                name="confirm"
                :rules="confirmRules"
              >
                <a-input-password v-model:value="registerForm.confirm" autocomplete="new-password" />
              </a-form-item>
              <a-form-item>
                <a-button type="primary" html-type="submit" block size="large" :loading="loading">
                  Profil yaratish
                </a-button>
              </a-form-item>
            </a-form>
          </a-tab-pane>
        </a-tabs>
      </a-card>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { message } from "ant-design-vue";
import { useAuthStore } from "../stores/auth.js";
import { UZ_REGIONS } from "../data/regions.js";
import { normalizeUzbekPhone, phoneValidator } from "../utils/phone.js";

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

function redirectAfterAuth() {
  const r = route.query.redirect;
  if (typeof r === "string" && r.startsWith("/")) {
    router.replace(r);
    return;
  }
  router.replace({ name: "home" });
}

const tab = ref("login");
const loading = ref(false);

const regionOptions = computed(() => UZ_REGIONS.map((r) => ({ label: r, value: r })));

const loginForm = reactive({
  phoneLocal: "",
  password: ""
});

const registerForm = reactive({
  firstName: "",
  lastName: "",
  region: undefined,
  phoneLocal: "",
  password: "",
  confirm: ""
});

const phoneFieldRules = [
  { required: true, message: "Telefon raqamini kiriting" },
  { validator: phoneValidator }
];

const registerPasswordRules = [
  { required: true, message: "Parolni kiriting" },
  { min: 6, message: "Kamida 6 belgi bo'lsin" }
];

const confirmRules = [
  { required: true, message: "Parolni qayta kiriting" },
  {
    validator: async (_, v) => {
      if (v !== registerForm.password) return Promise.reject("Parollar mos emas");
      return Promise.resolve();
    }
  }
];

function sanitizePhoneInput(raw) {
  return String(raw ?? "")
    .replace(/\D/g, "")
    .slice(0, 9);
}

function setLoginPhone(v) {
  loginForm.phoneLocal = sanitizePhoneInput(v);
}

function setRegisterPhone(v) {
  registerForm.phoneLocal = sanitizePhoneInput(v);
}

onMounted(async () => {
  await auth.fetchMe();
  if (auth.user) {
    message.info("Siz allaqachon kirdingiz");
    redirectAfterAuth();
  }
});

function buildPhone() {
  return normalizeUzbekPhone(loginForm.phoneLocal.length === 9 ? `998${loginForm.phoneLocal}` : loginForm.phoneLocal);
}

async function onLogin() {
  loading.value = true;
  try {
    const phone = buildPhone();
    if (!phone) {
      message.error("Telefon raqami noto'g'ri");
      return;
    }
    await auth.login({ phone, password: loginForm.password });
    message.success("Xush kelibsiz!");
    redirectAfterAuth();
  } catch (err) {
    message.error(err.message || "Kirish muvaffaqiyatsiz");
  } finally {
    loading.value = false;
  }
}

async function onRegister() {
  loading.value = true;
  try {
    const phone = normalizeUzbekPhone(
      registerForm.phoneLocal.length === 9 ? `998${registerForm.phoneLocal}` : registerForm.phoneLocal
    );
    if (!phone) {
      message.error("Telefon raqami noto'g'ri");
      return;
    }
    await auth.register({
      phone,
      password: registerForm.password,
      firstName: registerForm.firstName.trim(),
      lastName: registerForm.lastName.trim(),
      region: registerForm.region
    });
    message.success("Profil yaratildi!");
    redirectAfterAuth();
  } catch (err) {
    message.error(err.message || "Ro'yxatdan o'tish muvaffaqiyatsiz");
  } finally {
    loading.value = false;
  }
}
</script>
