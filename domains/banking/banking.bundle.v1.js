// domains/banking/banking.bundle.v1.js
(function () {
  window.SkilljarDomainBundles = window.SkilljarDomainBundles || {};
  if (typeof window.SkilljarDomainBundles.register !== "function") {
    console.error("domain-loader must be loaded before domain bundles");
    return;
  }

  window.SkilljarDomainBundles.register("banking", {
    htmlPath: "./domains/banking/banking.html",

    // optional: only if banking needs extra init beyond common
    afterRender: function (rootEl, ctx) {
      // add banking-specific logic here if needed later
    }
  });
})();
