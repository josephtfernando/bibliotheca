/*
 * viz.js — a step-through visualiser for algorithms.
 *
 * A lesson records an algorithm as a list of steps (plain objects), and gives a
 * render(s, step) function that draws one step with the scene helpers below.
 * Every shape has a key. When the next step is drawn, shapes with the same key
 * glide to their new position/colour, new keys fade in, missing keys fade out.
 * That one rule is what makes swaps, pointer moves and tree rotations animate.
 *
 *   Viz.player('#bs', {
 *     width: 640, height: 220,        // drawing coordinates; the view auto-fits to content
 *                                     // unless fit: false
 *     code: `func f() {...}`,           // optional, shown beside the canvas
 *     steps: [{ line: 3, note: 'text', vars: { lo: 0 }, ...your data }],
 *     // or build(input) => steps, plus input: { label, value }
 *     render(s, step) { s.array('a', step.arr, { x: 40, y: 80 }) }
 *   })
 */
(function () {
	'use strict';
	const NS = 'http://www.w3.org/2000/svg';
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');

	// resolved colours: tweening needs real hex values, not CSS variables
	const C = {
		ink: '#141414',
		ink2: '#3d3d3d',
		muted: '#8a8a8a',
		rule: '#e7e5df',
		wash: '#f7f6f2',
		paper: '#ffffff',
		mark: '#fff1a6',
		blue: '#0000ee',
		red: '#c8102e',
		green: '#12784a',
		amber: '#e8a200',
		blueWash: '#e6e6fd',
		redWash: '#fae3e6',
		greenWash: '#e0f1e8',
		amberWash: '#fdf1d2',
	};

	const NUMERIC = new Set([
		'x', 'y', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'x1', 'y1', 'x2', 'y2',
		'opacity', 'stroke-width', 'font-size', 'tx', 'ty', 'scale', 'rotate',
	]);
	const COLOR = new Set(['fill', 'stroke']);
	const TRANSFORM = new Set(['tx', 'ty', 'scale', 'rotate']);

	const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
	const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
	const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
	const mixHex = (a, b, t) =>
		'#' + hex(a).map((x, i) => Math.round(x + (hex(b)[i] - x) * t).toString(16).padStart(2, '0')).join('');

	let uid = 0;

	/* ------------------------------------------------------------ scene */
	class Scene {
		constructor(svg) {
			this.svg = svg;
			this.id = 'v' + ++uid;
			this.map = new Map();
			this.layers = {};
			const defs = document.createElementNS(NS, 'defs');
			for (const [name, col] of Object.entries(C)) {
				const m = document.createElementNS(NS, 'marker');
				m.setAttribute('id', `${this.id}-arrow-${name}`);
				m.setAttribute('viewBox', '0 0 10 10');
				m.setAttribute('refX', '9');
				m.setAttribute('refY', '5');
				m.setAttribute('markerWidth', '7');
				m.setAttribute('markerHeight', '7');
				m.setAttribute('orient', 'auto-start-reverse');
				const p = document.createElementNS(NS, 'path');
				p.setAttribute('d', 'M0,0 L10,5 L0,10 z');
				p.setAttribute('fill', col);
				m.append(p);
				defs.append(m);
			}
			svg.append(defs);
			for (const l of ['back', 'edge', 'node', 'text', 'front']) {
				const g = document.createElementNS(NS, 'g');
				g.dataset.layer = l;
				svg.append(g);
				this.layers[l] = g;
			}
			this.raf = 0;
		}

		/* low level: one keyed element */
		el(key, tag, attrs = {}, opt = {}) {
			let rec = this.map.get(key);
			if (rec && rec.tag !== tag) {
				rec.node.remove();
				rec = null;
			}
			if (!rec) {
				const node = document.createElementNS(NS, tag);
				const layer =
					opt.layer ||
					(tag === 'line' || tag === 'path' || tag === 'polyline' ? 'edge' : tag === 'text' ? 'text' : 'node');
				this.layers[layer].append(node);
				rec = { tag, node, cur: {}, fresh: true };
				this.map.set(key, rec);
			}
			rec.exiting = false;
			rec.target = attrs;
			if (opt.text !== undefined && rec.node.textContent !== String(opt.text)) rec.node.textContent = opt.text;
			if (opt.title) {
				rec.node.setAttribute('aria-label', opt.title);
			}
			this.seen.add(key);
			return rec.node;
		}

		begin() {
			this.seen = new Set();
		}

		end(duration) {
			cancelAnimationFrame(this.raf);
			const jobs = [];
			for (const [key, rec] of this.map) {
				if (!this.seen.has(key)) {
					rec.exiting = true;
					rec.target = { ...rec.cur, opacity: 0 };
				}
				const target = { opacity: 1, ...rec.target };
				// non-tweenable attributes go on immediately
				for (const [a, v] of Object.entries(target)) {
					if (!NUMERIC.has(a) && !COLOR.has(a)) {
						if (v === null || v === undefined || v === false) rec.node.removeAttribute(a);
						else rec.node.setAttribute(a, v);
					}
				}
				const from = {};
				if (rec.fresh) {
					for (const a of Object.keys(target)) if (NUMERIC.has(a) || COLOR.has(a)) from[a] = target[a];
					from.opacity = 0;
					rec.fresh = false;
				} else {
					for (const a of Object.keys(target)) if (NUMERIC.has(a) || COLOR.has(a)) from[a] = rec.cur[a] ?? target[a];
				}
				jobs.push({ rec, from, to: target });
			}
			const apply = (t) => {
				for (const { rec, from, to } of jobs) {
					const out = {};
					for (const a of Object.keys(from)) {
						const f = from[a],
							g = to[a];
						let v;
						if (typeof f === 'number' && typeof g === 'number') v = f + (g - f) * t;
						else if (isHex(f) && isHex(g)) v = t >= 1 ? g : mixHex(f, g, t);
						else v = t < 1 && COLOR.has(a) ? f : g;
						out[a] = v;
					}
					rec.cur = { ...rec.cur, ...out };
					let tf = '';
					for (const [a, v] of Object.entries(rec.cur)) {
						if (TRANSFORM.has(a)) continue;
						if (v === undefined || v === null) continue;
						rec.node.setAttribute(a, typeof v === 'number' ? +v.toFixed(2) : v);
					}
					const c = rec.cur;
					if (c.tx !== undefined || c.ty !== undefined) tf += `translate(${(c.tx || 0).toFixed(2)} ${(c.ty || 0).toFixed(2)})`;
					if (c.rotate) tf += ` rotate(${c.rotate.toFixed(2)})`;
					if (c.scale !== undefined) tf += ` scale(${c.scale.toFixed(3)})`;
					if (tf) rec.node.setAttribute('transform', tf);
				}
			};
			const finish = () => {
				for (const { rec } of jobs) {
					if (rec.exiting) {
						rec.node.remove();
						for (const [k, r] of this.map) if (r === rec) this.map.delete(k);
					}
				}
			};
			if (!duration || reduced.matches) {
				apply(1);
				finish();
				return;
			}
			const t0 = performance.now();
			const tick = (now) => {
				const t = Math.min(1, (now - t0) / duration);
				apply(easeInOut(t));
				if (t < 1) this.raf = requestAnimationFrame(tick);
				else finish();
			};
			this.raf = requestAnimationFrame(tick);
		}

		clear() {
			for (const rec of this.map.values()) rec.node.remove();
			this.map.clear();
		}

		/* ---------------- helpers ---------------- */

		color(name) {
			return C[name] || name;
		}

		rect(key, { x, y, w, h, fill = C.paper, stroke = C.ink, rx = 3, sw = 1, opacity = 1, dash }) {
			return this.el(key, 'rect', {
				x, y, width: w, height: h, rx, fill: C[fill] || fill, stroke: C[stroke] || stroke,
				'stroke-width': sw, opacity, 'stroke-dasharray': dash,
			});
		}

		text(key, x, y, str, { size = 14, fill = C.ink, weight = 400, anchor = 'middle', mono = false, opacity = 1, italic = false } = {}) {
			return this.el(
				key,
				'text',
				{
					x, y, 'font-size': size, fill: C[fill] || fill, 'font-weight': weight, 'text-anchor': anchor, opacity,
					'font-family': mono ? 'Lettera Mono, ui-monospace, monospace' : null,
					'font-style': italic ? 'italic' : null,
				},
				{ text: str }
			);
		}

		/* a labelled box: the unit of arrays, stacks, queues, hash buckets */
		cell(key, x, y, value, { w = 44, h = 44, fill = 'paper', stroke = 'ink', color = 'ink', size = 15, sw = 1, opacity = 1, weight = 400 } = {}) {
			this.rect(key + '#r', { x, y, w, h, fill, stroke, sw, opacity });
			this.text(key + '#t', x + w / 2, y + h / 2, value, { size, fill: color, opacity, weight });
			return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
		}

		/*
		 * A row of cells. keys(v, i) decides identity: pass the item's id to make
		 * cells physically move when the array is rearranged (sorting); default
		 * is the index (cells stay, values change).
		 */
		array(prefix, values, { x = 0, y = 0, w = 44, h = 44, gap = 6, style = () => ({}), keys = (v, i) => i, index = true, size = 15 } = {}) {
			const pos = [];
			values.forEach((v, i) => {
				const cx = x + i * (w + gap);
				const st = style(v, i) || {};
				pos.push(this.cell(`${prefix}:${keys(v, i)}`, cx, y, st.label ?? (v && v.v !== undefined ? v.v : v), { w, h, size, ...st }));
				if (index) this.text(`${prefix}:idx:${i}`, cx + w / 2, y + h + 14, i, { size: 10, fill: 'muted' });
			});
			return pos;
		}

		/* vertical arrow pointing at (x, y) from below, with a label: lo, hi, i, j... */
		pointer(key, x, y, label, { color = 'blue', from = 'below', len = 26 } = {}) {
			const dir = from === 'below' ? 1 : -1;
			len = Math.max(len, 12); // shorter and the arrowhead covers the label
			const col = C[color] || color;
			this.el(key + '#l', 'line', {
				x1: x, y1: y + dir * (len + 4), x2: x, y2: y + dir * 3, stroke: col, 'stroke-width': 1.6,
				'marker-end': `url(#${this.id}-arrow-${color in C ? color : 'ink'})`,
			});
			this.text(key + '#t', x, y + dir * (len + 14), label, { size: 12, fill: col, weight: 500 });
		}

		node(key, cx, cy, label, { r = 20, fill = 'paper', stroke = 'ink', color = 'ink', size = 14, sw = 1.2, opacity = 1, weight = 400 } = {}) {
			this.el(key + '#c', 'circle', { cx, cy, r, fill: C[fill] || fill, stroke: C[stroke] || stroke, 'stroke-width': sw, opacity });
			this.text(key + '#t', cx, cy, label, { size, fill: color, opacity, weight });
			return { cx, cy, r };
		}

		/* a line between two points, trimmed by r1/r2 so it starts and ends at circle edges */
		edge(key, x1, y1, x2, y2, { color = 'ink', sw = 1.2, arrow = false, r1 = 0, r2 = 0, dash, label, labelColor = 'muted', opacity = 1, layer = 'edge' } = {}) {
			const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
			const ux = dx / d, uy = dy / d;
			const a = { x: x1 + ux * r1, y: y1 + uy * r1 }, b = { x: x2 - ux * (r2 + (arrow ? 2 : 0)), y: y2 - uy * (r2 + (arrow ? 2 : 0)) };
			this.el(key, 'line', {
				x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: C[color] || color, 'stroke-width': sw, opacity,
				'stroke-dasharray': dash, 'marker-end': arrow ? `url(#${this.id}-arrow-${color in C ? color : 'ink'})` : null,
			}, { layer });
			if (label !== undefined) {
				// label sits just off the midpoint, on the left-hand normal
				this.text(key + '#lbl', (a.x + b.x) / 2 - uy * 11, (a.y + b.y) / 2 + ux * 11, label, { size: 11, fill: labelColor });
			}
		}

		/* position of node i in an array-backed binary tree (heap layout) */
		heapPos(i, { width = 600, top = 30, gap = 64, x0 = 0 } = {}) {
			const depth = Math.floor(Math.log2(i + 1));
			const first = 2 ** depth - 1;
			const slots = 2 ** depth;
			return { x: x0 + ((i - first + 0.5) / slots) * width, y: top + depth * gap, depth };
		}

		/*
		 * Tidy layout for a binary tree given as nested {id, left, right}.
		 * In-order index -> x, depth -> y. Returns Map id -> {x, y}.
		 */
		treeLayout(root, { width = 600, top = 30, gap = 62, x0 = 0 } = {}) {
			const order = [];
			const walk = (n, d) => {
				if (!n) return;
				walk(n.left, d + 1);
				order.push([n, d]);
				walk(n.right, d + 1);
			};
			walk(root, 0);
			const m = new Map();
			const n = order.length;
			order.forEach(([node, d], i) => m.set(node.id, { x: x0 + ((i + 0.5) / Math.max(n, 1)) * width, y: top + d * gap }));
			return m;
		}
	}

	/* ------------------------------------------------------------ player */
	function player(target, opts) {
		const root = typeof target === 'string' ? document.querySelector(target) : target;
		if (!root) return;
		root.classList.add('viz');
		root.tabIndex = 0;
		root.setAttribute('role', 'group');
		root.setAttribute('aria-label', opts.label || 'Step-through animation');

		const stage = document.createElement('div');
		stage.className = 'viz-stage' + (opts.code ? ' has-code' : '');
		const canvas = document.createElement('div');
		canvas.className = 'viz-canvas';
		const svg = document.createElementNS(NS, 'svg');
		svg.setAttribute('viewBox', `0 0 ${opts.width || 640} ${opts.height || 240}`);
		svg.setAttribute('role', 'img');
		canvas.append(svg);
		stage.append(canvas);

		let codeLines = [];
		if (opts.code) {
			const code = document.createElement('div');
			code.className = 'viz-code';
			const src = opts.code.replace(/^\n+|\s+$/g, '').split('\n');
			const hl = window.Bib ? window.Bib.highlight : (s) => s;
			src.forEach((line, i) => {
				const ln = document.createElement('span');
				ln.className = 'ln';
				ln.dataset.n = i + 1;
				ln.innerHTML = hl(line, opts.lang || 'go') || ' ';
				code.append(ln);
				codeLines.push(ln);
			});
			stage.append(code);
		}
		root.append(stage);

		const note = document.createElement('div');
		note.className = 'viz-note';
		note.setAttribute('aria-live', 'polite');
		const vars = document.createElement('div');
		vars.className = 'viz-vars';
		root.append(note, vars);

		const bar = document.createElement('div');
		bar.className = 'viz-bar';
		bar.innerHTML = `
			<button type="button" data-a="first" aria-label="First step">⏮</button>
			<button type="button" data-a="prev" aria-label="Previous step">‹</button>
			<button type="button" data-a="play" aria-label="Play">Play</button>
			<button type="button" data-a="next" aria-label="Next step">›</button>
			<input type="range" min="0" value="0" aria-label="Step">
			<span class="count"></span>
			<select aria-label="Speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select>`;
		root.append(bar);
		const $ = (a) => bar.querySelector(`[data-a="${a}"]`);
		const range = bar.querySelector('input');
		const count = bar.querySelector('.count');
		const speedSel = bar.querySelector('select');

		let inputBox;
		if (opts.input && opts.build) {
			inputBox = document.createElement('form');
			inputBox.className = 'viz-input';
			inputBox.innerHTML = `<label>${opts.input.label || 'Input'}</label><input type="text" spellcheck="false"><button type="submit">Run</button>`;
			const field = inputBox.querySelector('input');
			field.value = opts.input.value || '';
			inputBox.addEventListener('submit', (e) => {
				e.preventDefault();
				try {
					load(opts.build(field.value));
					field.setCustomValidity('');
				} catch (err) {
					field.setCustomValidity(err.message || 'Could not read that input');
					field.reportValidity();
				}
			});
			root.append(inputBox);
		}

		const scene = new Scene(svg);
		let steps = [];
		let i = 0;
		let timer = 0;
		const speed = () => +speedSel.value;
		const dur = () => (opts.duration || 520) / speed();

		function show(n, animate = true) {
			i = Math.max(0, Math.min(steps.length - 1, n));
			const st = steps[i];
			scene.begin();
			opts.render(scene, st, i, steps);
			scene.end(animate ? dur() : 0);
			const lines = [].concat(st.line ?? []);
			codeLines.forEach((ln, k) => ln.classList.toggle('on', lines.includes(k + 1)));
			if (lines.length && codeLines[lines[0] - 1]) {
				const ln = codeLines[lines[0] - 1];
				const box = ln.parentElement;
				const top = ln.offsetTop - box.clientHeight / 2;
				box.scrollTo({ top, behavior: reduced.matches ? 'auto' : 'smooth' });
			}
			note.innerHTML = st.note || '';
			note.classList.remove('swap');
			void note.offsetWidth;
			note.classList.add('swap');
			vars.innerHTML = st.vars
				? Object.entries(st.vars)
						.map(([k, v]) => `<span><b>${k}</b> = ${Array.isArray(v) ? '[' + v.join(', ') + ']' : v}</span>`)
						.join('')
				: '';
			range.value = i;
			count.textContent = `${i + 1} / ${steps.length}`;
			$('first').disabled = $('prev').disabled = i === 0;
			$('next').disabled = i === steps.length - 1;
			if (i === steps.length - 1) stop();
		}
		function play() {
			if (i >= steps.length - 1) show(0, false);
			$('play').textContent = 'Pause';
			$('play').setAttribute('aria-label', 'Pause');
			const tick = () => {
				if (i >= steps.length - 1) return stop();
				show(i + 1);
				timer = setTimeout(tick, (opts.interval || 1250) / speed());
			};
			timer = setTimeout(tick, 250);
		}
		function stop() {
			clearTimeout(timer);
			timer = 0;
			$('play').textContent = 'Play';
			$('play').setAttribute('aria-label', 'Play');
		}
		// size the drawing to what the steps actually draw, so phones don't get a tiny picture
		function fit() {
			if (opts.fit === false) return;
			let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
			const stride = Math.max(1, Math.floor(steps.length / 120));
			for (let k = 0; k < steps.length; k += stride) {
				scene.begin();
				opts.render(scene, steps[k], k, steps);
				scene.end(0);
				let b;
				try { b = svg.getBBox(); } catch (e) { return; }
				if (!b.width) continue;
				x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y);
				x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
			}
			scene.clear();
			if (x0 === Infinity) return;
			const pad = opts.pad ?? 14;
			svg.setAttribute('viewBox', `${x0 - pad} ${y0 - pad} ${x1 - x0 + 2 * pad} ${y1 - y0 + 2 * pad}`);
		}
		function load(newSteps) {
			stop();
			steps = newSteps;
			range.max = steps.length - 1;
			scene.clear();
			fit();
			show(0, false);
		}

		bar.addEventListener('click', (e) => {
			const a = e.target.closest('button')?.dataset.a;
			if (!a) return;
			if (a === 'play') return timer ? stop() : play();
			stop();
			if (a === 'first') show(0);
			if (a === 'prev') show(i - 1);
			if (a === 'next') show(i + 1);
		});
		range.addEventListener('input', () => {
			stop();
			show(+range.value);
		});
		root.addEventListener('keydown', (e) => {
			if (e.target.closest('input, select, textarea')) return;
			if (e.key === 'ArrowRight') { stop(); show(i + 1); e.preventDefault(); }
			if (e.key === 'ArrowLeft') { stop(); show(i - 1); e.preventDefault(); }
			if (e.key === ' ') { timer ? stop() : play(); e.preventDefault(); }
		});

		load(opts.steps || opts.build(opts.input ? opts.input.value : undefined));
		return { show, load, play, stop, scene, get index() { return i; } };
	}

	window.Viz = { player, Scene, C };
})();
