import { createRouter, createWebHistory } from "vue-router";
import { message } from "ant-design-vue";
import { useAuthStore } from "../stores/auth.js";

const LandingView = () => import("../views/LandingView.vue");
const AuthView = () => import("../views/AuthView.vue");
const TestsListView = () => import("../views/TestsListView.vue");
const TestTakeView = () => import("../views/TestTakeView.vue");
const AdminLayout = () => import("../views/admin/AdminLayout.vue");
const AdminTestsView = () => import("../views/admin/AdminTestsView.vue");
const AdminTestEditView = () => import("../views/admin/AdminTestEditView.vue");

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "home", component: LandingView },
    { path: "/kirish", name: "kirish", component: AuthView, meta: { public: true } },
    { path: "/testlar", name: "tests-list", component: TestsListView, meta: { public: true } },
    {
      path: "/test/:id",
      name: "test-take",
      component: TestTakeView,
      meta: { requiresAuth: true }
    },
    {
      path: "/admin",
      component: AdminLayout,
      meta: { requiresAuth: true, requiresAdmin: true },
      children: [
        { path: "", redirect: { name: "admin-tests" } },
        { path: "tests", name: "admin-tests", component: AdminTestsView },
        { path: "tests/yangi", name: "admin-test-new", component: AdminTestEditView },
        { path: "tests/:id", name: "admin-test-edit", component: AdminTestEditView }
      ]
    }
  ],
  scrollBehavior() {
    return { top: 0 };
  }
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();

  if (to.name === "kirish" && auth.token && !auth.user) {
    await auth.fetchMe();
  }

  if (to.meta.requiresAuth || to.meta.requiresAdmin) {
    if (!auth.token) {
      return { name: "kirish", query: { redirect: to.fullPath } };
    }
    if (!auth.user) {
      await auth.fetchMe();
    }
    if (!auth.user) {
      return { name: "kirish", query: { redirect: to.fullPath } };
    }
  }

  if (to.meta.requiresAdmin && !auth.isAdmin) {
    message.warning("Admin huquqi talab qilinadi");
    return { path: "/" };
  }

  return true;
});

export default router;
