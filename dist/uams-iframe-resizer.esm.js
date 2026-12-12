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
		_ = e;
		try {
			d?.(e, t, i);
		} catch (e) {
			c.setTimeout(() => {
				throw e;
			});
		}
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
				},
				answer() {
					x || e !== b || (C(), c.clearTimeout(y), S("answered"));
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
	return t.contentVisibility === "hidden" ? [] : e.tagName === "DETAILS" && !e.hasAttribute("open") ? Array.from(e.children).filter((e) => e.tagName === "SUMMARY").slice(0, 1) : e.childNodes;
}
function s(e, t) {
	let n = -1e400;
	for (let r of o(t, e.getComputedStyle(t))) {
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
		(o.width || o.height) && (n = Math.max(n, o.bottom + (parseFloat(a.marginBottom) || 0))), a.overflowY && a.overflowY !== "visible" || (n = Math.max(n, s(e, i)));
	}
	return n;
}
function c(e) {
	let t = e.defaultView, n = e.documentElement, r = e.body;
	if (!t || !n || !r) return 0;
	let i = s(t, r);
	if (i === -1e400) return 0;
	let o = 0;
	for (let e of [r, n]) for (let n of [
		"padding-bottom",
		"border-bottom-width",
		"margin-bottom"
	]) o += a(t, e, n);
	return Math.ceil(i + (t.scrollY || 0) + o);
}
// src/watch.js
function l(e, t, n) {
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
function u(e, t, n) {
	let r = 0, i = 0, a = 0, o = null;
	function s() {
		let t = c(e), s = e.documentElement.clientHeight, l = t - s;
		if (i && s > i && t > r && l > 0 && l >= r - i - 1 ? a += 1 : (t < r || s !== i && t === r) && (a = 0), i = s, o !== null) {
			if (Math.abs(l - o) <= 1) return;
			o = null, a = 3;
		}
		r = t, a > 3 ? o = l : n(t);
	}
	let u = l(e, t, s);
	return s(), u;
}
// src/same-origin.js
var d = {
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
		return { detach: u(i, r, n) };
	}
}, f = "0.1.0";
function p(e, t, n = {}) {
	return i(e, t, {
		...n,
		sources: n.sources ?? [d]
	});
}
export { e as DEFAULT_TIMEOUT, p as resize, d as sameOrigin, f as version };
