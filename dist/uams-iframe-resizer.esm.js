/*! uams-iframe-resizer 0.2.0 | MIT License | https://github.com/UAMS-Web/uams-iframe-resizer */
function e(e, t) {
	return {
		ns: "uams-iframe-resizer",
		v: 1,
		type: e,
		...t
	};
}
function t(e) {
	let t = e;
	return !t || typeof t != "object" || t.ns !== "uams-iframe-resizer" || t.v !== 1 ? null : {
		type: t.type,
		height: t.height
	};
}
// src/child-protocol.js
var n = {
	name: "child-protocol",
	attach({ frame: n, origin: r, size: i, answer: a }) {
		function o(t) {
			let i = n.contentWindow;
			if (i) {
				try {
					if (i.location.href === "about:blank") return;
				} catch {}
				i.postMessage(e(t), r);
			}
		}
		return o("hello"), {
			detach: () => o("bye"),
			message(e) {
				let n = t(e);
				n && (n.type === "hello" ? o("hello") : n.type === "height" ? i(n.height) : n.type === "bye" && a());
			}
		};
	}
}, r = /* @__PURE__ */ new WeakMap();
function i(e, t = 0) {
	return e?.endsWith("px") ? parseFloat(e) : e?.endsWith("%") ? parseFloat(e) / 100 * t : 0;
}
function a(e) {
	return e.assignedSlot ?? e.parentElement ?? e.getRootNode().host ?? null;
}
var o = (e) => e === "auto" || e === "scroll";
function s(e, t) {
	let n = e.ownerDocument, r = n.documentElement, s = t.getComputedStyle(e), c = e.getBoundingClientRect(), l = i(s.scrollMarginTop), u = c.top, d = [];
	function f(e, t) {
		return u - l < e - 1 ? u - l - e : u >= t ? u - t + Math.min(c.height, 100, t - e - l) : 0;
	}
	let p = t.getComputedStyle(r), m = !!p.overflowY && p.overflowY !== "visible", h = s.position;
	for (let s = a(e); s && s !== r; s = a(s)) {
		if (h === "fixed") return d;
		let e = t.getComputedStyle(s);
		if (h === "absolute" && (!e.position || e.position === "static") || (h = e.position, s === n.body && !m || !o(e.overflowY))) continue;
		let r = s.getBoundingClientRect().top + s.clientTop, a = f(r + i(e.scrollPaddingTop, s.clientHeight), r + s.clientHeight);
		if (!a) continue;
		let c = s.scrollHeight - s.clientHeight - s.scrollTop;
		u -= Math.max(-s.scrollTop, Math.min(a, c)), d.push([s, a]);
	}
	if (h === "fixed") return d;
	let g = m || !n.body ? p.overflowY : t.getComputedStyle(n.body).overflowY;
	if (g === "hidden" || g === "clip") return d;
	let _ = (n.compatMode === "BackCompat" ? n.body : r).clientHeight, v = f(i(p.scrollPaddingTop, _), _);
	return v && d.push([t, v]), d;
}
function c(e) {
	let t = e.ownerDocument.defaultView;
	if (!e.getClientRects().length || t.getComputedStyle(e).visibility === "hidden") return;
	let n = s(e, t), i = r.get(e);
	if (!n.length || i !== void 0 && Date.now() - i < 500) return;
	r.set(e, Date.now());
	let a = t.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
	for (let [e, t] of n) e.scrollBy({
		top: t,
		behavior: a ? "instant" : "smooth"
	});
}
// src/core.js
var l = 1e4, u = 2e4, d = 0x7fffffff, f = /* @__PURE__ */ new WeakMap();
function p(e) {
	let t = e.ownerDocument.defaultView.getComputedStyle(e);
	if (t.boxSizing !== "border-box") return 0;
	let n = 0;
	for (let e of [
		"padding-top",
		"padding-bottom",
		"border-top-width",
		"border-bottom-width"
	]) n += parseFloat(t.getPropertyValue(e)) || 0;
	return n;
}
function m(e) {
	let t;
	try {
		t = new URL(e);
	} catch {
		throw TypeError(`uams-iframe-resizer: "${e}" is not an origin such as https://forms.example.org`);
	}
	if (t.protocol !== "https:" && t.protocol !== "http:") throw TypeError(`uams-iframe-resizer: the origin must be http or https, not "${e}"`);
	return t.origin;
}
function h(e, n, r) {
	let i = e?.ownerDocument?.defaultView;
	if (!i || e.tagName !== "IFRAME") throw TypeError("uams-iframe-resizer: the first argument must be an iframe element in a page");
	let a = i, o = m(n), { sources: s, onStateChange: h } = r, g = r.timeout === void 0 ? l : r.timeout;
	if (!(typeof g == "number" && g > 0 && g <= d)) throw TypeError(`uams-iframe-resizer: timeout must be between 1 and ${d} milliseconds`);
	let _ = r.maxHeight === void 0 ? u : r.maxHeight;
	if (!(typeof _ == "number" && _ > 0)) throw TypeError("uams-iframe-resizer: maxHeight must be a positive number of pixels");
	f.get(e)?.destroy();
	let v = e.style.getPropertyValue("height"), y = e.style.getPropertyPriority("height"), b = e.hasAttribute("style"), x = !1, S = "pending", C = null, w, T = 0, E = !1;
	function D(t) {
		if (t === S) return;
		let n = S;
		S = t;
		try {
			h?.(t, n, e);
		} catch (e) {
			a.setTimeout(() => {
				throw e;
			});
		}
	}
	function O() {
		x && (x = !1, v ? e.style.setProperty("height", v, y) : (e.style.removeProperty("height"), !b && e.getAttribute("style") === "" && e.removeAttribute("style")));
	}
	function k(t) {
		let n = `${Math.ceil(Math.min(t, _) + p(e))}px`;
		x = !0, e.style.getPropertyValue("height") !== n && e.style.setProperty("height", n);
	}
	function A() {
		T += 1, C?.detach(), C = null;
	}
	function j() {
		let t = T;
		for (let n of s) {
			let r = n.attach({
				frame: e,
				origin: o,
				maxHeight: _,
				size(e) {
					E || t !== T || !Number.isFinite(e) || e <= 0 || (k(e), a.clearTimeout(w), D("answered"));
				},
				answer() {
					E || t !== T || (O(), a.clearTimeout(w), D("answered"));
				}
			});
			if (E || t !== T) {
				r?.detach();
				return;
			}
			if (r) {
				C = r;
				return;
			}
		}
	}
	function M() {
		a.clearTimeout(w), w = a.setTimeout(() => {
			S === "pending" && (O(), D("no-answer"));
		}, g);
	}
	function N() {
		A(), S !== "no-answer" && (M(), D("pending")), E || j();
	}
	function P(n) {
		n.origin === o && e.contentWindow && n.source === e.contentWindow && (t(n.data)?.type === "reveal" ? r.bringIntoView && c(e) : C?.message?.(n.data));
	}
	let F = {
		get state() {
			return S;
		},
		destroy() {
			E || (E = !0, a.clearTimeout(w), a.removeEventListener("message", P), e.removeEventListener("load", N), A(), O(), f.get(e) === F && f.delete(e));
		}
	};
	return f.set(e, F), a.addEventListener("message", P), e.addEventListener("load", N), M(), j(), F;
}
// src/native-sizing.js
var g = [
	100,
	1e3,
	3e3,
	1e4,
	3e4
];
function _(e) {
	return !!e.CSS?.supports?.("frame-sizing", "content-height");
}
function v(e, t) {
	let n = e.hasAttribute("style"), r = Object.keys(t).map((t) => ({
		name: t,
		value: e.style.getPropertyValue(t),
		priority: e.style.getPropertyPriority(t)
	}));
	for (let [n, r] of Object.entries(t)) e.style.setProperty(n, r);
	return () => {
		for (let { name: t, value: n, priority: i } of r) n ? e.style.setProperty(t, n, i) : e.style.removeProperty(t);
		!n && e.getAttribute("style") === "" && e.removeAttribute("style");
	};
}
var y = {
	name: "native-sizing",
	attach(e) {
		let { frame: t, maxHeight: r } = e, i = t.ownerDocument.defaultView;
		if (!_(i)) return n.attach(e);
		let a = !1, o = null, s = [], c = null;
		function l() {
			for (let e of s.splice(0)) i.clearTimeout(e);
		}
		function u(e) {
			l();
			for (let t of e) s.push(i.setTimeout(x, t));
		}
		function d() {
			o?.(), o = null;
		}
		function f() {
			let e = i.getComputedStyle(t);
			return t.clientHeight - (parseFloat(e.paddingTop) || 0) - (parseFloat(e.paddingBottom) || 0);
		}
		function m() {
			let e = [], n = t;
			for (; n;) n = n.parentElement ?? n.getRootNode().host, n && e.push([
				n,
				n.scrollTop,
				n.scrollLeft
			]);
			return e;
		}
		function h(e) {
			let n = m(), r = t.hasAttribute("style"), i = t.style.cssText;
			t.style.setProperty("transition", "none", "important"), t.style.setProperty("min-height", "0px", "important");
			for (let [n, r] of Object.entries(e)) t.style.setProperty(n, r);
			let a = f();
			t.style.cssText = i, t.style.setProperty("transition", "none", "important"), t.clientHeight, t.style.cssText = i, r || t.removeAttribute("style");
			for (let [e, t, r] of n) (e.scrollTop !== t || e.scrollLeft !== r) && e.scrollTo({
				top: t,
				left: r,
				behavior: "instant"
			});
			return a;
		}
		function y() {
			return `${Math.ceil(r + p(t))}px`;
		}
		function b() {
			if (!o || f() <= r) return;
			let e = o, n = v(t, { "max-height": y() });
			o = () => {
				n(), e();
			};
		}
		function x() {
			if (a || o || !t.offsetWidth) return;
			let n = h({ height: "auto" }), r = h({
				height: "auto",
				"frame-sizing": "content-height"
			});
			if (r <= 0 || r === n || (e.answer(), a)) return;
			let s = {
				height: "auto",
				"frame-sizing": "content-height"
			}, c = i.getComputedStyle(t).maxHeight;
			(!c || c === "none" || c.endsWith("px") && parseFloat(c) > parseFloat(y())) && (s["max-height"] = y()), o = v(t, s), b();
		}
		function S() {
			a || (a = !0, l(), c?.disconnect(), d());
		}
		i.ResizeObserver && (c = new i.ResizeObserver(() => {
			i.setTimeout(() => {
				a || (o ? t.offsetWidth && (h({}) > 0 ? b() : (d(), u(g))) : x());
			});
		}), c.observe(t));
		let C = n.attach({
			...e,
			size(t) {
				S(), e.size(t);
			},
			answer() {
				S(), e.answer();
			}
		});
		return i.queueMicrotask(x), u(g), {
			detach() {
				S(), C?.detach();
			},
			message: (e) => C?.message?.(e)
		};
	}
};
// src/measure.js
function b(e, t, n) {
	return parseFloat(e.getComputedStyle(t).getPropertyValue(n)) || 0;
}
function x(e, t) {
	return t.contentVisibility === "hidden" ? [] : e.tagName === "DETAILS" && !e.hasAttribute("open") ? Array.from(e.children).filter((e) => e.tagName === "SUMMARY").slice(0, 1) : e.childNodes;
}
var S = () => ({
	before: null,
	left: -1e400,
	right: -1e400
});
function C(e) {
	let t = e.computedStyleMap?.();
	return !!t && String(t.get("height")) === "auto" && /^(auto|0px)$/.test(String(t.get("min-height")));
}
var w = (...e) => Math.max(0, ...e) + Math.min(0, ...e);
function T(e) {
	let t = e.display || "block";
	return /^(block|flow-root|list-item)$/.test(t) ? {
		gap: 0,
		collapses: !0
	} : /flex$/.test(t) && e.flexDirection === "column" ? {
		gap: parseFloat(e.rowGap) || 0,
		collapses: !1
	} : null;
}
function E(e, t, n, r) {
	let i = T(e);
	if (!r.before || !i || /^inline/.test(t.display)) return -1e400;
	let a = parseFloat(t.marginTop) || 0, o = i.collapses ? w(a, r.before.margin) : a + r.before.margin, s = r.before.bottom + o + i.gap;
	return /^(both|left|inline-start)$/.test(t.clear) && (s = Math.max(s, r.left)), /^(both|right|inline-end)$/.test(t.clear) && (s = Math.max(s, r.right)), n.top >= s - 1 ? -1e400 : s + n.height + (parseFloat(t.marginBottom) || 0);
}
function D(e, t, n, r) {
	let i = -1e400;
	for (let a of x(t, e.getComputedStyle(t))) {
		if (a.nodeType === 3) {
			if (!a.textContent || !a.textContent.trim()) continue;
			let e = t.ownerDocument.createRange();
			e.selectNodeContents(a);
			let n = e.getBoundingClientRect?.();
			n && n.height && (i = Math.max(i, n.bottom), r.before = {
				bottom: n.bottom,
				margin: 0
			});
			continue;
		}
		if (a.nodeType !== 1) continue;
		let o = a, s = e.getComputedStyle(o);
		if (s.display === "none" || s.position === "fixed") continue;
		if (s.display === "contents") {
			i = Math.max(i, D(e, o, n, r));
			continue;
		}
		let c = o.getBoundingClientRect(), l = parseFloat(s.marginBottom) || 0, u = !!s.cssFloat && s.cssFloat !== "none", d = !u && s.position !== "absolute", f = !1;
		if (c.width || c.height) {
			let e = c.bottom;
			if (i = Math.max(i, e + l), s.position === "sticky" && s.bottom === "0px") {
				let t = E(n, s, c, r);
				t > -1e400 && (i = Math.max(i, t), e = t - l);
			}
			if (s.position === "relative" && (e -= parseFloat(s.top) || 0), u) {
				let t = /right|inline-end/.test(s.cssFloat) ? "right" : "left";
				r[t] = Math.max(r[t], e + l);
			} else d && !c.height && T(n)?.collapses ? r.before ? r.before.margin = w(r.before.margin, parseFloat(s.marginTop) || 0, l) : r.before = {
				bottom: e,
				margin: 0
			} : d && (r.before = {
				bottom: e,
				margin: l
			}, f = !0);
		}
		if (!s.overflowY || s.overflowY === "visible") {
			let t = S();
			i = Math.max(i, D(e, o, s, t)), f && r.before && t.before && /^(block|list-item|)$/.test(s.display) && C(o) && !parseFloat(s.paddingBottom) && !parseFloat(s.borderBottomWidth) && Math.abs(t.before.bottom - c.bottom) < 1 && (r.before = {
				bottom: r.before.bottom,
				margin: w(l, t.before.margin)
			});
		}
	}
	return i;
}
function O(e) {
	let t = e.defaultView, n = e.documentElement, r = e.body;
	if (!t || !n || !r) return 0;
	let i = D(t, r, t.getComputedStyle(r), S());
	if (i === -1e400) return 0;
	let a = 0;
	for (let e of [r, n]) for (let n of [
		"padding-bottom",
		"border-bottom-width",
		"margin-bottom"
	]) a += b(t, e, n);
	return Math.ceil(i + (t.scrollY || 0) + a);
}
// src/watch.js
var k = 100;
function A(e, t, n) {
	let r = e.defaultView, i = !1, a, o;
	function s() {
		a !== void 0 && (t.cancelAnimationFrame(a), t.clearTimeout(o), a = void 0);
	}
	function c() {
		s(), i || n();
	}
	function l() {
		i || a !== void 0 || (a = t.requestAnimationFrame(c), o = t.setTimeout(c, k));
	}
	let u = r.ResizeObserver ? new r.ResizeObserver(l) : null;
	e.documentElement && u?.observe(e.documentElement), e.body && u?.observe(e.body);
	let d = new r.MutationObserver(l);
	d.observe(e.documentElement, {
		attributes: !0,
		characterData: !0,
		childList: !0,
		subtree: !0
	});
	let f = [
		"load",
		"transitionend",
		"animationend",
		"change",
		"toggle",
		"focusin",
		"focusout"
	];
	for (let t of f) e.addEventListener(t, l, !0);
	return r.addEventListener("resize", l), e.fonts?.addEventListener?.("loadingdone", l), function() {
		i = !0, s(), u?.disconnect(), d.disconnect();
		for (let t of f) e.removeEventListener(t, l, !0);
		r.removeEventListener("resize", l), e.fonts?.removeEventListener?.("loadingdone", l);
	};
}
function j(e) {
	let t = e.defaultView, n = e.documentElement;
	return !t || e.compatMode === "BackCompat" || !(n.scrollWidth > n.clientWidth) ? 0 : Math.max(0, t.innerHeight - n.clientHeight);
}
function M(e, t, n) {
	function r() {
		let t = O(e);
		n(t && t + j(e));
	}
	let i = A(e, t, r);
	return r(), i;
}
// src/same-origin.js
var N = {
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
		return { detach: M(i, r, n) };
	}
}, P = "0.2.0";
function F(e, t, r = {}) {
	let i = r.sources ?? [N, r.nativeSizing ? y : n];
	return h(e, t, {
		...r,
		sources: i
	});
}
export { u as DEFAULT_MAX_HEIGHT, l as DEFAULT_TIMEOUT, n as childProtocol, y as nativeSizing, F as resize, N as sameOrigin, P as version };
