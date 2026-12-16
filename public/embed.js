(function () {
  var scriptTag =
    document.currentScript ||
    document.querySelector('script[src*="embed.js"]');
  if (!scriptTag || !scriptTag.parentNode) return;

  var origin;
  try {
    origin = new URL(scriptTag.src).origin;
  } catch (e) {
    origin = "https://meterline-audit.vercel.app";
  }

  var container = document.createElement("div");
  container.style.width = "100%";
  container.style.maxWidth = "680px";
  container.style.margin = "16px auto";

  var iframe = document.createElement("iframe");
  iframe.src = origin + "/embed";
  iframe.title = "Meterline LLM Cost Calculator";
  iframe.loading = "lazy";
  iframe.style.width = "100%";
  iframe.style.height = "360px";
  iframe.style.border = "0";
  iframe.style.overflow = "hidden";
  iframe.setAttribute("scrolling", "no");

  container.appendChild(iframe);
  scriptTag.parentNode.insertBefore(container, scriptTag);

  window.addEventListener("message", function (event) {
    if (event.origin !== origin) return;
    if (
      event.data &&
      event.data.type === "meterline-resize" &&
      typeof event.data.height === "number" &&
      event.data.height > 120
    ) {
      iframe.style.height = Math.ceil(event.data.height) + "px";
    }
  });
})();

