const apiKeyInput = document.getElementById('api-key');
const modelSelect = document.getElementById('model-select');
const btnSave = document.getElementById('btn-save');
const btnToggle = document.getElementById('btn-toggle-key');
const saveStatus = document.getElementById('save-status');

// Load saved settings
(async () => {
  const settings = await getSettings();
  apiKeyInput.value = settings.geminiApiKey || '';
  modelSelect.value = settings.geminiModel || 'gemini-2.0-flash';
})();

btnSave.addEventListener('click', async () => {
  const geminiApiKey = apiKeyInput.value.trim();
  const geminiModel = modelSelect.value;
  await saveSettings({ geminiApiKey, geminiModel });
  saveStatus.textContent = '已儲存';
  setTimeout(() => { saveStatus.textContent = ''; }, 2000);
});

btnToggle.addEventListener('click', () => {
  const isPassword = apiKeyInput.type === 'password';
  apiKeyInput.type = isPassword ? 'text' : 'password';
});
