// Loan Request Module - Redesigned with Collateral-First Flow
// Handles loan form validation, calculation, and submission

// Collateral Database
let collateralDatabase = null;

// Common collateral types not in database (for "Other" option)
const commonCollateralTypes = [
  { name: "Boat", category: "vehicle", minValue: 10000, maxValue: 500000, ltv: 0.6, keywords: ["boat", "yacht", "sailboat", "motorboat"] },
  { name: "RV / Motorhome", category: "vehicle", minValue: 15000, maxValue: 300000, ltv: 0.65, keywords: ["rv", "motorhome", "camper", "recreational vehicle"] },
  { name: "Motorcycle", category: "vehicle", minValue: 3000, maxValue: 50000, ltv: 0.7, keywords: ["motorcycle", "bike", "scooter"] },
  { name: "Art Collection", category: "valuables", minValue: 10000, maxValue: 1000000, ltv: 0.4, keywords: ["art", "painting", "sculpture", "collection"] },
  { name: "Antiques", category: "valuables", minValue: 5000, maxValue: 200000, ltv: 0.35, keywords: ["antique", "vintage", "collectible"] },
  { name: "Electronics / Equipment", category: "equipment", minValue: 5000, maxValue: 100000, ltv: 0.5, keywords: ["electronics", "computer", "server", "equipment"] },
  { name: "Inventory", category: "business", minValue: 10000, maxValue: 500000, ltv: 0.5, keywords: ["inventory", "stock", "goods", "merchandise"] },
  { name: "Future Income", category: "business", minValue: 20000, maxValue: 500000, ltv: 0.6, keywords: ["income", "salary", "contract", "future"] }
];

// Load collateral database
async function loadCollateralDatabase() {
  if (collateralDatabase) return collateralDatabase;
  
  try {
    const response = await fetch('../data/collateralDatabase.json');
    collateralDatabase = await response.json();
    return collateralDatabase;
  } catch (error) {
    console.error('Error loading collateral database:', error);
    return { collaterals: [] };
  }
}

// Get collateral suggestion based on user input
function getCollateralSuggestions(input) {
  if (!input || input.length < 2) return [];
  
  const inputLower = input.toLowerCase();
  const suggestions = [];
  
  // Check database collaterals
  if (collateralDatabase?.collaterals) {
    collateralDatabase.collaterals.forEach(collateral => {
      const matchScore = calculateMatchScore(inputLower, collateral.type, collateral.description, collateral.example);
      if (matchScore > 0) {
        suggestions.push({
          ...collateral,
          matchScore,
          source: 'database'
        });
      }
    });
  }
  
  // Check common collateral types
  commonCollateralTypes.forEach(collateral => {
    const matchScore = calculateMatchScore(inputLower, collateral.name, '', '');
    if (matchScore > 0) {
      suggestions.push({
        id: `common_${collateral.name}`,
        type: collateral.name,
        category: collateral.category,
        description: collateral.name,
        minValue: collateral.minValue,
        maxValue: collateral.maxValue,
        loanToValueRatio: collateral.ltv,
        verificationLevel: 'medium',
        matchScore,
        source: 'common'
      });
    }
  });
  
  // Sort by match score
  suggestions.sort((a, b) => b.matchScore - a.matchScore);
  return suggestions.slice(0, 5); // Top 5 suggestions
}

// Calculate match score for suggestions
function calculateMatchScore(input, type, description, example) {
  let score = 0;
  const typeLower = type.toLowerCase();
  const descLower = description.toLowerCase();
  const exampleLower = example.toLowerCase();
  
  // Exact match
  if (typeLower.includes(input) || input.includes(typeLower)) {
    score += 10;
  }
  
  // Partial match in type
  if (typeLower.includes(input) || input.includes(typeLower.split(' ')[0])) {
    score += 5;
  }
  
  // Match in description
  if (descLower.includes(input)) {
    score += 3;
  }
  
  // Match in example
  if (exampleLower.includes(input)) {
    score += 2;
  }
  
  // Keyword matching
  const keywords = input.split(' ');
  keywords.forEach(keyword => {
    if (typeLower.includes(keyword)) score += 2;
    if (descLower.includes(keyword)) score += 1;
  });
  
  return score;
}

// Calculate maximum loan amount based on collateral
function calculateMaxLoanAmount(collateralId, collateralValue, isOther = false, otherCollateralData = null) {
  if (!collateralId || !collateralValue) return null;
  
  let collateral;
  
  if (isOther && otherCollateralData) {
    collateral = otherCollateralData;
  } else {
    collateral = collateralDatabase?.collaterals?.find(c => c.id === parseInt(collateralId));
  }
  
  if (!collateral) return null;
  
  const maxLoan = collateralValue * collateral.loanToValueRatio;
  return {
    maxLoan: Math.floor(maxLoan),
    ltv: collateral.loanToValueRatio,
    collateralType: collateral.type,
    minValue: collateral.minValue,
    maxValue: collateral.maxValue,
    verificationLevel: collateral.verificationLevel || 'medium'
  };
}

