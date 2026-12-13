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
function M(e, t, n, r) {
	let i = -1e400;
	for (let a of E(t, e.getComputedStyle(t))) {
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
			i = Math.max(i, M(e, o, n, r));
			continue;
		}
		let c = o.getBoundingClientRect(), l = parseFloat(s.marginBottom) || 0, u = !!s.cssFloat && s.cssFloat !== "none", d = !u && s.position !== "absolute", f = !1;
		if (c.width || c.height) {
			let e = c.bottom;
			if (i = Math.max(i, e + l), s.position === "sticky" && s.bottom === "0px") {
				let t = j(n, s, c, r);
				t > -1e400 && (i = Math.max(i, t), e = t - l);
			}
			if (s.position === "relative" && (e -= parseFloat(s.top) || 0), u) {
				let t = /right|inline-end/.test(s.cssFloat) ? "right" : "left";
				r[t] = Math.max(r[t], e + l);
			} else d && !c.height && A(n)?.collapses ? r.before ? r.before.margin = k(r.before.margin, parseFloat(s.marginTop) || 0, l) : r.before = {
				bottom: e,
				margin: 0
			} : d && (r.before = {
				bottom: e,
				margin: l
			}, f = !0);
		}
		if (!s.overflowY || s.overflowY === "visible") {
			let t = D();
			i = Math.max(i, M(e, o, s, t)), f && r.before && t.before && /^(block|list-item|)$/.test(s.display) && O(o) && !parseFloat(s.paddingBottom) && !parseFloat(s.borderBottomWidth) && Math.abs(t.before.bottom - c.bottom) < 1 && (r.before = {
				bottom: r.before.bottom,
				margin: k(l, t.before.margin)
			});
		}
	}
	return i;
}
function N(e) {
	let t = e.defaultView, n = e.documentElement, r = e.body;
	if (!t || !n || !r) return 0;
	let i = M(t, r, t.getComputedStyle(r), D());
	if (i === -1e400) return 0;
	let a = 0;
	for (let e of [r, n]) for (let n of [
		"padding-bottom",
		"border-bottom-width",
		"margin-bottom"
	]) a += T(t, e, n);
	return Math.ceil(i + (t.scrollY || 0) + a);
}
// src/watch.js
var P = 100, F = 3;
function I(e, t, n) {
	let r = e.defaultView, i = !1, a, o;
	function s() {
		a !== void 0 && (t.cancelAnimationFrame(a), t.clearTimeout(o), a = void 0);
	}
	function c() {
		s(), i || n();
	}
	function l() {
		i || a !== void 0 || (a = t.requestAnimationFrame(c), o = t.setTimeout(c, P));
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
	r.addEventListener("resize", l), e.fonts?.addEventListener?.("loadingdone", l);
	function p() {
		i = !0, s(), u?.disconnect(), d.disconnect();
		for (let t of f) e.removeEventListener(t, l, !0);
		r.removeEventListener("resize", l), e.fonts?.removeEventListener?.("loadingdone", l);
	}
	return {
		stop: p,
		schedule: l
	};
}
function L(e) {
	let t = e.defaultView, n = e.documentElement;
	return !t || e.compatMode === "BackCompat" || !(n.scrollWidth > n.clientWidth) ? 0 : Math.max(0, t.innerHeight - n.clientHeight);
}
function R(e, t, n, r) {
	let i = e.defaultView, a = !1, o = !1, s = !1, c, l, u, d = 0;
	function f() {
		let t = N(e);
		return t && t + L(e);
	}
	function p(e, t = !1) {
		e && e !== l && Math.abs(i.innerHeight - e) > 1 && (c = {
			height: e,
			probed: t
		}), l = e, n(e);
	}
	function m() {
		if (o) return;
		let e = f();
		if (!r || !e) return n(e);
		let t = i.innerHeight, a = e > t + 1, l = `${e}:${t}`;
		if (c && Math.abs(t - c.height) <= 1) {
			let { probed: t } = c;
			if (c = void 0, a) {
				t ? u = l : h(e);
				return;
			}
		} else if (s && a) {
			l !== u && h(e);
			return;
		}
		p(e);
	}
	async function h(e) {
		let t = r, n = i.innerHeight, c = e, l = !1;
		o = !0;
		try {
			!s && await t("taller") && i.innerHeight - n >= 99 && (s = f() - e >= 98), s && (l = await t("start"), c = l ? f() : 0);
		} finally {
			await t("back"), o = !1;
		}
		a || (s && (d = l ? 0 : d + 1, (l || d >= F) && (u = `${e}:${n}`, d = 0)), c && p(c, l), _());
	}
	let { stop: g, schedule: _ } = I(e, t, m);
	return m(), () => {
		a = !0, g();
	};
}
// src/same-origin.js
var z = {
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
		return { detach: R(a, i, n, async (e) => r(e) !== null) };
	}
}, B = "0.4.0";
function V(e, t, r = {}) {
	let i = r.sources ?? [z, r.nativeSizing ? w : n];
	return b(e, t, {
		...r,
		sources: i
	});
}
export { h as DEFAULT_MAX_HEIGHT, m as DEFAULT_TIMEOUT, n as childProtocol, w as nativeSizing, V as resize, z as sameOrigin, B as version };
