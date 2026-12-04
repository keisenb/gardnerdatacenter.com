(function () {
  "use strict";

  // =========================================================
  // Site config — single source of truth for shared chrome
  // =========================================================
  const SITE = {
    url: "https://www.gardnerdatacenter.com",
    name: "Say No to the Gardner Data Center",
  };

  // Rep email template — copy block on representatives.html and mailto: bodies.
  const REP_EMAIL = {
    subject: "Clare Road Rezoning Concerns – Case 26-303-02",
    collectiveSalutation: "Dear Gardner Mayor, City Council and Planning Commission Members,",
    letterBody:
      "My name is [Name], and I live at [Address]. I am a registered voter and a member of the greater Gardner community.\n\n" +
      "I am writing to express my concern about the request to rezone 460 acres along Clare Road from rural residential to M-1 (Restricted Industrial).\n\n" +
      "I am not against growth or development. However, I believe development should be well planned, follow the city's adopted Comprehensive Plan and protect existing neighborhoods.\n\n" +
      "Rezoning 460 acres without a clear development plan leaves too many questions unanswered. Residents deserve to understand what could be built, how it could affect traffic, noise, water and other infrastructure, and what protections will be in place for nearby homes.\n\n" +
      "Therefore, I respectfully ask that you:\n" +
      "- Deny the current M-1 rezoning request.\n" +
      "- Require planned industrial zoning (MP-1) with a clear development plan and protections for neighboring properties if industrial development is considered.\n" +
      "- Establish clear standards for where and how large-scale data centers can be developed in Gardner.\n\n" +
      "Our community deserves responsible growth, transparency and a meaningful voice in decisions that will affect us for years to come.\n\n" +
      "Please include my comments in the public record for this rezoning case.\n\n" +
      "Thank you for your time and service to our community.\n\n" +
      "Sincerely,\n\n" +
      "[Full Name]\n" +
      "[Street Address]\n" +
      "[City, State, ZIP Code]",
  };

  function buildRepMailtoBody(addressee) {
    const salutation =
      addressee && addressee.trim()
        ? "Dear " + addressee.trim() + ","
        : REP_EMAIL.collectiveSalutation;
    return salutation + "\n\n" + REP_EMAIL.letterBody;
  }

  function repEmailTemplateForCopy() {
    return "Subject: " + REP_EMAIL.subject + "\n\n" + buildRepMailtoBody("");
  }

  function hydrateRepEmailTemplate() {
    const meta = document.getElementById("templateSubject");
    const body = document.getElementById("templateBody");
    if (meta) meta.textContent = REP_EMAIL.subject;
    if (body) body.textContent = buildRepMailtoBody("");
  }

  // In-person petition signing. Edit only this object.
  // Each session needs start (ISO 8601 with a Central offset) before its calendar buttons show.
  // Leave sessions as [] to show "In-person signing details coming soon".
  // Shared fields: petitionTitle (reference/legal wording), eligibility, moreDates, homeSigningEmail
  // homeSigningEmail: optional extra mailto line on the form (leave "" to hide)
  // Alternate-signing form submits to /api/petition-request (Resend; env vars in Vercel).
  // Session fields: id, title, start, end, timeLabel, detail, place, address, mapUrl, calendarNote
  const SIGNING_EVENT = {
    petitionTitle:
      "Prohibit High Impact Data Centers and Tier 2 and Tier 3 Battery Energy Storage Systems (B.E.S.S.)",
    eligibility: "",
    moreDates: "More dates may be added if we haven't received enough signatures.",
    homeSigningEmail: "",
    sessions: [
      {
        id: "signing-2026-12-12",
        title: "Sign the petition in person",
        start: "2026-12-12T10:00:00-06:00",
        end: "2026-12-12T16:00:00-06:00",
        timeLabel: "Sat, Dec 12",
        detail: "10 a.m.–4 p.m.",
        place: "Cornerstone Park pool parking lot",
        address: "215 N. Center Street, Gardner, KS 66030",
        mapUrl: "",
        calendarNote: "",
      },
      {
        id: "signing-2026-12-13",
        title: "Sign the petition in person",
        start: "2026-12-13T13:00:00-06:00",
        end: "2026-12-13T16:00:00-06:00",
        timeLabel: "Sun, Dec 13",
        detail: "1–4 p.m.",
        place: "Cornerstone Park pool parking lot",
        address: "215 N. Center Street, Gardner, KS 66030",
        mapUrl: "",
        calendarNote: "",
      },
      {
        id: "signing-2026-12-15",
        title: "Sign the petition in person, until the meeting ends",
        start: "2026-12-15T18:40:00-06:00",
        end: "2026-12-15T21:00:00-06:00",
        timeLabel: "Tue, Dec 15",
        detail: "6:40 p.m. until the meeting ends",
        place: "Gardner City Hall",
        address: "120 E. Main Street, Gardner, KS 66030",
        mapUrl: "",
        calendarNote:
          "Until the meeting ends. The hearing starts at 7:00 p.m. This calendar event runs 6:40 p.m. to 9:00 p.m.",
      },
    ],
  };

  // Petition link — the only place to set it.
  // Leave "" until a URL exists. To turn the petition on, paste one https URL
  // here. Every [data-petition-slot] then becomes a "Join the petition" link.
  // While this stays "", those slots keep the static text "Petition coming soon".
  const PETITION_URL = "";

  const CALENDAR_BTN = {
    apple: "Add to Apple Calendar",
    google: "Add to Google Calendar",
  };

  let metaOutboundClicksWired = false;

  // =========================================================
  // Meta Pixel — standard events (guarded; no PII in params)
  // =========================================================
  function sanitizeMetaParams(params) {
    if (!params || typeof params !== "object") return undefined;
    const out = {};
    for (const [k, v] of Object.entries(params)) {
      if (typeof k !== "string") continue;
      if (!/^[a-z][a-z0-9_]*$/i.test(k)) continue;
      if (typeof v === "string") {
        const t = v.trim().slice(0, 100);
        if (t) out[k] = t;
      } else if (typeof v === "number" && Number.isFinite(v)) {
        out[k] = v;
      }
    }
    return Object.keys(out).length ? out : undefined;
  }

  function trackMeta(eventName, params) {
    if (typeof window.fbq !== "function") return;
    const clean = sanitizeMetaParams(params);
    if (clean) window.fbq("track", eventName, clean);
    else window.fbq("track", eventName);
  }

  function mailtoDomainBucket(href) {
    try {
      const raw = decodeURIComponent(
        href.slice(7).split(/[?&#]/)[0] || ""
      );
      const i = raw.indexOf("@");
      if (i === -1) return "email";
      let domain = raw.slice(i + 1).toLowerCase();
      domain = domain.replace(/[^a-z0-9.-]/g, "");
      return domain || "email";
    } catch (_e) {
      return "email";
    }
  }

  function wireMetaPixelOutboundClicks() {
    if (metaOutboundClicksWired) return;
    metaOutboundClicksWired = true;

    document.addEventListener(
      "click",
      (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        const t = e.target;
        if (!(t instanceof Element)) return;
        const a = t.closest("a[href]");
        if (!(a instanceof HTMLAnchorElement)) return;
        const href = (a.getAttribute("href") || "").trim();
        if (!href || href.startsWith("#")) return;

        const h = href.toLowerCase();

        if (h.includes("paypal.com/ncp/payment")) {
          trackMeta("InitiateCheckout", {
            content_name: "yard_signs",
            currency: "USD",
          });
          return;
        }
        if (h.includes("paypal.com/donate") || /paypal\.com.*hosted_button_id/i.test(href)) {
          trackMeta("Donate", { currency: "USD" });
          return;
        }
        if (h.includes("change.org")) {
          trackMeta("Lead", {
            content_name: "change_org_petition",
            content_category: "advocacy",
          });
          return;
        }
        if (h.includes("highbond.com") && h.includes("requesttospeak")) {
          trackMeta("Lead", {
            content_name: "usd231_request_to_speak",
            content_category: "public_comment",
          });
          return;
        }
        if (h.startsWith("mailto:")) {
          trackMeta("Contact", {
            content_category: "email",
            content_name: mailtoDomainBucket(href),
          });
          return;
        }
        if (h.startsWith("tel:")) {
          trackMeta("Contact", { content_category: "phone" });
        }
      },
      true
    );
  }

  // Key dates / meetings. Ordered by date.
  // Update whenever a meeting is added or moved. Times: America/Chicago (Gardner, KS).
  // Titles & descriptions feed .ics + Google Calendar — keep wording specific to this site.
  const MEETINGS = [
    {
      id: "city-council-may-4",
      title: "Gardner City Council (regular meeting)",
      start: "2026-05-04T19:00:00-05:00",
      durationMinutes: 120,
      location: "Gardner City Hall, Gardner, KS 66030",
      description:
        "Regular City Council meeting. The data center rezoning may or may not be on the agenda; check the official packet before you go. City agendas and minutes: https://www.gardnerkansas.gov/government/city_council/agendas_minutes.php#outer-319",
    },
    {
      id: "usd231-board-may-11",
      title: "USD 231 Board of Education meeting",
      start: "2026-05-11T18:00:00-05:00",
      durationMinutes: 120,
      location: "231 E Madison St, Gardner, KS",
      description:
        "USD 231 Board of Education. Gardner residents may speak at this meeting. Pre-register by 12pm May 11; walk-ins register before 6pm. https://usd231.community.highbond.com/home/public/requesttospeak/0 Confirm with the district.",
    },
    {
      id: "city-council-may-18",
      title: "Gardner City Council (regular meeting)",
      start: "2026-05-18T19:00:00-05:00",
      durationMinutes: 120,
      location: "Gardner City Hall, Gardner, KS 66030",
      description:
        "Regular City Council meeting. The data center rezoning may or may not be on the agenda; check the official packet before you go. City agendas and minutes: https://www.gardnerkansas.gov/government/city_council/agendas_minutes.php",
    },
    {
      id: "planning-commission",
      title: "Gardner Planning Commission - data center rezoning hearing",
      start: "2026-05-26T19:00:00-05:00",
      durationMinutes: 120,
      location: "Gardner City Hall",
      description:
        "Had been listed while the rezoning was active. After Beale Infrastructure withdrew from Gardner (City incentives removed), this item may be dropped — confirm Gardner's Planning Commission agenda. Calendar stub from gardnerdatacenter.com (community archive).",
    },
    {
      id: "council-vote",
      title: "Gardner City Council vote - data center rezoning",
      start: "2026-06-15T19:00:00-05:00",
      durationMinutes: 120,
      location: "Gardner City Hall, Gardner, KS 66030",
      description:
        "Had been listed as a possible Council vote on rezoning. After Beale withdrew, confirm whether this item remains on the agenda. City agenda is the official source. Listing from gardnerdatacenter.com (community archive).",
    },
    {
      id: "pc-hearing-2026-12-15",
      title:
        "Gardner Planning Commission public hearing: Case 26-303-02 (M-1 rezoning)",
      start: "2026-12-15T19:00:00-06:00",
      durationMinutes: 120,
      location: "Gardner City Hall, Gardner, KS",
      description:
        "Planning Commission public hearing on Case 26-303-02: rezoning about 460 acres east of Clare Rd (W 178th–191st) from County RUR to M-1 Industrial. A data center could still be permitted on M-1. Show up and speak so your comment is part of the record.\n\nGardner City Hall, 120 E. Main Street, Gardner, KS 66030. Hearing starts 7:00 p.m.; arrive early if you plan to speak. In-person petition signing is available at City Hall before and during the meeting.",
    },
  ];

  function syncUrgentBannerOffset() {
    const el = document.getElementById("urgentBanner");
    const h =
      el && el.firstElementChild ? el.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty(
      "--urgent-banner-offset",
      `${Math.round(h)}px`
    );
  }

  // =========================================================
  // Build the urgent top banner
  // =========================================================
  function buildBanner() {
    const slot = document.getElementById("urgentBanner");
    if (!slot) return;

    const legacy = document.body.classList.contains("is-legacy-site");
    const wrap = document.createElement("div");
    wrap.className = "urgent-banner-inner";
    wrap.innerHTML = legacy
      ? '<span class="urgent-banner-text">' +
        '<span class="urgent-banner-label">Update</span>' +
        '<span class="urgent-banner-message">' +
        "Beale Infrastructure withdrew from Gardner after the City removed project incentives." +
        "</span>" +
        "</span>"
      : '<span class="urgent-banner-text">' +
        '<a class="urgent-banner-link" href="take-action.html#dec15">Attend the Hearing On Dec 15th</a>' +
        "</span>";
    slot.appendChild(wrap);

    requestAnimationFrame(() => {
      syncUrgentBannerOffset();
    });
    window.addEventListener("resize", syncUrgentBannerOffset, { passive: true });
  }

  function buildCalendarDescription(meeting) {
    return (
      (meeting.description || "").trim() +
      "\n\n" +
      SITE.name +
      "\n" +
      SITE.url +
      "\nGet involved: " +
      SITE.url +
      "/take-action\nResources: " +
      SITE.url +
      "/resources"
    );
  }

  function buildSigningCalendarDescription(session) {
    const lines = [
      "Sign the petition to prohibit data centers in Gardner.",
      "Must be signed in person by registered voters in Gardner.",
    ];
    const when = [String(session.timeLabel || "").trim(), String(session.detail || "").trim()]
      .filter(Boolean)
      .join(" · ");
    if (when) lines.push(when);
    const where = [String(session.place || "").trim(), String(session.address || "").trim()]
      .filter(Boolean)
      .join(", ");
    if (where) lines.push(where);
    const note = String(session.calendarNote || "").trim();
    if (note) lines.push(note);
    const legal = String(SIGNING_EVENT.petitionTitle || "").trim();
    if (legal) lines.push("Petition topic: " + legal);
    return lines.join("\n");
  }

  // Google Calendar "add event" template (same fields as .ics)
  function googleCalendarUrl(meeting) {
    const start = new Date(meeting.start);
    const end = new Date(
      start.getTime() + (meeting.durationMinutes || 60) * 60 * 1000
    );
    const text = meeting.title + " · " + SITE.name;
    const dates = toIcsDate(start) + "/" + toIcsDate(end);
    const details = buildCalendarDescription(meeting);
    const loc = meeting.location || "";
    return (
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" +
      encodeURIComponent(text) +
      "&dates=" +
      dates +
      "&details=" +
      encodeURIComponent(details) +
      "&location=" +
      encodeURIComponent(loc)
    );
  }

  // .ics generator (per VCALENDAR / RFC 5545)
  function downloadIcs(meeting) {
    const start = new Date(meeting.start);
    const end = new Date(
      start.getTime() + (meeting.durationMinutes || 60) * 60 * 1000
    );
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//gardnerdatacenter.com//Say No Gardner Data Center//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:" + meeting.id + "@gardnerdatacenter.com",
      "DTSTAMP:" + toIcsDate(new Date()),
      "DTSTART:" + toIcsDate(start),
      "DTEND:" + toIcsDate(end),
      "SUMMARY:" + icsEscape(meeting.title),
      "LOCATION:" + icsEscape(meeting.location || ""),
      "DESCRIPTION:" + icsEscape(buildCalendarDescription(meeting)),
      "URL:" + SITE.url + "/take-action",
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    const blob = new Blob([lines.join("\r\n")], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gardnerdatacenter-" + meeting.id + ".ics";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 250);
  }
  function toIcsDate(d) {
    const pad = (n) => String(n).padStart(2, "0");
    return (
      d.getUTCFullYear() +
      pad(d.getUTCMonth() + 1) +
      pad(d.getUTCDate()) +
      "T" +
      pad(d.getUTCHours()) +
      pad(d.getUTCMinutes()) +
      pad(d.getUTCSeconds()) +
      "Z"
    );
  }
  function icsEscape(s) {
    return String(s)
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }
  function hydratePetitionSlots() {
    const url = String(PETITION_URL || "").trim();
    if (!/^https?:\/\//i.test(url) && !url.startsWith("/")) return;
    document.querySelectorAll("[data-petition-slot]").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const a = document.createElement("a");
      a.href = url;
      a.className = el.getAttribute("data-petition-class") || "btn btn-primary";
      a.textContent = el.getAttribute("data-petition-label") || "Join the petition";
      if (/^https?:\/\//i.test(url)) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      el.replaceWith(a);
    });
  }

  function hydrateTakeActionMeetingCallout() {
    const root = document.getElementById("nextMeetingCallout");
    if (!root) return;
    root.innerHTML =
      '<div class="meeting-callout-body meeting-callout-body--archive">' +
      '<span class="meeting-callout-label">City meetings</span>' +
      "<h3>Gardner may still hold meetings on other topics</h3>" +
      '<p class="meeting-callout-where">The developer-led outreach for that rezoning ended when the developer withdrew. ' +
      "Check the City's published agendas if you follow local meetings for other matters. " +
      '<a href="archive-meetings-2026-05.html#meetings">May 2026 meeting schedule</a> lists dates that had been circulated during the debate.</p>' +
      "</div>";
  }

  function hydrateMeetingsTimelinePastState() {
    const items = document.querySelectorAll(
      ".meetings-schedule .timeline .timeline-item"
    );
    if (!items.length) return;
    const byId = Object.fromEntries(MEETINGS.map((m) => [m.id, m]));
    const now = Date.now();
    items.forEach((li) => {
      const calEl = li.querySelector("[data-ics]");
      if (!calEl) return;
      const id = calEl.getAttribute("data-ics") || "";
      const m = byId[id];
      if (!m) return;
      const endMs =
        new Date(m.start).getTime() +
        (m.durationMinutes || 60) * 60 * 1000;
      const past = now > endMs;
      li.classList.remove("is-past", "is-upcoming");
      li.classList.add(past ? "is-past" : "is-upcoming");
    });
  }

  function signingSessions() {
    const list = Array.isArray(SIGNING_EVENT.sessions) ? SIGNING_EVENT.sessions : [];
    return list.filter((session) => {
      const start = String(session && session.start ? session.start : "").trim();
      return start && !Number.isNaN(new Date(start).getTime());
    });
  }

  function signingMapUrl(session) {
    const explicit = String(session.mapUrl || "").trim();
    if (explicit) return explicit;
    const query = [session.place, session.address]
      .map((part) => String(part || "").trim())
      .filter(Boolean)
      .join(", ");
    if (!query) return "";
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
  }

  function signingMeetings() {
    return signingSessions().map((session) => {
      const start = new Date(session.start);
      const end = session.end ? new Date(session.end) : null;
      const durationMinutes =
        end && !Number.isNaN(end.getTime()) && end.getTime() > start.getTime()
          ? Math.round((end.getTime() - start.getTime()) / 60000)
          : session.durationMinutes || 120;
      const place = [session.place, session.address]
        .map((part) => String(part || "").trim())
        .filter(Boolean)
        .join(", ");
      return {
        id: session.id || "petition-signing",
        title: session.title || "Sign the petition in person",
        start: String(session.start).trim(),
        durationMinutes: durationMinutes,
        location: place,
        description: buildSigningCalendarDescription(session),
      };
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatClock(date) {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      hour: "numeric",
      minute: "2-digit",
    })
      .format(date)
      .replace(" AM", " a.m.")
      .replace(" PM", " p.m.");
  }

  function formatSigningWhen(session) {
    const label = String(session.timeLabel || "").trim();
    if (label) return label;
    const start = new Date(session.start);
    const date = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(start);
    const end = session.end ? new Date(session.end) : null;
    if (!end || Number.isNaN(end.getTime())) return date + " · " + formatClock(start);
    return date + " · " + formatClock(start) + "–" + formatClock(end);
  }

  function hydratePetitionCopy() {
    const introEl = document.getElementById("homeSigningIntro");
    if (introEl) {
      const email = String(SIGNING_EVENT.homeSigningEmail || "").trim();
      if (email) {
        introEl.hidden = false;
        introEl.innerHTML =
          "Or email " +
          '<a href="mailto:' +
          escapeHtml(email) +
          '">' +
          escapeHtml(email) +
          "</a>" +
          " to schedule an in-person signing time.";
      } else {
        introEl.textContent = "";
        introEl.hidden = true;
      }
    }
  }

  function hydrateSigningDetails() {
    const root = document.getElementById("signingDetails");
    if (!root) return;
    const sessions = signingSessions();
    if (!sessions.length) {
      root.innerHTML = '<p class="action-summary">In-person signing details coming soon</p>';
      return;
    }
    const eligibility = String(SIGNING_EVENT.eligibility || "").trim();
    const moreDates = String(SIGNING_EVENT.moreDates || "").trim();
    const cards = sessions.map((session) => {
      const place = String(session.place || "").trim();
      const address = String(session.address || "").trim();
      const detail = String(session.detail || "").trim();
      const mapUrl = signingMapUrl(session);
      const addressParts = address.split(",").map((part) => part.trim()).filter(Boolean);
      const addressHtml = address
        ? addressParts.length > 1
          ? '<span class="signing-address">' + escapeHtml(addressParts[0]) + "</span>" +
            '<span class="signing-address">' + escapeHtml(addressParts.slice(1).join(", ")) + "</span>"
          : '<span class="signing-address">' + escapeHtml(address) + "</span>"
        : "";
      const locationInner =
        (place ? '<span class="signing-place">' + escapeHtml(place) + "</span>" : "") +
        addressHtml;
      const location = locationInner
        ? mapUrl
          ? '<p class="signing-where"><a href="' + escapeHtml(mapUrl) + '" target="_blank" rel="noopener noreferrer">' + locationInner + "</a></p>"
          : '<p class="signing-where">' + locationInner + "</p>"
        : "";
      const id = escapeHtml(session.id || "petition-signing");
      return (
        '<li class="signing-session">' +
        '<p class="signing-when">' + escapeHtml(formatSigningWhen(session)) + "</p>" +
        (detail ? '<p class="signing-detail">' + escapeHtml(detail) + "</p>" : "") +
        location +
        '<div class="event-card-calendar">' +
        '<a href="#" class="btn btn-calendar btn-sm" data-ics="' + id + '">' + escapeHtml(CALENDAR_BTN.apple) + "</a>" +
        '<a href="#" class="btn btn-calendar btn-sm" data-gcal="' + id + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(CALENDAR_BTN.google) + "</a>" +
        "</div>" +
        "</li>"
      );
    }).join("");
    root.innerHTML =
      (eligibility ? '<p class="signing-eligibility">' + escapeHtml(eligibility) + "</p>" : "") +
      '<ul class="signing-sessions">' + cards + "</ul>" +
      (moreDates ? '<p class="signing-more">' + escapeHtml(moreDates) + "</p>" : "");
  }

  function wireIcsAndGcalLinks() {
    const meetings = MEETINGS.slice().concat(signingMeetings());
    const byId = Object.fromEntries(meetings.map((m) => [m.id, m]));
    document.querySelectorAll("[data-gcal]").forEach((el) => {
      const id = el.getAttribute("data-gcal") || "";
      const m = byId[id];
      if (!m) return;
      if (el instanceof HTMLAnchorElement) {
        el.href = googleCalendarUrl(m);
      }
      if (el instanceof HTMLElement && el.dataset.gcalTracked !== "true") {
        el.dataset.gcalTracked = "true";
        el.addEventListener("click", () => {
          trackMeta("Schedule", {
            content_name: id,
            content_category: "meeting_calendar",
          });
        });
      }
    });
    document.querySelectorAll("[data-ics]").forEach((el) => {
      if (el.dataset.icsWired === "true") return;
      const id = el.getAttribute("data-ics") || "";
      const m = byId[id];
      if (!m) return;
      if (!(el instanceof HTMLElement)) return;
      el.dataset.icsWired = "true";
      el.addEventListener("click", (e) => {
        e.preventDefault();
        trackMeta("Schedule", {
          content_name: id,
          content_category: "meeting_calendar",
        });
        downloadIcs(m);
      });
    });
  }

  // Expose meetings + ICS helper for any page that wants to use them
  // (e.g., the meetings page wires per-item calendar links).
  window.__SITE_DATA__ = {
    meetings: MEETINGS,
    site: SITE,
    downloadIcs: downloadIcs,
    googleCalendarUrl: googleCalendarUrl,
    buildCalendarDescription: buildCalendarDescription,
  };

  // Run chrome immediately so it appears as soon as DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      hydratePetitionSlots();
      hydratePetitionCopy();
      hydrateSigningDetails();
      hydrateTakeActionMeetingCallout();
      hydrateMeetingsTimelinePastState();
      buildBanner();
      wireIcsAndGcalLinks();
      wireMetaPixelOutboundClicks();
    });
  } else {
    hydratePetitionSlots();
    hydratePetitionCopy();
    hydrateSigningDetails();
    hydrateTakeActionMeetingCallout();
    hydrateMeetingsTimelinePastState();
    buildBanner();
    wireIcsAndGcalLinks();
    wireMetaPixelOutboundClicks();
  }

  // =========================================================
  // Existing nav, share, signup, copy template behavior
  // =========================================================

  const navToggle = document.getElementById("navToggle");
  const primaryNav = document.getElementById("primaryNav");

  if (navToggle && primaryNav) {
    const setOpen = (open) => {
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      primaryNav.classList.toggle("open", open);
      document.body.classList.toggle("nav-open", open);
    };

    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      setOpen(!isOpen);
    });

    primaryNav.addEventListener("click", (e) => {
      const target = e.target;
      if (target instanceof HTMLAnchorElement) {
        setOpen(false);
      }
    });

    // Close menu if viewport grows past mobile breakpoint
    const mql = window.matchMedia("(min-width: 900px)");
    const handleViewportChange = (event) => {
      if (event.matches) setOpen(false);
    };
    if (mql.addEventListener) {
      mql.addEventListener("change", handleViewportChange);
    } else if (mql.addListener) {
      mql.addListener(handleViewportChange);
    }

    // Close on Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        navToggle.focus();
      }
    });
  }

  // Copy-link share action card
  const copyTargets = document.querySelectorAll('a[href="#top"].action-card');
  copyTargets.forEach((card) => {
    card.addEventListener("click", async (e) => {
      // Allow modifier-click / middle-click default behavior
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;

      try {
        if (navigator.share) {
          e.preventDefault();
          await navigator.share({
            title: document.title,
            text: "Archived public information about the Gardner data center debate.",
            url: window.location.href,
          });
          return;
        }
        if (navigator.clipboard && window.isSecureContext) {
          e.preventDefault();
          await navigator.clipboard.writeText(window.location.href);
          flashCopy(card);
        }
      } catch (_err) {
        /* user cancelled or unsupported — let default scroll-to-top happen */
      }
    });
  });

  function flashCopy(card) {
    const link = card.querySelector(".action-link");
    if (!link) return;
    const original = link.textContent;
    link.textContent = "Link copied!";
    setTimeout(() => {
      link.textContent = original;
    }, 1800);
  }

  function buildRepMailtoBody(addressee) {
    const salutation =
      addressee && addressee.trim()
        ? "Dear " + addressee.trim() + ",\n\n"
        : "Dear Mayor / Council Member / Commissioner,\n\n";
    return (
      salutation +
      "My name is [Your Name] and I live at [Your Address].\n\n" +
      "I am writing about the request to rezone 460 acres east of Clare Road to M-1 Industrial. There is no plan for what gets built. A data center could still go there.\n\n" +
      "Please plan this land before you rezone it. Please also say clearly whether data centers are allowed in Gardner's code for M-1.\n\n" +
      "[Add anything else you want them to know.]\n\n" +
      "Thank you,\n" +
      "[Your Name]"
    );
  }

  // Each <a class="rep-mailto"> starts with a plain mailto:email href
  // (so right-click → copy email, and JS-disabled users still get a
  // working email link). On load, JS rewrites the href to add subject and body.
  const petitionForm = document.getElementById("petitionRequestForm");
  if (petitionForm) {
    const thanks = document.getElementById("petitionThanks");
    const formError = document.getElementById("petitionFormError");
    const showFieldError = (name, message) => {
      const input = petitionForm.elements[name];
      const el = petitionForm.querySelector('[data-error-for="' + name + '"]');
      if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
      if (!el) return;
      if (message) {
        el.textContent = message;
        el.hidden = false;
      } else {
        el.textContent = "";
        el.hidden = true;
      }
    };
    petitionForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (formError) formError.hidden = true;
      const data = {
        name: (petitionForm.elements.name.value || "").trim(),
        address: (petitionForm.elements.address.value || "").trim(),
        phone: (petitionForm.elements.phone.value || "").trim(),
        email: (petitionForm.elements.email.value || "").trim(),
        bestTime: (petitionForm.elements.bestTime.value || "").trim(),
        company: (petitionForm.elements.company.value || "").trim(),
      };
      const phoneDigits = data.phone.replace(/\D/g, "");
      let firstInvalid = "";
      const checks = [
        ["name", !data.name, "Enter your name."],
        ["address", !data.address, "Enter your property address."],
        ["phone", phoneDigits.length < 7 || phoneDigits.length > 15, phoneDigits.length ? "Enter a phone number with 7 to 15 digits." : "Enter a phone number."],
        ["email", data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email), "Enter a valid email, or leave it blank."],
      ];
      checks.forEach(([key, bad, message]) => {
        showFieldError(key, bad ? message : "");
        if (bad && !firstInvalid) firstInvalid = key;
      });
      if (firstInvalid) {
        const field = petitionForm.elements[firstInvalid];
        if (field && typeof field.focus === "function") field.focus();
        return;
      }
      if (data.company) {
        petitionForm.hidden = true;
        if (thanks) thanks.hidden = false;
        return;
      }
      const button = petitionForm.querySelector('button[type="submit"]');
      if (button) button.disabled = true;
      try {
        const response = await fetch("/api/petition-request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (response.status === 503) {
          if (formError) {
            formError.textContent =
              "Scheduling email is not configured yet. Try the signing times above or the Facebook group.";
            formError.hidden = false;
          }
          return;
        }
        if (!response.ok) {
          if (formError) {
            formError.textContent = "Something went wrong. Please try again in a moment.";
            formError.hidden = false;
          }
          return;
        }
        petitionForm.hidden = true;
        if (thanks) thanks.hidden = false;
      } catch (_err) {
        if (formError) {
          formError.textContent = "Something went wrong. Please try again in a moment.";
          formError.hidden = false;
        }
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  document.querySelectorAll(".rep-mailto").forEach((a) => {
    const original = a.getAttribute("href") || "";
    if (!original.startsWith("mailto:")) return;
    const email = original.slice("mailto:".length).split("?")[0];
    const greeting = a.dataset.greeting || "";
    const subject = "Please plan the 460 acres before rezoning them to M-1";
    const body = buildRepMailtoBody(greeting);
    const url =
      "mailto:" + encodeURIComponent(email).replace(/%40/g, "@") +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);
    a.setAttribute("href", url);
  });

  // Email template "Copy" button ----------------------------
  const copyBtn = document.getElementById("copyTemplateBtn");
  const templateBody = document.getElementById("templateBody");
  if (copyBtn && templateBody) {
    copyBtn.addEventListener("click", async () => {
      const text = templateBody.textContent || "";
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const range = document.createRange();
          range.selectNodeContents(templateBody);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand("copy");
          sel.removeAllRanges();
        }
        const original = copyBtn.textContent;
        copyBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBtn.textContent = original;
        }, 1800);
      } catch (_err) {
        copyBtn.textContent = "Couldn't copy, select manually";
      }
    });
  }
})();
