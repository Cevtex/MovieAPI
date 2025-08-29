// OMDb API - Using your actual API key!
const API_KEY = '5aacd197'; // Your real OMDb API key
const BASE_URL = 'https://www.omdbapi.com/';

// User ratings storage and current movies
let userRatings = JSON.parse(localStorage.getItem('userRatings') || '{}');
let currentMovies = [];
let allMovieDetails = {};
let filtersVisible = false;
let browseAllActive = false;
let browseAllProgress = 0;

// Comprehensive search terms for browsing all movies
const comprehensiveSearchTerms = [
    // Popular franchises
    'batman', 'superman', 'spider', 'avengers', 'star wars', 'marvel', 'disney',
    'harry potter', 'lord of the rings', 'pirates', 'fast furious', 'mission impossible',
    'indiana jones', 'jurassic', 'terminator', 'alien', 'predator', 'matrix',
    
    // Genres & Keywords
    'action', 'comedy', 'drama', 'horror', 'thriller', 'romance', 'fantasy',
    'sci-fi', 'western', 'war', 'crime', 'mystery', 'adventure', 'animation',
    
    // Popular actors/directors
    'tom hanks', 'leonardo dicaprio', 'robert downey', 'will smith', 'denzel washington',
    'meryl streep', 'brad pitt', 'angelina jolie', 'johnny depp', 'sandra bullock',
    'christopher nolan', 'steven spielberg', 'martin scorsese', 'quentin tarantino',
    
    // Classic terms
    'classic', 'oscar', 'winner', 'best', 'great', 'famous', 'popular', 'top',
    'hollywood', 'blockbuster', 'epic', 'legendary', 'iconic',
    
    // Single letter searches (surprisingly effective)
    'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm',
    'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z',
    
    // Numbers and years
    '2023', '2022', '2021', '2020', '2019', '2018', '2017', '2016', '2015',
    '2010', '2000', '1990', '1980', '1970', '1960',
    
    // Common words
    'the', 'love', 'life', 'man', 'woman', 'night', 'day', 'time', 'world',
    'war', 'peace', 'death', 'king', 'queen', 'dark', 'light', 'red', 'blue',
    'black', 'white', 'gold', 'silver', 'fire', 'water', 'earth', 'air'
];

// Popular movie searches to get started
const popularSearches = ['batman', 'spider', 'star wars', 'marvel', 'disney', 'superman', 'matrix', 'lord of the rings', 'avengers', 'harry potter'];

// Theme Management
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.body.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const themeIcon = document.getElementById('theme-icon');
    if (theme === 'dark') {
        themeIcon.className = 'fas fa-sun';
        themeIcon.title = 'Switch to Light Mode';
    } else {
        themeIcon.className = 'fas fa-moon';
        themeIcon.title = 'Switch to Dark Mode';
    }
}

// Filter Toggle Management
function toggleFilters() {
    const filterContainer = document.getElementById('filter-container');
    const toggleBtn = document.querySelector('.filter-toggle-btn');
    const toggleIcon = document.getElementById('filter-toggle-icon');
    const toggleText = document.getElementById('filter-toggle-text');
    
    filtersVisible = !filtersVisible;
    
    if (filtersVisible) {
        filterContainer.classList.remove('hidden');
        toggleBtn.classList.add('active');
        toggleIcon.className = 'fas fa-times';
        toggleText.textContent = 'Hide Filters';
    } else {
        filterContainer.classList.add('hidden');
        toggleBtn.classList.remove('active');
        toggleIcon.className = 'fas fa-filter';
        toggleText.textContent = 'Show Filters';
    }
}

