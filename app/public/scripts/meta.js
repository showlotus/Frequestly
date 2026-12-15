(function () {
  var hostname = window.location.hostname;
  var faviconPath = "/favicon.png";

  if (hostname.includes("sessionbear.com")) {
    faviconPath = "/sessionBearFavicon.png";
  }

  var link = document.createElement("link");
  link.rel = "icon";
  link.href = faviconPath;
  window.document.head.appendChild(link);

  var pageTitle = "Requestly - Best HTTP Interceptor & Mocking Tool for Web & Mobile Apps";
  if (hostname.includes("sessionbear.com")) {
    pageTitle = "SessionBear - Capture & Kill bugs in seconds!";
  }

  window.document.title = pageTitle;

  if (window.location.pathname === "/pricing") {
    var description =
      "Free at $0, Lite for $8/month, Basic at $15/member/month, and the Professional plan—our best value—at $23/member/month.";
    var metaTag = document.createElement("meta");
    metaTag.name = "description";
    metaTag.content = description;
    document.querySelector("head").appendChild(metaTag);
  }
})();
