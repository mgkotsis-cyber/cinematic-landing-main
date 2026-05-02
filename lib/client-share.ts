export async function copyTextToClipboard(value: string): Promise<boolean> {
  if (!value) return false;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Ignore and fall back to document.execCommand for older browsers.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "true");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export async function shareToInstagram(title: string, url: string): Promise<boolean> {
  if (!url) return false;

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title,
        text: title,
        url,
      });
      return false;
    } catch {
      // If native share is cancelled or fails, continue with fallback.
    }
  }

  const copyTask = copyTextToClipboard(url);
  window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
  const copied = await copyTask;
  return copied;
}
