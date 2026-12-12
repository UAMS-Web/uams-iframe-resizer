/*! uams-iframe-resizer 0.1.0 | MIT License | https://github.com/UAMS-Web/uams-iframe-resizer */
// src/core.js
var e = 1e4, t = 0x7fffffff, n = /* @__PURE__ */ new WeakMap();
function r(e) {
	let t;
	try {
		t = new URL(e);
	} catch {
		throw TypeError(`uams-iframe-resizer: "${e}" is not an origin such as https://forms.example.org`);
	}
	if (t.protocol !== "https:" && t.protocol !== "http:") throw TypeError(`uams-iframe-resizer: the origin must be http or https, not "${e}"`);
	return t.origin;
}
function i(i, a, o) {
	let s = i?.ownerDocument?.defaultView;
	if (!s || i.tagName !== "IFRAME") throw TypeError("uams-iframe-resizer: the first argument must be an iframe element in a page");
	let c = s, l = r(a), { sources: u, onStateChange: d } = o, f = o.timeout === void 0 ? e : o.timeout;
	if (!(typeof f == "number" && f > 0 && f <= t)) throw TypeError(`uams-iframe-resizer: timeout must be between 1 and ${t} milliseconds`);
	n.get(i)?.destroy();
	let p = i.style.getPropertyValue("height"), m = i.style.getPropertyPriority("height"), h = i.hasAttribute("style"), g = !1, _ = "pending", v = null, y, b = 0, x = !1;
	function S(e) {
		if (e === _) return;
		let t = _;
		_ = e, d?.(e, t, i);
	}
	function C() {
		g && (g = !1, p ? i.style.setProperty("height", p, m) : (i.style.removeProperty("height"), !h && i.getAttribute("style") === "" && i.removeAttribute("style")));
	}
	function w(e) {
		let t = c.getComputedStyle(i), n = 0;
		if (t.boxSizing === "border-box") for (let e of [
			"padding-top",
			"padding-bottom",
			"border-top-width",
			"border-bottom-width"
		]) n += parseFloat(t.getPropertyValue(e)) || 0;
		let r = `${Math.ceil(e + n)}px`;
		g = !0, i.style.getPropertyValue("height") !== r && i.style.setProperty("height", r);
	}
	function T() {
		b += 1, v?.detach(), v = null;
	}
	function E() {
		let e = b;
		for (let t of u) {
			let n = t.attach({
				frame: i,
				origin: l,
				size(t) {
					x || e !== b || !Number.isFinite(t) || t <= 0 || (w(t), c.clearTimeout(y), S("answered"));
				}
			});
			if (x || e !== b) {
				n?.detach();
				return;
			}
			if (n) {
				v = n;
				return;
			}
		}
	}
	function D() {
		c.clearTimeout(y), y = c.setTimeout(() => {
			_ === "pending" && (C(), S("no-answer"));
		}, f);
	}
	function O() {
		T(), _ !== "no-answer" && (D(), S("pending")), x || E();
	}
	function k(e) {
		e.origin === l && i.contentWindow && e.source === i.contentWindow && v?.message?.(e.data);
	}
	let A = {
		get state() {
			return _;
		},
		destroy() {
			x || (x = !0, c.clearTimeout(y), c.removeEventListener("message", k), i.removeEventListener("load", O), T(), C(), n.get(i) === A && n.delete(i));
		}
	};
	return n.set(i, A), c.addEventListener("message", k), i.addEventListener("load", O), D(), E(), A;
}
// src/measure.js
function a(e, t, n) {
	return parseFloat(e.getComputedStyle(t).getPropertyValue(n)) || 0;
}
function o(e, t) {
	let n = -1e400;
	for (let r of t.childNodes) {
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
		let s = i.getBoundingClientRect();
		(s.width || s.height) && (n = Math.max(n, s.bottom + (parseFloat(a.marginBottom) || 0))), a.overflowY && a.overflowY !== "visible" || (n = Math.max(n, o(e, i)));
	}
	return n;
}
function s(e) {
	let t = e.defaultView, n = e.documentElement, r = e.body;
	if (!t || !n || !r) return 0;
	let i = o(t, r);
	if (i === -1e400) return 0;
	let s = 0;
	for (let e of [r, n]) for (let n of [
		"padding-bottom",
		"border-bottom-width",
		"margin-bottom"
	]) s += a(t, e, n);
	return Math.ceil(i + (t.scrollY || 0) + s);
}
// src/watch.js
function c(e, t, n) {
	let r = e.defaultView, i = !1, a, o = !1;
	function s() {
		i || a !== void 0 || (a = t.requestAnimationFrame(() => {
			a = void 0;
			let e = o;
			o = !1, i || n(e);
		}));
	}
	function c() {
		o = !0, s();
	}
	let l = r.ResizeObserver ? new r.ResizeObserver(s) : null;
	e.documentElement && l?.observe(e.documentElement), e.body && l?.observe(e.body);
	let u = new r.MutationObserver(c);
	u.observe(e.documentElement, {
		attributes: !0,
		characterData: !0,
		childList: !0,
		subtree: !0
	});
	let d = [
		"load",
		"transitionend",
		"animationend",
		"change",
		"toggle"
	];
	for (let t of d) e.addEventListener(t, c, !0);
	return r.addEventListener("resize", s), e.fonts?.addEventListener?.("loadingdone", c), function() {
		i = !0, a !== void 0 && t.cancelAnimationFrame(a), l?.disconnect(), u.disconnect();
		for (let t of d) e.removeEventListener(t, c, !0);
		r.removeEventListener("resize", s), e.fonts?.removeEventListener?.("loadingdone", c);
	};
}
function l(e, t, n) {
	let r = 0, i = 0, a = 0;
	function o(t) {
		let o = s(e), c = e.documentElement.clientHeight;
		!t && c > i && o > r ? a += 1 : t && (a = 0), i = c, a > 3 || (r = o, n(o));
	}
	let l = c(e, t, o);
	return o(!0), l;
}
// src/same-origin.js
var u = {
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
		return { detach: l(i, r, n) };
	}
}, d = "0.1.0";
function f(e, t, n = {}) {
	return i(e, t, {
		...n,
		sources: n.sources ?? [u]
	});
}
export { e as DEFAULT_TIMEOUT, f as resize, u as sameOrigin, d as version };
