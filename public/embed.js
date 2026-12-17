(function () {
  var script = document.currentScript;
  if (!script) return;
  var origin = new URL(script.src).origin;
  var iframe = document.createElement("iframe");
  iframe.src = origin + "/embed";
  iframe.title = "TokenTrim LLM Cost Calculator";
  iframe.loading = "lazy";
  iframe.sandbox = "allow-scripts allow-popups allow-same-origin";
  iframe.style.width = "100%";
  iframe.style.maxWidth = "440px";
  iframe.style.height = "300px";
  iframe.style.border = "0";
  iframe.style.borderRadius = "16px";
  script.parentNode.insertBefore(iframe, script.nextSibling);
})();
