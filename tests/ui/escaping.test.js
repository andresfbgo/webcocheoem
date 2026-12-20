// WCO-424 (E-01). Ejecutable con: node --test tests/ui/escaping.test.js
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
  escapeAttribute,
  escapeHtml,
  externalLinkMarkup,
  safeHttpsUrl,
} from "../../src/ui/html-safety.js";

describe("escaping WCO-424", () => {
  it("un label con HTML se muestra como texto", () => {
    const payload = '<img src=x onerror="alert(1)">';
    const escaped = escapeHtml(payload);
    assert.equal(escaped, "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    assert.ok(!escaped.includes("<img"));
    assert.equal(escapeHtml("a & b <c> 'd' `e`"), "a &amp; b &lt;c&gt; &#39;d&#39; &#96;e&#96;");
    assert.equal(escapeAttribute('x" onmouseover="y'), "x&quot; onmouseover=&quot;y");
  });

  it("escapeHtml tolera no-string sin romper", () => {
    assert.equal(escapeHtml(null), "");
    assert.equal(escapeHtml(undefined), "");
    assert.equal(escapeHtml({}), "");
    assert.equal(escapeHtml(42), "42");
  });

  it("solo https absoluta y limpia es URL segura", () => {
    assert.equal(safeHttpsUrl("https://example.com/ficha?a=1&b=2"), "https://example.com/ficha?a=1&b=2");
    for (const bad of [
      "http://example.com",
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "//example.com",
      "/ruta-relativa",
      "https://user:pass@example.com",
      'https://example.com/" onclick="alert(1)',
      "https://exa mple.com",
      "",
      null,
      undefined,
      42,
      {},
    ]) {
      assert.equal(safeHttpsUrl(bad), null, String(bad));
    }
  });

  it("URL no https no se renderiza como enlace; https lleva rel seguro", () => {
    const unsafe = externalLinkMarkup("javascript:alert(1)", "<b>fuente</b>");
    assert.equal(unsafe, "&lt;b&gt;fuente&lt;/b&gt;");
    assert.ok(!unsafe.includes("<a "));
    const http = externalLinkMarkup("http://example.com", "fuente");
    assert.ok(!http.includes("<a "));
    const safe = externalLinkMarkup("https://example.com/x", "<b>fuente</b>", { className: "btn-ghost" });
    assert.match(safe, /^<a class="btn-ghost" href="https:\/\/example\.com\/x" target="_blank" rel="noopener noreferrer">&lt;b&gt;fuente&lt;\/b&gt;<\/a>$/);
  });

  it("className con inyección se descarta, no se interpola", () => {
    const markup = externalLinkMarkup("https://example.com", "x", {
      className: 'a" onclick="alert(1)',
    });
    assert.ok(!markup.includes("onclick"));
    assert.ok(!markup.includes("class="));
  });
});
