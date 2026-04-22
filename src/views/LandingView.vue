<template>
  <div class="page page--mesh">
    <div class="page-noise" aria-hidden="true" />

    <header class="topbar topbar-sticky">
      <a-row justify="space-between" align="middle" :gutter="[12, 12]">
        <a-col flex="auto">
          <RouterLink to="/" class="brand brand-link">
            <span class="brand-badge">PM</span>
            <div>
              <strong>PRMAK TEST</strong>
              <p>4-sinf · Matematika testlari</p>
            </div>
          </RouterLink>
        </a-col>
        <a-col class="topbar-actions desktop-only">
          <a-space wrap size="middle">
            <a-button type="link" class="nav-link" href="#features">Nima uchun biz</a-button>
            <a-button type="link" class="nav-link" href="#regions">Viloyatlar</a-button>
            <a-button type="link" class="nav-link" href="#ranking">Reyting</a-button>
            <RouterLink to="/testlar" class="nav-link nav-link--router">Testlar</RouterLink>
            <RouterLink v-if="auth.isAdmin" to="/admin" class="nav-link nav-link--router">Admin</RouterLink>
            <template v-if="auth.user">
              <span class="nav-user-pill">{{ auth.user.firstName }} {{ auth.user.lastName }}</span>
              <a-button class="nav-logout" @click="onLogout">Chiqish</a-button>
            </template>
            <a-button
              v-else
              type="primary"
              size="large"
              class="cta-start"
              @click="goKirish"
            >
              Testni boshlash
            </a-button>
          </a-space>
        </a-col>
        <a-col class="mobile-only">
          <a-button type="text" class="menu-trigger" aria-label="Menyu" @click="drawerOpen = true">
            <template #icon><MenuOutlined /></template>
          </a-button>
        </a-col>
      </a-row>
    </header>

    <a-drawer
      v-model:open="drawerOpen"
      placement="right"
      root-class-name="mobile-drawer"
      :width="280"
      title="Menyu"
    >
      <a-space direction="vertical" size="middle" style="width: 100%">
        <a-button type="link" block class="drawer-link" href="#features" @click="drawerOpen = false"
          >Nima uchun biz</a-button
        >
        <a-button type="link" block class="drawer-link" href="#regions" @click="drawerOpen = false"
          >Viloyatlar</a-button
        >
        <a-button type="link" block class="drawer-link" href="#ranking" @click="drawerOpen = false"
          >Reyting</a-button
        >
        <RouterLink to="/testlar" class="drawer-link drawer-link--block" @click="drawerOpen = false">Testlar</RouterLink>
        <RouterLink
          v-if="auth.isAdmin"
          to="/admin"
          class="drawer-link drawer-link--block"
          @click="drawerOpen = false"
          >Admin panel</RouterLink
        >
        <a-button
          type="primary"
          block
          class="drawer-cta"
          @click="
            drawerOpen = false;
            goKirish();
          "
          >Testni boshlash</a-button
        >
      </a-space>
    </a-drawer>

    <main class="content-wrap">
      <section class="hero glass-card hero-section hero-section--bento">
        <div class="hero-glow hero-glow--1" aria-hidden="true" />
        <div class="hero-glow hero-glow--2" aria-hidden="true" />
        <div class="hero-glow hero-glow--3" aria-hidden="true" />
        <div class="hero-math-float" aria-hidden="true">
          <span>+</span>
          <span>−</span>
          <span>×</span>
          <span>÷</span>
        </div>

        <a-row :gutter="[24, 24]" align="stretch">
          <a-col :xs="24" :lg="15">
            <span class="admission-pill admission-pill--shine">2026 · 4-SINF MATEMATIKA QABULI</span>
            <h1 class="hero-title">
              4-sinf uchun matematika testiga
              <span class="hero-title-accent">quvnoq tayyorgarlik</span>
            </h1>
            <p class="hero-text">
              Qo'shish, ayirish, ko'paytirish, bo'lish, geometrik shakllar va mantiqiy masalalar — barchasi sinf
              darajangga mos. O'z avataring, ballaring va viloyat bo'yicha do'stlaring bilan musobaqa qil.
            </p>

            <div class="hero-live-strip">
              <div class="hero-live-strip-inner">
                <span class="hero-live-dot" aria-hidden="true" />
                <span class="hero-live-label">Bugun faol</span>
                <div class="hero-avatar-pile" aria-hidden="true">
                  <UserAvatar
                    v-for="(u, i) in liveUsers.slice(0, 8)"
                    :key="u.id"
                    :name="u.student"
                    :seed="u.student"
                    :size="36"
                    class="hero-pile-item"
                    :style="{ zIndex: 8 - i }"
                  />
                  <span v-if="liveUsers.length > 8" class="hero-pile-more">+{{ liveUsers.length - 8 }}</span>
                </div>
                <span class="hero-live-meta">{{ leaders.length }}+ viloyat liderlari</span>
              </div>
            </div>

            <a-space wrap class="formula-strip">
              <a-tag class="formula-tag">24 + 17 = ?</a-tag>
              <a-tag class="formula-tag">6 × 7</a-tag>
              <a-tag class="formula-tag">100 − 38</a-tag>
              <a-tag class="formula-tag">84 ÷ 4</a-tag>
            </a-space>
            <a-space wrap size="middle" class="hero-cta">
              <a-button type="primary" size="large" class="btn-register" @click="goKirish">
                <template #icon><RocketOutlined /></template>
                Ro'yxatdan o'tish
              </a-button>
              <a-button size="large" class="btn-demo">
                <template #icon><ThunderboltOutlined /></template>
                Demo test yechish
              </a-button>
            </a-space>
            <a-row class="stats stats--bento" :gutter="[12, 12]">
              <a-col :xs="24" :sm="8" v-for="metric in metrics" :key="metric.title">
                <a-card :bordered="false" class="stat-card stat-card--tilt">
                  <div class="stat-card-inner">
                    <component :is="metric.icon" class="stat-icon" />
                    <h3>{{ metric.value }}</h3>
                    <p>{{ metric.title }}</p>
                  </div>
                  <div class="stat-card-shine" aria-hidden="true" />
                </a-card>
              </a-col>
            </a-row>
          </a-col>

          <a-col :xs="24" :lg="9" class="hero-sidebar">
            <a-card title="Haftalik TOP 3" :bordered="false" class="sidebar-card top3-card top3-card--glass">
              <template #extra>
                <TrophyOutlined class="top3-trophy" />
              </template>
              <a-list :data-source="topThree" size="small" class="top3-list">
                <template #renderItem="{ item, index }">
                  <a-list-item class="top3-item">
                    <div class="top3-row">
                      <UserAvatar
                        :name="item.student"
                        :seed="item.student"
                        :size="52"
                        :ring="medalRing(index + 1)"
                        class="top3-avatar-slot"
                      />
                      <div class="top3-body">
                        <div class="top3-name-row">
                          <span :class="['top3-medal-chip', `top3-medal-chip--${index + 1}`]">{{
                            index + 1
                          }}</span>
                          <strong class="top3-rank">{{ item.student }}</strong>
                        </div>
                        <span class="top3-meta">{{ item.region }} · {{ item.score }} ball</span>
                      </div>
                    </div>
                  </a-list-item>
                </template>
              </a-list>
            </a-card>
            <a-card class="math-quote math-quote--elevated" :bordered="false">
              <div class="math-quote-icon" aria-hidden="true">★</div>
              <p class="math-quote-title">Bugungi g'alaba</p>
              <p class="math-quote-text">
                Har bir to'g'ri javob — kichik g'alaba. Birga o'yla, xatolardan o'rgan va keyingi safar yanada zo'r
                bo'l!
              </p>
            </a-card>
          </a-col>
        </a-row>
      </section>

      <section id="features" class="section-block section-block--features fade-in-section">
        <div class="section-head section-head--split">
          <div>
            <a-typography-title :level="2" class="section-title">4-sinf uchun nima qulay?</a-typography-title>
            <a-typography-paragraph class="section-sub">
              O'yinchan dizayn, tushunarli topshiriqlar va o'z avataring bilan reyting — xavfsiz va zavqli mashq.
            </a-typography-paragraph>
          </div>
          <div class="section-head-pill">
            <span>4-sinf · Matematika · Reyting</span>
          </div>
        </div>

        <a-row :gutter="[16, 16]" class="bento-row">
          <a-col :xs="24" :lg="14">
            <a-card :bordered="false" class="feature-card feature-card--wide">
              <a-row :gutter="[20, 20]" align="middle">
                <a-col :xs="24" :sm="10">
                  <div class="bento-avatar-stack">
                    <UserAvatar
                      v-for="(u, i) in bentoSpotlight"
                      :key="u.id"
                      :name="u.student"
                      :seed="u.student"
                      :size="56"
                      :class="['bento-stack-av', `bento-stack-av--${i}`]"
                    />
                  </div>
                </a-col>
                <a-col :xs="24" :sm="14">
                  <a-typography-title :level="3" class="feature-title feature-title--lg"
                    >Har bir o'quvchi — o'z avatari bilan</a-typography-title
                  >
                  <p class="feature-desc feature-desc--lg">
                    Avatar tanlang yoki avtomatik yaratiladi: viloyatingdagi o'rin va umumiy reyting bir zumda
                    ko'rinadi. Ota-onalar ham natijani osongina kuzatadi.
                  </p>
                  <a-space wrap>
                    <a-tag class="bento-chip" color="processing">Avatar</a-tag>
                    <a-tag class="bento-chip" color="cyan">4-sinf</a-tag>
                    <a-tag class="bento-chip" color="purple">Reyting</a-tag>
                  </a-space>
                </a-col>
              </a-row>
            </a-card>
          </a-col>
          <a-col :xs="24" :lg="10">
            <a-row :gutter="[16, 16]">
              <a-col :span="24" v-for="f in featureCards" :key="f.title">
                <a-card :bordered="false" class="feature-card feature-card--compact">
                  <div class="feature-icon-wrap">
                    <component :is="f.icon" class="feature-icon" />
                  </div>
                  <a-typography-title :level="4" class="feature-title">{{ f.title }}</a-typography-title>
                  <p class="feature-desc">{{ f.desc }}</p>
                </a-card>
              </a-col>
            </a-row>
          </a-col>
        </a-row>
      </section>

      <section id="regions" class="section-block section-block--regions fade-in-section">
        <div class="section-head">
          <a-typography-title :level="2" class="section-title">Viloyatlar bo'yicha 1-o'rinlar</a-typography-title>
          <a-typography-paragraph class="section-sub">
            4-sinf matematika bo'yicha har bir viloyatning eng yuqori natija egasi — avatar va ism bilan.
          </a-typography-paragraph>
        </div>

        <a-row :gutter="[16, 16]">
          <a-col :xs="24" :sm="12" :xl="8" v-for="region in leaders" :key="region.region">
            <a-card :bordered="false" class="region-card region-card--rich">
              <div class="region-card-main">
                <UserAvatar :name="region.student" :seed="region.student" :size="56" class="region-avatar" />
                <div class="region-card-copy">
                  <div class="region-card-top">
                    <span class="region-pin" aria-hidden="true" />
                    <a-typography-title :level="5">{{ region.region }}</a-typography-title>
                  </div>
                  <span class="student student--strong">{{ region.student }}</span>
                  <div class="region-score-wrap">
                    <a-tag color="success" class="region-score-tag">{{ region.score }} ball</a-tag>
                  </div>
                </div>
              </div>
            </a-card>
          </a-col>
        </a-row>
      </section>

      <section id="ranking" class="section-block section-block--table fade-in-section">
        <div class="section-head">
          <a-typography-title :level="2" class="section-title">Umumiy reyting</a-typography-title>
          <a-typography-paragraph class="section-sub">
            Barcha 4-sinf ishtirokchilari — avatar, viloyat va ball bilan.
          </a-typography-paragraph>
        </div>
        <a-card :bordered="false" class="table-card table-card--chrome">
          <a-table
            :columns="columns"
            :data-source="ranking"
            :pagination="{ pageSize: 7, showSizeChanger: false }"
            row-key="id"
            class="ranking-table"
          />
        </a-card>
      </section>
    </main>

    <footer class="site-footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <span class="brand-badge brand-badge--sm">PM</span>
          <div>
            <strong>PRMAK TEST</strong>
            <p>2026 · 4-sinf matematika</p>
          </div>
        </div>
        <a-space wrap>
          <a href="#regions" class="footer-link">Viloyatlar</a>
          <a href="#ranking" class="footer-link">Reyting</a>
        </a-space>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { computed, h, ref } from "vue";
