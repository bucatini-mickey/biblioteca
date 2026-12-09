// Run in the browser pane on the user's own Letterboxd profile page (letterboxd.com/<user>/). Returns the JSON for
// data/reel-chosen.json: the profile backdrop, the four favourites, and every "top 4" list, each film as
// [slug, "Title (Year)", image path], with the posters the user chose. Lists are loaded in hidden frames so their
// lazy posters resolve. Pass other list slugs in LISTS if the top-4 lists change.
(async () => {
	const user = location.pathname.split('/')[1];
	const LISTS = ['1920s-top-4', '1950s-top-4', '1960s-top-4', '1970s-top-4', '1980s-top-4', '1990s-top-4', '2000s-top-4', '2010s-top-4', '2020s-top-4', 'top-4-directors', 'top-4-shorts', 'tv-top-4'];
	const path = (src) => src.replace(/^https:\/\/a\.ltrbxd\.com\/resized\//, '').replace(/\?.*$/, '');
	const films = (doc, sel) => [...doc.querySelectorAll(sel)].map((e) => [e.getAttribute('data-item-slug'), e.getAttribute('data-item-full-display-name') || e.getAttribute('data-item-name'), e.querySelector('img')?.src]);
	const ready = (fs) => fs.length && fs.every((f) => f[2] && !/empty-poster/.test(f[2]));
	const out = {};
	const bd = document.querySelector('[data-backdrop]')?.getAttribute('data-backdrop');
	const favs = films(document, '#favourites [data-item-slug]');
	if (bd && favs.length) {
		// the backdrop belongs to one of the favourites; its film id is in the path, as in the poster paths
		const id = /backdrop\/((?:\d\/)+)/.exec(bd)?.[1];
		const f = favs.find((x) => id && x[2].includes('/' + id)) ?? favs[0];
		out.backdrop = [f[1], path(bd)];
	}
	out.favourites = favs.map((f) => [f[0], f[1], path(f[2])]);
	// more backdrops for the home's film strip: the favourites' and the theme films' (each film page's data-backdrop)
	const BACKS = [...favs.map((f) => f[0]), 'onibaba', 'kuroneko', 'damnation', 'satantango', 'werckmeister-harmonies', 'alice-1988'];
	out.backdrops = [];
	for (const slug of [...new Set(BACKS)]) {
		const t = await (await fetch(`/film/${slug}/`)).text();
		const b = /data-backdrop="([^"]+)"/.exec(t)?.[1], n = /<meta property="og:title" content="([^"]+)"/.exec(t)?.[1];
		if (b && n) out.backdrops.push([n.replace(/&#039;/g, "'").replace(/&amp;/g, '&'), path(b)]);
	}
	for (const l of LISTS) {
		const fr = document.createElement('iframe');
		fr.style.cssText = 'width:1200px;height:900px;position:fixed;left:0;top:0;opacity:0.01';
		fr.src = `/${user}/list/${l}/`;
		document.body.appendChild(fr);
		await new Promise((r) => (fr.onload = r));
		let got = [];
		for (let i = 0; i < 30 && !ready(got); i++) { await new Promise((r) => setTimeout(r, 300)); got = films(fr.contentDocument, 'li [data-item-slug]'); }
		out[l] = got.filter((f) => f[2]).map((f) => [f[0], f[1], path(f[2])]);
		fr.remove();
	}
	return JSON.stringify(out);
})();
