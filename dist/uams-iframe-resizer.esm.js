/*! uams-iframe-resizer 0.4.0 | MIT License | https://github.com/UAMS-Web/uams-iframe-resizer */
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
		height: t.height,
		probe: t.probe,
		to: t.to
	};
}
// src/child-protocol.js
var n = {
	name: "child-protocol",
	attach({ frame: n, origin: r, size: i, answer: a, probe: o }) {
		function s(t, i) {
			let a = n.contentWindow;
			if (a) {
				try {
					if (a.location.href === "about:blank") return;
				} catch {}
				a.postMessage(e(t, t === "hello" ? { probe: !0 } : i), r);
			}
		}
		return s("hello"), {
			detach: () => s("bye"),
			message(e) {
				let n = t(e);
				n && (n.type === "hello" ? s("hello") : n.type === "height" ? i(n.height) : n.type === "probe" ? (n.to === "taller" || n.to === "start" || n.to === "back") && s("probed", {
					to: n.to,
					height: o(n.to)
				}) : n.type === "bye" && a());
			}
		};
	}
}, r = /* @__PURE__ */ new WeakMap();
function i(e, t = 0) {
	let n = /^calc\((.*)\)$/.exec(e)?.[1] ?? e, r = 0, i = 1;
	for (let e of (n || "").split(" ")) if (e === "+" || e === "-") i = e === "-" ? -1 : 1;
	else if (e.endsWith("px")) r += i * parseFloat(e);
	else if (e.endsWith("%")) r += parseFloat(e) / 100 * i * t;
	else return 0;
	return r;
}
function a(e) {
	return e.assignedSlot ?? e.parentElement ?? e.getRootNode().host ?? null;
}
var o = (e) => [
	e.transform,
	e.perspective,
	e.filter
].some((e) => !!e && e !== "none"), s = (e) => e === "auto" || e === "scroll";
function c(e, t) {
	let n = e.ownerDocument, r = n.documentElement, c = t.getComputedStyle(e), l = e.getBoundingClientRect(), u = i(c.scrollMarginTop), d = l.top, f = [];
	function p(e, t) {
		return d - u < e - 1 ? d - u - e : d >= t ? d - t + Math.min(l.height, 100, t - e - u) : 0;
	}
	let m = t.getComputedStyle(r), h = [m.overflowX, m.overflowY].some((e) => !!e && e !== "visible"), g = c.position;
	for (let c = a(e); c && c !== r; c = a(c)) {
		let e = t.getComputedStyle(c);
		if (g === "fixed" && !o(e) || g === "absolute" && !o(e) && (!e.position || e.position === "static") || (g = e.position, c === n.body && !h || !s(e.overflowY))) continue;
		let r = c, a = c.getBoundingClientRect(), l = r.offsetHeight ? a.height / r.offsetHeight : 1;
		Math.abs(l - 1) > .01 || (l = 1);
		let u = a.top + c.clientTop * l, m = p(u + i(e.scrollPaddingTop, c.clientHeight) * l, u + c.clientHeight * l);
		if (!m) continue;
		let _ = c.scrollHeight - c.clientHeight, v = e.flexDirection === "column-reverse" ? -_ : 0, y = Math.max(v, Math.min(c.scrollTop + m / l, v + _));
		d -= (y - c.scrollTop) * l, f.push([c, m / l]);
	}
	if (g === "fixed") return f;
	let _ = h || !n.body ? m.overflowY : t.getComputedStyle(n.body).overflowY;
	if (_ === "hidden" || _ === "clip") return f;
	let v = (n.compatMode === "BackCompat" ? n.body : r).clientHeight, y = p(i(m.scrollPaddingTop, v), v);
	return y && f.push([t, y]), f;
}
function l(e) {
	let t = e.ownerDocument.defaultView;
	if (!e.getClientRects().length || t.getComputedStyle(e).visibility === "hidden") return;
	let n = c(e, t), i = r.get(e);
	if (!n.length || i !== void 0 && Date.now() - i < 500) return;
	r.set(e, Date.now());
	let a = t.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
	for (let [e, t] of n) e.scrollBy({
		top: t,
		behavior: a ? "instant" : "smooth"
	});
}
function u(e) {
	let t = e.ownerDocument, n = t.defaultView, r = t.readyState === "complete" && e.isConnected && e.contentDocument?.URL !== "about:blank", a = () => {
		e.getAttribute("loading") !== "lazy" && e.contentDocument?.URL !== "about:blank" && e.isConnected && (r = !0);
	};
	r || n.addEventListener("load", a, { once: !0 });
	let o, s = -1e400, c = -1e400, l = -1e400, u = n, d = u.ResizeObserver && new u.ResizeObserver(() => {
		l = Date.now();
	}), f = u.IntersectionObserver && new u.IntersectionObserver((e) => {
		let t = e[e.length - 1].isIntersecting;
		o && !t && (Date.now() - l < 100 ? c = Date.now() : s = Date.now()), t && (c = -1e400), o = t;
	});
	d?.observe(e), f?.observe(e);
	function p() {
		if (Date.now() - c < 1e4) return !0;
		let { top: r, bottom: a } = e.getBoundingClientRect(), l = i(n.getComputedStyle(t.documentElement).scrollPaddingTop, n.innerHeight);
		return a > 0 && a <= l ? !1 : o === void 0 ? a > 0 && r < n.innerHeight : o || Date.now() - s < 1e3;
	}
	return {
		isStep() {
			let t = !r;
			r = !0;
			let i = e.getRootNode();
			return t || i.activeElement !== e ? !1 : n.navigator.userActivation?.hasBeenActive !== !1 && p();
		},
		stop() {
			n.removeEventListener("load", a), d?.disconnect(), f?.disconnect();
		}
	};
}
// src/scroll.js
function d(e) {
	let t = [], n = e;
	for (; n && (n = n.parentElement ?? n.getRootNode().host, n);) {
		let e = [n.scrollTop, n.scrollLeft];
		t.push({
			element: n,
			wanted: e,
			left: e
		});
	}
	return {
		note() {
			for (let e of t) {
				let { scrollTop: t, scrollLeft: n } = e.element;
				(t !== e.left[0] || n !== e.left[1]) && (e.wanted = [t, n]);
			}
		},
		restore() {
			for (let e of t) {
				let [t, n] = e.wanted;
				(e.element.scrollTop !== t || e.element.scrollLeft !== n) && e.element.scrollTo({
					top: t,
					left: n,
					behavior: "instant"
				}), e.left = [e.element.scrollTop, e.element.scrollLeft];
			}
		}
	};
}
var f = 2e3;
function p(e, t, n) {
	let r = e.ownerDocument.defaultView, i = null, a;
	function o() {
		let t = r.getComputedStyle(e);
		return e.clientHeight - (parseFloat(t.paddingTop) || 0) - (parseFloat(t.paddingBottom) || 0);
	}
	function s() {
		if (!i) return;
		let { css: t, hadStyle: n, scrolls: o } = i;
		i = null, r.clearTimeout(a), o.note(), e.style.cssText = t, e.style.setProperty("transition", "none", "important"), e.clientHeight, e.style.cssText = t, n || e.removeAttribute("style"), o.restore();
	}
	return {
		end: s,
		to(c) {
			if (c === "back") return s(), o();
			i || (i = {
				css: e.style.cssText,
				hadStyle: e.hasAttribute("style"),
				height: o(),
				scrolls: d(e)
			}, a = r.setTimeout(s, f)), i.scrolls.note();
			let l = c === "taller" ? i.height + 100 + n() : 0;
			e.style.setProperty("transition", "none", "important"), l ? e.style.setProperty("height", `${l}px`) : t.value ? e.style.setProperty("height", t.value, t.priority) : e.style.removeProperty("height");
			let u = o();
			return i.scrolls.restore(), u;
		}
	};
}
// src/core.js
var m = 1e4, h = 2e4, g = 0x7fffffff, _ = /* @__PURE__ */ new WeakMap();
function v(e) {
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
function y(e) {
	let t;
	try {
		t = new URL(e);
	} catch {
		throw TypeError(`uams-iframe-resizer: "${e}" is not an origin such as https://forms.example.org`);
	}
	if (t.protocol !== "https:" && t.protocol !== "http:") throw TypeError(`uams-iframe-resizer: the origin must be http or https, not "${e}"`);
	return t.origin;
}
function b(e, n, r) {
	let i = e?.ownerDocument?.defaultView;
	if (!i || e.tagName !== "IFRAME") throw TypeError("uams-iframe-resizer: the first argument must be an iframe element in a page");
	let a = i, o = y(n), { sources: s, onStateChange: c } = r, d = r.timeout === void 0 ? m : r.timeout;
	if (!(typeof d == "number" && d > 0 && d <= g)) throw TypeError(`uams-iframe-resizer: timeout must be between 1 and ${g} milliseconds`);
	let f = r.maxHeight === void 0 ? h : r.maxHeight;
	if (!(typeof f == "number" && f > 0)) throw TypeError("uams-iframe-resizer: maxHeight must be a positive number of pixels");
	_.get(e)?.destroy();
	let b = e.style.getPropertyValue("height"), x = e.style.getPropertyPriority("height"), S = e.hasAttribute("style"), C = !1, w = p(e, {
		value: b,
		priority: x
	}, () => v(e)), T = "pending", E = null, D, O = 0, k = !1;
	function A(t) {
		if (t === T) return;
		let n = T;
		T = t;
		try {
			c?.(t, n, e);
		} catch (e) {
			a.setTimeout(() => {
				throw e;
			});
		}
	}
	function j() {
		w.end(), C && (C = !1, b ? e.style.setProperty("height", b, x) : (e.style.removeProperty("height"), !S && e.getAttribute("style") === "" && e.removeAttribute("style")));
	}
	function M(t) {
		w.end();
		let n = `${Math.ceil(Math.min(t, f) + v(e))}px`;
		C = !0, e.style.getPropertyValue("height") !== n && e.style.setProperty("height", n);
	}
	function N() {
		O += 1, w.end(), E?.detach(), E = null;
	}
	function P() {
		let t = O;
		for (let n of s) {
			let r = n.attach({
				frame: e,
				origin: o,
				maxHeight: f,
				size(e) {
					k || t !== O || !Number.isFinite(e) || e <= 0 || (M(e), a.clearTimeout(D), A("answered"));
				},
				answer() {
					k || t !== O || (j(), a.clearTimeout(D), A("answered"));
				},
				probe(e) {
					return k || t !== O ? null : w.to(e);
				}
			});
			if (k || t !== O) {
				r?.detach();
				return;
			}
			if (r) {
				E = r;
				return;
			}
		}
	}
	function F() {
		a.clearTimeout(D), D = a.setTimeout(() => {
			T === "pending" && (j(), A("no-answer"));
		}, d);
	}
	function I() {
		let t = z?.isStep();
		N(), T !== "no-answer" && (F(), A("pending")), k || P(), !k && t && l(e);
	}
	function L(n) {
		n.origin === o && e.contentWindow && n.source === e.contentWindow && (t(n.data)?.type === "reveal" ? r.bringIntoView && l(e) : E?.message?.(n.data));
	}
	let R = {
		get state() {
			return T;
		},
		destroy() {
			k || (k = !0, a.clearTimeout(D), a.removeEventListener("message", L), e.removeEventListener("load", I), z?.stop(), N(), j(), _.get(e) === R && _.delete(e));
		}
	}, z = r.bringIntoViewOnLoad ? u(e) : void 0;
	return _.set(e, R), a.addEventListener("message", L), e.addEventListener("load", I), F(), P(), R;
}
// src/native-sizing.js
var x = [
	100,
	1e3,
	3e3,
	1e4,
	3e4
];
function S(e) {
	return !!e.CSS?.supports?.("frame-sizing", "content-height");
}
function C(e, t) {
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
var w = {
	name: "native-sizing",
	attach(e) {
		let { frame: t, maxHeight: r } = e, i = t.ownerDocument.defaultView;
		if (!S(i)) return n.attach(e);
		let a = !1, o = null, s = [], c = null;
		function l() {
			for (let e of s.splice(0)) i.clearTimeout(e);
		}
		function u(e) {
			l();
			for (let t of e) s.push(i.setTimeout(_, t));
		}
		function f() {
			o?.(), o = null;
		}
		function p() {
			let e = i.getComputedStyle(t);
			return t.clientHeight - (parseFloat(e.paddingTop) || 0) - (parseFloat(e.paddingBottom) || 0);
		}
		function m(e) {
			let n = d(t), r = t.hasAttribute("style"), i = t.style.cssText;
			t.style.setProperty("transition", "none", "important"), t.style.setProperty("min-height", "0px", "important");
			for (let [n, r] of Object.entries(e)) t.style.setProperty(n, r);
			let a = p();
			return t.style.cssText = i, t.style.setProperty("transition", "none", "important"), t.clientHeight, t.style.cssText = i, r || t.removeAttribute("style"), n.restore(), a;
		}
		function h() {
			return `${Math.ceil(r + v(t))}px`;
		}
		function g() {
			if (!o || p() <= r) return;
			let e = o, n = C(t, { "max-height": h() });
			o = () => {
				n(), e();
			};
		}
		function _() {
			if (a || o || !t.offsetWidth) return;
			let n = m({ height: "auto" }), r = m({
				height: "auto",
				"frame-sizing": "content-height"
			});
			if (r <= 0 || r === n || (e.answer(), a)) return;
			let s = {
				height: "auto",
				"frame-sizing": "content-height"
			}, c = i.getComputedStyle(t).maxHeight;
			(!c || c === "none" || c.endsWith("px") && parseFloat(c) > parseFloat(h())) && (s["max-height"] = h()), o = C(t, s), g();
		}
		function y() {
			a || (a = !0, l(), c?.disconnect(), f());
		}
		i.ResizeObserver && (c = new i.ResizeObserver(() => {
			i.setTimeout(() => {
				a || (o ? t.offsetWidth && (m({}) > 0 ? g() : (f(), u(x))) : _());
			});
		}), c.observe(t));
		let b = n.attach({
			...e,
			size(t) {
				y(), e.size(t);
			},
			answer() {
				y(), e.answer();
			}
		});
		return i.queueMicrotask(_), u(x), {
			detach() {
				y(), b?.detach();
			},
			message: (e) => b?.message?.(e)
		};
	}
};
// src/measure.js
function T(e, t, n) {
	return parseFloat(e.getComputedStyle(t).getPropertyValue(n)) || 0;
}
function E(e, t) {
	return t.contentVisibility === "hidden" ? [] : e.tagName === "DETAILS" && !e.hasAttribute("open") ? Array.from(e.children).filter((e) => e.tagName === "SUMMARY").slice(0, 1) : e.childNodes;
}
var D = () => ({
	before: null,
	left: -1e400,
	right: -1e400
});
function O(e) {
	let t = e.computedStyleMap?.();
	return !!t && String(t.get("height")) === "auto" && /^(auto|0px)$/.test(String(t.get("min-height")));
}
var k = (...e) => Math.max(0, ...e) + Math.min(0, ...e);
function A(e) {
	let t = e.display || "block";
	return /^(block|flow-root|list-item)$/.test(t) ? {
		gap: 0,
		collapses: !0
	} : /flex$/.test(t) && e.flexDirection === "column" ? {
		gap: parseFloat(e.rowGap) || 0,
		collapses: !1
	} : null;
}
function j(e, t, n, r) {
	let i = A(e);
	if (!r.before || !i || /^inline/.test(t.display)) return -1e400;
	let a = parseFloat(t.marginTop) || 0, o = i.collapses ? k(a, r.before.margin) : a + r.before.margin, s = r.before.bottom + o + i.gap;
	return /^(both|left|inline-start)$/.test(t.clear) && (s = Math.max(s, r.left)), /^(both|right|inline-end)$/.test(t.clear) && (s = Math.max(s, r.right)), n.top >= s - 1 ? -1e400 : s + n.height + (parseFloat(t.marginBottom) || 0);
}
function M(e, t, n, r, i) {
	let a = -1e400;
	for (let o of E(t, e.getComputedStyle(t))) {
		if (o.nodeType === 3) {
			if (!o.textContent || !o.textContent.trim()) continue;
			let e = t.ownerDocument.createRange();
			e.selectNodeContents(o);
			let n = e.getBoundingClientRect?.();
			n && n.height && (a = Math.max(a, n.bottom), i.bottom = Math.max(i.bottom, n.bottom), r.before = {
				bottom: n.bottom,
				margin: 0
			});
			continue;
		}
		if (o.nodeType !== 1) continue;
		let s = o, c = e.getComputedStyle(s);
		if (c.display === "none" || c.position === "fixed") continue;
		if (c.display === "contents") {
			a = Math.max(a, M(e, s, n, r, i));
			continue;
		}
		let l = s.getBoundingClientRect(), u = parseFloat(c.marginBottom) || 0, d = !!c.cssFloat && c.cssFloat !== "none", f = !d && c.position !== "absolute", p = !1;
		if (l.width || l.height) {
			let e = l.bottom;
			if (a = Math.max(a, e + u), c.position === "sticky" && c.bottom === "0px") {
				let t = j(n, c, l, r);
				t > -1e400 && (a = Math.max(a, t), e = t - u);
			}
			if (c.position === "relative" && (e -= parseFloat(c.top) || 0), d) {
				let t = /right|inline-end/.test(c.cssFloat) ? "right" : "left";
				r[t] = Math.max(r[t], e + u);
			} else f && !l.height && A(n)?.collapses ? r.before ? r.before.margin = k(r.before.margin, parseFloat(c.marginTop) || 0, u) : r.before = {
				bottom: e,
				margin: 0
			} : f && (r.before = {
				bottom: e,
				margin: u
			}, p = !0);
		}
		let m = !1;
		if (!c.overflowY || c.overflowY === "visible") {
			let t = D(), n = M(e, s, c, t, i);
			m = n > -1e400, a = Math.max(a, n), p && r.before && t.before && /^(block|list-item|)$/.test(c.display) && O(s) && !parseFloat(c.paddingBottom) && !parseFloat(c.borderBottomWidth) && Math.abs(t.before.bottom - l.bottom) < 1 && (r.before = {
				bottom: r.before.bottom,
				margin: k(u, t.before.margin)
			});
		}
		!m && (l.width || l.height) && (i.bottom = Math.max(i.bottom, l.bottom));
	}
	return a;
}
function N(e, t = { bottom: -1e400 }) {
	let n = e.defaultView, r = e.documentElement, i = e.body;
	if (!n || !r || !i) return 0;
	t.bottom = -1e400;
	let a = M(n, i, n.getComputedStyle(i), D(), t);
	if (t.bottom += n.scrollY || 0, a === -1e400) return 0;
	let o = 0;
	for (let e of [i, r]) for (let t of [
		"padding-bottom",
		"border-bottom-width",
		"margin-bottom"
	]) o += T(n, e, t);
	return Math.ceil(a + (n.scrollY || 0) + o);
}
// src/watch.js
var P = 100, F = 100, I = 3;
function L(e, t, n, r) {
	let i = e.defaultView, a = !1, o, s, c;
	function l() {
		o !== void 0 && (t.cancelAnimationFrame(o), t.clearTimeout(s), o = void 0);
	}
	function u() {
		l(), a || n();
	}
	function d() {
		a || o !== void 0 || (o = t.requestAnimationFrame(u), s = t.setTimeout(u, P));
	}
	let f = i.ResizeObserver ? new i.ResizeObserver(d) : null;
	e.documentElement && f?.observe(e.documentElement), e.body && f?.observe(e.body);
	function p() {
		t.clearTimeout(c), c = t.setTimeout(d, F);
	}
	let m = i.ResizeObserver ? new i.ResizeObserver(p) : null;
	function h(e, t) {
		if (!m || e.nodeType !== 1) return;
		let n = e;
		m[t](n);
		for (let e of n.getElementsByTagName("*")) m[t](e);
	}
	e.documentElement && h(e.documentElement, "observe");
	let g = new i.MutationObserver((e) => {
		for (let t of e) {
			for (let e of t.removedNodes) e.isConnected || h(e, "unobserve");
			for (let e of t.addedNodes) e.isConnected && h(e, "observe");
		}
		r?.(), d();
	});
	g.observe(e.documentElement, {
		attributes: !0,
		characterData: !0,
		childList: !0,
		subtree: !0
	});
	let _ = [
		"load",
		"transitionend",
		"animationend",
		"change",
		"toggle",
		"focusin",
		"focusout"
	];
	for (let t of _) e.addEventListener(t, d, !0);
	let v = () => r?.();
	e.addEventListener("load", v, !0), i.addEventListener("resize", d), e.fonts?.addEventListener?.("loadingdone", d);
	function y() {
		a = !0, l(), f?.disconnect(), m?.disconnect(), t.clearTimeout(c), g.disconnect();
		for (let t of _) e.removeEventListener(t, d, !0);
		e.removeEventListener("load", v, !0), i.removeEventListener("resize", d), e.fonts?.removeEventListener?.("loadingdone", d);
	}
	return {
		stop: y,
		schedule: d
	};
}
function R(e) {
	let t = e.defaultView, n = e.documentElement;
	return !t || e.compatMode === "BackCompat" || !(n.scrollWidth > n.clientWidth) ? 0 : Math.max(0, t.innerHeight - n.clientHeight);
}
function z(e, t, n, r) {
	let i = e.defaultView, a = !1, o = !1, s = !1, c, l, u, d = 0, f, p = 0, m = !1, h = 1e400, g = !1, _ = !1, v = { bottom: 0 };
	function y() {
		let t = N(e, v);
		return t && t + R(e);
	}
	function b(e, t = !1) {
		e && e !== l && Math.abs(i.innerHeight - e) > 1 && (c = {
			height: e,
			probed: t
		}), l = e, n(e);
	}
	function x() {
		if (o) return;
		let e = y();
		if (!r || !e) return n(e);
		let t = i.innerHeight, a = e > t + 1, l = `${e}:${t}`;
		f !== void 0 && t >= p - 1 && v.bottom < f - 1 && (m = !0), f = v.bottom, p = t, (e < t - 1 || !s && e > t + 1) && (m = !1, h = 1e400);
		let d = m && (s || !g) && v.bottom < h - 1;
		if (c && Math.abs(t - c.height) <= 1) {
			let { probed: t } = c;
			if (c = void 0, a) {
				t && !_ ? u = l : S(e);
				return;
			}
		}
		d ? S(e) : s && a ? l !== u && S(e) : s && c && e >= t - 1 || b(e);
	}
	async function S(e) {
		let t = r, n = i.innerHeight, c = e, p = !1, v;
		o = !0;
		try {
			!s && await t("taller") && i.innerHeight - n >= 99 && (v = y(), s = v - e >= 98, g = !s), s && (p = await t("start"), _ = !1, c = p ? y() : 0);
		} finally {
			if (await t("back") && s && v !== void 0) {
				let e = y();
				v - e < 98 && (s = !1, g = !0, p = !1, c = e);
			}
			o = !1;
		}
		a || (s ? (d = p ? 0 : d + 1, (p || d >= I) && (u = `${e}:${n}`, d = 0, m = !1, h = p && (c === l || Math.abs(c - n) <= 1) ? f ?? 1e400 : 1e400)) : (m = !1, h = f ?? 1e400), c && b(c, p), w());
	}
	let { stop: C, schedule: w } = L(e, t, x, () => _ = !0);
	return x(), () => {
		a = !0, C();
	};
}
// src/same-origin.js
var B = {
	name: "same-origin",
	attach({ frame: e, origin: t, size: n, probe: r }) {
		let i = e.ownerDocument.defaultView;
		if (t !== i.location.origin) return null;
		let a;
		try {
			if (a = e.contentDocument, !a || !a.body || a.location.href === "about:blank") return null;
		} catch {
			return null;
		}
		return { detach: z(a, i, n, async (e) => r(e) !== null) };
	}
}, V = "0.4.0";
function H(e, t, r = {}) {
	let i = r.sources ?? [B, r.nativeSizing ? w : n];
	return b(e, t, {
		...r,
		sources: i
	});
}
export { h as DEFAULT_MAX_HEIGHT, m as DEFAULT_TIMEOUT, n as childProtocol, w as nativeSizing, H as resize, B as sameOrigin, V as version };
