/*! uams-iframe-resizer 0.1.0 | MIT License | https://github.com/UAMS-Web/uams-iframe-resizer */
// src/core.js
var e = 1e4, t = 2e4, n = 0x7fffffff, r = /* @__PURE__ */ new WeakMap();
function i(e) {
	let t;
	try {
		t = new URL(e);
	} catch {
		throw TypeError(`uams-iframe-resizer: "${e}" is not an origin such as https://forms.example.org`);
	}
	if (t.protocol !== "https:" && t.protocol !== "http:") throw TypeError(`uams-iframe-resizer: the origin must be http or https, not "${e}"`);
	return t.origin;
}
function a(a, o, s) {
	let c = a?.ownerDocument?.defaultView;
	if (!c || a.tagName !== "IFRAME") throw TypeError("uams-iframe-resizer: the first argument must be an iframe element in a page");
	let l = c, u = i(o), { sources: d, onStateChange: f } = s, p = s.timeout === void 0 ? e : s.timeout;
	if (!(typeof p == "number" && p > 0 && p <= n)) throw TypeError(`uams-iframe-resizer: timeout must be between 1 and ${n} milliseconds`);
	let m = s.maxHeight === void 0 ? t : s.maxHeight;
	if (!(typeof m == "number" && m > 0)) throw TypeError("uams-iframe-resizer: maxHeight must be a positive number of pixels");
	r.get(a)?.destroy();
	let h = a.style.getPropertyValue("height"), g = a.style.getPropertyPriority("height"), _ = a.hasAttribute("style"), v = !1, y = "pending", b = null, x, S = 0, C = !1;
	function w(e) {
		if (e === y) return;
		let t = y;
		y = e;
		try {
			f?.(e, t, a);
		} catch (e) {
			l.setTimeout(() => {
				throw e;
			});
		}
	}
	function T() {
		v && (v = !1, h ? a.style.setProperty("height", h, g) : (a.style.removeProperty("height"), !_ && a.getAttribute("style") === "" && a.removeAttribute("style")));
	}
	function E(e) {
		let t = l.getComputedStyle(a), n = 0;
		if (t.boxSizing === "border-box") for (let e of [
			"padding-top",
			"padding-bottom",
			"border-top-width",
			"border-bottom-width"
		]) n += parseFloat(t.getPropertyValue(e)) || 0;
		let r = `${Math.ceil(Math.min(e, m) + n)}px`;
		v = !0, a.style.getPropertyValue("height") !== r && a.style.setProperty("height", r);
	}
	function D() {
		S += 1, b?.detach(), b = null;
	}
	function O() {
		let e = S;
		for (let t of d) {
			let n = t.attach({
				frame: a,
				origin: u,
				size(t) {
					C || e !== S || !Number.isFinite(t) || t <= 0 || (E(t), l.clearTimeout(x), w("answered"));
				},
				answer() {
					C || e !== S || (T(), l.clearTimeout(x), w("answered"));
				}
			});
			if (C || e !== S) {
				n?.detach();
				return;
			}
			if (n) {
				b = n;
				return;
			}
		}
	}
	function k() {
		l.clearTimeout(x), x = l.setTimeout(() => {
			y === "pending" && (T(), w("no-answer"));
		}, p);
	}
	function A() {
		D(), y !== "no-answer" && (k(), w("pending")), C || O();
	}
	function j(e) {
		e.origin === u && a.contentWindow && e.source === a.contentWindow && b?.message?.(e.data);
	}
	let M = {
		get state() {
			return y;
		},
		destroy() {
			C || (C = !0, l.clearTimeout(x), l.removeEventListener("message", j), a.removeEventListener("load", A), D(), T(), r.get(a) === M && r.delete(a));
		}
	};
	return r.set(a, M), l.addEventListener("message", j), a.addEventListener("load", A), k(), O(), M;
}
// src/measure.js
function o(e, t, n) {
	return parseFloat(e.getComputedStyle(t).getPropertyValue(n)) || 0;
}
function s(e, t) {
	return t.contentVisibility === "hidden" ? [] : e.tagName === "DETAILS" && !e.hasAttribute("open") ? Array.from(e.children).filter((e) => e.tagName === "SUMMARY").slice(0, 1) : e.childNodes;
}
function c(e, t) {
	let n = -1e400;
	for (let r of s(t, e.getComputedStyle(t))) {
		if (r.nodeType === 3) {
			if (!r.textContent || !r.textContent.trim()) continue;
			let e = t.ownerDocument.createRange();
			e.selectNodeContents(r);
			let i = e.getBoundingClientRect?.();
			i && i.height && (n = Math.max(n, i.bottom));
			continue;
		}
		if (r.nodeType !== 1) continue;
		let i = r, a = e.getComputedStyle(i);
		if (a.display === "none" || a.position === "fixed") continue;
		let o = i.getBoundingClientRect();
		(o.width || o.height) && (n = Math.max(n, o.bottom + (parseFloat(a.marginBottom) || 0))), a.overflowY && a.overflowY !== "visible" || (n = Math.max(n, c(e, i)));
	}
	return n;
}
function l(e) {
	let t = e.defaultView, n = e.documentElement, r = e.body;
	if (!t || !n || !r) return 0;
	let i = c(t, r);
	if (i === -1e400) return 0;
	let a = 0;
	for (let e of [r, n]) for (let n of [
		"padding-bottom",
		"border-bottom-width",
		"margin-bottom"
	]) a += o(t, e, n);
	return Math.ceil(i + (t.scrollY || 0) + a);
}
// src/watch.js
function u(e, t, n) {
	let r = e.defaultView, i = !1, a;
	function o() {
		i || a !== void 0 || (a = t.requestAnimationFrame(() => {
			a = void 0, i || n();
		}));
	}
	let s = r.ResizeObserver ? new r.ResizeObserver(o) : null;
	e.documentElement && s?.observe(e.documentElement), e.body && s?.observe(e.body);
	let c = new r.MutationObserver(o);
	c.observe(e.documentElement, {
		attributes: !0,
		characterData: !0,
		childList: !0,
		subtree: !0
	});
	let l = [
		"load",
		"transitionend",
		"animationend",
		"change",
		"toggle"
	];
	for (let t of l) e.addEventListener(t, o, !0);
	return r.addEventListener("resize", o), e.fonts?.addEventListener?.("loadingdone", o), function() {
		i = !0, a !== void 0 && t.cancelAnimationFrame(a), s?.disconnect(), c.disconnect();
		for (let t of l) e.removeEventListener(t, o, !0);
		r.removeEventListener("resize", o), e.fonts?.removeEventListener?.("loadingdone", o);
	};
}
var d = [
	"click",
	"input",
	"keydown",
	"pointerdown"
];
function f(e, t, n) {
	let r = 0, i = 0, a = 0, o = 0, s = 1e400;
	function c() {
		let t = l(e);
		if (r && t > r) {
			let n = t - e.documentElement.clientHeight, c = Date.now();
			o = n > 0 && Math.abs(n - i) <= 1 && c - a <= 1e3 ? o + 1 : 0, i = n, a = c, o >= 3 && (s = Math.min(s, r));
		} else t < r && (o = 0);
		r = Math.min(t, s), n(r);
	}
	function f() {
		o = 0, i = 0;
	}
	for (let t of d) e.addEventListener(t, f, !0);
	let p = u(e, t, c);
	return c(), function() {
		p();
		for (let t of d) e.removeEventListener(t, f, !0);
	};
}
// src/same-origin.js
var p = {
	name: "same-origin",
	attach({ frame: e, origin: t, size: n }) {
		let r = e.ownerDocument.defaultView;
		if (t !== r.location.origin) return null;
		let i;
		try {
			if (i = e.contentDocument, !i || !i.body || i.location.href === "about:blank") return null;
		} catch {
			return null;
		}
		return { detach: f(i, r, n) };
	}
}, m = "0.1.0";
function h(e, t, n = {}) {
	return a(e, t, {
		...n,
		sources: n.sources ?? [p]
	});
}
export { t as DEFAULT_MAX_HEIGHT, e as DEFAULT_TIMEOUT, h as resize, p as sameOrigin, m as version };
