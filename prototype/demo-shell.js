(function () {
  if (window.__SZS_DEMO_SHELL__) return;
  window.__SZS_DEMO_SHELL__ = true;

  var path = location.pathname.replace(/\\/g, "/");
  var depth = 0;
  if (/\/screens\/[^/]+\//.test(path)) depth = 2;
  else if (/\/(html|nav)\//.test(path)) depth = 1;
  var prefix = depth === 2 ? "../../" : depth === 1 ? "../" : "";
  var indexHref = prefix + "index.html";
  var homeHref = prefix + "screens/gov-portal-home/ShizuishanPortalHome.html";
  var authHref = prefix + "screens/gov-portal-auth/UnifiedAuth.html";
  var mobileHref = prefix + "screens/mobile-wechat-push/WeChatPolicyPush.html";

  var style = document.createElement("style");
  style.textContent = [
    "#szs-demo-bar{position:fixed;z-index:99999;right:16px;bottom:16px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;font-family:'Noto Sans SC','Instrument Sans',sans-serif}",
    "#szs-demo-bar .szs-demo-toggle,#szs-demo-bar a{border:0;cursor:pointer;text-decoration:none}",
    "#szs-demo-bar .szs-demo-toggle{background:#134E8E;color:#fff;border-radius:999px;padding:10px 14px;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(19,78,142,.28)}",
    "#szs-demo-panel{display:none;width:240px;background:#fff;border:1px solid #D5DCE6;border-radius:8px;box-shadow:0 12px 32px rgba(25,28,32,.16);padding:10px}",
    "#szs-demo-panel.open{display:block}",
    "#szs-demo-panel p{margin:0 0 8px;font-size:12px;color:#424750;line-height:1.4}",
    "#szs-demo-panel a{display:block;padding:8px 10px;border-radius:4px;color:#134E8E;font-size:13px;background:#F0F4F9;margin-bottom:6px}",
    "#szs-demo-panel a:hover{background:#EBF1FF}",
    "#szs-demo-toast{position:fixed;z-index:100000;left:50%;bottom:28px;transform:translateX(-50%);background:#191C20;color:#fff;padding:10px 14px;border-radius:6px;font-size:13px;display:none;max-width:80vw}",
    "@media (max-width:480px){#szs-demo-bar{right:10px;bottom:78px}}"
  ].join("");
  document.head.appendChild(style);

  var bar = document.createElement("div");
  bar.id = "szs-demo-bar";
  bar.innerHTML =
    '<div id="szs-demo-panel">' +
    "<p>演示原型：页面可点击跳转，数据为样例。</p>" +
    '<a href="' + indexHref + '">全站导航索引</a>' +
    '<a href="' + homeHref + '">门户首页</a>' +
    '<a href="' + authHref + '">统一认证登录</a>' +
    '<a href="' + mobileHref + '">微信移动端</a>' +
    "</div>" +
    '<button type="button" class="szs-demo-toggle" id="szs-demo-toggle">演示导航</button>';
  document.body.appendChild(bar);

  var toast = document.createElement("div");
  toast.id = "szs-demo-toast";
  document.body.appendChild(toast);

  var panel = document.getElementById("szs-demo-panel");
  document.getElementById("szs-demo-toggle").addEventListener("click", function () {
    panel.classList.toggle("open");
  });

  function showToast(msg) {
    toast.textContent = msg;
    toast.style.display = "block";
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      toast.style.display = "none";
    }, 2200);
  }

  document.addEventListener(
    "submit",
    function (ev) {
      var form = ev.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.getAttribute("data-demo-handled") === "1") return;
      var action = (form.getAttribute("action") || "").trim();
      if (action && action !== "#" && action !== location.pathname) return;
      // Keep native handlers on pages that already navigate after submit.
      if (form.id === "login-panel" || form.id === "register-panel") return;
      ev.preventDefault();
      showToast("演示环境：已记录本次提交，正式系统将对接业务后台。");
    },
    true
  );
})();