import { message } from "ant-design-vue";
import { RouterLink, useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth.js";
import {
  MenuOutlined,
  RocketOutlined,
  ThunderboltOutlined,
  TrophyOutlined,
  LineChartOutlined,
  TeamOutlined,
  FileDoneOutlined,
  BulbOutlined,
  AimOutlined,
  HeartOutlined
} from "@ant-design/icons-vue";
import UserAvatar from "../components/UserAvatar.vue";

const router = useRouter();
const auth = useAuthStore();
const drawerOpen = ref(false);

function goKirish() {
  router.push({ name: "kirish" });
}

function onLogout() {
  auth.logout();
  message.success("Profildan chiqdingiz");
}

const leaders = [
  { id: 1, region: "Qoraqalpog'iston Respublikasi", student: "Sardor Allambergenov", score: 94 },
  { id: 2, region: "Andijon viloyati", student: "Asilbek Sultonov", score: 96 },
  { id: 3, region: "Buxoro viloyati", student: "Mahliyo Norova", score: 93 },
  { id: 4, region: "Farg'ona viloyati", student: "Bobur Rahimov", score: 95 },
  { id: 5, region: "Jizzax viloyati", student: "Dilshod Shukurov", score: 92 },
  { id: 6, region: "Xorazm viloyati", student: "Shahzoda Jumaniyozova", score: 94 },
  { id: 7, region: "Namangan viloyati", student: "Nodirbek Mamatov", score: 95 },
  { id: 8, region: "Navoiy viloyati", student: "Mohira Hamroyeva", score: 91 },
  { id: 9, region: "Qashqadaryo viloyati", student: "Abdullo Eshonqulov", score: 93 },
  { id: 10, region: "Samarqand viloyati", student: "Kamron Ochildiyev", score: 97 },
  { id: 11, region: "Sirdaryo viloyati", student: "Mubina Tursunova", score: 90 },
  { id: 12, region: "Surxondaryo viloyati", student: "Jahongir To'xtayev", score: 92 },
  { id: 13, region: "Toshkent viloyati", student: "Bekzod Akramov", score: 96 },
  { id: 14, region: "Toshkent shahri", student: "Sevara Aripova", score: 98 }
];

const metrics = [
  { title: "Hudud qamrovi", value: "14", icon: AimOutlined },
  { title: "Faol o'quvchilar", value: "1200+", icon: TeamOutlined },
  { title: "Yechilgan testlar", value: "38K+", icon: FileDoneOutlined }
];

const featureCards = [
  {
    title: "Tez natija",
    desc: "Test tugagach darhol ko'rasan: qaysi mavzuda kuchlaysan va qayerda yordam kerak.",
    icon: LineChartOutlined
  },
  {
    title: "Do'stlar bilan musobaqa",
    desc: "Viloyatlar bo'yicha 1-o'rinlar va umumiy jadval — har hafta yangi maqsad.",
    icon: BulbOutlined
  },
  {
    title: "Mobilda ham oson",
    desc: "Qisqa mashqlar, pauza va qayta urinish: telefon yoki planshetda ham qulay.",
    icon: HeartOutlined
  }
];

const topThree = computed(() => [...leaders].sort((a, b) => b.score - a.score).slice(0, 3));
const ranking = computed(() => [...leaders].sort((a, b) => b.score - a.score));

const liveUsers = computed(() => {
  const sorted = [...leaders].sort((a, b) => b.score - a.score);
  return sorted.slice(0, 12);
});

const bentoSpotlight = computed(() => topThree.value);

function medalRing(rank) {
  if (rank === 1) return "gold";
  if (rank === 2) return "silver";
  if (rank === 3) return "bronze";
  return "";
}

const columns = [
  {
    title: "O'rin",
    key: "order",
    width: 76,
    customRender: ({ index }) => h("span", { class: "rank-cell" }, String(index + 1))
  },
  {
    title: "O'quvchi",
    key: "student",
    customRender: ({ record }) =>
      h("div", { class: "table-user-cell" }, [
        h(UserAvatar, {
          name: record.student,
          seed: record.student,
          size: 44
        }),
        h("div", { class: "table-user-meta" }, [
          h("span", { class: "table-user-name" }, record.student),
          h("span", { class: "table-user-sub" }, "4-sinf matematika")
        ])
      ])
  },
  {
    title: "Viloyat",
    dataIndex: "region",
    key: "region"
  },
  {
    title: "Ball",
    dataIndex: "score",
    key: "score",
    width: 100,
    sorter: (a, b) => a.score - b.score,
    defaultSortOrder: "descend",
    customRender: ({ text }) => h("span", { class: "score-pill" }, `${text}`)
  }
];
</script>