// More flexible and granular interest rate calculation
function calculateLoanTerms(amount, months, selectedCollateral = null) {
  // Base rate starts at 5.5% - more competitive starting point
  let baseRate = 0.055;
  
  // Granular amount-based tiers (more flexible)
  if (amount >= 200000) {
    baseRate = 0.095; // 9.5% for very large loans ($200k+)
  } else if (amount >= 150000) {
    baseRate = 0.085; // 8.5% for large loans ($150k-$199k)
  } else if (amount >= 100000) {
    baseRate = 0.080; // 8.0% for large loans ($100k-$149k)
  } else if (amount >= 75000) {
    baseRate = 0.075; // 7.5% for medium-large loans ($75k-$99k)
  } else if (amount >= 50000) {
    baseRate = 0.070; // 7.0% for medium loans ($50k-$74k)
  } else if (amount >= 35000) {
    baseRate = 0.065; // 6.5% for medium loans ($35k-$49k)
  } else if (amount >= 25000) {
    baseRate = 0.060; // 6.0% for medium loans ($25k-$34k)
  } else if (amount >= 15000) {
    baseRate = 0.057; // 5.7% for small-medium loans ($15k-$24k)
  } else if (amount >= 10000) {
    baseRate = 0.055; // 5.5% for small loans ($10k-$14k)
  } else if (amount >= 5000) {
    baseRate = 0.052; // 5.2% for small loans ($5k-$9k)
  } else {
    baseRate = 0.050; // 5.0% for very small loans (<$5k)
  }
  
  // More granular duration-based adjustments
  // Shorter = Lower, Longer = Higher
  if (months <= 3) {
    baseRate = baseRate * 0.65; // 35% discount for very short term
  } else if (months <= 6) {
    baseRate = baseRate * 0.75; // 25% discount for short term
  } else if (months <= 9) {
    baseRate = baseRate * 0.85; // 15% discount
  } else if (months <= 12) {
    baseRate = baseRate * 0.90; // 10% discount
  } else if (months <= 15) {
    baseRate = baseRate * 0.95; // 5% discount
  } else if (months <= 18) {
    baseRate = baseRate * 1.0; // Standard rate
  } else if (months <= 21) {
    baseRate = baseRate * 1.08; // 8% premium
  } else if (months <= 24) {
    baseRate = baseRate * 1.15; // 15% premium
  } else if (months <= 27) {
    baseRate = baseRate * 1.22; // 22% premium
  } else if (months <= 30) {
    baseRate = baseRate * 1.28; // 28% premium
  } else {
    baseRate = baseRate * 1.35; // 35% premium for very long term
  }
  
  // Apply collateral discount if verified collateral is selected
  if (selectedCollateral && selectedCollateral.verified) {
    const verificationLevel = selectedCollateral.verificationLevel || 'medium';
    if (verificationLevel === 'high') {
      baseRate = baseRate * 0.92; // 8% discount for high-verification collateral
    } else if (verificationLevel === 'medium') {
      baseRate = baseRate * 0.96; // 4% discount for medium-verification
    } else {
      baseRate = baseRate * 0.98; // 2% discount for low-verification
    }
  } else if (!selectedCollateral) {
    // Unsecured loan - add premium
    baseRate = baseRate * 1.15; // 15% premium for unsecured loans
  }
  
  // Ensure minimum rate of 3.5%
  baseRate = Math.max(0.035, baseRate);
  
  // Calculate interest (annual rate applied to term)
  const interest = amount * baseRate * (months / 12);
  const totalPayable = amount + interest;
  const monthlyInstallment = totalPayable / months;
  
  return {
    interestRate: baseRate,
    interest: interest,
    totalPayable: totalPayable,
    monthlyInstallment: monthlyInstallment,
    apr: baseRate // Annual Percentage Rate (same as interest rate)
  };
}

// Format currency
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(amount);
}

// Format percentage
function formatPercentage(rate) {
  return (rate * 100).toFixed(2) + '%';
}

