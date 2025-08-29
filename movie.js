// OMDb API configuration - Using your actual API key!
const API_KEY = '5aacd197'; // Your real OMDb API key
const BASE_URL = 'https://www.omdbapi.com/';

// User ratings storage (persistent)
let userRatings = JSON.parse(localStorage.getItem('userRatings') || '{}');

const movieDetailsEl = document.getElementById('movie-details');
const movieId = localStorage.getItem('movieId');

// Initialize theme on page load
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.body.setAttribute('data-theme', savedTheme);
}

async function onSearchChange(event) {
    if (event.key === 'Enter') {
        const searchId = event.target.value.trim();
        if (searchId) {
            await renderMovieDetails(searchId);
        }
    }
}

async function renderMovieDetails(imdbId) {
    try {
        movieDetailsEl.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading movie details from OMDb...</div>';
        
        const response = await fetch(`${BASE_URL}?i=${imdbId}&apikey=${API_KEY}&plot=full`);
        const movieData = await response.json();
        
        if (movieData.Response === 'True') {
            movieDetailsEl.innerHTML = movieDetailsHTML(movieData);
        } else {
            movieDetailsEl.innerHTML = `
                <div class="error">
                    <i class="fas fa-exclamation-triangle"></i> 
                    <h3>Movie not found: ${movieData.Error}</h3>
                    <p>Please check the IMDb ID format (e.g., tt1234567)</p>
                    <button onclick="goBackToMovies()" class="apply-filters-btn" style="margin-top: 15px;">
                        <i class="fas fa-arrow-left"></i> Back to Movies
                    </button>
                </div>`;
        }
    } catch (error) {
        console.error('Error fetching movie details:', error);
        movieDetailsEl.innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-circle"></i> 
                <h3>Connection Error</h3>
                <p>Error loading movie details. Please try again.</p>
                <button onclick="renderMovieDetails('${imdbId}')" class="clear-filters-btn" style="margin-top: 15px;">
                    <i class="fas fa-retry"></i> Try Again
                </button>
                <button onclick="goBackToMovies()" class="apply-filters-btn" style="margin-top: 15px; margin-left: 10px;">
                    <i class="fas fa-arrow-left"></i> Back to Movies
                </button>
            </div>`;
    }
}

function goBackToMovies() {
    window.location.href = './index.html';
}

function generateStarRating(rating) {
    const numRating = parseFloat(rating);
    if (isNaN(numRating)) return '<span class="no-rating">No Rating Available</span>';
    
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

function generateLargeUserRating(movieId, currentRating = 0) {
    const userRating = userRatings[movieId] || currentRating;
    let starsHTML = '<div class="large-user-rating" data-movie-id="' + movieId + '">';
    
    for (let i = 1; i <= 5; i++) {
        const starClass = i <= userRating ? 'fas fa-star large-user-star-filled' : 'far fa-star large-user-star-empty';
        starsHTML += `<i class="${starClass} large-user-star" data-rating="${i}" onclick="rateMovieDetails('${movieId}', ${i})"></i>`;
    }
    
    starsHTML += `<span class="user-rating-text">${userRating > 0 ? `You rated: ${userRating}/5` : 'Click to rate'}</span>`;
    starsHTML += '</div>';
    return starsHTML;
}

function rateMovieDetails(movieId, rating) {
    userRatings[movieId] = rating;
    
    // Save to localStorage
    localStorage.setItem('userRatings', JSON.stringify(userRatings));
    
    // Update the stars display
    const ratingElement = document.querySelector(`[data-movie-id="${movieId}"]`);
    if (ratingElement) {
        const stars = ratingElement.querySelectorAll('.large-user-star');
        stars.forEach((star, index) => {
            const starRating = index + 1;
            if (starRating <= rating) {
                star.className = 'fas fa-star large-user-star-filled large-user-star';
            } else {
                star.className = 'far fa-star large-user-star-empty large-user-star';
            }
        });
        
        // Update text
        const textElement = ratingElement.querySelector('.user-rating-text');
        if (textElement) {
            textElement.textContent = `You rated: ${rating}/5`;
        }
    }
    
    // Show feedback
    showDetailedRatingFeedback(rating);
}

function showDetailedRatingFeedback(rating) {
    const messages = {
        1: '⭐ Terrible - Not worth watching',
        2: '⭐⭐ Poor - Had major issues',
        3: '⭐⭐⭐ Okay - Watchable but nothing special',
        4: '⭐⭐⭐⭐ Good - Enjoyed it!',
        5: '⭐⭐⭐⭐⭐ Excellent - Loved it!'
    };
    
    const feedback = document.createElement('div');
    feedback.className = 'detailed-rating-feedback';
    feedback.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <strong>Rating Saved!</strong><br>
        ${messages[rating]}
    `;
    document.body.appendChild(feedback);
    
    setTimeout(() => {
        feedback.remove();
    }, 3000);
}

function formatRuntimeAndGenre(movie) {
    const runtime = movie.Runtime !== 'N/A' ? movie.Runtime : 'Unknown';
    const genre = movie.Genre !== 'N/A' ? movie.Genre : 'Unknown';
    return { runtime, genre };
}

function formatBoxOffice(boxOffice) {
    if (boxOffice === 'N/A' || !boxOffice) return 'Unknown';
    return boxOffice;
}

function formatValue(value) {
    return value && value !== 'N/A' ? value : 'Unknown';
}

function movieDetailsHTML(movie) {
    const { runtime, genre } = formatRuntimeAndGenre(movie);
    const imdbStars = generateStarRating(movie.imdbRating);
    const userRatingSection = generateLargeUserRating(movie.imdbID);
    const posterUrl = movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/300x450?text=No+Poster+Available';
    const boxOffice = formatBoxOffice(movie.BoxOffice);
    
    return `
    <div class="movie-detail-card">
        <div class="movie-poster">
            <img src="${posterUrl}" 
                 alt="${movie.Title}" style="max-width: 300px; border-radius: 10px;">
        </div>
        <div class="movie-info">
            <h1><i class="fas fa-film"></i> ${movie.Title} (${movie.Year})</h1>
            
            <!-- Rating Section -->
            <div class="detailed-rating-section">
                <div class="official-rating">
                    <h3><i class="fas fa-chart-line"></i> Official Ratings</h3>
                    <div class="rating-display">
                        <span class="rating-label">IMDb Rating:</span>
                        <span class="stars large-stars">${imdbStars}</span>
                        <span class="rating-number">${movie.imdbRating}/10</span>
                        <span class="vote-count">${movie.imdbVotes ? `(${movie.imdbVotes} votes)` : ''}</span>
                    </div>
                    ${movie.Ratings && movie.Ratings.length > 0 ? `
                        <div class="additional-ratings">
                            <h4><i class="fas fa-star-half-alt"></i> Other Ratings</h4>
                            ${movie.Ratings.map(rating => 
                                `<div class="rating-item">
                                    <strong>${rating.Source}:</strong> ${rating.Value}
                                </div>`
                            ).join('')}
                        </div>
                    ` : ''}
                </div>
                
                <div class="your-rating">
                    <h3><i class="fas fa-user"></i> Your Rating</h3>
                    ${userRatingSection}
                </div>
            </div>
            
            <div class="movie-meta">
                <p><i class="fas fa-user-tie"></i> <strong>Director:</strong> ${formatValue(movie.Director)}</p>
                <p><i class="fas fa-users"></i> <strong>Cast:</strong> ${formatValue(movie.Actors)}</p>
                <p><i class="fas fa-pen"></i> <strong>Writer:</strong> ${formatValue(movie.Writer)}</p>
                <p><i class="fas fa-tags"></i> <strong>Genre:</strong> ${genre}</p>
                <p><i class="fas fa-clock"></i> <strong>Runtime:</strong> ${runtime}</p>
                <p><i class="fas fa-certificate"></i> <strong>Rating:</strong> ${formatValue(movie.Rated)}</p>
                <p><i class="fas fa-calendar-day"></i> <strong>Released:</strong> ${formatValue(movie.Released)}</p>
                <p><i class="fas fa-language"></i> <strong>Language:</strong> ${formatValue(movie.Language)}</p>
                <p><i class="fas fa-globe"></i> <strong>Country:</strong> ${formatValue(movie.Country)}</p>
                <p><i class="fas fa-dollar-sign"></i> <strong>Box Office:</strong> ${boxOffice}</p>
            </div>
            
            <div class="movie-plot">
                <h3><i class="fas fa-book-open"></i> Plot Summary</h3>
                <p>${formatValue(movie.Plot)}</p>
            </div>
            
            <div class="movie-awards">
                <h3><i class="fas fa-trophy"></i> Awards & Recognition</h3>
                <p>${formatValue(movie.Awards)}</p>
            </div>
            
            <div class="movie-technical">
                <h3><i class="fas fa-info-circle"></i> Technical Details</h3>
                <div class="technical-grid">
                    <p><strong><i class="fas fa-building"></i> Production:</strong> ${formatValue(movie.Production)}</p>
                    <p><strong><i class="fas fa-compact-disc"></i> DVD Release:</strong> ${formatValue(movie.DVD)}</p>
                    <p><strong><i class="fas fa-link"></i> Website:</strong> ${movie.Website && movie.Website !== 'N/A' ? 
                        `<a href="${movie.Website}" target="_blank" rel="noopener noreferrer">Official Site</a>` : 'N/A'}</p>
                    <p><strong><i class="fas fa-id-badge"></i> IMDb ID:</strong> ${movie.imdbID}</p>
                    <p><strong><i class="fas fa-film"></i> Type:</strong> ${formatValue(movie.Type)}</p>
                    <p><strong><i class="fas fa-database"></i> Metascore:</strong> ${formatValue(movie.Metascore)}</p>
                </div>
            </div>

            <!-- Action Buttons -->
            <div class="movie-actions" style="margin-top: 30px; text-align: center;">
                <button onclick="goBackToMovies()" class="apply-filters-btn">
                    <i class="fas fa-arrow-left"></i> Back to Movies
                </button>
                ${movie.imdbID ? `
                    <a href="https://www.imdb.com/title/${movie.imdbID}/" target="_blank" rel="noopener noreferrer">
                        <button class="clear-filters-btn" style="margin-left: 15px;">
                            <i class="fas fa-external-link-alt"></i> View on IMDb
                        </button>
                    </a>
                ` : ''}
            </div>
        </div>
    </div>
    `;
}

// Load movie details when page loads
document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    
    if (movieId) {
        renderMovieDetails(movieId);
    } else {
        movieDetailsEl.innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-triangle"></i> 
                <h3>No movie selected</h3>
                <p>Please go back and select a movie to see its details.</p>
                <button onclick="goBackToMovies()" class="apply-filters-btn" style="margin-top: 15px;">
                    <i class="fas fa-arrow-left"></i> Back to Movies
                </button>
            </div>`;
    }
});