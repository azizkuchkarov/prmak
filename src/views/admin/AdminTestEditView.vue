<template>
  <div class="admin-page-inner">
    <a-typography-title :level="3">{{ isNew ? "Yangi test" : "Testni tahrirlash" }}</a-typography-title>

    <a-card class="admin-mb" :bordered="false">
      <a-form layout="vertical">
        <a-form-item label="Sarlavha" required>
          <a-input v-model:value="title" placeholder="Masalan: 4-sinf — 1-modul" />
        </a-form-item>
        <a-form-item label="Tavsif">
          <a-textarea v-model:value="description" :rows="3" placeholder="Qisqa izoh (ixtiyoriy)" />
        </a-form-item>
        <a-form-item label="O'quvchilar ko'ra oladimi">
          <a-switch v-model:checked="isPublished" checked-children="Ha" un-checked-children="Yo'q" />
        </a-form-item>
        <a-button type="primary" :loading="saving" @click="saveTest">Testni saqlash</a-button>
      </a-form>
    </a-card>

    <a-card v-if="localId" title="Savollar" :bordered="false">
      <template #extra>
        <a-button type="primary" size="small" @click="openNewQuestion">+ Savol</a-button>
      </template>
      <a-list :data-source="questions" bordered>
        <template #renderItem="{ item, index }">
          <a-list-item>
            <a-list-item-meta :title="`${index + 1}. ${item.body}`">
              <template #description>
                <div class="admin-q-desc">
                  <div>{{ formatOptionsLine(item.options) }}</div>
                  <a-tag v-if="item.explanation" size="small" color="processing">Yechish yo'li</a-tag>
                  <a-tag v-else size="small">Tushuntirisiz</a-tag>
                </div>
              </template>
              <template #avatar>
                <a-avatar>{{ index + 1 }}</a-avatar>
              </template>
            </a-list-item-meta>
            <template #actions>
              <a-button type="link" size="small" @click="openEditQuestion(item)">Tahrir</a-button>
              <a-popconfirm title="Savol o'chirilsinmi?" @confirm="deleteQuestion(item.id)">
                <a-button type="link" danger size="small">O'chirish</a-button>
              </a-popconfirm>
            </template>
          </a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-modal
      v-model:open="modalOpen"
      :title="editingQ ? 'Savolni tahrirlash' : 'Yangi savol'"
      ok-text="Saqlash"
      cancel-text="Bekor"
      :confirm-loading="qSaving"
      @ok="onQuestionModalOk"
    >
      <a-form layout="vertical">
        <a-form-item label="Savol matni" required>
          <a-textarea v-model:value="qBody" :rows="3" />
        </a-form-item>
        <a-form-item label="Variantlar A–D (kamida 2 tasi to'ldirilsin)">
          <a-input
            v-for="(opt, i) in qOptions"
            :key="i"
            v-model:value="qOptions[i]"
            class="admin-opt-input"
            :addon-before="optionLetter(i)"
            :placeholder="`${optionLetter(i)}) javob matni`"
          />
        </a-form-item>
        <a-form-item label="To'g'ri javob" required>
          <a-radio-group v-model:value="qCorrect" class="admin-correct-group">
            <a-radio v-for="idx in filledOptionIndexes" :key="idx" :value="idx" class="admin-correct-radio">
              <strong>{{ optionLetter(idx) }})</strong>
              <span class="admin-correct-text">{{ qOptions[idx] || "…" }}</span>
            </a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item
          label="To'g'ri yechish / tushuntirish"
          extra="O'quvchi noto'g'ri javob bergach, to'g'ri variant va bu matn ko'rinadi. Ixtiyoriy, lekin tavsiya etiladi."
        >
          <a-textarea
            v-model:value="qExplanation"
            :rows="4"
            placeholder="Masalan: Avval qavslar ichini hisoblang, keyin qo'shish..."
          />
        </a-form-item>
        <a-form-item label="Tartib (sort)">
          <a-input-number v-model:value="qOrder" :min="0" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { message } from "ant-design-vue";
import { api } from "../../api/client.js";
import { optionLetter } from "../../utils/optionLetters.js";

function formatOptionsLine(options) {
  if (!Array.isArray(options) || !options.length) return "";
  return options.map((t, i) => `${optionLetter(i)}) ${t}`).join("   ·   ");
}

const route = useRoute();
const router = useRouter();

const isNew = computed(() => route.name === "admin-test-new");
const routeId = computed(() => (route.params.id ? Number(route.params.id) : null));

const title = ref("");
const description = ref("");
const isPublished = ref(false);
const saving = ref(false);
const questions = ref([]);
const localId = ref(null);

const modalOpen = ref(false);
const qSaving = ref(false);
const editingQ = ref(null);
const qBody = ref("");
const qOptions = ref(["", "", "", ""]);
const qCorrect = ref(0);
const qOrder = ref(0);
const qExplanation = ref("");

