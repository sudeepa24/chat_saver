function getChatTitle() {
  return document.title
    .replace(" - ChatGPT", "")
    .trim() || "AI-Chat";
}

function extractMessages() {
  const elements = document.querySelectorAll(
    '[data-message-author-role], article[data-testid^="conversation-turn"]'
  );

  const messages = [];
  const seen = new Set();

  elements.forEach((element, index) => {
    const role =
      element.getAttribute("data-message-author-role") ||
      element.querySelector("[data-message-author-role]")
        ?.getAttribute("data-message-author-role") ||
      (index % 2 === 0 ? "User" : "Assistant");

    const content = element.innerText.trim();

    if (content && !seen.has(content)) {
      seen.add(content);
      messages.push({
        id: messages.length,
        role: role,
        content: content,
        selected: true
      });
    }
  });

  return messages;
}

chrome.runtime.onMessage.addListener(
  (request, sender, sendResponse) => {
    if (request.action === "GET_CHAT") {
      sendResponse({
        title: getChatTitle(),
        messages: extractMessages()
      });
    }

    if (request.action === "SELECT_ALL") {
      sendResponse({ success: true });
    }

    return true;
  }
);