// Browse All Movies Functionality
async function browseAllMovies() {
    if (browseAllActive) return;
    
    browseAllActive = true;
    currentMovies = [];
    allMovieDetails = {};
    browseAllProgress = 0;
    
    const movieListEl = document.getElementById('movie-list');
    const progressContainer = document.getElementById('browse-progress');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    
    // Show progress bar
    progressContainer.classList.remove('hidden');
    movieListEl.innerHTML = '';
    
    const totalSearches = Math.min(comprehensiveSearchTerms.length, 50); // Limit to 50 searches
    const movieMap = new Map(); // To avoid duplicates
    
    try {
        for (let i = 0; i < totalSearches && browseAllActive; i++) {
            const searchTerm = comprehensiveSearchTerms[i];
            browseAllProgress = ((i + 1) / totalSearches) * 100;
            
            // Update progress
            progressFill.style.width = browseAllProgress + '%';
            progressText.textContent = `Loading movies... ${Math.round(browseAllProgress)}% (${movieMap.size} movies found)`;
            
            try {
                const response = await fetch(`${BASE_URL}?s=${encodeURIComponent(searchTerm)}&apikey=${API_KEY}`);
                const data = await response.json();
                
                if (data.Response === 'True' && data.Search) {
                    data.Search.forEach(movie => {
                        if (!movieMap.has(movie.imdbID)) {
                            movieMap.set(movie.imdbID, movie);
                        }
                    });
                }
                
                // Update display every 5 searches or when we have enough movies
                if ((i + 1) % 5 === 0 || movieMap.size >= 100) {
                    currentMovies = Array.from(movieMap.values());
                    await loadMovieDetails(currentMovies.slice(-20)); // Load details for recent movies
                    displayMovies(currentMovies.slice(0, 100)); // Show first 100
                }
                
                // Small delay to avoid hitting rate limits
                await new Promise(resolve => setTimeout(resolve, 100));
                
            } catch (error) {
                console.error(`Error searching for "${searchTerm}":`, error);
            }
        }
        
        // Final update
        if (browseAllActive) {
            currentMovies = Array.from(movieMap.values());
            await loadMovieDetails(currentMovies.slice(0, 50)); // Load details for first 50
            applyFilters();
            updateResultsInfo(`Browse All Movies - ${currentMovies.length} movies loaded`);
        }
        
    } catch (error) {
        console.error('Error during browse all:', error);
        movieListEl.innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-circle"></i>
                <h3>Error Loading Movies</h3>
                <p>There was an error loading movies. Please try again.</p>
                <button onclick="loadRandomPopularMovies()" class="apply-filters-btn" style="margin-top: 15px;">
                    <i class="fas fa-random"></i> Load Random Movies Instead
                </button>
            </div>`;
    } finally {
        browseAllActive = false;
        progressContainer.classList.add('hidden');
    }
}

function stopBrowseAll() {
    browseAllActive = false;
    const progressContainer = document.getElementById('browse-progress');
    progressContainer.classList.add('hidden');
    
    if (currentMovies.length > 0) {
        applyFilters();
        updateResultsInfo(`Browse stopped - ${currentMovies.length} movies loaded`);
    } else {
        loadRandomPopularMovies();
    }
}

// Initialize range slider
function initializeRangeSlider() {
    updateRatingRange();
    updateSliderVisual();
}

function updateRatingRange() {
    const minSlider = document.getElementById('min-rating');
    const maxSlider = document.getElementById('max-rating');
    const display = document.getElementById('rating-range-display');
    
    let minVal = parseInt(minSlider.value);
    let maxVal = parseInt(maxSlider.value);
    
    // Ensure min doesn't exceed max
    if (minVal >= maxVal) {
        if (minSlider === document.activeElement) {
            maxVal = minVal + 5;
            maxSlider.value = maxVal;
        } else {
            minVal = maxVal - 5;
            minSlider.value = minVal;
        }
    }
    
    // Update display (convert to 1.0-10.0 scale)
    const minDisplay = (minVal / 10).toFixed(1);
    const maxDisplay = (maxVal / 10).toFixed(1);
    display.textContent = `${minDisplay} to ${maxDisplay}`;
    
    // Update visual slider
    updateSliderVisual();
    
    // Auto-apply filters if we have movies loaded
    if (currentMovies.length > 0) {
        applyFilters();
    }
}

function updateSliderVisual() {
    const minSlider = document.getElementById('min-rating');
    const maxSlider = document.getElementById('max-rating');
    const sliderRange = document.getElementById('slider-range');
    
    const minVal = parseInt(minSlider.value);
    const maxVal = parseInt(maxSlider.value);
    const minPercent = ((minVal - 10) / (100 - 10)) * 100;
    const maxPercent = ((maxVal - 10) / (100 - 10)) * 100;
    
    sliderRange.style.left = minPercent + '%';
    sliderRange.style.width = (maxPercent - minPercent) + '%';
}

async function searchMovies(event) {
    if (!event || event.key === 'Enter') {
        const searchTerm = document.getElementById('movie-search').value.trim();
        if (!searchTerm) {
            loadRandomPopularMovies();
            return;
        }

        const movieListEl = document.getElementById('movie-list');
        movieListEl.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Searching OMDb for movies...</div>';

        try {
            const response = await fetch(`${BASE_URL}?s=${encodeURIComponent(searchTerm)}&apikey=${API_KEY}`);
            const data = await response.json();
            
            if (data.Response === 'True' && data.Search) {
                currentMovies = data.Search;
                await loadMovieDetails(currentMovies);
                applyFilters();
                updateResultsInfo(`Search results for "${searchTerm}"`);
            } else {
                movieListEl.innerHTML = `
                    <div class="error">
                        <i class="fas fa-exclamation-triangle"></i> 
                        <h3>No movies found for "${searchTerm}"</h3>
                        <p>Try different keywords like "Batman", "Marvel", or "Disney"</p>
                        <button onclick="browseAllMovies()" class="apply-filters-btn" style="margin-top: 15px;">
                            <i class="fas fa-globe"></i> Browse All Movies Instead
                        </button>
                    </div>`;
                updateResultsInfo('No results found');
            }
        } catch (error) {
            console.error('Error fetching movies:', error);
            movieListEl.innerHTML = `
                <div class="error">
                    <i class="fas fa-exclamation-circle"></i> 
                    <h3>Connection Error</h3>
                    <p>Please check your internet connection and try again.</p>
                    <button onclick="loadRandomPopularMovies()" class="apply-filters-btn" style="margin-top: 15px;">
                        <i class="fas fa-retry"></i> Try Again
                    </button>
                </div>`;
        }
    }
}

async function loadRandomPopularMovies() {
    const movieListEl = document.getElementById('movie-list');
    movieListEl.innerHTML = '<div class="loading"><i class="fas fa-fire fa-spin"></i> Loading popular movies...</div>';
    
    try {
        // Get random popular search term
        const randomSearch = popularSearches[Math.floor(Math.random() * popularSearches.length)];
        const response = await fetch(`${BASE_URL}?s=${randomSearch}&apikey=${API_KEY}`);
        const data = await response.json();
        
        if (data.Response === 'True' && data.Search) {
            currentMovies = data.Search;
            await loadMovieDetails(currentMovies);
            applyFilters();
            updateResultsInfo(`Popular "${randomSearch}" Movies`);
        } else {
            // Try a different search if first one fails
            await loadFallbackMovies();
        }
    } catch (error) {
        console.error('Error fetching popular movies:', error);
        await loadFallbackMovies();
    }
}

async function loadFallbackMovies() {
    const movieListEl = document.getElementById('movie-list');
    
    // Try multiple searches until we get results
    for (const searchTerm of popularSearches) {
        try {
            const response = await fetch(`${BASE_URL}?s=${searchTerm}&apikey=${API_KEY}`);
            const data = await response.json();
            
            if (data.Response === 'True' && data.Search) {
                currentMovies = data.Search;
                await loadMovieDetails(currentMovies);
                applyFilters();
                updateResultsInfo(`Popular "${searchTerm}" Movies`);
                return;
            }
        } catch (error) {
            continue;
        }
    }
    
    // If all fails, show fallback message
    movieListEl.innerHTML = `
        <div class="welcome-message">
            <i class="fas fa-search" style="font-size: 48px; color: #007bff; margin-bottom: 20px;"></i>
            <h2>Welcome to Movie Browser!</h2>
            <p>Search for your favorite movies using the search bar above.</p>
            <p><strong>Try searching:</strong> "Batman", "Marvel", "Star Wars", "Disney"</p>
            <button onclick="browseAllMovies()" class="apply-filters-btn" style="margin-top: 20px;">
                <i class="fas fa-globe"></i> Browse All Movies
            </button>
        </div>`;
}

async function loadMovieDetails(movies) {
    // Load detailed info for rating filtering (only for movies we don't have details for)
    const detailPromises = movies.slice(0, 30).map(async (movie) => { // Limit to 30 to avoid too many requests
        if (!allMovieDetails[movie.imdbID]) {
            try {
                const response = await fetch(`${BASE_URL}?i=${movie.imdbID}&apikey=${API_KEY}&plot=full`);
                const details = await response.json();
                if (details.Response === 'True') {
                    allMovieDetails[movie.imdbID] = details;
                    return details;
                }
            } catch (error) {
                console.error(`Error fetching details for movie ${movie.imdbID}:`, error);
            }
        }
        return allMovieDetails[movie.imdbID] || movie;
    });
    
    await Promise.all(detailPromises);
}

function applyFilters() {
    if (currentMovies.length === 0) return;
    
    const typeFilter = document.getElementById('type-filter').value;
    const genreFilter = document.getElementById('genre-filter').value;
    const yearFilter = document.getElementById('year-filter').value;
    const sortFilter = document.getElementById('sort-filter').value;
    const limitFilter = parseInt(document.getElementById('limit-filter').value);
    
    // Get rating range values
    const minRating = parseInt(document.getElementById('min-rating').value) / 10; // Convert to 1-10 scale
    const maxRating = parseInt(document.getElementById('max-rating').value) / 10;
    
    let filteredMovies = [...currentMovies];
    
    // Apply type filter
    if (typeFilter) {
        filteredMovies = filteredMovies.filter(movie => movie.Type === typeFilter);
    }
    
    // Apply genre filter
    if (genreFilter) {
        filteredMovies = filteredMovies.filter(movie => {
            const details = allMovieDetails[movie.imdbID];
            const genres = details?.Genre || '';
            return genres.toLowerCase().includes(genreFilter.toLowerCase());
        });
    }
    
    // Apply year range filter
    if (yearFilter) {
        const [startYear, endYear] = yearFilter.split('-').map(Number);
        filteredMovies = filteredMovies.filter(movie => {
            const movieYear = parseInt(movie.Year);
            return movieYear >= startYear && movieYear <= endYear;
        });
    }
    
    // Apply rating filter
    filteredMovies = filteredMovies.filter(movie => {
        const details = allMovieDetails[movie.imdbID];
        const rating = details?.imdbRating ? parseFloat(details.imdbRating) : 0;
        
        // If rating is N/A or 0, include it only if min rating is very low
        if (rating === 0) {
            return minRating <= 1.0;
        }
        
        return rating >= minRating && rating <= maxRating;
    });
    
    // Apply sorting
    switch (sortFilter) {
        case 'rating':
            filteredMovies.sort((a, b) => {
                const ratingA = allMovieDetails[a.imdbID]?.imdbRating ? parseFloat(allMovieDetails[a.imdbID].imdbRating) : 0;
                const ratingB = allMovieDetails[b.imdbID]?.imdbRating ? parseFloat(allMovieDetails[b.imdbID].imdbRating) : 0;
                return ratingB - ratingA;
            });
            break;
        case 'name_asc':
            filteredMovies.sort((a, b) => a.Title.localeCompare(b.Title));
            break;
        case 'name_desc':
            filteredMovies.sort((a, b) => b.Title.localeCompare(a.Title));
            break;
        case 'year_desc':
            filteredMovies.sort((a, b) => parseInt(b.Year) - parseInt(a.Year));
            break;
        case 'year_asc':
            filteredMovies.sort((a, b) => parseInt(a.Year) - parseInt(b.Year));
            break;
        // 'relevance' keeps original order
    }
    
    // Apply limit
    const limitedMovies = filteredMovies.slice(0, limitFilter);
    
    // Display results
    displayMovies(limitedMovies);
    updateResultsInfo('', limitedMovies.length, currentMovies.length);
}

function displayMovies(movies) {
    const movieListEl = document.getElementById('movie-list');
    
    if (movies.length === 0) {
        movieListEl.innerHTML = `
            <div class="error">
                <i class="fas fa-filter"></i> 
                <h3>No movies match your filters</h3>
                <p>Try adjusting your filters or browse all movies to see more options.</p>
                <div style="margin-top: 15px;">
                    <button onclick="clearFilters()" class="clear-filters-btn">
                        <i class="fas fa-undo"></i> Reset Filters
                    </button>
                    <button onclick="browseAllMovies()" class="apply-filters-btn" style="margin-left: 10px;">
                        <i class="fas fa-globe"></i> Browse All Movies
                    </button>
                </div>
            </div>`;
        return;
    }
    
    movieListEl.innerHTML = movies.map(movie => movieHTML(movie)).join('');
}

function updateResultsInfo(searchText = '', filtered = 0, total = 0) {
    const resultsInfo = document.getElementById('results-info');
    
    if (searchText) {
        resultsInfo.innerHTML = `
            <div class="results-summary">
                <i class="fas fa-info-circle"></i> 
                <strong>${searchText}</strong>
                ${filtered > 0 ? ` - Showing ${filtered} of ${total} movies` : ''}
            </div>`;
    } else if (filtered > 0) {
        resultsInfo.innerHTML = `
            <div class="results-summary">
                <i class="fas fa-check-circle"></i> 
                Showing <strong>${filtered}</strong> of <strong>${total}</strong> movies
            </div>`;
    } else {
        resultsInfo.innerHTML = '';
    }
}

function clearFilters() {
    // Reset all filter controls to default
    document.getElementById('type-filter').value = '';
    document.getElementById('genre-filter').value = '';
    document.getElementById('year-filter').value = '';
    document.getElementById('sort-filter').value = 'relevance';
    document.getElementById('limit-filter').value = '20';
    
    // Reset rating range sliders
    document.getElementById('min-rating').value = 10;
    document.getElementById('max-rating').value = 100;
    
    // Clear search
    document.getElementById('movie-search').value = '';
    
    // Update displays
    updateRatingRange();
    
    // Reload popular movies
    loadRandomPopularMovies();
}

function showMovieDetails(movieId) {
    localStorage.setItem('movieId', movieId);
    window.location.href = './movie.html';
}

function generateStarRating(rating) {
    const numRating = parseFloat(rating);
    if (isNaN(numRating)) return '<span class="no-rating">No Rating</span>';
    
    const maxStars = 5;
    const starRating = (numRating / 10) * maxStars; // Convert 10-point to 5-star
    const fullStars = Math.floor(starRating);
    const hasHalfStar = starRating - fullStars >= 0.5;
    const emptyStars = maxStars - fullStars - (hasHalfStar ? 1 : 0);
    
    let starsHTML = '';
    
    for (let i = 0; i < fullStars; i++) {
        starsHTML += '<i class="fas fa-star star-filled"></i>';
    }
    
    if (hasHalfStar) {
        starsHTML += '<i class="fas fa-star-half-alt star-filled"></i>';
    }
    
    for (let i = 0; i < emptyStars; i++) {
        starsHTML += '<i class="far fa-star star-empty"></i>';
    }
    
    return starsHTML;
}

function generateUserRating(movieId, currentRating = 0) {
    const userRating = userRatings[movieId] || currentRating;
    let starsHTML = '<div class="user-rating" data-movie-id="' + movieId + '">';
    
    for (let i = 1; i <= 5; i++) {
        const starClass = i <= userRating ? 'fas fa-star user-star-filled' : 'far fa-star user-star-empty';
        starsHTML += `<i class="${starClass} user-star" data-rating="${i}" onclick="rateMovie('${movieId}', ${i})"></i>`;
    }
    
    starsHTML += '</div>';
    return starsHTML;
}

function rateMovie(movieId, rating) {
    userRatings[movieId] = rating;
    
    // Save to localStorage
    localStorage.setItem('userRatings', JSON.stringify(userRatings));
    
    const ratingElement = document.querySelector(`[data-movie-id="${movieId}"]`);
    if (ratingElement) {
        const stars = ratingElement.querySelectorAll('.user-star');
        stars.forEach((star, index) => {
            const starRating = index + 1;
            if (starRating <= rating) {
                star.className = 'fas fa-star user-star-filled user-star';
            } else {
                star.className = 'far fa-star user-star-empty user-star';
            }
        });
    }
    
    showRatingFeedback(rating);
}

function showRatingFeedback(rating) {
    const messages = {
        1: 'Terrible! 😢',
        2: 'Poor 😕',
        3: 'Okay 😐',
        4: 'Good! 😊',
        5: 'Excellent! 🌟'
    };
    
    const feedback = document.createElement('div');
    feedback.className = 'rating-feedback';
    feedback.textContent = messages[rating];
    document.body.appendChild(feedback);
    
    setTimeout(() => {
        feedback.remove();
    }, 2000);
}

function movieHTML(movie) {
    const details = allMovieDetails[movie.imdbID];
    const imdbRating = details?.imdbRating || 'N/A';
    const imdbStars = generateStarRating(imdbRating);
    const userStars = generateUserRating(movie.imdbID);
    const posterUrl = movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/300x450?text=No+Poster+Available';
    const genres = details?.Genre || 'Unknown';
    
    return `
    <div class="user">
        <div class="user-card">
            <div class="user-card__container">
                <div class="poster-container" onclick="showMovieDetails('${movie.imdbID}')">
                    <img src="${posterUrl}" 
                         alt="${movie.Title}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 8px;">
                </div>
                <h3 onclick="showMovieDetails('${movie.imdbID}')">
                    <i class="fas fa-film"></i> ${movie.Title}
                </h3>
                <p><i class="fas fa-calendar"></i> <b>Year:</b> ${movie.Year}</p>
                <p><i class="fas fa-tag"></i> <b>Type:</b> ${movie.Type}</p>
                <p><i class="fas fa-masks-theater"></i> <b>Genre:</b> ${genres.length > 30 ? genres.substring(0, 30) + '...' : genres}</p>
                
                <div class="rating-section">
                    <div class="tmdb-rating">
                        <span class="rating-label">IMDb:</span>
                        <span class="stars">${imdbStars}</span>
                        <span class="rating-number">${imdbRating}/10</span>
                    </div>
                    
                    <div class="user-rating-section">
                        <span class="rating-label">Your Rating:</span>
                        ${userStars}
                    </div>
                </div>
                
                <p><i class="fas fa-id-badge"></i> <b>ID:</b> ${movie.imdbID}</p>
            </div>
        </div>
    </div>
    `;
}

// Initialize everything when page loads
document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    initializeRangeSlider();
    loadRandomPopularMovies(); // Load movies automatically on page load
});