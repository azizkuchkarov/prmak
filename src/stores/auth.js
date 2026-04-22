import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { api, getToken, setToken } from "../api/client.js";

export const useAuthStore = defineStore("auth", () => {
  const token = ref(getToken());
  const user = ref(null);

  const isLoggedIn = computed(() => Boolean(token.value));
  const isAdmin = computed(() => user.value?.role === "admin");

  function applySession(nextToken, nextUser) {
    token.value = nextToken || "";
    user.value = nextUser || null;
    setToken(nextToken || "");
  }

  async function login(body) {
    const data = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body)
    });
    applySession(data.token, data.user);
    return data.user;
  }

  async function register(body) {
    const data = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body)
    });
    applySession(data.token, data.user);
    return data.user;
  }

  async function fetchMe() {
    if (!token.value) {
      user.value = null;
      return null;
    }
    try {
      const data = await api("/api/auth/me");
      user.value = data.user;
      return data.user;
    } catch {
      applySession("", null);
      return null;
    }
  }

  function logout() {
    applySession("", null);
  }

  return {
    token,
    user,
    isLoggedIn,
    isAdmin,
    login,
    register,
    fetchMe,
    logout,
    applySession
  };
});
