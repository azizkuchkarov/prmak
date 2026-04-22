<template>
  <span :class="wrapClass">
    <a-avatar :size="size" class="user-avatar-inner">
      <img v-if="!failed" :src="url" alt="" loading="lazy" @error="failed = true" />
      <template v-else>{{ initials }}</template>
    </a-avatar>
  </span>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { getAvatarUrl, getInitials } from "../utils/avatar.js";

const props = defineProps({
  name: { type: String, default: "" },
  seed: { type: String, default: "" },
  size: { type: Number, default: 40 },
  ring: {
    type: String,
    default: ""
  }
});

const failed = ref(false);

const effectiveSeed = computed(() => (props.seed || props.name || "user").trim());
const initials = computed(() => getInitials(props.name || effectiveSeed.value));
const url = computed(() => getAvatarUrl(effectiveSeed.value));

watch(effectiveSeed, () => {
  failed.value = false;
});

const wrapClass = computed(() => {
  const base = ["user-avatar-wrap"];
  if (props.ring) base.push(`user-avatar-wrap--ring-${props.ring}`);
  return base;
});
</script>