// Update calculation preview with new collateral system
function updateCalculationPreview(amount, months, selectedCollateralId = null, collateralValue = null, isOther = false, otherCollateralData = null) {
  const emptyPreview = document.getElementById('emptyPreview');
  const calculationPreview = document.getElementById('calculationPreview');
  
  if (!amount || !months || amount <= 0 || months <= 0) {
    if (calculationPreview) calculationPreview.style.display = 'none';
    if (emptyPreview) emptyPreview.style.display = 'block';
    return;
  }

  // Get selected collateral data
  let selectedCollateral = null;
  let maxLoanInfo = null;
  
  if (selectedCollateralId && collateralValue) {
    maxLoanInfo = calculateMaxLoanAmount(selectedCollateralId, parseFloat(collateralValue), isOther, otherCollateralData);
    if (maxLoanInfo) {
      const collateral = isOther ? otherCollateralData : 
                        collateralDatabase?.collaterals?.find(c => c.id === parseInt(selectedCollateralId));
      
      if (collateral) {
        selectedCollateral = {
          id: selectedCollateralId,
          type: collateral.type,
          verified: true,
          verificationLevel: maxLoanInfo.verificationLevel || 'medium'
        };
        
        // Show collateral summary in preview
        updateCollateralSummary(collateral, parseFloat(collateralValue), maxLoanInfo);
      }
    }
  } else {
    // Unsecured loan
    document.getElementById('previewCollateralSummary').style.display = 'none';
  }

  const terms = calculateLoanTerms(parseFloat(amount), parseInt(months), selectedCollateral);
  
  // Update preview elements
  if (document.getElementById('previewRate')) {
    document.getElementById('previewRate').textContent = formatPercentage(terms.interestRate);
  }
  if (document.getElementById('previewAPR')) {
    document.getElementById('previewAPR').textContent = formatPercentage(terms.apr);
  }
  if (document.getElementById('previewInterest')) {
    document.getElementById('previewInterest').textContent = formatCurrency(terms.interest);
  }
  if (document.getElementById('previewTotal')) {
    document.getElementById('previewTotal').textContent = formatCurrency(terms.totalPayable);
  }
  if (document.getElementById('previewMonthly')) {
    document.getElementById('previewMonthly').textContent = formatCurrency(terms.monthlyInstallment);
  }
  if (document.getElementById('previewPayments')) {
    document.getElementById('previewPayments').textContent = `${months} payments`;
  }
  if (document.getElementById('previewPrincipal')) {
    document.getElementById('previewPrincipal').textContent = formatCurrency(parseFloat(amount));
  }
  if (document.getElementById('previewInterest2')) {
    document.getElementById('previewInterest2').textContent = formatCurrency(terms.interest);
  }
  
  if (calculationPreview) calculationPreview.style.display = 'block';
  if (emptyPreview) emptyPreview.style.display = 'none';
}

// Update collateral summary in preview
function updateCollateralSummary(collateral, value, maxLoanInfo) {
  const summaryEl = document.getElementById('previewCollateralSummary');
  if (!summaryEl || !maxLoanInfo) return;
  
  summaryEl.style.display = 'block';
  summaryEl.innerHTML = `
    <div class="collateral-summary-header">
      <span class="summary-icon">🏦</span>
      <div>
        <div class="summary-title">${collateral.type}</div>
        <div class="summary-value">${formatCurrency(value)}</div>
      </div>
    </div>
    <div class="collateral-summary-details">
      <div class="summary-item">
        <span>LTV:</span>
        <strong>${(maxLoanInfo.ltv * 100).toFixed(0)}%</strong>
      </div>
      <div class="summary-item">
        <span>Max Loan:</span>
        <strong>${formatCurrency(maxLoanInfo.maxLoan)}</strong>
      </div>
    </div>
  `;
}

// Validate loan form
function validateLoanForm(formData) {
  const amount = parseFloat(formData.amount);
  const duration = parseInt(formData.duration);
  
  if (!amount || amount < 100) {
    return { valid: false, message: 'Loan amount must be at least $100' };
  }
  
  if (!duration || duration < 1 || duration > 36) {
    return { valid: false, message: 'Loan duration must be between 1 and 36 months' };
  }
  
  if (!formData.purpose) {
    return { valid: false, message: 'Please select a loan purpose' };
  }
  
  // Validate collateral if provided
  if (formData.collateralId && formData.collateralValue) {
    // Check asset ownership description
    if (!formData.assetOwnership || formData.assetOwnership.trim() === '') {
      return { valid: false, message: 'Please provide asset ownership description to prove ownership' };
    }
    
    const maxLoanInfo = calculateMaxLoanAmount(
      formData.collateralId, 
      parseFloat(formData.collateralValue),
      formData.isOtherCollateral,
      formData.otherCollateralData
    );
    if (maxLoanInfo && amount > maxLoanInfo.maxLoan) {
      return { valid: false, message: `Loan amount exceeds maximum allowed (${formatCurrency(maxLoanInfo.maxLoan)}) for this collateral` };
    }
  }
  
  return { valid: true };
}

// Show message
function showLoanMessage(message, isError = false) {
  const msgElement = document.getElementById('loanMessage');
  if (msgElement) {
    msgElement.textContent = message;
    msgElement.style.color = isError ? '#dc2626' : '#059669';
    msgElement.style.display = 'block';
    
    setTimeout(() => {
      msgElement.textContent = '';
      msgElement.style.display = 'none';
    }, 5000);
  }
}

