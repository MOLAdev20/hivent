<script setup lang="ts">
import "quill/dist/quill.snow.css";

const props = withDefaults(
  defineProps<{
    modelValue: string;
    placeholder?: string;
  }>(),
  {
    placeholder: "Tulis detail acara di sini...",
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const editorContainer = ref<HTMLElement | null>(null);
let quillInstance: any = null;

onMounted(async () => {
  if (!editorContainer.value) return;

  const { default: Quill } = await import("quill");

  quillInstance = new Quill(editorContainer.value, {
    theme: "snow",
    placeholder: props.placeholder,
    modules: {
      toolbar: [
        [{ header: [2, 3, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ list: "ordered" }, { list: "bullet" }],
        ["clean"],
      ],
    },
  });

  if (props.modelValue) {
    quillInstance.root.innerHTML = props.modelValue;
  }

  quillInstance.on("text-change", () => {
    const html = quillInstance.root.innerHTML;
    // Jika editor kosong (hanya tag paragraf kosong), kirim string kosong
    const isEmpty = quillInstance.getText().trim().length === 0;
    emit("update:modelValue", isEmpty ? "" : html);
  });
});

watch(
  () => props.modelValue,
  (newVal) => {
    if (quillInstance && quillInstance.root.innerHTML !== newVal) {
      quillInstance.root.innerHTML = newVal || "";
    }
  },
);
</script>

<template>
  <div
    class="hivent-quill overflow-hidden rounded-xl border border-stone-200 bg-white focus-within:border-emerald-700 focus-within:ring-2 focus-within:ring-emerald-700/15"
  >
    <div ref="editorContainer" class="min-h-[180px] text-sm text-stone-900" />
  </div>
</template>

<style>
.hivent-quill .ql-toolbar.ql-snow {
  border: none;
  border-bottom: 1px solid #e7e5e4; /* stone-200 */
  background-color: #fafaf9; /* stone-50 */
  padding: 8px 12px;
  font-family: inherit;
}

.hivent-quill .ql-container.ql-snow {
  border: none;
  font-family: inherit;
  font-size: 0.875rem;
}

.hivent-quill .ql-editor {
  min-height: 180px;
  padding: 12px 14px;
  line-height: 1.6;
}

.hivent-quill .ql-editor.ql-blank::before {
  color: #a8a29e; /* stone-400 */
  font-style: normal;
  left: 14px;
}

.hivent-quill .ql-snow.ql-toolbar button:hover,
.hivent-quill .ql-snow.ql-toolbar button.ql-active {
  color: #065f46; /* emerald-800 */
}

.hivent-quill .ql-snow.ql-toolbar button:hover .ql-stroke,
.hivent-quill .ql-snow.ql-toolbar button.ql-active .ql-stroke {
  stroke: #065f46;
}
</style>
