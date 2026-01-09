
(function () {
  // -----------------------------
  // Common helpers (shared)
  // -----------------------------
  window.SkilljarDomainCommon = window.SkilljarDomainCommon || {};

  window.SkilljarDomainCommon.loadCssOnce = function (href) {
    if (document.querySelector('link[rel="stylesheet"][href="' + href + '"]')) return;
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    document.head.appendChild(l);
  };

  window.SkilljarDomainCommon.loadScriptOnce = function (src, cb) {
    var existing = document.querySelector('script[src="' + src + '"]');
    if (existing) {
      if (cb) cb();
      return;
    }
    var s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = cb || function () {};
    s.onerror = function () {
      // Optional: console.error("Failed to load", src);
    };
    document.head.appendChild(s);
  };

  window.SkilljarDomainCommon.ensureChallengeSimLibraries = function (cb) {
    // loads once globally (challenge + simulator)
    window.SkilljarDomainCommon.loadScriptOnce(
      "https://challenge-sim.postman-academy.com/v4/static/challenge_v4.0.js",
      function () {
        window.SkilljarDomainCommon.loadScriptOnce(
          "https://challenge-sim.postman-academy.com/v4/static/simulator_v4.0.js",
          cb
        );
      }
    );
  };

  window.SkilljarDomainCommon.initCollapsibles = function (scope) {
    var coll = scope.querySelectorAll(".collapsible");
    coll.forEach(function (button) {
      if (button.__pmBoundCollapsible) return;
      button.__pmBoundCollapsible = true;

      button.addEventListener("click", function () {
        this.classList.toggle("active");
        var content = this.nextElementSibling;
        if (!content) return;
        content.style.display = (content.style.display === "block") ? "none" : "block";
      });
    });
  };

  window.SkilljarDomainCommon.initCredentials = function (scope) {
    var credEl = scope.querySelector("#credentials");
    if (!credEl) return;

    var f = window.skilljarUserSignupFields && window.skilljarUserSignupFields.demoAccountName;
    if (f && f.value && f.value !== "undefined") {
      var parts = String(f.value).split("~");
      var username = parts[0] || "";
      var password = parts[1] || "";
      credEl.innerHTML =
        "Accidentally closed a window or need a reminder? These are your credentials to login to the PostVehicle Enterprises Postman team:<br/>" +
        "<b>Username:</b> " + username + "<br/><b>Password:</b> " + password;
    }
  };

  window.SkilljarDomainCommon.bindSimulationButton = function (scope) {
    // getElementById works with special characters; prefer it.
    var btn = document.getElementById("v11.4.0/101/discover");
    if (!btn || btn.__pmBoundSimulation) return;
    btn.__pmBoundSimulation = true;

    if (typeof window.handleSimulationClick === "function") {
      btn.addEventListener("click", window.handleSimulationClick);
    } else {
      // If simulator exposes it slightly later, retry a bit
      var attempts = 10;
      (function retry() {
        if (typeof window.handleSimulationClick === "function") {
          btn.addEventListener("click", window.handleSimulationClick);
          return;
        }
        if (attempts-- <= 0) return;
        setTimeout(retry, 200);
      })();
    }
  };

  window.SkilljarDomainCommon.loadHtmlInto = function (rootEl, htmlPath) {
    return fetch(htmlPath, { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("Failed to load HTML: " + res.status + " " + htmlPath);
      return res.text();
    }).then(function (html) {
      rootEl.innerHTML = html;
    });
  };

  // -----------------------------
  // Domain registry
  // -----------------------------
  window.SkilljarDomainBundles = window.SkilljarDomainBundles || {};
  // Each domain bundle should call: SkilljarDomainBundles.register("banking", {...})
  window.SkilljarDomainBundles.register = function (domain, config) {
    window.SkilljarDomainBundles[domain] = config;
  };

  // -----------------------------
  // Routing / boot
  // -----------------------------
  function getScriptTag() {
    var scripts = document.getElementsByTagName("script");
    return scripts[scripts.length - 1];
  }

  var scriptTag = getScriptTag();
  var rootId = scriptTag.getAttribute("data-root-id") || "domain-content-root";
  var defaultDomain = scriptTag.getAttribute("data-default-domain") || "generic";

  // Load shared CSS once (common across domains)
  window.SkilljarDomainCommon.loadCssOnce("./domains/shared/common.v1.css");

  function getDomainFromGroups(groups) {
    if (!Array.isArray(groups)) return null;

    // Priority order (customize freely)
    var mapping = [
      { name: "BANKING_DOMAIN", domain: "banking" },
      { name: "INSURANCE_DOMAIN", domain: "insurance" },
      { name: "RETAIL_DOMAIN", domain: "retail" },
      { name: "HEALTHCARE_DOMAIN", domain: "healthcare" },
      { name: "VEHICLE_DOMAIN", domain: "vehicule" }
    ];

    for (var i = 0; i < mapping.length; i++) {
      for (var j = 0; j < groups.length; j++) {
        if (groups[j] && groups[j].name === mapping[i].name) return mapping[i].domain;
      }
    }
    return null;
  }

  function loadDomainBundle(domain, cb) {
    var bundleUrl = "./domains/" + domain + "/" + domain + ".bundle.v1.js";
    window.SkilljarDomainCommon.loadScriptOnce(bundleUrl, cb);
  }

  function renderDomain(domain) {
    var root = document.getElementById(rootId);
    if (!root) return;

    loadDomainBundle(domain, function () {
      var cfg = window.SkilljarDomainBundles[domain];
      console.log(domain);
      if (!cfg || !cfg.htmlPath) {
        root.innerHTML = "<p>Domain bundle loaded but config is missing for: " + domain + "</p>";
        return;
      }

      window.SkilljarDomainCommon.loadHtmlInto(root, cfg.htmlPath)
        .then(function () {
          // common init for all domains
          window.SkilljarDomainCommon.initCollapsibles(root);
          window.SkilljarDomainCommon.initCredentials(root);

          // libs needed by your current content
          window.SkilljarDomainCommon.ensureChallengeSimLibraries(function () {
            window.SkilljarDomainCommon.bindSimulationButton(root);

            // optional domain-specific hook
            if (typeof cfg.afterRender === "function") {
              cfg.afterRender(root, { domain: domain });
            }
          });
        })
        .catch(function (err) {
          console.error(err);
          root.innerHTML = "<p>Could not load content for domain: " + domain + "</p>";
        });
    });
  }

  function start() {
    var groups = window.skilljarUserStudentGroups || [];
    console.log(groups);
    var domain = getDomainFromGroups(groups) || defaultDomain;
    renderDomain(domain);
  }

  start();
})();
