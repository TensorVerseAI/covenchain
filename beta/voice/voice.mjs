import { Conversation } from "@elevenlabs/client";
import { getPublicChain, getPublicCoin } from "./public-facts.mjs";
import { VOICE_BROWSER_UNSUPPORTED, VOICE_CONNECTION_LOST, voiceStartFailure } from "./voice-start-failure.mjs";

const status = document.getElementById("status");
const start = document.getElementById("start");
const stop = document.getElementById("stop");
const messages = document.getElementById("messages");
const transcriptControls = document.getElementById("transcript-controls");
const earlierCaptions = document.getElementById("earlier-captions");
const latestCaptions = document.getElementById("latest-captions");
const screens = new Set(["create", "offer", "connect", "wallet", "swap", "chain", "profile", "settings", "assistant"]);
let credential = null;
let conversation = null;
let closing = false;
let timer;
let connectionBlocked = false;

function atLatestCaption() {
  return messages.scrollHeight - messages.clientHeight - messages.scrollTop <= 2;
}

function setScrollBoundary(button, disabled) {
  if (button.getAttribute("aria-disabled") !== String(disabled)) {
    button.setAttribute("aria-disabled", String(disabled));
  }
}

function updateTranscriptControls() {
  if (!transcriptControls || !earlierCaptions || !latestCaptions) return;
  transcriptControls.hidden = messages.scrollHeight - messages.clientHeight <= 2;
  setScrollBoundary(earlierCaptions, messages.scrollTop <= 2);
  setScrollBoundary(latestCaptions, atLatestCaption());
}

earlierCaptions?.addEventListener("click", () => {
  if (messages.scrollTop <= 2) return;
  messages.scrollTop = Math.max(0, messages.scrollTop - Math.max(1, messages.clientHeight - 24));
  updateTranscriptControls();
});
latestCaptions?.addEventListener("click", () => {
  if (atLatestCaption()) return;
  messages.scrollTop = messages.scrollHeight;
  updateTranscriptControls();
});
messages.addEventListener("scroll", updateTranscriptControls, { passive: true });
new ResizeObserver(updateTranscriptControls).observe(messages);

document.addEventListener("securitypolicyviolation", (event) => {
  if (event.effectiveDirective === "connect-src") connectionBlocked = true;
});

window.configureCovenchainVoice = (signedUrl) => {
  if (credential || closing || typeof signedUrl !== "string" ||
      !signedUrl.startsWith("wss://api.elevenlabs.io/v1/convai/conversation?")) return;
  credential = signedUrl;
  start.disabled = false;
  status.textContent = "Ready. Tap Start conversation when you want to speak.";
};

function suggestScreen(parameters) {
  if (!screens.has(parameters?.screen) || closing) return "That screen is unavailable.";
  window.ReactNativeWebView?.postMessage(`suggest:${parameters.screen}`);
  return "Suggested in the app. The member chooses whether to open it.";
}

async function end(message = "Conversation ended. Close voice chat to start a new conversation.") {
  if (closing) return;
  closing = true;
  credential = null;
  clearTimeout(timer);
  stop.hidden = true;
  status.textContent = message;
  const active = conversation;
  conversation = null;
  await active?.endSession().catch(() => {});
}

start.addEventListener("click", async () => {
  if (!credential || closing) return;
  const signedUrl = credential;
  credential = null;
  start.hidden = true;
  stop.hidden = false;
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext || !window.AudioWorkletNode) {
    void end(VOICE_BROWSER_UNSUPPORTED);
    return;
  }
  status.textContent = "Connecting…";
  timer = setTimeout(() => void end(), 120000);
  try {
    const connected = await Conversation.startSession({
      signedUrl,
      connectionType: "websocket",
      textOnly: false,
      useWakeLock: false,
      workletPaths: {
        rawAudioProcessor: "/beta/voice/rawAudioProcessor.js",
        audioConcatProcessor: "/beta/voice/audioConcatProcessor.js",
      },
      libsampleratePath: "/beta/voice/libsamplerate.worklet.js",
      clientTools: {
        suggest_screen: suggestScreen,
        get_public_chain: getPublicChain,
        get_public_coin: getPublicCoin,
      },
      onConnect: () => { if (!closing) status.textContent = "Listening"; },
      onModeChange: ({ mode }) => { if (!closing) status.textContent = mode === "speaking" ? "Speaking" : "Listening"; },
      onDisconnect: (details) => void end(details?.reason === "error" ? VOICE_CONNECTION_LOST : undefined),
      onMessage: ({ source, message }) => {
        if (closing || typeof message !== "string" || !message.trim()) return;
        const followLatest = atLatestCaption();
        const item = document.createElement("li");
        item.textContent = `${source === "user" ? "You" : "Assistant"} · ${message.slice(0, 1500)}`;
        messages.append(item);
        if (messages.children.length > 12) messages.firstElementChild.remove();
        if (followLatest) messages.scrollTop = messages.scrollHeight;
        updateTranscriptControls();
      },
    });
    if (closing) await connected.endSession();
    else conversation = connected;
  } catch (error) {
    void end(voiceStartFailure(error, connectionBlocked));
  }
});
stop.addEventListener("click", () => void end());
window.addEventListener("pagehide", () => void end());
if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage("ready");
else status.textContent = "Open this voice screen from the Covenchain app.";
