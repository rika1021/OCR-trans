// Register context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'ocr-trans-activate',
    title: 'OCR 翻譯',
    contexts: ['page', 'image'],
  });
});

// Keyboard shortcut listener
chrome.commands.onCommand.addListener((command) => {
  if (command === 'activate-ocr') {
    activateOCR();
  }
});

// Context menu click listener
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'ocr-trans-activate') {
    activateOCR(tab);
  }
});

// Message listener from content script and offscreen document
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'captureAndOCR') {
    handleCaptureAndOCR(message, sender.tab).then(sendResponse);
    return true; // async response
  }
});

async function activateOCR(tab) {
  const targetTab = tab || (await getCurrentTab());
  if (!targetTab?.id) return;

  try {
    await chrome.tabs.sendMessage(targetTab.id, { action: 'startSelection' });
  } catch {
    // Content script not available on this page (e.g., chrome:// pages)
  }
}

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

// Phase 3 will implement handleCaptureAndOCR
async function handleCaptureAndOCR(message, tab) {
  // Placeholder — will be implemented in Phase 3
  console.log('[OCR-trans] captureAndOCR received:', message.rect);
  return { error: 'OCR 功能尚未實作（Phase 3）' };
}
