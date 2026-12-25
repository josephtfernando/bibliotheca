/* The 26-week plan as data (mirrors PLAN.md), and which week today falls in. */
(function () {
	'use strict';
	const START = new Date(2027, 0, 4); // Monday 4 January 2027, local time
	const WEEKS = 26;
	const PHASES = [
		{ from: 1, to: 4, name: 'Foundations', dsa: '00–04', main: 'Go basics', build: 'CLI tools by hand' },
		{ from: 5, to: 8, name: 'Patterns', dsa: '05–10', main: 'Go in depth & concurrency', build: 'Concurrent crawler, TCP key–value server' },
		{ from: 9, to: 12, name: 'Backend', dsa: '11–17', main: 'Let’s Go, SQL, HTTP, Docker', build: 'A real REST service' },
		{ from: 13, to: 17, name: 'Systems', dsa: '18–24', main: 'DDIA, MIT 6.5840, Gossip Glomers', build: 'Raft key–value store; micrograd' },
		{ from: 18, to: 23, name: 'LLMs & agents', dsa: '25–31', main: 'GPT from scratch, agents, MCP', build: 'Agent runtime in Go; tiny GPT' },
		{ from: 24, to: 26, name: 'Proof', dsa: '32 + review', main: 'System design, mocks, write-ups', build: 'LLM gateway; portfolio' },
	];
	function now(d = new Date()) {
		const day = 864e5;
		const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
		const diff = Math.floor((today - START) / day);
		if (diff < 0) return { before: true, days: -diff };
		const week = Math.floor(diff / 7) + 1;
		if (week > WEEKS) return { after: true, week };
		return { week, phase: PHASES.find((p) => week >= p.from && week <= p.to), dayOfWeek: (diff % 7) + 1 };
	}
	window.Plan = { START, WEEKS, PHASES, now };

	// fill any [data-plan-now] element with a sentence about today
	document.querySelectorAll('[data-plan-now]').forEach((el) => {
		const n = now();
		if (n.before)
			el.innerHTML = `The plan begins on <strong>Monday 4 January 2027</strong> — ${n.days} day${n.days === 1 ? '' : 's'} from now. Use the time to set up Go and read <a href="${el.dataset.planNow}dsa/00-how-to-practice.html">How to practise</a>.`;
		else if (n.after) el.innerHTML = 'The 26 weeks are done. Review, ship, and write the next plan.';
		else
			el.innerHTML = `<strong>Week ${n.week} of ${WEEKS}</strong> · ${n.phase.name}. DSA lessons ${n.phase.dsa}; main track: ${n.phase.main}; this phase's build: ${n.phase.build}.`;
	});
	// highlight this week and dim past weeks in any [data-plan-week] list
	window.Plan.mark = () =>
		document.querySelectorAll('[data-plan-week]').forEach((row) => {
			const n = now();
			const w = +row.dataset.planWeek;
			if (!n.before && !n.after && w === n.week) row.classList.add('current');
			if (!n.before && (n.after || w < n.week)) row.classList.add('past');
		});
})();
