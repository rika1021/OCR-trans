// utils/storage.js — chrome.storage.local CRUD 工具

async function saveWord(wordData) {
  const { wordMap = {} } = await chrome.storage.local.get('wordMap');
  const key = wordData.word.trim().toLowerCase();
  const isNew = !(key in wordMap);

  if (isNew) {
    wordMap[key] = {
      ...wordData,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      pinned: false,
      pinnedAt: null,
    };
  } else {
    wordMap[key].updatedAt = Date.now();
  }

  await chrome.storage.local.set({ wordMap });
  return { isNew, entry: wordMap[key] };
}

async function getWordMap() {
  const { wordMap = {} } = await chrome.storage.local.get('wordMap');
  return wordMap;
}

async function getWord(key) {
  const wordMap = await getWordMap();
  return wordMap[key] || null;
}

function getSortedWords(wordMap) {
  return Object.values(wordMap).sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    if (a.pinned && b.pinned) return b.pinnedAt - a.pinnedAt;
    return b.createdAt - a.createdAt;
  });
}

async function deleteWord(key) {
  const { wordMap = {} } = await chrome.storage.local.get('wordMap');
  delete wordMap[key];
  await chrome.storage.local.set({ wordMap });
}

async function togglePin(key) {
  const { wordMap = {} } = await chrome.storage.local.get('wordMap');
  const entry = wordMap[key];
  if (!entry) return;
  entry.pinned = !entry.pinned;
  entry.pinnedAt = entry.pinned ? Date.now() : null;
  await chrome.storage.local.set({ wordMap });
  return entry;
}

async function getSettings() {
  const { settings = { geminiApiKey: '', geminiModel: 'gemini-2.0-flash' } } =
    await chrome.storage.local.get('settings');
  return settings;
}

async function saveSettings(newSettings) {
  const current = await getSettings();
  const merged = { ...current, ...newSettings };
  await chrome.storage.local.set({ settings: merged });
  return merged;
}
