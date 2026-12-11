/*!
 * Algoritmux Consent v1.0 — aviso de cookies LGPD
 * - Google Consent Mode v2 com tudo negado por padrão
 * - GTM e scripts marcados (type="text/plain" data-consent="analytics|marketing")
 *   só carregam depois do aceite
 * - Bloqueia por categoria scripts/pixels de terceiros, inclusive os injetados pelo GTM
 * Configuração: window.AlgxConsentConfig = { gtm, policyUrl, theme, layout, ... }
 * antes de carregar este arquivo. Reabrir preferências: AlgxConsent.open() ou
 * qualquer elemento com [data-cookie-preferences].
 */
(function () {
  "use strict";
  if (window.AlgxConsent) return;

  var cfg = window.AlgxConsentConfig || {};
  var KEY = "algx_consent";
  var VERSION = 1;
  var MAX_AGE = 180 * 24 * 60 * 60 * 1000; // 6 meses

  // ---------- Consent Mode v2 (antes de qualquer tag) ----------
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (typeof window.gtag !== "function") window.gtag = gtag;
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    functionality_storage: "granted",
    security_storage: "granted",
    wait_for_update: 500
  });
  gtag("set", "ads_data_redaction", true);

  // ---------- Estado salvo ----------
  function read() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!s || s.v !== VERSION || !s.ts || Date.now() - s.ts > MAX_AGE) return null;
      return s;
    } catch (_e) { void _e; return null; }
  }
  function write(analytics, marketing) {
    var s = { v: VERSION, ts: Date.now(), analytics: !!analytics, marketing: !!marketing };
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_e) { void _e;}
    return s;
  }
  var state = read();

  // ---------- Bloqueio por categoria ----------
  var PATTERNS = {
    analytics: /google-analytics\.com|analytics\.google\.com|googletagmanager\.com\/gtag\/js\?id=G-|hotjar\.(com|io)|clarity\.ms/i,
    marketing: /connect\.facebook\.net|facebook\.com\/tr|googleadservices\.com|doubleclick\.net|googlesyndication\.com|google\.com(\.br)?\/(pagead|ads)|googletagmanager\.com\/gtag\/js\?id=AW-|analytics\.tiktok\.com|snap\.licdn\.com|px\.ads\.linkedin\.com|bat\.bing\.com|apollo\.io|aplo-evnt\.com|ct\.pinterest\.com|s\.pinimg\.com\/ct|taboola\.com|criteo\.(com|net)|rdstation\.com\.br\/.*(tracking|loader)|d335luupugsy2\.cloudfront\.net/i
  };
  function allowed(url) {
    if (!url || typeof url !== "string") return true;
    var c = state || {};
    if (PATTERNS.marketing.test(url) && !c.marketing) return false;
    if (PATTERNS.analytics.test(url) && !c.analytics) return false;
    return true;
  }
  function guardSrc(proto) {
    var d = proto && Object.getOwnPropertyDescriptor(proto, "src");
    if (!d || !d.set) return;
    Object.defineProperty(proto, "src", {
      configurable: true,
      enumerable: d.enumerable,
      get: d.get,
      set: function (v) { if (allowed(String(v))) d.set.call(this, v); }
    });
  }
  guardSrc(window.HTMLScriptElement && HTMLScriptElement.prototype);
  guardSrc(window.HTMLImageElement && HTMLImageElement.prototype);
  guardSrc(window.HTMLIFrameElement && HTMLIFrameElement.prototype);
  var origSetAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    if (String(name).toLowerCase() === "src" && /^(SCRIPT|IMG|IFRAME)$/.test(this.tagName) && !allowed(String(value))) return;
    return origSetAttr.apply(this, arguments);
  };
  if (window.fetch) {
    var origFetch = window.fetch;
    window.fetch = function (input) {
      var u = typeof input === "string" ? input : (input && input.url) || String(input);
      if (!allowed(u)) return Promise.resolve(new Response(null, { status: 204 }));
      return origFetch.apply(this, arguments);
    };
  }
  var origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (!allowed(String(url))) { this._algxBlocked = true; arguments[1] = "data:,"; }
    return origOpen.apply(this, arguments);
  };
  if (navigator.sendBeacon) {
    var origBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url) { return allowed(String(url)) ? origBeacon.apply(null, arguments) : false; };
  }

  // ---------- Carregar o que foi consentido ----------
  var loaded = false;
  function apply(s) {
    gtag("consent", "update", {
      ad_storage: s.marketing ? "granted" : "denied",
      ad_user_data: s.marketing ? "granted" : "denied",
      ad_personalization: s.marketing ? "granted" : "denied",
      analytics_storage: s.analytics ? "granted" : "denied"
    });
    window.dataLayer.push({ event: "algx_consent_update", consent_analytics: s.analytics, consent_marketing: s.marketing });
    if (loaded || (!s.analytics && !s.marketing)) return;
    loaded = true;
    if (cfg.gtm) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      var g = document.createElement("script");
      g.async = true;
      g.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(cfg.gtm);
      document.head.appendChild(g);
    }
    var run = function () {
      var list = document.querySelectorAll('script[type="text/plain"][data-consent]');
      for (var i = 0; i < list.length; i++) {
        var el = list[i], cat = el.getAttribute("data-consent");
        if (!s[cat]) continue;
        var n = document.createElement("script");
        for (var a = 0; a < el.attributes.length; a++) {
          var at = el.attributes[a];
          if (at.name !== "type" && at.name !== "data-consent") n.setAttribute(at.name, at.value);
        }
        n.text = el.text;
        el.parentNode.replaceChild(n, el);
      }
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  }
  if (state) apply(state);

  // ---------- Interface ----------
  var t = cfg.theme || {};
  var policy = cfg.policyUrl || "/politica-de-privacidade";
  var css =
    ":host{all:initial}" +
    "*{box-sizing:border-box}" +
    ".w{--bg:" + (t.bg || "#ffffff") + ";--tx:" + (t.text || "#1a1a1a") + ";--mu:" + (t.muted || "#5c6670") +
    ";--bd:" + (t.border || "rgba(0,0,0,.1)") + ";--ac:" + (t.accent || "#1a1a1a") + ";--at:" + (t.accentText || "#ffffff") +
    ";--b2:" + (t.secondaryBg || "transparent") + ";--b2t:" + (t.secondaryText || t.text || "#1a1a1a") +
    ";--b2b:" + (t.secondaryBorder || t.border || "rgba(0,0,0,.18)") + ";--lk:" + (t.link || t.accent || "#1a1a1a") +
    ";--r:" + (t.radius || "16px") + ";--br:" + (t.buttonRadius || "999px") +
    ";--sh:" + (t.shadow || "0 18px 50px -12px rgba(0,0,0,.35)") + ";--tg:" + (t.toggleOn || t.accent || "#1a1a1a") +
    ";font-family:" + (t.font || "inherit") + ";color:var(--tx);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased}" +
    ".bn{position:fixed;z-index:2147483646;left:16px;right:16px;bottom:16px;margin:0 auto;max-width:" + (cfg.layout === "card" ? "420px;margin:0;right:auto" : "980px") +
    ";background:var(--bg);color:var(--tx);border:1px solid var(--bd);border-radius:var(--r);box-shadow:var(--sh);padding:20px 22px;display:flex;gap:18px;align-items:center;flex-wrap:wrap;animation:up .35s cubic-bezier(.2,.8,.2,1)}" +
    ".bn .tx{flex:1 1 380px;min-width:0}" +
    ".h{margin:0 0 4px;font-weight:700;font-size:16px;line-height:1.3;color:var(--tx)}" +
    ".p{margin:0;color:var(--mu);font-size:13.5px}" +
    "a{color:var(--lk);text-decoration:underline;text-underline-offset:2px}" +
    ".bs{display:flex;gap:8px;flex-wrap:wrap}" +
    "button{font:inherit;font-weight:600;font-size:13.5px;cursor:pointer;border-radius:var(--br);padding:11px 18px;min-height:42px;border:1px solid transparent;transition:filter .2s,background .2s,transform .2s;white-space:nowrap}" +
    "button:hover{filter:brightness(.95)}button:active{transform:translateY(1px)}" +
    "button:focus-visible,input:focus-visible+.sl{outline:2px solid var(--ac);outline-offset:2px}" +
    ".pr{background:var(--ac);color:var(--at)}" +
    ".sc{background:var(--b2);color:var(--b2t);border-color:var(--b2b)}" +
    ".lnk{background:none;border:0;padding:11px 8px;color:var(--tx);text-decoration:underline;text-underline-offset:3px}" +
    ".ov{position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px;animation:fd .2s}" +
    ".md{background:var(--bg);color:var(--tx);border-radius:var(--r);box-shadow:var(--sh);width:100%;max-width:520px;max-height:calc(100vh - 32px);overflow:auto;padding:24px}" +
    ".md .h{font-size:19px;margin-bottom:6px}" +
    ".ct{border:1px solid var(--bd);border-radius:calc(var(--r) * .7);padding:14px 16px;margin-top:12px}" +
    ".ch{display:flex;align-items:center;justify-content:space-between;gap:12px;font-weight:700}" +
    ".ct .p{margin-top:4px;font-size:13px}" +
    ".al{font-size:12px;font-weight:600;color:var(--mu)}" +
    ".sw{position:relative;display:inline-block;width:44px;height:26px;flex:0 0 44px}" +
    ".sw input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}" +
    ".sl{position:absolute;inset:0;border-radius:99px;background:#c4c9ce;transition:.2s;pointer-events:none}" +
    ".sl:after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:.2s}" +
    "input:checked+.sl{background:var(--tg)}input:checked+.sl:after{transform:translateX(18px)}" +
    ".mf{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:20px}" +
    ".fb{position:fixed;z-index:2147483645;" + (cfg.floatingPosition === "right" ? "right" : "left") + ":16px;bottom:16px;width:44px;height:44px;min-height:0;padding:0;border-radius:50%;background:var(--bg);color:var(--tx);border:1px solid var(--bd);box-shadow:0 6px 20px -6px rgba(0,0,0,.35);display:grid;place-items:center}" +
    ".fb svg{width:22px;height:22px}" +
    "@keyframes up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}" +
    "@keyframes fd{from{opacity:0}to{opacity:1}}" +
    "@media (max-width:640px){.bn{padding:18px;bottom:12px;left:12px;right:12px}.bs{width:100%}.bs button{flex:1 1 auto}.lnk{flex-basis:100%!important;order:3}}" +
    "@media (prefers-reduced-motion:reduce){.bn,.ov{animation:none}}";

  var host, root, banner, overlay, fab, lastFocus;
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function mount() {
    if (host) return;
    host = el("div", { id: "algx-consent" });
    root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    root.appendChild(el("style", {}, css));
    var w = el("div", { class: "w" });
    root.appendChild(w);
    root._w = w;
    document.body.appendChild(host);
  }
  var TXT = {
    title: cfg.title || "Sua privacidade importa",
    body: cfg.text || "Usamos cookies essenciais para o site funcionar e, com a sua permissão, cookies de análise e de marketing para entender como o site é usado e mostrar anúncios mais relevantes."
  };
  function policyLink() { return ' <a href="' + policy + '" target="_blank" rel="noopener">Política de Privacidade</a>.'; }

  function showBanner() {
    mount();
    if (banner) return;
    banner = el("div", { class: "bn", role: "region", "aria-label": "Aviso de cookies" },
      '<div class="tx"><p class="h">' + TXT.title + '</p><p class="p">' + TXT.body + " Saiba mais na" + policyLink() + "</p></div>" +
      '<div class="bs"><button type="button" class="lnk" data-a="custom">Personalizar</button>' +
      '<button type="button" class="sc" data-a="reject">Rejeitar</button>' +
      '<button type="button" class="pr" data-a="accept">Aceitar todos</button></div>');
    banner.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("button") && e.target.closest("button").getAttribute("data-a");
      if (a === "accept") decide(true, true);
      else if (a === "reject") decide(false, false);
      else if (a === "custom") openModal();
    });
    root._w.appendChild(banner);
    if (fab) fab.style.display = "none";
  }
  function hideBanner() { if (banner) { banner.remove(); banner = null; } }

  function cat(id, name, desc, checked, locked) {
    return '<div class="ct"><div class="ch"><span id="l-' + id + '">' + name + "</span>" +
      (locked ? '<span class="al">Sempre ativos</span>' :
        '<label class="sw"><input type="checkbox" data-c="' + id + '" aria-labelledby="l-' + id + '"' + (checked ? " checked" : "") + '><span class="sl"></span></label>') +
      '</div><p class="p">' + desc + "</p></div>";
  }
  function openModal() {
    mount();
    if (overlay) return;
    lastFocus = document.activeElement;
    var s = state || { analytics: false, marketing: false };
    overlay = el("div", { class: "ov" });
    var md = el("div", { class: "md", role: "dialog", "aria-modal": "true", "aria-labelledby": "algx-t" },
      '<p class="h" id="algx-t">Preferências de cookies</p>' +
      '<p class="p">Escolha quais cookies podemos usar. Você pode mudar isso a qualquer momento pelo botão de cookies no canto da tela. Detalhes na' + policyLink() + "</p>" +
      cat("necessary", "Necessários", "Garantem o funcionamento básico e a segurança do site, e guardam a sua escolha sobre cookies. Não podem ser desativados.", true, true) +
      cat("analytics", "Análise", "Medem visitas e o uso das páginas (ex.: Google Analytics, Hotjar, Microsoft Clarity) para melhorar o site.", s.analytics) +
      cat("marketing", "Marketing", "Permitem medir campanhas e mostrar anúncios relevantes em outras plataformas (ex.: Meta, Google Ads).", s.marketing) +
      '<div class="mf"><button type="button" class="sc" data-a="reject">Rejeitar todos</button>' +
      '<button type="button" class="sc" data-a="save">Salvar preferências</button>' +
      '<button type="button" class="pr" data-a="accept">Aceitar todos</button></div>');
    overlay.appendChild(md);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) { closeModal(); return; }
      var b = e.target.closest && e.target.closest("button");
      if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "accept") decide(true, true);
      else if (a === "reject") decide(false, false);
      else if (a === "save") {
        decide(md.querySelector('[data-c="analytics"]').checked, md.querySelector('[data-c="marketing"]').checked);
      }
    });
    overlay.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeModal(); return; }
      if (e.key !== "Tab") return;
      var f = md.querySelectorAll("button,input");
      var first = f[0], last = f[f.length - 1], act = root.activeElement;
      if (e.shiftKey && act === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && act === last) { e.preventDefault(); first.focus(); }
    });
    root._w.appendChild(overlay);
    var firstInput = md.querySelector("input") || md.querySelector("button");
    firstInput.focus();
  }
  function closeModal() {
    if (!overlay) return;
    overlay.remove(); overlay = null;
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (_e) { void _e;}
  }

  function showFab() {
    if (cfg.floating === false) return;
    mount();
    if (!fab) {
      fab = el("button", { type: "button", class: "fb", "aria-label": "Preferências de cookies", title: "Preferências de cookies" },
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.3A9 9 0 1 1 11.7 3a3 3 0 0 0 3.8 3.8 3 3 0 0 0 3.7 3.7 3 3 0 0 0 1.8 1.8z"/><circle cx="8.5" cy="10.5" r="1"/><circle cx="12" cy="15.5" r="1"/><circle cx="15.5" cy="13" r="1"/><circle cx="8" cy="15" r=".6"/></svg>');
      fab.addEventListener("click", openModal);
      root._w.appendChild(fab);
    }
    fab.style.display = "";
  }

  function decide(analytics, marketing) {
    var prev = state;
    state = write(analytics, marketing);
    closeModal();
    hideBanner();
    showFab();
    // Retirar consentimento já dado exige recarregar para parar scripts em execução
    if (prev && ((prev.analytics && !analytics) || (prev.marketing && !marketing))) { location.reload(); return; }
    if (loaded && ((analytics && !(prev && prev.analytics)) || (marketing && !(prev && prev.marketing)))) { location.reload(); return; }
    apply(state);
  }

  function init() {
    document.addEventListener("click", function (e) {
      var t = e.target.closest && e.target.closest("[data-cookie-preferences]");
      if (t) { e.preventDefault(); openModal(); }
    });
    if (state) showFab(); else showBanner();
  }
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);

  window.AlgxConsent = {
    open: function () { openModal(); },
    get: function () { return state ? { analytics: state.analytics, marketing: state.marketing } : null; },
    reset: function () { try { localStorage.removeItem(KEY); } catch (_e) { void _e;} location.reload(); }
  };
})();