// Handle form submission
async function handleLoanSubmit(event) {
  event.preventDefault();
  
  console.log('Form submission started...');
  
  const collateralValueInput = document.getElementById('collateralValue');
  const otherCollateralInput = document.getElementById('otherCollateral');
  const assetOwnershipInput = document.getElementById('assetOwnership');
  
  // Get selected collateral from active button
  const activeCollateralBtn = document.querySelector('.collateral-btn.active');
  const selectedCollateralId = activeCollateralBtn ? activeCollateralBtn.dataset.id : null;
  
  console.log('Selected collateral ID:', selectedCollateralId);
  
  const formData = {
    amount: document.getElementById('amount').value,
    duration: document.getElementById('duration').value,
    purpose: document.getElementById('purpose').value,
    collateralId: selectedCollateralId && selectedCollateralId !== 'other' && selectedCollateralId !== 'none' ? selectedCollateralId : null,
    collateralType: activeCollateralBtn ? activeCollateralBtn.querySelector('.collateral-btn-title')?.textContent || '' : '',
    collateralValue: collateralValueInput ? collateralValueInput.value : '',
    assetOwnership: assetOwnershipInput ? assetOwnershipInput.value : '',
    isOtherCollateral: selectedCollateralId === 'other',
    otherCollateral: otherCollateralInput ? otherCollateralInput.value : '',
    noCollateral: selectedCollateralId === 'none'
  };
  
  console.log('Form data:', formData);
  
  // Get other collateral data if applicable
  if (formData.isOtherCollateral && formData.otherCollateral) {
    const suggestions = getCollateralSuggestions(formData.otherCollateral);
    if (suggestions.length > 0) {
      formData.otherCollateralData = suggestions[0]; // Use best match
    } else {
      // Default values for unrecognized collateral
      formData.otherCollateralData = {
        type: formData.otherCollateral,
        minValue: 5000,
        maxValue: 100000,
        loanToValueRatio: 0.5,
        verificationLevel: 'low'
      };
    }
  }
  
  // Validate
  const validation = validateLoanForm(formData);
  if (!validation.valid) {
    console.error('Validation failed:', validation.message);
    showLoanMessage(`❌ ${validation.message}`, true);
    return;
  }
  
  console.log('Validation passed');
  
  // Get selected collateral data
  let selectedCollateral = null;
  if (!formData.noCollateral && formData.collateralId && formData.collateralValue) {
    const collateral = formData.isOtherCollateral ? formData.otherCollateralData :
                      collateralDatabase?.collaterals?.find(c => c.id === parseInt(formData.collateralId));
    if (collateral) {
      selectedCollateral = {
        id: formData.collateralId,
        type: collateral.type,
        verified: true,
        verificationLevel: collateral.verificationLevel || 'medium'
      };
    }
  }
  
  // Calculate terms
  const amount = parseFloat(formData.amount);
  const months = parseInt(formData.duration);
  const terms = calculateLoanTerms(amount, months, selectedCollateral);
  
  // Prepare loan data
  const loanData = {
    amount: formData.amount,
    duration: formData.duration,
    purpose: formData.purpose,
    collateralType: formData.isOtherCollateral ? formData.otherCollateral : (formData.collateralType || ''),
    collateralValue: formData.collateralValue || '',
    collateralId: formData.collateralId,
    assetOwnership: formData.assetOwnership || '',
    interestRate: terms.interestRate,
    apr: terms.apr,
    interest: terms.interest,
    totalPayable: terms.totalPayable,
    monthlyInstallment: terms.monthlyInstallment,
    collateralVerified: selectedCollateral ? true : false,
    unsecured: formData.noCollateral
  };
  
  // Submit to API
  try {
    console.log('Submitting loan data:', loanData);
    const result = await api.createLoan(loanData);
    console.log('API result:', result);
    
    if (result && result.success) {
      showLoanMessage('✅ Loan request submitted successfully! Redirecting to dashboard...', false);
      setTimeout(() => {
        console.log('Redirecting to dashboard...');
        window.location.href = 'dashboard_customer.html';
      }, 2000);
    } else {
      const errorMsg = result?.message || 'Failed to submit loan request';
      console.error('API returned error:', errorMsg);
      showLoanMessage(`❌ ${errorMsg}`, true);
    }
  } catch (error) {
    console.error('Loan submission error:', error);
    showLoanMessage('❌ An error occurred. Please try again.', true);
  }
}

