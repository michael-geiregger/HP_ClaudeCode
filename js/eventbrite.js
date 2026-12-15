/**
 * Eventbrite Integration for Michael Geiregger Website
 * Fetches live events from Eventbrite and renders them dynamically.
 */

// Die Events werden stündlich von einem GitHub-Workflow
// (.github/workflows/eventbrite-sync.yml) bei Eventbrite abgeholt und als
// data/events.json abgelegt. So bleibt der Eventbrite-Schlüssel geheim.
const EVENTS_JSON_URL = 'data/events.json';

async function fetchEvents() {
    try {
        const response = await fetch(EVENTS_JSON_URL, { cache: 'no-cache' });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        return data.events || [];
    } catch (error) {
        console.error('Error loading events:', error);
        return [];
    }
}

function renderEvents(events) {
    const container = document.getElementById('event-container');
    if (!container) return;

    if (!events || events.length === 0) {
        container.innerHTML = `
            <div class="reveal" style="grid-column: 1/-1; text-align: center; padding: 3rem; background: var(--color-warm-white); border-radius: 2rem;">
                <p style="font-size: 1.05rem; color: var(--color-text-light); margin-bottom: 1.5rem;">Aktuell sind keine öffentlichen Events geplant. Schau bald wieder vorbei oder kontaktiere mich direkt!</p>
                <a href="kontakt.html" class="btn btn-primary">Kontakt aufnehmen <span class="btn-arrow">&rarr;</span></a>
            </div>
        `;
        return;
    }

    container.innerHTML = events.map((event, index) => {
        const startDate = new Date(event.start.local);
        const dateString = startDate.toLocaleDateString('de-DE', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
        const timeString = startDate.toLocaleTimeString('de-DE', {
            hour: '2-digit',
            minute: '2-digit'
        });

        // Originalbild (ungeschnitten) inkl. echter Pixelmaße von Eventbrite
        const original = event.logo && event.logo.original ? event.logo.original : null;
        const imageUrl = original ? original.url : (event.logo ? event.logo.url : '');
        const imgSize = original && original.width && original.height
            ? `width="${original.width}" height="${original.height}"`
            : '';
        const venueName = event.venue ? event.venue.name : '';
        const venueCity = event.venue && event.venue.address ? event.venue.address.city : '';
        const locationStr = [venueName, venueCity].filter(Boolean).join(', ');

        return `
            <div class="vision-block reveal" style="--i: ${index}">
                <div class="vision-number">${(index + 1).toString().padStart(2, '0')}</div>
                <div class="event-block-content">
                    ${imageUrl ? `<img src="${imageUrl}" alt="${event.name.text}" ${imgSize} loading="lazy" decoding="async" class="event-block-image">` : ''}
                    <h3>${event.name.text}</h3>
                    <div class="event-meta">
                        <span>📅 ${dateString}</span>
                        <span>⏰ ${timeString} Uhr</span>
                        ${locationStr ? `<span>📍 ${locationStr}</span>` : ''}
                    </div>
                    <p>${event.description && event.description.text ? truncateText(event.description.text, 200) : ''}</p>
                    <a href="${event.url}" target="_blank" rel="noopener" class="btn btn-outline">
                        Platz sichern <span class="btn-arrow">&rarr;</span>
                    </a>
                </div>
            </div>
        `;
    }).join('');

    // Re-observe for scroll reveal animations
    if (window.revealObserver) {
        container.querySelectorAll('.reveal').forEach(el => {
            window.revealObserver.observe(el);
        });
    }
}

// Zeigt im Kopf der Seite den nächsten Termin als Sprungmarke an
function renderNextEventTeaser(events) {
    const teaser = document.getElementById('hero-next-event');
    if (!teaser || !events || events.length === 0) return;

    const next = events[0];
    const date = new Date(next.start.local).toLocaleDateString('de-DE', {
        day: 'numeric',
        month: 'long'
    });
    const more = events.length > 1 ? ` &middot; +${events.length - 1} weitere` : '';

    teaser.innerHTML = `
        <span class="hero-next-event-label">Nächster Termin</span>
        <span>${date}: ${next.name.text}${more}</span>
        <span class="hero-next-event-arrow" aria-hidden="true">&darr;</span>
    `;
    teaser.hidden = false;
}

function truncateText(text, length) {
    if (text.length <= length) return text;
    const truncated = text.substring(0, length);
    const lastSpace = truncated.lastIndexOf(' ');
    return (lastSpace > 0 ? truncated.substring(0, lastSpace) : truncated).trim() + '...';
}

// Run immediately if DOM is already ready, otherwise wait
async function initEvents() {
    const container = document.getElementById('event-container');
    if (container) {
        try {
            const events = await fetchEvents();
            renderEvents(events);
            renderNextEventTeaser(events);
        } catch (err) {
            console.error('Eventbrite init error:', err);
            container.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:2rem;"><p>Events konnten nicht geladen werden.</p></div>';
        }
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEvents);
} else {
    initEvents();
}