const filledOptionIndexes = computed(() => {
  const idx = [];
  qOptions.value.forEach((t, i) => {
    if (String(t).trim()) idx.push(i);
  });
  return idx;
});

/** Modal OK Ant Design va'da kutadi — xato bo'lsa yopilmaydi, tushuntirish yo'qolmaydi. */
function onQuestionModalOk() {
  return saveQuestion();
}

async function loadTest() {
  const id = localId.value || routeId.value;
  if (!id) return;
  const data = await api(`/api/admin/tests/${id}`);
  const t = data.test;
  localId.value = t.id;
  title.value = t.title;
  description.value = t.description || "";
  isPublished.value = t.is_published;
  questions.value = data.questions || [];
}

onMounted(async () => {
  if (!isNew.value && routeId.value) {
    localId.value = routeId.value;
    try {
      await loadTest();
    } catch (e) {
      message.error(e.message || "Yuklash xatosi");
    }
  }
});

watch(
  () => route.params.id,
  async (id) => {
    if (route.name !== "admin-test-edit" || !id) return;
    localId.value = Number(id);
    try {
      await loadTest();
    } catch (e) {
      message.error(e.message);
    }
  }
);

async function saveTest() {
  if (!title.value.trim()) {
    message.warning("Sarlavha kiriting");
    return;
  }
  saving.value = true;
  try {
    if (isNew.value || !localId.value) {
      const data = await api("/api/admin/tests", {
        method: "POST",
        body: JSON.stringify({
          title: title.value.trim(),
          description: description.value.trim(),
          is_published: isPublished.value
        })
      });
      localId.value = data.test.id;
      message.success("Test yaratildi");
      await router.replace({ name: "admin-test-edit", params: { id: String(data.test.id) } });
      await loadTest();
    } else {
      await api(`/api/admin/tests/${localId.value}`, {
        method: "PUT",
        body: JSON.stringify({
          title: title.value.trim(),
          description: description.value.trim(),
          is_published: isPublished.value
        })
      });
      message.success("Saqlandi");
    }
  } catch (e) {
    message.error(e.message);
  } finally {
    saving.value = false;
  }
}

function openNewQuestion() {
  if (!localId.value) {
    message.info("Avval «Testni saqlash» ni bosing");
    return;
  }
  editingQ.value = null;
  qBody.value = "";
  qOptions.value = ["", "", "", ""];
  qCorrect.value = 0;
  qOrder.value = questions.value.length;
  qExplanation.value = "";
  modalOpen.value = true;
}

function openEditQuestion(q) {
  editingQ.value = q;
  qBody.value = q.body;
  const o = [...(q.options || [])];
  while (o.length < 4) o.push("");
  qOptions.value = o.slice(0, 4);
  const n = (q.options || []).length;
  let ci = Number(q.correctIndex);
  if (!Number.isInteger(ci) || ci < 0) ci = 0;
  if (n > 0) ci = Math.min(ci, n - 1);
  else ci = 0;
  qCorrect.value = ci;
  qOrder.value = q.sortOrder;
  qExplanation.value = q.explanation || "";
  modalOpen.value = true;
}

async function saveQuestion() {
  const slots = filledOptionIndexes.value;
  const opts = slots.map((i) => String(qOptions.value[i]).trim());
  if (opts.length < 2) {
    message.error("Kamida 2 ta to'ldirilgan variant bo'lsin");
    throw new Error("validation");
  }
  if (!qBody.value.trim()) {
    message.error("Savol matni kiriting");
    throw new Error("validation");
  }
  if (!slots.includes(qCorrect.value)) {
    message.error("To'g'ri javobni tanlang (A–D dan biri)");
    throw new Error("validation");
  }
  const correctCompact = slots.indexOf(qCorrect.value);
  const explanationPayload = String(qExplanation.value ?? "").trim();

  qSaving.value = true;
  try {
    if (editingQ.value) {
      await api(`/api/admin/questions/${editingQ.value.id}`, {
        method: "PUT",
        body: JSON.stringify({
          body: qBody.value.trim(),
          options: opts,
          correctIndex: correctCompact,
          sortOrder: qOrder.value,
          explanation: explanationPayload
        })
      });
    } else {
      await api(`/api/admin/tests/${localId.value}/questions`, {
        method: "POST",
        body: JSON.stringify({
          body: qBody.value.trim(),
          options: opts,
          correctIndex: correctCompact,
          sortOrder: qOrder.value,
          explanation: explanationPayload
        })
      });
    }
    modalOpen.value = false;
    message.success("Saqlandi");
    await loadTest();
  } catch (e) {
    if (e.message !== "validation") {
      message.error(e.message || "So'rov xatosi");
    }
    throw e;
  } finally {
    qSaving.value = false;
  }
}

async function deleteQuestion(id) {
  try {
    await api(`/api/admin/questions/${id}`, { method: "DELETE" });
    message.success("O'chirildi");
    await loadTest();
  } catch (e) {
    message.error(e.message);
  }
}
</script>
