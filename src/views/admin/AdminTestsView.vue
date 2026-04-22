<template>
  <div class="admin-page-inner">
    <a-typography-title :level="3">Testlar</a-typography-title>
    <a-typography-paragraph type="secondary">
      Yangi test yarating, savollar qo'shing va «Chop etilgan» qilib o'quvchilarga oching.
    </a-typography-paragraph>

    <a-button type="primary" class="admin-mb" @click="$router.push({ name: 'admin-test-new' })">
      + Yangi test
    </a-button>

    <a-table
      :columns="columns"
      :data-source="tests"
      :loading="loading"
      row-key="id"
      :pagination="{ pageSize: 10 }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'published'">
          <a-tag :color="record.is_published ? 'green' : 'default'">
            {{ record.is_published ? "Chop etilgan" : "Qoralama" }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'actions'">
          <a-space>
            <a-button type="link" size="small" @click="edit(record.id)">Tahrirlash</a-button>
            <a-popconfirm title="Test o'chirilsinmi?" @confirm="remove(record.id)">
              <a-button type="link" danger size="small">O'chirish</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { message } from "ant-design-vue";
import { api } from "../../api/client.js";

const router = useRouter();
const tests = ref([]);
const loading = ref(false);

const columns = [
  { title: "ID", dataIndex: "id", width: 70 },
  { title: "Sarlavha", dataIndex: "title", ellipsis: true },
  { title: "Savollar", dataIndex: "question_count", width: 100 },
  { title: "Holat", key: "published", width: 130 },
  { title: "", key: "actions", width: 200 }
];

onMounted(load);

async function load() {
  loading.value = true;
  try {
    const data = await api("/api/admin/tests");
    tests.value = data.tests;
  } catch (e) {
    message.error(e.message || "Yuklash xatosi");
  } finally {
    loading.value = false;
  }
}

function edit(id) {
  router.push({ name: "admin-test-edit", params: { id: String(id) } });
}

async function remove(id) {
  try {
    await api(`/api/admin/tests/${id}`, { method: "DELETE" });
    message.success("O'chirildi");
    load();
  } catch (e) {
    message.error(e.message);
  }
}
</script>