// Populate collateral buttons
async function populateCollateralButtons() {
  const collateralButtonsContainer = document.getElementById('collateralButtons');
  if (!collateralButtonsContainer) return;
  
  await loadCollateralDatabase();
  
  // Clear existing buttons
  collateralButtonsContainer.innerHTML = '';
  
  // Collateral icons mapping
  const collateralIcons = {
    'real_estate': '🏠',
    'vehicle': '🚗',
    'savings': '💳',
    'investment': '📈',
    'equipment': '⚙️',
    'valuables': '💎',
    'crypto': '₿',
    'business': '🏢'
  };
  
  if (collateralDatabase && collateralDatabase.collaterals) {
    collateralDatabase.collaterals.forEach(collateral => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'collateral-btn';
      button.dataset.id = collateral.id;
      button.dataset.minValue = collateral.minValue;
      button.dataset.maxValue = collateral.maxValue;
      button.dataset.ltv = collateral.loanToValueRatio;
      button.dataset.verificationLevel = collateral.verificationLevel;
      button.dataset.category = collateral.category;
      
      const icon = collateralIcons[collateral.category] || '🏦';
      
      button.innerHTML = `
        <div class="collateral-btn-icon">${icon}</div>
        <div class="collateral-btn-title">${collateral.type}</div>
        <div class="collateral-btn-desc">${collateral.description}</div>
        <div class="collateral-btn-ltv">LTV: ${(collateral.loanToValueRatio * 100).toFixed(0)}%</div>
      `;
      
      button.addEventListener('click', function() {
        handleCollateralButtonClick(this);
      });
      
      collateralButtonsContainer.appendChild(button);
    });
  }
  
  // Handle Other button
  const otherBtn = document.querySelector('.other-btn');
  if (otherBtn) {
    otherBtn.addEventListener('click', function() {
      handleCollateralButtonClick(this);
    });
  }
  
  // Handle No Collateral button
  const noCollateralBtn = document.querySelector('.no-collateral-btn');
  if (noCollateralBtn) {
    noCollateralBtn.addEventListener('click', function() {
      handleCollateralButtonClick(this);
    });
  }
}

