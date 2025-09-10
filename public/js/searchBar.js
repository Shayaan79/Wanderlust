document.addEventListener("DOMContentLoaded", () => {
    const searchForm = document.getElementById("searchForm");
    const searchInput = document.getElementById("searchInput");
    const listingsContainer = document.querySelector(".row.row-cols-lg-6");
    const clearBtn = document.getElementById("clearBtn");

    searchForm.addEventListener("submit", function(event){
      event.preventDefault();
      const searchTerm = searchInput.value;
      if(searchTerm){
        fetchSearchResults(searchTerm);
      }
    });

    function fetchSearchResults(query){
      listingsContainer.innerHTML = `<div class="loading">
                                      <i class="fa-solid fa-spinner fa-spin"></i> Searching...
                                    </div>`;

      fetch(`/listings/api/search?q=${query}`)
        .then(response => {
          if(!response.ok){
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.json();
        })
        .then(data => {
          updateListingsDisplay(data.listings);
        })
        .catch(error => {
          console.error("Error fetching search results: ", error);
          listingsContainer.innerHTML = `
                                        <div class="error">
                                          <i class="fa-solid fa-exclamation-triangle"></i>
                                          <h3>Something went wrong</h3>
                                          <p>Please try again later.</p>
                                        </div>
                                      `;
        });
    }

    function updateListingsDisplay(listings){
      let html = "";

      if(!listings || listings.length === 0){
        listingsContainer.innerHTML = `
          <div class="center-wrapper">
            <div class="no-results">
                <i class="fa-solid fa-search"></i>
                <h3>No results found</h3>
                <p>Try searching with different keywords or check your spelling.</p>
            </div>
          </div>
        `;
        return;
      }

      listings.forEach(listing => {
        let avgRating = 0;
        if(listing.reviews && listing.reviews.length > 0){
            let total = 0;
            for(let review of listing.reviews){
                total += review.rating;
            }
            avgRating = total/listing.reviews.length;
        }
        html += `
                <a href="/listings/${listing._id}" class="listing-link">
                    <div class="card col listing-card">
                        <img src="${listing.image.url}" class="card-img-top" alt="listing_image" style="height: 11rem;">
                        <div class="card-img-overlay"></div>
                        <div class="card-body">
                            <p class="card-text plus-jakarta-sans-font">
                                <b>${listing.title}</b> <br/>
                                <span class="listing-price">&#8377;${listing.price.toLocaleString("en-IN")} for 1 night &middot; ★ ${avgRating.toFixed(2)}</span>
                                <i class="tax-info listing-price"> &nbsp; &nbsp; +18% GST</i>
                            </p>
                        </div>
                    </div>
                </a>
            `;
      });

      listingsContainer.innerHTML = html;
    }

    let searchTimeout;

    searchInput.addEventListener("input", function() {

      if (this.value.length > 0) {
          clearBtn.style.display = "flex";
      } else {
          clearBtn.style.display = "none";
      }

      const searchTerm = this.value;

      clearTimeout(searchTimeout);

      if (searchTerm.length === 0 || searchTerm === "" || searchTerm === "Search destinations") {
        fetchAllListings();
        document.getElementById("searchSuggestions").style.display = "none";
        return;
      }

      searchTimeout = setTimeout(() => {
        if(searchTerm.length >= 2){
          fetchSearchResults(searchTerm);
          
          fetch(`/listings/api/suggestions?q=${encodeURIComponent(searchTerm)}`)
            .then(response => response.json())
            .then(data => {
              showSearchSuggestions(data.suggestions);
            })
            .catch(err => {
              console.error("Error fetching suggestions: ", err);
            });

        } else if(searchTerm.length === 0){
          fetchAllListings();
          document.getElementById("searchSuggestions").style.display = "none";
        }
      }, 300);
    });

    clearBtn.addEventListener("click", function() {
      searchInput.value = "";
      clearBtn.style.display = "none";
      fetchAllListings();
      document.getElementById("searchSuggestions").style.display = "none";
      searchInput.focus();
    });

    function fetchAllListings(){
      fetch("/listings/api")
        .then(response => response.json())
        .then(data => {
          updateListingsDisplay(data.listings);
        })
        .catch(error => {
            console.error("Error fetching all listings:", error);
        });
    }

    const suggestionsContainer = document.getElementById("searchSuggestions");
    
    function showSearchSuggestions(suggestions){

      if(suggestions.length === 0){
        suggestionsContainer.style.display = "none";
        return;
      }

      let html = "";
      suggestions.forEach(suggestion => {
        html += `<div class="suggestion-item" data-suggestion="${suggestion}">${suggestion}</div>`;
      });

      suggestionsContainer.innerHTML = html;
      suggestionsContainer.style.display = "block";
    }

    suggestionsContainer.addEventListener("click", function(event){
      const clickedElement = event.target;

      if(clickedElement.classList.contains("suggestion-item")){
        const suggestion = clickedElement.dataset.suggestion;

        searchInput.value = suggestion;
        suggestionsContainer.style.display = "none";
        fetchSearchResults(suggestion);
      }
    });
    
    document.addEventListener("click", function(event){
      if(!event.target.closest(".search-suggestions") && !event.target.closest("#searchInput")){
        document.getElementById("searchSuggestions").style.display = "none";
      }
    });

    const taxSwitch = document.getElementById("switchCheckDefault");
    if(taxSwitch.checked) {
        const taxInfo = document.getElementsByClassName("tax-info");
        for(let info of taxInfo){
            info.style.display = "inline";
        }
    }
});