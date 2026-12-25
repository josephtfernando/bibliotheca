/* site.js — highlighting, progress, reveal-on-scroll, pen-drawn illustrations, offline. */
(function () {
	'use strict';

	/* ---------- tiny highlighter for Go and Python ---------- */
	const KW = {
		go: 'break|case|chan|const|continue|default|defer|else|fallthrough|for|func|go|goto|if|import|interface|map|package|range|return|select|struct|switch|type|var|nil|true|false|iota',
		python: 'and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|None|True|False|self',
	};
	const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
	const res = {};
	for (const [lang, kw] of Object.entries(KW)) {
		const comment = lang === 'python' ? '#[^\\n]*' : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';
		const str = lang === 'python' ? `"""[\\s\\S]*?"""|'''[\\s\\S]*?'''|"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'` : '"(?:\\\\.|[^"\\\\\\n])*"|`[^`]*`|\'(?:\\\\.|[^\'\\\\])+\'';
		res[lang] = new RegExp(`(${comment})|(${str})|\\b(\\d[\\d_]*(?:\\.\\d+)?)\\b|\\b(${kw})\\b|\\b([A-Za-z_]\\w*)(?=\\()`, 'g');
	}
	function highlight(src, lang = 'go') {
		const re = res[lang];
		if (!re) return esc(src);
		let out = '';
		let last = 0;
		for (const m of src.matchAll(re)) {
			out += esc(src.slice(last, m.index));
			const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : m[4] ? 'k' : 'f';
			out += `<span class="tok-${cls}">${esc(m[0])}</span>`;
			last = m.index + m[0].length;
		}
		return out + esc(src.slice(last));
	}
	window.Bib = { highlight };

	document.querySelectorAll('pre code[class*="language-"]').forEach((el) => {
		const lang = el.className.match(/language-(\w+)/)[1];
		el.innerHTML = highlight(el.textContent.replace(/^\n/, ''), lang);
	});

	/* ---------- progress: every .check[data-k] persists ---------- */
	const page = document.body.dataset.page || location.pathname;
	const store = {
		get: (k) => localStorage.getItem('bib:' + k) === '1',
		set: (k, v) => (v ? localStorage.setItem('bib:' + k, '1') : localStorage.removeItem('bib:' + k)),
	};
	window.Bib.store = store;
	document.querySelectorAll('input.check[data-k]').forEach((box) => {
		const k = box.dataset.k.includes(':') ? box.dataset.k : `${page}:${box.dataset.k}`;
		box.checked = store.get(k);
		box.addEventListener('change', () => store.set(k, box.checked));
	});
	// catalogue entries show the status of the page they link to
	document.querySelectorAll('[data-status]').forEach((el) => {
		const p = el.dataset.status;
		if (store.get(p + ':complete')) {
			el.textContent = 'Read ✓';
			el.classList.add('done');
		} else {
			const n = Object.keys(localStorage).filter((k) => k.startsWith('bib:' + p + ':')).length;
			if (n) el.textContent = `${n} ticked`;
		}
	});

	/* ---------- reveal and draw on scroll ---------- */
	document.querySelectorAll('svg.draw').forEach((svg) => {
		svg.querySelectorAll('path, line, polyline, circle, rect, ellipse').forEach((p) => {
			// dashed strokes keep their dashes; the draw trick would make them solid
			if (!p.getTotalLength || p.getAttribute('stroke') === 'none' || p.closest('[stroke-dasharray]')) return;
			const len = Math.ceil(p.getTotalLength());
			p.style.strokeDasharray = len;
			p.style.strokeDashoffset = len;
		});
	});
	const io =
		'IntersectionObserver' in window &&
		new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (!e.isIntersecting) continue;
					e.target.classList.add('in');
					if (e.target.matches('svg.draw'))
						e.target.querySelectorAll('[style*="dashoffset"]').forEach((p, k) => {
							p.style.transitionDelay = `${Math.min(k * 60, 900)}ms`;
							p.style.strokeDashoffset = 0;
						});
					io.unobserve(e.target);
				}
			},
			{ rootMargin: '0px 0px -10% 0px' }
		);
	document.querySelectorAll('.reveal, svg.draw').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));

	/* ---------- offline ---------- */
	if ('serviceWorker' in navigator && location.protocol !== 'file:') {
		const root = document.querySelector('link[rel="manifest"]')?.getAttribute('href').replace('manifest.webmanifest', '') || './';
		navigator.serviceWorker.register(root + 'sw.js').catch(() => {});
	}
})();