// Handle collateral button click
function handleCollateralButtonClick(button) {
  // Remove active state from all buttons
  document.querySelectorAll('.collateral-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  
  // Add active state to clicked button
  button.classList.add('active');
  
  const collateralId = button.dataset.id;
  const otherCollateralGroup = document.getElementById('otherCollateralGroup');
  const collateralValueGroup = document.getElementById('collateralValueGroup');
  const assetOwnershipGroup = document.getElementById('assetOwnershipGroup');
  const continueBtn = document.getElementById('continueToLoanDetails');
  const collateralValueInput = document.getElementById('collateralValue');
  const assetOwnershipInput = document.getElementById('assetOwnership');
  
  if (collateralId === 'other') {
    // Show other collateral input
    otherCollateralGroup.style.display = 'block';
    collateralValueGroup.style.display = 'none';
    assetOwnershipGroup.style.display = 'none';
    continueBtn.style.display = 'none';
    // Clear other input
    if (otherCollateralInput) otherCollateralInput.value = '';
  } else if (collateralId === 'none') {
    // No collateral - unsecured loan
    otherCollateralGroup.style.display = 'none';
    collateralValueGroup.style.display = 'none';
    assetOwnershipGroup.style.display = 'none';
    continueBtn.style.display = 'block';
    proceedToLoanDetails();
    updatePreview();
  } else {
    // Selected collateral from database
    otherCollateralGroup.style.display = 'none';
    collateralValueGroup.style.display = 'block';
    assetOwnershipGroup.style.display = 'block';
    
    const minValue = parseInt(button.dataset.minValue);
    const maxValue = parseInt(button.dataset.maxValue);
    collateralValueInput.min = minValue;
    collateralValueInput.max = maxValue;
    collateralValueInput.placeholder = `Enter value between ${formatCurrency(minValue)} - ${formatCurrency(maxValue)}`;
    
    // Clear previous values
    collateralValueInput.value = '';
    if (assetOwnershipInput) assetOwnershipInput.value = '';
    
    // Store selected collateral ID
    collateralValueInput.dataset.collateralId = collateralId;
    
    updateMaxLoanDisplay(collateralId);
  }
}

// Show collateral suggestions
function showCollateralSuggestions(input) {
  const suggestionsBox = document.getElementById('collateralSuggestions');
  const suggestionsList = document.getElementById('suggestionsList');
  
  if (!input || input.length < 2) {
    suggestionsBox.style.display = 'none';
    return;
  }
  
  const suggestions = getCollateralSuggestions(input);
  
  if (suggestions.length === 0) {
    suggestionsBox.style.display = 'none';
    return;
  }
  
  suggestionsList.innerHTML = suggestions.map(suggestion => `
    <div class="suggestion-item" 
         data-type="${suggestion.type}" 
         data-id="${suggestion.id || suggestion.source + '_' + suggestion.type}"
         data-min-value="${suggestion.minValue}"
         data-max-value="${suggestion.maxValue}"
         data-ltv="${suggestion.loanToValueRatio}"
         data-verification-level="${suggestion.verificationLevel || 'medium'}">
      <div class="suggestion-name">${suggestion.type}</div>
      <div class="suggestion-details">
        <span>LTV: ${(suggestion.loanToValueRatio * 100).toFixed(0)}%</span>
        <span>Value Range: ${formatCurrency(suggestion.minValue)} - ${formatCurrency(suggestion.maxValue)}</span>
      </div>
    </div>
  `).join('');
  
  suggestionsBox.style.display = 'block';
  
  // Add click handlers
  suggestionsList.querySelectorAll('.suggestion-item').forEach(item => {
    item.addEventListener('click', function() {
      const otherInput = document.getElementById('otherCollateral');
      const collateralData = {
        id: this.dataset.id,
        type: this.dataset.type,
        minValue: parseInt(this.dataset.minValue) || 5000,
        maxValue: parseInt(this.dataset.maxValue) || 100000,
        loanToValueRatio: parseFloat(this.dataset.ltv) || 0.5,
        verificationLevel: this.dataset.verificationLevel || 'medium'
      };
      
      otherInput.value = this.dataset.type;
      suggestionsBox.style.display = 'none';
      handleOtherCollateralInput(collateralData);
    });
  });
}

// Handle other collateral input (called when user selects a suggestion)
function handleOtherCollateralInput(collateralData) {
  const collateralValueGroup = document.getElementById('collateralValueGroup');
  const assetOwnershipGroup = document.getElementById('assetOwnershipGroup');
  const collateralValueInput = document.getElementById('collateralValue');
  const continueBtn = document.getElementById('continueToLoanDetails');
  
  if (collateralData) {
    collateralValueGroup.style.display = 'block';
    assetOwnershipGroup.style.display = 'block';
    collateralValueInput.min = collateralData.minValue;
    collateralValueInput.max = collateralData.maxValue;
    collateralValueInput.placeholder = `Enter value between ${formatCurrency(collateralData.minValue)} - ${formatCurrency(collateralData.maxValue)}`;
    collateralValueInput.dataset.collateralId = 'other';
    collateralValueInput.dataset.collateralData = JSON.stringify(collateralData);
    
    // Clear values
    collateralValueInput.value = '';
    const assetOwnershipInput = document.getElementById('assetOwnership');
    if (assetOwnershipInput) assetOwnershipInput.value = '';
    
    continueBtn.style.display = 'none';
  }
}

// Update max loan display
function updateMaxLoanDisplay(collateralId, otherCollateralData = null) {
  const collateralValueInput = document.getElementById('collateralValue');
  const maxLoanDisplay = document.getElementById('maxLoanDisplay');
  const collateralInfoCard = document.getElementById('collateralInfoCard');
  
  if (!collateralValueInput || !collateralValueInput.value) {
    if (maxLoanDisplay) maxLoanDisplay.style.display = 'none';
    if (collateralInfoCard) collateralInfoCard.style.display = 'none';
    return;
  }
  
  const collateralValue = parseFloat(collateralValueInput.value);
  let maxLoanInfo;
  let collateral;
  
  if (collateralId === 'other') {
    // Get data from input dataset or parameter
    const collateralData = otherCollateralData || 
                          (collateralValueInput.dataset.collateralData ? 
                           JSON.parse(collateralValueInput.dataset.collateralData) : null);
    if (collateralData) {
      maxLoanInfo = calculateMaxLoanAmount(null, collateralValue, true, collateralData);
      collateral = collateralData;
    }
  } else if (collateralId) {
    maxLoanInfo = calculateMaxLoanAmount(collateralId, collateralValue);
    collateral = collateralDatabase?.collaterals?.find(c => c.id === parseInt(collateralId));
  }
  
  if (maxLoanInfo && collateral) {
    // Update max loan display
    if (maxLoanDisplay) {
      maxLoanDisplay.style.display = 'block';
      maxLoanDisplay.innerHTML = `
        <div class="max-loan-info">
          <span class="max-loan-label">Maximum Loan Available:</span>
          <span class="max-loan-amount">${formatCurrency(maxLoanInfo.maxLoan)}</span>
          <span class="max-loan-ltv">(LTV: ${(maxLoanInfo.ltv * 100).toFixed(0)}%)</span>
        </div>
      `;
    }
    
    // Update collateral info card
    if (collateralInfoCard) {
      collateralInfoCard.style.display = 'block';
      collateralInfoCard.innerHTML = `
        <div class="info-card-content">
          <div class="info-header">
            <span class="info-badge verified">✓ Verified</span>
            <span class="info-type">${collateral.type}</span>
          </div>
          <div class="info-details">
            <div class="info-row">
              <span>Collateral Value:</span>
              <strong>${formatCurrency(collateralValue)}</strong>
            </div>
            <div class="info-row">
              <span>Loan-to-Value:</span>
              <strong>${(maxLoanInfo.ltv * 100).toFixed(0)}%</strong>
            </div>
            <div class="info-row highlight">
              <span>Max Loan Amount:</span>
              <strong>${formatCurrency(maxLoanInfo.maxLoan)}</strong>
            </div>
          </div>
        </div>
      `;
    }
    
    // Update loan amount max
    const amountInput = document.getElementById('amount');
    if (amountInput) {
      amountInput.max = maxLoanInfo.maxLoan;
      amountInput.placeholder = `Up to ${formatCurrency(maxLoanInfo.maxLoan)}`;
      
      // Update amount suggestions
      updateAmountSuggestions(maxLoanInfo.maxLoan);
    }
  }
}

// Update amount suggestions based on max loan
function updateAmountSuggestions(maxLoan) {
  const suggestionsEl = document.getElementById('amountSuggestions');
  if (!suggestionsEl || !maxLoan) return;
  
  const suggestions = [
    maxLoan * 0.25,
    maxLoan * 0.5,
    maxLoan * 0.75,
    maxLoan
  ].filter(amt => amt >= 100).map(amt => Math.floor(amt / 100) * 100);
  
  if (suggestions.length > 0) {
    suggestionsEl.innerHTML = `
      <div class="amount-suggestions-label">Quick Select:</div>
      <div class="amount-buttons">
        ${suggestions.map(amt => `
          <button type="button" class="amount-btn" data-amount="${amt}">${formatCurrency(amt)}</button>
        `).join('')}
      </div>
    `;
    
    // Add click handlers
    suggestionsEl.querySelectorAll('.amount-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        document.getElementById('amount').value = this.dataset.amount;
        updatePreview();
      });
    });
  }
}

