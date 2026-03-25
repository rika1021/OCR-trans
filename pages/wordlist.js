// Phase 5 will implement full card rendering.
// Placeholder: load and display word count for now.
(async () => {
  const wordMap = await getWordMap();
  const count = Object.keys(wordMap).length;
  const container = document.getElementById('word-cards');
  if (count === 0) return; // show empty state
  container.innerHTML = `<p class="empty-state">已收集 ${count} 個單字（卡片 UI 將於 Phase 5 實作）</p>`;
})();
