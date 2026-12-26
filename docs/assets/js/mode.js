/* Loaded in <head>, before first paint: the inHouse tokens follow data-mode, so copy the system's choice. */
(function () {
	const dark = matchMedia('(prefers-color-scheme: dark)');
	const set = () => {
		document.documentElement.dataset.mode = dark.matches ? 'dark' : 'light';
		document.querySelector('meta[name="theme-color"]').content = dark.matches ? '#0f0f0e' : '#ebebe9';
	};
	set();
	dark.addEventListener('change', set);
})();