// Proceed to loan details step
function proceedToLoanDetails() {
  const stepCollateral = document.getElementById('stepCollateral');
  const stepLoanDetails = document.getElementById('stepLoanDetails');
  
  if (stepCollateral && stepLoanDetails) {
    stepCollateral.style.display = 'none';
    stepLoanDetails.style.display = 'block';
    
    // Update step indicators
    document.querySelectorAll('.step-indicator').forEach((indicator, index) => {
      if (index === 0) indicator.classList.remove('active');
      if (index === 1) indicator.classList.add('active');
    });
  }
}

// Go back to collateral step
function backToCollateral() {
  const stepCollateral = document.getElementById('stepCollateral');
  const stepLoanDetails = document.getElementById('stepLoanDetails');
  
  if (stepCollateral && stepLoanDetails) {
    stepLoanDetails.style.display = 'none';
    stepCollateral.style.display = 'block';
    
    // Update step indicators
    document.querySelectorAll('.step-indicator').forEach((indicator, index) => {
      if (index === 0) indicator.classList.add('active');
      if (index === 1) indicator.classList.remove('active');
    });
  }
}

// Update preview function wrapper
function updatePreview() {
  const amountInput = document.getElementById('amount');
  const durationInput = document.getElementById('duration');
  const collateralValueInput = document.getElementById('collateralValue');
  const otherCollateralInput = document.getElementById('otherCollateral');
  const activeCollateralBtn = document.querySelector('.collateral-btn.active');
  
  if (!amountInput || !durationInput) return;
  
  const amount = amountInput.value;
  const duration = durationInput.value;
  let collateralId = null;
  let collateralValue = null;
  let isOther = false;
  let otherCollateralData = null;
  
  if (activeCollateralBtn) {
    const selectedId = activeCollateralBtn.dataset.id;
    
    if (selectedId === 'other' && otherCollateralInput && otherCollateralInput.value) {
      isOther = true;
      const suggestions = getCollateralSuggestions(otherCollateralInput.value);
      if (suggestions.length > 0) {
        otherCollateralData = suggestions[0];
      }
      collateralId = 'other';
    } else if (selectedId && selectedId !== 'none' && selectedId !== 'other') {
      collateralId = selectedId;
    }
    
    if (collateralValueInput && collateralValueInput.value) {
      collateralValue = collateralValueInput.value;
    }
  }
  
  updateCalculationPreview(amount, duration, collateralId, collateralValue, isOther, otherCollateralData);
}

