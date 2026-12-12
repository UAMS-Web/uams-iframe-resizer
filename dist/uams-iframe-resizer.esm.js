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
}, r = 1e4, i = 2e4, a = 0x7fffffff, o = /* @__PURE__ */ new WeakMap();
function s(e) {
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
function c(e) {
	let t;
	try {
		t = new URL(e);
	} catch {
		throw TypeError(`uams-iframe-resizer: "${e}" is not an origin such as https://forms.example.org`);
	}
	if (t.protocol !== "https:" && t.protocol !== "http:") throw TypeError(`uams-iframe-resizer: the origin must be http or https, not "${e}"`);
	return t.origin;
}
function l(e, t, n) {
	let l = e?.ownerDocument?.defaultView;
	if (!l || e.tagName !== "IFRAME") throw TypeError("uams-iframe-resizer: the first argument must be an iframe element in a page");
	let u = l, d = c(t), { sources: f, onStateChange: p } = n, m = n.timeout === void 0 ? r : n.timeout;
	if (!(typeof m == "number" && m > 0 && m <= a)) throw TypeError(`uams-iframe-resizer: timeout must be between 1 and ${a} milliseconds`);
	let h = n.maxHeight === void 0 ? i : n.maxHeight;
	if (!(typeof h == "number" && h > 0)) throw TypeError("uams-iframe-resizer: maxHeight must be a positive number of pixels");
	o.get(e)?.destroy();
	let g = e.style.getPropertyValue("height"), _ = e.style.getPropertyPriority("height"), v = e.hasAttribute("style"), y = !1, b = "pending", x = null, S, C = 0, w = !1;
	function T(t) {
		if (t === b) return;
		let n = b;
		b = t;
		try {
			p?.(t, n, e);
		} catch (e) {
			u.setTimeout(() => {
				throw e;
			});
		}
	}
	function E() {
		y && (y = !1, g ? e.style.setProperty("height", g, _) : (e.style.removeProperty("height"), !v && e.getAttribute("style") === "" && e.removeAttribute("style")));
	}
	function D(t) {
		let n = `${Math.ceil(Math.min(t, h) + s(e))}px`;
		y = !0, e.style.getPropertyValue("height") !== n && e.style.setProperty("height", n);
	}
	function O() {
		C += 1, x?.detach(), x = null;
	}
	function k() {
		let t = C;
		for (let n of f) {
			let r = n.attach({
				frame: e,
				origin: d,
				maxHeight: h,
				size(e) {
					w || t !== C || !Number.isFinite(e) || e <= 0 || (D(e), u.clearTimeout(S), T("answered"));
				},
				answer() {
					w || t !== C || (E(), u.clearTimeout(S), T("answered"));
				}
			});
			if (w || t !== C) {
				r?.detach();
				return;
			}
			if (r) {
				x = r;
				return;
			}
		}
	}
	function A() {
		u.clearTimeout(S), S = u.setTimeout(() => {
			b === "pending" && (E(), T("no-answer"));
		}, m);
	}
	function j() {
		O(), b !== "no-answer" && (A(), T("pending")), w || k();
	}
	function M(t) {
		t.origin === d && e.contentWindow && t.source === e.contentWindow && x?.message?.(t.data);
	}
	let N = {
		get state() {
			return b;
		},
		destroy() {
			w || (w = !0, u.clearTimeout(S), u.removeEventListener("message", M), e.removeEventListener("load", j), O(), E(), o.get(e) === N && o.delete(e));
		}
	};
	return o.set(e, N), u.addEventListener("message", M), e.addEventListener("load", j), A(), k(), N;
}
// src/native-sizing.js
var u = [
	100,
	1e3,
	3e3,
	1e4,
	3e4
];
function d(e) {
	return !!e.CSS?.supports?.("frame-sizing", "content-height");
}
function f(e, t) {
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
var p = {
	name: "native-sizing",
	attach(e) {
		let { frame: t, maxHeight: r } = e, i = t.ownerDocument.defaultView;
		if (!d(i)) return n.attach(e);
		let a = !1, o = null, c = [], l = null;
		function p() {
			for (let e of c.splice(0)) i.clearTimeout(e);
		}
		function m(e) {
			p();
			for (let t of e) c.push(i.setTimeout(x, t));
		}
		function h() {
			o?.(), o = null;
		}
		function g() {
			let e = i.getComputedStyle(t);
			return t.clientHeight - (parseFloat(e.paddingTop) || 0) - (parseFloat(e.paddingBottom) || 0);
		}
		function _() {
			let e = [], n = t;
			for (; n;) n = n.parentElement ?? n.getRootNode().host, n && e.push([
				n,
				n.scrollTop,
				n.scrollLeft
			]);
			return e;
		}
		function v(e) {
			let n = _(), r = t.hasAttribute("style"), i = t.style.cssText;
			t.style.setProperty("transition", "none", "important"), t.style.setProperty("min-height", "0px", "important");
			for (let [n, r] of Object.entries(e)) t.style.setProperty(n, r);
			let a = g();
			t.style.cssText = i, t.style.setProperty("transition", "none", "important"), t.clientHeight, t.style.cssText = i, r || t.removeAttribute("style");
			for (let [e, t, r] of n) (e.scrollTop !== t || e.scrollLeft !== r) && e.scrollTo({
				top: t,
				left: r,
				behavior: "instant"
			});
			return a;
		}
		function y() {
			return `${Math.ceil(r + s(t))}px`;
		}
		function b() {
			if (!o || g() <= r) return;
			let e = o, n = f(t, { "max-height": y() });
			o = () => {
				n(), e();
			};
		}
		function x() {
			if (a || o || !t.offsetWidth) return;
			let n = v({ height: "auto" }), r = v({
				height: "auto",
				"frame-sizing": "content-height"
			});
			if (r <= 0 || r === n || (e.answer(), a)) return;
			let s = {
				height: "auto",
				"frame-sizing": "content-height"
			}, c = i.getComputedStyle(t).maxHeight;
			(!c || c === "none" || c.endsWith("px") && parseFloat(c) > parseFloat(y())) && (s["max-height"] = y()), o = f(t, s), b();
		}
		function S() {
			a || (a = !0, p(), l?.disconnect(), h());
		}
		i.ResizeObserver && (l = new i.ResizeObserver(() => {
			i.setTimeout(() => {
				a || (o ? t.offsetWidth && (v({}) > 0 ? b() : (h(), m(u))) : x());
			});
		}), l.observe(t));
		let C = n.attach({
			...e,
			size(t) {
				S(), e.size(t);
			},
			answer() {
				S(), e.answer();
			}
		});
		return i.queueMicrotask(x), m(u), {
			detach() {
				S(), C?.detach();
			},
			message: (e) => C?.message?.(e)
		};
	}
};
// src/measure.js
function m(e, t, n) {
	return parseFloat(e.getComputedStyle(t).getPropertyValue(n)) || 0;
}
function h(e, t) {
	return t.contentVisibility === "hidden" ? [] : e.tagName === "DETAILS" && !e.hasAttribute("open") ? Array.from(e.children).filter((e) => e.tagName === "SUMMARY").slice(0, 1) : e.childNodes;
}
var g = () => ({
	before: null,
	left: -1e400,
	right: -1e400
});
function _(e) {
	let t = e.computedStyleMap?.();
	return !!t && String(t.get("height")) === "auto" && /^(auto|0px)$/.test(String(t.get("min-height")));
}
var v = (...e) => Math.max(0, ...e) + Math.min(0, ...e);
function y(e) {
	let t = e.display || "block";
	return /^(block|flow-root|list-item)$/.test(t) ? {
		gap: 0,
		collapses: !0
	} : /flex$/.test(t) && e.flexDirection === "column" ? {
		gap: parseFloat(e.rowGap) || 0,
		collapses: !1
	} : null;
}
function b(e, t, n, r) {
	let i = y(e);
	if (!r.before || !i || /^inline/.test(t.display)) return -1e400;
	let a = parseFloat(t.marginTop) || 0, o = i.collapses ? v(a, r.before.margin) : a + r.before.margin, s = r.before.bottom + o + i.gap;
	return /^(both|left|inline-start)$/.test(t.clear) && (s = Math.max(s, r.left)), /^(both|right|inline-end)$/.test(t.clear) && (s = Math.max(s, r.right)), n.top >= s - 1 ? -1e400 : s + n.height + (parseFloat(t.marginBottom) || 0);
}
function x(e, t, n, r) {
	let i = -1e400;
	for (let a of h(t, e.getComputedStyle(t))) {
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
			i = Math.max(i, x(e, o, n, r));
			continue;
		}
		let c = o.getBoundingClientRect(), l = parseFloat(s.marginBottom) || 0, u = !!s.cssFloat && s.cssFloat !== "none", d = !u && s.position !== "absolute", f = !1;
		if (c.width || c.height) {
			let e = c.bottom;
			if (i = Math.max(i, e + l), s.position === "sticky" && s.bottom === "0px") {
				let t = b(n, s, c, r);
				t > -1e400 && (i = Math.max(i, t), e = t - l);
			}
			if (s.position === "relative" && (e -= parseFloat(s.top) || 0), u) {
				let t = /right|inline-end/.test(s.cssFloat) ? "right" : "left";
				r[t] = Math.max(r[t], e + l);
			} else d && !c.height && y(n)?.collapses ? r.before ? r.before.margin = v(r.before.margin, parseFloat(s.marginTop) || 0, l) : r.before = {
				bottom: e,
				margin: 0
			} : d && (r.before = {
				bottom: e,
				margin: l
			}, f = !0);
		}
		if (!s.overflowY || s.overflowY === "visible") {
			let t = g();
			i = Math.max(i, x(e, o, s, t)), f && r.before && t.before && /^(block|list-item|)$/.test(s.display) && _(o) && !parseFloat(s.paddingBottom) && !parseFloat(s.borderBottomWidth) && Math.abs(t.before.bottom - c.bottom) < 1 && (r.before = {
				bottom: r.before.bottom,
				margin: v(l, t.before.margin)
			});
		}
	}
	return i;
}
function S(e) {
	let t = e.defaultView, n = e.documentElement, r = e.body;
	if (!t || !n || !r) return 0;
	let i = x(t, r, t.getComputedStyle(r), g());
	if (i === -1e400) return 0;
	let a = 0;
	for (let e of [r, n]) for (let n of [
		"padding-bottom",
		"border-bottom-width",
		"margin-bottom"
	]) a += m(t, e, n);
	return Math.ceil(i + (t.scrollY || 0) + a);
}
// src/watch.js
var C = 100;
function w(e, t, n) {
	let r = e.defaultView, i = !1, a, o;
	function s() {
		a !== void 0 && (t.cancelAnimationFrame(a), t.clearTimeout(o), a = void 0);
	}
	function c() {
		s(), i || n();
	}
	function l() {
		i || a !== void 0 || (a = t.requestAnimationFrame(c), o = t.setTimeout(c, C));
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
function T(e) {
	let t = e.defaultView, n = e.documentElement;
	return !t || e.compatMode === "BackCompat" || !(n.scrollWidth > n.clientWidth) ? 0 : Math.max(0, t.innerHeight - n.clientHeight);
}
function E(e, t, n) {
	function r() {
		let t = S(e);
		n(t && t + T(e));
	}
	let i = w(e, t, r);
	return r(), i;
}
// src/same-origin.js
var D = {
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
		return { detach: E(i, r, n) };
	}
}, O = "0.2.0";
function k(e, t, r = {}) {
	let i = r.sources ?? [D, r.nativeSizing ? p : n];
	return l(e, t, {
		...r,
		sources: i
	});
}
export { i as DEFAULT_MAX_HEIGHT, r as DEFAULT_TIMEOUT, n as childProtocol, p as nativeSizing, k as resize, D as sameOrigin, O as version };
