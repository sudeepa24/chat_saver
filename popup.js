
const messageCount = document.getElementById("messageCount");
const selectedCount = document.getElementById("selectedCount");
const status = document.getElementById("status");

let chatData = null;

async function getChatData() {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  if (!tab || !tab.id) {
    throw new Error("No active tab found.");
  }

  const response = await chrome.tabs.sendMessage(tab.id, {
    action: "GET_CHAT"
  });

  if (!response || !response.messages) {
    throw new Error("Chat data not found.");
  }

  chatData = response;

  messageCount.textContent =
    "Messages: " + chatData.messages.length;

  selectedCount.textContent =
    "Selected: " + chatData.messages.filter(m => m.selected).length;

  return chatData;
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);

  chrome.downloads.download({
    url,
    filename,
    saveAs: true
  }, () => {
    URL.revokeObjectURL(url);
  });
}

document.getElementById("selectAllBtn").addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    await chrome.tabs.sendMessage(tab.id, {
      action: "SELECT_ALL"
    });

    await getChatData();
    status.textContent = "All messages selected!";
  } catch (error) {
    status.textContent = "Please open an AI chat page.";
  }
});

document.getElementById("markdownBtn").addEventListener("click", async () => {
  try {
    const data = await getChatData();

    const messages = data.messages.filter(m => m.selected);

    if (messages.length === 0) {
      throw new Error("Select at least one message.");
    }

    const markdown = messages.map(m =>
      `## ${m.role}\n\n${m.content}\n`
    ).join("\n---\n\n");

    const filename = (data.title || "AI-Chat")
      .replace(/[\\/:*?"<>|]/g, "-");

    downloadFile(markdown, `${filename}.md`, "text/markdown");
    status.textContent = "Markdown download started!";
  } catch (error) {
    status.textContent = error.message;
  }
});

document.getElementById("pdfBtn").addEventListener("click", async () => {
  try {
    const data = await getChatData();
    const messages = data.messages.filter(m => m.selected);

    if (messages.length === 0) {
      throw new Error("Select at least one message.");
    }

    const content = messages.map(m =>
      `<h3>${escapeHTML(m.role)}</h3>
       <pre>${escapeHTML(m.content)}</pre>`
    ).join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${escapeHTML(data.title || "AI Chat")}</title>
        <style>
          body { font-family: Arial; padding: 25px; }
          pre { white-space: pre-wrap; overflow-wrap: anywhere; }
          h3 { color: #6639b7; }
        </style>
      </head>
      <body>
        <h1>${escapeHTML(data.title || "AI Chat")}</h1>
        ${content}
      </body>
      </html>`;

    const url = URL.createObjectURL(
      new Blob([html], { type: "text/html" })
    );

    await chrome.tabs.create({ url });
    status.textContent = "Print page opened. Choose Save as PDF.";
  } catch (error) {
    status.textContent = error.message;
  }
});

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

document.addEventListener("DOMContentLoaded", () => {
  getChatData().catch(() => {
    status.textContent = "Open ChatGPT or Gemini to use Chat Saver.";
  });
});
