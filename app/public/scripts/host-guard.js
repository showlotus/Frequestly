(function () {
  var isExtensionPage = window.location.protocol === "chrome-extension:";

  if (
    !isExtensionPage &&
    window.location.hostname !== "app.requestly.io" &&
    window.location.hostname !== "app.requestly.com" &&
    window.location.hostname !== "beta.requestly.io" &&
    window.location.hostname !== "app.beta.requestly.com" &&
    window.location.hostname !== "app.sessionbear.com" &&
    window.location.hostname !== "beta.sessionbear.com" &&
    window.location.hostname !== "localhost" &&
    !window.location.hostname.startsWith("requestly-dev") &&
    isNaN(parseInt(window.location.hostname.replace(/\./g, "")))
  ) {
    window.location.href = "https://app.requestly.io";
    return;
  }

  var deviceId = localStorage.getItem("__amplitude_deviceId");
  var uid = localStorage.getItem("__rq_uid");
  var eventObject = { device_id: deviceId, event_type: "extension_uninstalled" };
  var attributes = { extension_uninstall_date: new Date().toISOString().split("T")[0] };

  if (uid) eventObject["user_id"] = uid;

  var isHeadless =
    window.navigator.webdriver === true || /HeadlessChrome/.test(window.navigator.userAgent) === true;

  if (!isHeadless && "https://app.requestly.io/goodbye/" === window.location.href && deviceId) {
    var payload = { api_key: "6d37003f0cdb1921422bc474c634c135", events: [eventObject], user_properties: attributes };
    var blob = new Blob([JSON.stringify(payload)]);
    navigator.sendBeacon("https://api2.amplitude.com/2/httpapi", blob);
  }
})();
