export const VOICE_CONNECTION_LOST = "The voice connection ended early. Close voice chat and reopen it to try again.";
export const VOICE_BROWSER_UNSUPPORTED = "This browser cannot run voice chat. Update your browser or Android System WebView, then reopen Covenchain.";

export function voiceStartFailure(error, connectionBlocked = false) {
  if (connectionBlocked) return "This browser blocked the voice connection. Update your browser or Android System WebView, then try again.";
  switch (error?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Microphone access was blocked. Allow it in your device settings, then reopen voice chat.";
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return "No microphone was available. Connect or enable a microphone, then reopen voice chat.";
    case "NotReadableError":
    case "AbortError":
    case "TrackStartError":
      return "The microphone couldn’t start. Check your microphone settings and close other apps using it, then try again.";
    case "NotSupportedError":
      return VOICE_BROWSER_UNSUPPORTED;
    case "SessionConnectionError":
      return "Couldn’t connect to ElevenLabs. Check your connection, then reopen voice chat to request a new session.";
    default:
      return "Couldn’t start voice chat. Close it and try again. You can still use Quick Help.";
  }
}
