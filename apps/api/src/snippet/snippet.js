// Runs on the advertiser's website. Served as /s.js, unchanged, so it is JavaScript with types
// in comments.
// Join buttons are links to the channel that end in #joinsignal. If anything here fails, they
// still open the channel.
(() => {
  /** @type {HTMLScriptElement | null} */
  const script = document.querySelector("script[data-joinsignal]");
  const project = script?.dataset.joinsignal;
  if (!script || !project) return;

  const api = new URL(script.src).origin;
  const storageKey = `joinsignal:${project}`;
  const waitForVisitMs = 2500;

  /** @param {string} name */
  const cookie = (name) =>
    document.cookie
      .split("; ")
      .find((pair) => pair.startsWith(`${name}=`))
      ?.slice(name.length + 1);

  // One visit per browsing session, unless the visitor arrives from another ad.
  const isAdClick = /[?&](fbclid|utm_\w+)=/.test(location.search);
  /** @returns {{ search: string; joinUrl: string } | undefined} */
  const readSaved = () => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey) ?? "") ?? undefined;
    } catch {
      return undefined;
    }
  };

  /** @returns {Promise<string | undefined>} */
  const startVisit = async () => {
    const saved = readSaved();
    if (saved && (!isAdClick || saved.search === location.search)) return saved.joinUrl;

    const response = await fetch(`${api}/v1/visits`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        project,
        url: location.href,
        fbc: cookie("_fbc"),
        fbp: cookie("_fbp"),
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      console.warn(`JoinSignal: ${body.error}`);
      return undefined;
    }
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ search: location.search, joinUrl: body.joinUrl }),
      );
    } catch {
      // Storage is blocked. The next page starts a new visit.
    }
    return body.joinUrl;
  };

  const visit = startVisit().catch(() => undefined);

  document.addEventListener(
    "click",
    (event) => {
      /** @type {HTMLAnchorElement | null} */
      const link =
        event.target instanceof Element ? event.target.closest('a[href$="#joinsignal"]') : null;
      if (!link) return;
      event.preventDefault();
      event.stopPropagation();

      /** @type {Promise<undefined>} */
      const giveUp = new Promise((resolve) => {
        setTimeout(resolve, waitForVisitMs);
      });
      void Promise.race([visit, giveUp]).then((joinUrl) => {
        if (!joinUrl) return location.assign(link.href);
        const fbp = cookie("_fbp");
        location.assign(fbp ? `${joinUrl}?fbp=${encodeURIComponent(fbp)}` : joinUrl);
      });
    },
    true,
  );
})();
