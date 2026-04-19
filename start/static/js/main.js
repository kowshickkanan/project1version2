document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('searchForm');
    const resultsList = document.getElementById('resultsList');
    const resultsCount = document.getElementById('resultsCount');
    const searchBtn = document.getElementById('searchBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const emptyState = document.getElementById('emptyState');
    
    let currentResults = [];

    searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // UI Preparation
        searchBtn.disabled = true;
        searchBtn.innerHTML = '<div class="spinner"></div> Searching...';
        resultsList.innerHTML = '';
        emptyState.style.display = 'none';
        downloadBtn.style.display = 'none';
        
        const formData = new FormData(searchForm);
        const data = Object.fromEntries(formData.entries());

        try {
            const response = await fetch('/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (result.success) {
                currentResults = result.results;
                displayResults(result.results);
                resultsCount.innerHTML = `Found <span>${result.count}</span> Leads`;
                downloadBtn.style.display = result.count > 0 ? 'block' : 'none';
            } else {
                alert('Error: ' + (result.error || 'Unknown error occurred'));
                showEmptyState('Something went wrong. Please try again.');
            }
        } catch (error) {
            console.error('Search error:', error);
            alert('Failed to connect to server.');
            showEmptyState('Could not reach the server.');
        } finally {
            searchBtn.disabled = false;
            searchBtn.innerHTML = 'Scan for Leads';
        }
    });

    function displayResults(results) {
        if (results.length === 0) {
            showEmptyState('No results found for this area.');
            return;
        }

        results.forEach((item, index) => {
            const resultItem = document.createElement('div');
            resultItem.className = 'result-item';
            resultItem.style.animationDelay = `${index * 0.1}s`;
            
            resultItem.innerHTML = `
                <div class="result-info">
                    <div class="result-name">${item.name}</div>
                    <div class="result-phone">
                        <i class="fas fa-phone-alt"></i>
                        ${item.phone}
                    </div>
                    <div class="result-meta">${item.address}</div>
                </div>
                <div class="result-stats">
                    ${item.rating !== 'N/A' ? `<div class="rating">★ ${item.rating}</div>` : ''}
                    <div class="result-meta">${item.reviews} reviews</div>
                </div>
            `;
            
            resultsList.appendChild(resultItem);
        });
    }

    function showEmptyState(message) {
        emptyState.style.display = 'flex';
        emptyState.querySelector('p').textContent = message;
    }

    downloadBtn.addEventListener('click', async () => {
        if (currentResults.length === 0) return;

        downloadBtn.disabled = true;
        downloadBtn.textContent = 'Generating...';

        try {
            const response = await fetch('/download', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ results: currentResults })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `leads_${new Date().getTime()}.xlsx`;
                document.body.appendChild(a);
                a.click();
                a.remove();
            } else {
                alert('Failed to generate Excel file.');
            }
        } catch (error) {
            console.error('Download error:', error);
            alert('Error downloading file.');
        } finally {
            downloadBtn.disabled = false;
            downloadBtn.textContent = 'Download Excel';
        }
    });
});
