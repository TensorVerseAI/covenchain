// Used by the pinned SDK only after getUserMedia returned an actual stream.
export async function observeMicrophonePermission(stream, permissions = navigator.permissions) {
  if (typeof permissions?.query === "function") {
    try {
      return await permissions.query({ name: "microphone" });
    } catch {
      // Some WebViews expose the Permissions API but omit this descriptor.
    }
  }

  const tracks = stream.getAudioTracks();
  return {
    get state() {
      return tracks.some((track) => track.readyState === "live") ? "granted" : "denied";
    },
    addEventListener(type, listener) {
      if (type === "change") for (const track of tracks) track.addEventListener("ended", listener);
    },
    removeEventListener(type, listener) {
      if (type === "change") for (const track of tracks) track.removeEventListener("ended", listener);
    },
  };
}
