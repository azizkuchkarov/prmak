<template>
  <div class="page page--mesh test-take-page">
    <div class="page-noise" aria-hidden="true" />

    <header class="topbar topbar-sticky">
      <a-row justify="space-between" align="middle">
        <a-col flex="auto">
          <RouterLink to="/testlar" class="auth-back-link">← Testlar ro'yxati</RouterLink>
        </a-col>
        <a-col v-if="test">
          <span class="nav-user-pill">{{ test.title }}</span>
        </a-col>
      </a-row>
    </header>

    <main class="content-wrap">
      <a-spin :spinning="loading">
        <template v-if="test && !result">
          <a-typography-title :level="3">{{ test.title }}</a-typography-title>
          <p v-if="test.description" class="tests-lead">{{ test.description }}</p>

          <a-card v-for="(q, idx) in questions" :key="q.id" :bordered="false" class="question-card glass-card">
            <a-typography-title :level="5">{{ idx + 1 }}. {{ q.body }}</a-typography-title>
            <a-radio-group v-model:value="answers[q.id]" class="question-options">
              <a-radio v-for="(opt, oi) in q.options" :key="oi" :value="oi" class="question-radio">
                <span class="option-row">
                  <span class="option-letter-badge">{{ optionLetter(oi) }}</span>
                  <span class="option-text">{{ opt }}</span>
                </span>
              </a-radio>
            </a-radio-group>
          </a-card>

          <a-button type="primary" size="large" block :loading="submitting" @click="submit">Natijani yuborish</a-button>
        </template>

        <div v-else-if="result" class="test-result-wrap">
          <a-card :bordered="false" class="glass-card result-summary-card">
            <a-result
              :status="result.percent >= 60 ? 'success' : 'warning'"
              :title="`Ball: ${result.score} / ${result.total}`"
              :sub-title="`Foiz: ${result.percent}% · Har bir savol bo'yicha tahlil pastda`"
            >
              <template #extra>
                <a-space wrap>
                  <a-button type="primary" @click="$router.push({ name: 'tests-list' })">Boshqa testlar</a-button>
                  <a-button @click="$router.push({ name: 'home' })">Bosh sahifa</a-button>
                </a-space>
              </template>
            </a-result>
          </a-card>

          <a-typography-title :level="4" class="result-review-title">Savollar bo'yicha tahlil</a-typography-title>

          <a-card
            v-for="(row, i) in result.review"
            :key="row.questionId"
            :bordered="false"
            class="glass-card review-item-card"
          >
            <div class="review-item-head">
              <a-typography-title :level="5" class="review-q-title">{{ i + 1 }}. {{ row.body }}</a-typography-title>
              <a-tag :color="row.isCorrect ? 'success' : 'error'" class="review-status-tag">
                {{ row.isCorrect ? "To'g'ri" : "Noto'g'ri" }}
              </a-tag>
            </div>

            <template v-if="row.isCorrect">
              <p class="review-ok-msg">Ajoyib, bu savolni to'g'ri yechdingiz.</p>
            </template>
            <template v-else>
              <div class="review-wrong-block">
                <p class="review-line">
                  <span class="review-label">Sizning javobingiz:</span>
                  {{ formatChoice(row.selectedIndex, row.options) }}
                </p>
                <p class="review-line review-line--correct">
                  <span class="review-label">To'g'ri javob:</span>
                  {{ formatChoice(row.correctIndex, row.options) }}
                </p>
                <div v-if="row.explanation" class="review-explanation-box">
                  <strong class="review-explanation-heading">To'g'ri yechish</strong>
                  <p class="review-explanation-body">{{ row.explanation }}</p>
                </div>
                <p v-else class="review-no-expl">
                  Bu savol uchun platformada qisqa tushuntirish kiritilmagan — to'g'ri variantni solishtiring.
                </p>
              </div>
            </template>
          </a-card>
        </div>
      </a-spin>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { message } from "ant-design-vue";
import { api } from "../api/client.js";
import { optionLetter } from "../utils/optionLetters.js";

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const submitting = ref(false);
const test = ref(null);
const questions = ref([]);
const answers = reactive({});
const result = ref(null);

const testId = computed(() => Number(route.params.id));

function formatChoice(idx, options) {
  if (!Array.isArray(options) || !Number.isInteger(idx) || idx < 0 || idx >= options.length) {
    return "Berilmagan yoki noto'g'ri";
  }
  const t = String(options[idx] ?? "").trim();
  if (!t) return `${optionLetter(idx)}) (bo'sh)`;
  return `${optionLetter(idx)}) ${t}`;
}

onMounted(async () => {
  loading.value = true;
  try {
    const data = await api(`/api/tests/${testId.value}`);
    test.value = data.test;
    questions.value = data.questions || [];
    for (const q of questions.value) {
      answers[q.id] = null;
    }
  } catch (e) {
    message.error(e.message || "Test topilmadi");
    router.replace({ name: "tests-list" });
  } finally {
    loading.value = false;
  }
});

async function submit() {
  const payload = [];
  for (const q of questions.value) {
    const sel = answers[q.id];
    if (sel === null || sel === undefined) {
      message.warning("Barcha savollarga javob bering");
      return;
    }
    payload.push({ questionId: q.id, selectedIndex: sel });
  }
  submitting.value = true;
  try {
    const data = await api(`/api/tests/${testId.value}/submit`, {
      method: "POST",
      body: JSON.stringify({ answers: payload })
    });
    const rawReview = Array.isArray(data.review) ? data.review : [];
    result.value = {
      score: data.score,
      total: data.total,
      percent: data.percent,
      review: rawReview.map((r) => ({
        ...r,
        isCorrect: r.isCorrect === true
      }))
    };
    message.success("Natija saqlandi");
  } catch (e) {
    message.error(e.message);
  } finally {
    submitting.value = false;
  }
}
</script>