// Initialize loan form
document.addEventListener('DOMContentLoaded', async () => {
  // Check authentication
  const user = requireAuth();
  if (!user) {
    return;
  }
  
  // Display user name
  const userNameEl = document.getElementById('userName');
  if (userNameEl) {
    userNameEl.textContent = user.name;
  }
  
  // Initialize API
  await api.initStorage();
  
  // Load collateral database
  await loadCollateralDatabase();
  
  // Populate collateral buttons
  await populateCollateralButtons();
  
  // Get form elements
  const otherCollateralInput = document.getElementById('otherCollateral');
  const otherCollateralGroup = document.getElementById('otherCollateralGroup');
  const collateralValueInput = document.getElementById('collateralValue');
  const collateralValueGroup = document.getElementById('collateralValueGroup');
  const assetOwnershipInput = document.getElementById('assetOwnership');
  const assetOwnershipGroup = document.getElementById('assetOwnershipGroup');
  const continueBtn = document.getElementById('continueToLoanDetails');
  const amountInput = document.getElementById('amount');
  const durationInput = document.getElementById('duration');
  const durationSlider = document.getElementById('durationSlider');
  const loanForm = document.getElementById('loanForm');
  const presetButtons = document.querySelectorAll('.preset-btn');
  const backToCollateralBtn = document.getElementById('backToCollateral');
  
  // Handle continue button
  if (continueBtn) {
    continueBtn.addEventListener('click', function() {
      const selectedCollateralId = collateralValueInput?.dataset.collateralId;
      const collateralValue = collateralValueInput?.value;
      
      if (selectedCollateralId && selectedCollateralId !== 'none' && selectedCollateralId !== 'other') {
        if (!collateralValue || parseFloat(collateralValue) <= 0) {
          showLoanMessage('❌ Please enter a valid collateral value', true);
          return;
        }
        
        if (!assetOwnershipInput?.value || assetOwnershipInput.value.trim() === '') {
          showLoanMessage('❌ Please provide asset ownership description', true);
          return;
        }
      }
      
      proceedToLoanDetails();
    });
  }
  
  // Handle other collateral input with suggestions
  if (otherCollateralInput) {
    let suggestionTimeout;
    otherCollateralInput.addEventListener('input', function() {
      clearTimeout(suggestionTimeout);
      suggestionTimeout = setTimeout(() => {
        showCollateralSuggestions(this.value);
        // If user types and we have a match, show value and ownership fields
        if (this.value.length > 2) {
          const suggestions = getCollateralSuggestions(this.value);
          if (suggestions.length > 0) {
            const bestMatch = suggestions[0];
            collateralValueGroup.style.display = 'block';
            assetOwnershipGroup.style.display = 'block';
            
            collateralValueInput.min = bestMatch.minValue;
            collateralValueInput.max = bestMatch.maxValue;
            collateralValueInput.placeholder = `Enter value between ${formatCurrency(bestMatch.minValue)} - ${formatCurrency(bestMatch.maxValue)}`;
            collateralValueInput.dataset.collateralId = 'other';
            collateralValueInput.dataset.collateralData = JSON.stringify(bestMatch);
            
            // Clear values
            collateralValueInput.value = '';
            if (assetOwnershipInput) assetOwnershipInput.value = '';
          }
        }
      }, 300);
    });
    
    otherCollateralInput.addEventListener('blur', function() {
      setTimeout(() => {
        const suggestionsBox = document.getElementById('collateralSuggestions');
        if (suggestionsBox) suggestionsBox.style.display = 'none';
      }, 200);
    });
  }
  
  // Handle collateral value input
  if (collateralValueInput) {
    collateralValueInput.addEventListener('input', function() {
      const collateralId = this.dataset.collateralId;
      if (collateralId && collateralId !== 'none') {
        if (collateralId === 'other' && this.dataset.collateralData) {
          // Handle other collateral with matched data
          const collateralData = JSON.parse(this.dataset.collateralData);
          const maxLoanInfo = calculateMaxLoanAmount(null, parseFloat(this.value), true, collateralData);
          if (maxLoanInfo) {
            updateMaxLoanDisplay('other', collateralData);
          }
        } else if (collateralId !== 'other') {
          updateMaxLoanDisplay(collateralId);
        }
        
        // Show continue button when value is entered
        if (this.value && parseFloat(this.value) > 0 && assetOwnershipInput && assetOwnershipInput.value.trim()) {
          continueBtn.style.display = 'block';
        } else if (this.value && parseFloat(this.value) > 0) {
          // Show button but it will be disabled until ownership is filled
          continueBtn.style.display = 'block';
        }
      }
      updatePreview();
    });
  }
  
  // Handle asset ownership input
  if (assetOwnershipInput) {
    assetOwnershipInput.addEventListener('input', function() {
      const collateralId = collateralValueInput?.dataset.collateralId;
      if (collateralId && collateralId !== 'none') {
        // Show continue button when both value and description are entered
        if (this.value.trim() && collateralValueInput.value && parseFloat(collateralValueInput.value) > 0) {
          continueBtn.style.display = 'block';
        } else {
          continueBtn.style.display = 'none';
        }
      }
    });
  }
  
  // Duration slider sync
  if (durationSlider && durationInput) {
    durationSlider.addEventListener('input', function() {
      durationInput.value = this.value;
      updatePreview();
    });
    
    durationInput.addEventListener('input', function() {
      durationSlider.value = this.value;
      updatePreview();
    });
  }
  
  // Preset buttons
  presetButtons.forEach(btn => {
    btn.addEventListener('click', function() {
      const months = parseInt(this.dataset.months);
      durationInput.value = months;
      if (durationSlider) durationSlider.value = months;
      
      presetButtons.forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      
      updatePreview();
    });
  });
  
  // Back button
  if (backToCollateralBtn) {
    backToCollateralBtn.addEventListener('click', backToCollateral);
  }
  
  // Update calculation preview on input change
  if (amountInput) {
    amountInput.addEventListener('input', updatePreview);
  }
  if (durationInput) {
    durationInput.addEventListener('input', updatePreview);
  }
  
  // Handle form submission
  if (loanForm) {
    loanForm.addEventListener('submit', handleLoanSubmit);
  }
});
