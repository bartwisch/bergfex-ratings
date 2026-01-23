// Bergfex Rating Extension - Content Script
// Fetches and displays ski resort ratings on overview pages

(function () {
    'use strict';



    // Store all resort data for sorting/filtering
    let allResorts = [];
    // Track if we're on a summer page for proper labeling
    let isSummerMode = false;

    // Check if we're on an overview page (regional listing) - winter or summer
    // Uses dynamic detection instead of hardcoded region names
    const isOverviewPage = () => {
        const path = window.location.pathname;

        // Exclude known non-overview paths
        const excludePatterns = [
            /^\/(mybergfex|favorites|login|register|search|impressum|datenschutz|agb|kontakt|about)\/?$/i,
            /\.(html|php|jpg|png|gif|css|js)$/i,
            /^\/$/  // Homepage
        ];

        if (excludePatterns.some(p => p.test(path))) {
            return false;
        }

        // Match patterns:
        // - /region/ (winter pages like /tirol/, /frankreich/)
        // - /sommer/region/ (German summer pages)
        // - /estate/region/ (Italian summer pages)
        // - /ete/region/ (French summer pages)
        // - /verano/region/ (Spanish summer pages)
        // - /poletje/region/ (Slovenian summer pages)
        const overviewPatterns = [
            /^\/[a-z0-9-]+\/?$/i,  // Direct region path (winter)
            /^\/(sommer|estate|ete|verano|poletje|summer)\/[a-z0-9-]+\/?$/i  // Summer paths in various languages
        ];

        return overviewPatterns.some(p => p.test(path));
    };

    // Get color based on rating
    const getRatingColor = (rating) => {
        if (rating >= 4.5) return { bg: 'linear-gradient(135deg, #22c55e, #16a34a)', color: '#fff' }; // Green - excellent
        if (rating >= 4.0) return { bg: 'linear-gradient(135deg, #84cc16, #65a30d)', color: '#fff' }; // Lime - very good
        if (rating >= 3.5) return { bg: 'linear-gradient(135deg, #FFD700, #FFA500)', color: '#1a1a1a' }; // Gold - good
        if (rating >= 3.0) return { bg: 'linear-gradient(135deg, #f97316, #ea580c)', color: '#fff' }; // Orange - okay
        return { bg: 'linear-gradient(135deg, #ef4444, #dc2626)', color: '#fff' }; // Red - poor
    };

    // Fetch rating from a resort detail page using JSON-LD
    const fetchRating = async (url) => {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error('Fetch failed');

            const html = await response.text();
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');

            const jsonLdScripts = doc.querySelectorAll('script[type="application/ld+json"]');

            for (const script of jsonLdScripts) {
                try {
                    const data = JSON.parse(script.textContent);
                    const items = Array.isArray(data) ? data : [data];

                    for (const item of items) {
                        let rating = null;
                        if (item['@type'] === 'AggregateRating') {
                            rating = item;
                        } else if (item.aggregateRating) {
                            rating = item.aggregateRating;
                        }

                        if (rating && rating.ratingValue) {
                            const value = parseFloat(rating.ratingValue.toString().replace(',', '.'));
                            const count = parseInt(rating.ratingCount || rating.reviewCount || 0);
                            if (!isNaN(value) && value > 0) {
                                return { rating: value, count, found: true };
                            }
                        }
                    }
                } catch (e) {
                    // JSON parse error
                }
            }

            return { rating: null, count: 0, found: false };
        } catch (error) {
            console.error('Bergfex Rating Extension: Error fetching', url, error);
            return { rating: null, count: 0, found: false, error: true };
        }
    };

    // Create rating badge element with color coding
    const createBadge = (rating, count, loading = false, error = false) => {
        const badge = document.createElement('span');
        badge.className = 'bergfex-rating-badge';

        const colors = rating !== null ? getRatingColor(rating) : { bg: '#9ca3af', color: '#fff' };

        badge.style.cssText = `
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            background: ${colors.bg} !important;
            color: ${colors.color} !important;
            font-weight: 700 !important;
            font-size: 11px !important;
            padding: 2px 6px !important;
            border-radius: 4px !important;
            margin-left: 6px !important;
            box-shadow: 0 1px 3px rgba(0,0,0,0.2) !important;
            flex-shrink: 0 !important;
            min-width: 28px !important;
            text-align: center !important;
            vertical-align: middle !important;
        `;

        if (loading) {
            badge.classList.add('bergfex-rating-loading');
            badge.textContent = '...';
            badge.style.background = '#9ca3af !important';
        } else if (error) {
            badge.classList.add('bergfex-rating-error');
            badge.textContent = '?';
            badge.style.background = '#ef4444 !important';
            badge.style.color = 'white !important';
        } else if (rating !== null) {
            badge.textContent = rating.toFixed(1);
            badge.dataset.rating = rating.toFixed(2);
            if (count > 0) {
                badge.title = `${rating.toFixed(1)} of 5 (${count} reviews)`;
            }
        } else {
            badge.textContent = '-';
            badge.style.opacity = '0.5';
        }

        return badge;
    };

    // Create the filter/sort controls UI
    const createControlsUI = () => {
        const container = document.createElement('div');
        container.id = 'bergfex-rating-controls';
        container.style.cssText = `
            background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%) !important;
            padding: 12px 16px !important;
            margin: 10px 0 !important;
            border-radius: 8px !important;
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 12px !important;
            align-items: center !important;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        `;

        container.innerHTML = `
            <span style="color: #FFD700; font-weight: 600; font-size: 14px; display: flex; align-items: center; gap: 6px; margin-right: 12px;">
                ⭐ Ratings
            </span>
            
            <div style="display: flex; align-items: center; gap: 8px;">
                <label style="color: #fff; font-size: 13px;">Sort:</label>
                <select id="bergfex-sort" style="
                    padding: 6px 10px;
                    border-radius: 6px;
                    border: 1px solid rgba(255,255,255,0.3);
                    background: rgba(255,255,255,0.15);
                    color: #fff;
                    font-size: 13px;
                    cursor: pointer;
                ">
                    <option value="default" style="background: #1e3a5f; color: #fff;">Default</option>
                    <option value="rating-desc" style="background: #1e3a5f; color: #fff;">Rating ↓</option>
                    <option value="rating-asc" style="background: #1e3a5f; color: #fff;">Rating ↑</option>
                </select>
            </div>
            
            <div style="display: flex; align-items: center; gap: 8px;">
                <label style="color: #fff; font-size: 13px;">Min Rating:</label>
                <select id="bergfex-filter" style="
                    padding: 6px 10px;
                    border-radius: 6px;
                    border: 1px solid rgba(255,255,255,0.3);
                    background: rgba(255,255,255,0.15);
                    color: #fff;
                    font-size: 13px;
                    cursor: pointer;
                ">
                    <option value="0" style="background: #1e3a5f; color: #fff;">All</option>
                    <option value="3" style="background: #1e3a5f; color: #fff;">≥ 3.0</option>
                    <option value="3.5" style="background: #1e3a5f; color: #fff;">≥ 3.5</option>
                    <option value="4" style="background: #1e3a5f; color: #fff;">≥ 4.0</option>
                    <option value="4.5" style="background: #1e3a5f; color: #fff;">≥ 4.5</option>
                </select>
            </div>
            
            <div id="bergfex-stats" style="
                margin-left: auto;
                color: rgba(255,255,255,0.8);
                font-size: 12px;
            ">Loading ratings...</div>
        `;

        return container;
    };

    // Apply sorting and filtering
    const applySortAndFilter = () => {
        const sortSelect = document.getElementById('bergfex-sort');
        const filterSelect = document.getElementById('bergfex-filter');
        const statsDiv = document.getElementById('bergfex-stats');

        if (!sortSelect || !filterSelect) return;

        const sortValue = sortSelect.value;
        const minRating = parseFloat(filterSelect.value);

        // Find the container with resort cards
        const resortContainer = allResorts[0]?.card?.parentElement;
        if (!resortContainer) return;

        // Filter resorts
        let visibleCount = 0;
        allResorts.forEach(resort => {
            const meetsFilter = resort.rating === null || resort.rating >= minRating;
            resort.card.style.display = meetsFilter ? '' : 'none';
            if (meetsFilter) visibleCount++;
        });

        // Sort if needed
        if (sortValue !== 'default') {
            const sortedResorts = [...allResorts]
                .filter(r => r.card.style.display !== 'none')
                .sort((a, b) => {
                    const ratingA = a.rating ?? -1;
                    const ratingB = b.rating ?? -1;
                    return sortValue === 'rating-desc' ? ratingB - ratingA : ratingA - ratingB;
                });

            sortedResorts.forEach(resort => {
                resortContainer.appendChild(resort.card);
            });

            // Move hidden ones to the end
            allResorts.filter(r => r.card.style.display === 'none').forEach(resort => {
                resortContainer.appendChild(resort.card);
            });
        }

        // Update stats
        if (statsDiv) {
            const avgRating = allResorts
                .filter(r => r.rating !== null)
                .reduce((sum, r) => sum + r.rating, 0) / allResorts.filter(r => r.rating !== null).length;

            const label = isSummerMode ? 'destinations' : 'ski resorts';
            statsDiv.textContent = `${visibleCount}/${allResorts.length} ${label} | Ø ${avgRating.toFixed(1)}`;
        }
    };

    // Check if we're on a regional summer overview page (state/country level)
    const isRegionalSummerPage = () => {
        const path = window.location.pathname;
        // Matches any summer URL pattern: /sommer/, /estate/, /ete/, /verano/, /poletje/, /summer/
        return /^\/(sommer|estate|ete|verano|poletje|summer)\/[a-z0-9-]+\/?$/i.test(path);
    };

    // Find ski resort card elements (for winter pages and sub-region summer pages)
    const findResortCards = () => {
        const results = [];
        const seenSlugs = new Set();

        const allLinks = document.querySelectorAll('a.js-track[href^="/"]');

        const excludeSlugs = new Set([
            'winter', 'sommer', 'touren', 'favorites', 'mybergfex',
            'snow-parks', 'langlaufen', 'prognose', 'schneewerte',
            'pauschalangebote', 'sportanbieter', 'veranstaltungen',
            'top10', 'gletscher', 'nachtskilauf', 'saisonstart',
            'news', 'videos', 'loipenberichte', 'bergwetter',
            'niederschlag', 'schneevorhersage', 'inca', 'sat',
            'preise', 'wetter', 'schneebericht', 'panorama',
            'webcams', 'lifte', 'pisten', 'unterkuenfte', 'anreise',
            'bewertungen', 'kommentare',
            'kaernten', 'tirol', 'salzburg', 'steiermark', 'vorarlberg',
            'niederoesterreich', 'oberoesterreich', 'wien', 'burgenland', 'oesterreich',
            'schweiz', 'deutschland', 'italien', 'frankreich',
            'austria', 'switzerland', 'germany', 'italy', 'france',
            'slovenia', 'nederland', 'belgie', 'polska', 'liechtenstein',
            'czechia', 'slovakia', 'spanien', 'kroatien', 'bosnien-herzegowina', 'andorra'
        ]);

        for (const link of allLinks) {
            const href = link.getAttribute('href');
            if (!href) continue;

            const match = href.match(/^\/([a-z0-9-]+)\/?$/i);
            if (!match) continue;

            const slug = match[1].toLowerCase();

            if (excludeSlugs.has(slug)) continue;
            if (seenSlugs.has(slug)) continue;

            const text = link.textContent;
            const hasAltitude = / m\)/.test(text) || /\d{3,4}\s*m/.test(text);
            const hasPistes = /Pisten|pisten|km/.test(text);
            const hasLifte = /Lifte|lifte/.test(text);

            if (hasAltitude || hasPistes || hasLifte) {
                seenSlugs.add(slug);
                results.push({
                    element: link,
                    slug,
                    url: new URL(href, window.location.origin).href
                });
            }
        }

        return results;
    };

    // Find summer destination cards on regional summer pages (works with any language)
    const findSummerDestinationCards = () => {
        const results = [];
        const seenSlugs = new Set();

        // Get the current summer path prefix (sommer, estate, ete, etc.)
        const pathMatch = window.location.pathname.match(/^\/(sommer|estate|ete|verano|poletje|summer)\//i);
        const summerPrefix = pathMatch ? pathMatch[1].toLowerCase() : 'sommer';

        // Look for links with the current summer prefix pattern
        const allLinks = document.querySelectorAll(`a.js-track[href^="/${summerPrefix}/"]`);

        // Exclude only navigation/utility slugs (not regions - those are dynamic)
        const excludeSlugs = new Set([
            // Navigation slugs that appear in all languages
            'touren', 'wetter', 'webcams', 'unterkuenfte', 'pauschalangebote',
            'sportanbieter', 'veranstaltungen', 'highlights', 'seen', 'prognose',
            'bergwetter', 'niederschlag', 'schneevorhersage', 'inca', 'sat',
            // Common page types
            'skiing', 'snowboard', 'langlauf', 'rodeln', 'wandern', 'radfahren',
            'klettern', 'schwimmen', 'golf', 'reiten', 'angeln', 'wellness'
        ]);

        for (const link of allLinks) {
            const href = link.getAttribute('href');
            if (!href) continue;

            // Match /{summerPrefix}/destination-slug/ pattern
            const match = href.match(new RegExp(`^\\/${summerPrefix}\\/([a-z0-9-]+)\\/?$`, 'i'));
            if (!match) continue;

            const slug = match[1].toLowerCase();

            // Skip excluded slugs and duplicates
            if (excludeSlugs.has(slug)) continue;
            if (seenSlugs.has(slug)) continue;

            // Skip if this links to a sub-page (wetter, touren, etc.)
            if (href.includes('/wetter/') || href.includes('/touren/') ||
                href.includes('/webcams/') || href.includes('/unterkuenfte/')) continue;

            // Check if link is in the main content area (not in navigation)
            const isInMainContent = link.closest('.tw-grid') !== null ||
                link.closest('main') !== null ||
                link.closest('[class*="content"]') !== null ||
                link.closest('section') !== null;

            // Also accept if link has substantial text content (destination name)
            const hasSubstantialText = link.textContent.trim().length >= 3 &&
                link.textContent.trim().length <= 60;

            if (isInMainContent || hasSubstantialText) {
                seenSlugs.add(slug);
                results.push({
                    element: link,
                    slug,
                    url: new URL(href, window.location.origin).href,
                    isSummer: true
                });
            }
        }

        return results;
    };

    // Find the best place to insert the badge
    const findBadgeInsertPoint = (linkElement) => {
        const spans = linkElement.querySelectorAll('span');
        for (const span of spans) {
            const text = span.textContent.trim();
            if (text.length >= 3 && text.length <= 40 &&
                !/km/.test(text) && !/ m\)/.test(text) && !/^\d+$/.test(text) &&
                !/Pisten|Lifte|Schnee|Preis/.test(text)) {
                return { type: 'span', element: span };
            }
        }
        // For simple tag-style links (summer regional pages), append directly to the link
        const linkText = linkElement.textContent.trim();
        if (linkText.length >= 3 && linkText.length <= 60) {
            return { type: 'link', element: linkElement };
        }
        return null;
    };

    // Main function
    const main = async () => {
        if (!isOverviewPage()) {
            return;
        }

        await new Promise(r => setTimeout(r, 1000));

        // Determine page type and find appropriate cards
        isSummerMode = isRegionalSummerPage();
        let resortCards;

        if (isSummerMode) {
            resortCards = findSummerDestinationCards();
        } else {
            resortCards = findResortCards();
        }

        if (resortCards.length === 0) return;

        // Insert controls UI
        const firstCard = resortCards[0].element;
        const cardContainer = firstCard.closest('div[class*="tw-grid"]') || firstCard.parentElement;
        if (cardContainer) {
            const controls = createControlsUI();
            cardContainer.parentElement.insertBefore(controls, cardContainer);

            // Add event listeners
            document.getElementById('bergfex-sort').addEventListener('change', applySortAndFilter);
            document.getElementById('bergfex-filter').addEventListener('change', applySortAndFilter);
        }

        // Fetch ratings and add badges
        for (let i = 0; i < resortCards.length; i++) {
            const { element, url, slug } = resortCards[i];

            const insertPoint = findBadgeInsertPoint(element);
            if (!insertPoint) continue;

            const badge = createBadge(null, 0, true);

            try {
                if (insertPoint.type === 'span') {
                    // Insert after the span element
                    insertPoint.element.parentElement.insertBefore(badge, insertPoint.element.nextSibling);
                } else {
                    // Append directly to the link element (for tag-style links)
                    element.appendChild(badge);
                }
            } catch (e) {
                continue;
            }

            if (i > 0) {
                await new Promise(r => setTimeout(r, 80));
            }

            const result = await fetchRating(url);

            // Update badge with color coding
            badge.classList.remove('bergfex-rating-loading');
            let ratingValue = null;

            if (result.error) {
                badge.classList.add('bergfex-rating-error');
                badge.textContent = '?';
                badge.style.background = '#ef4444';
            } else if (result.found) {
                ratingValue = result.rating;
                const colors = getRatingColor(ratingValue);
                badge.textContent = ratingValue.toFixed(1);
                badge.style.background = colors.bg;
                badge.style.color = colors.color;
                badge.dataset.rating = ratingValue.toFixed(2);
                badge.title = `${ratingValue.toFixed(1)} of 5 (${result.count} reviews)`;
            } else {
                badge.textContent = '-';
                badge.style.opacity = '0.5';
            }

            // Store resort data for sorting/filtering
            allResorts.push({
                slug,
                rating: ratingValue,
                badge,
                card: element.closest('a.js-track') || element
            });
        }

        // Update stats
        const statsDiv = document.getElementById('bergfex-stats');
        if (statsDiv && allResorts.length > 0) {
            const validRatings = allResorts.filter(r => r.rating !== null);
            const avgRating = validRatings.reduce((sum, r) => sum + r.rating, 0) / validRatings.length;
            const label = isSummerMode ? 'destinations' : 'ski resorts';
            statsDiv.textContent = `${allResorts.length} ${label} | Ø ${avgRating.toFixed(1)}`;
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(main, 500));
    } else {
        setTimeout(main, 500);
    }
})();
