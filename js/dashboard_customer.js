// Customer Dashboard Logic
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

  // Load and display loans
  await loadCustomerLoans(user.email);
});

// Load customer loans
async function loadCustomerLoans(userEmail) {
  try {
    const result = await api.listLoans(userEmail);
    
    if (result.success) {
      const loans = result.loans;
      const activeLoans = loans.filter(l => l.status === 'Approved').length;
      const pendingLoans = loans.filter(l => l.status === 'Pending').length;
      
      // Update stats
      document.getElementById('activeLoans').textContent = activeLoans;
      document.getElementById('pendingLoans').textContent = pendingLoans;
      document.getElementById('totalLoans').textContent = loans.length;
      
      // Display loans list
      displayLoansList(loans);
    }
  } catch (error) {
    console.error('Error loading loans:', error);
    document.getElementById('loansList').innerHTML = '<p style="color: #dc2626;">Error loading loans. Please try again.</p>';
  }
}

// Display loans list
function displayLoansList(loans) {
  const loansListEl = document.getElementById('loansList');
  
  if (loans.length === 0) {
    loansListEl.innerHTML = '<p style="color: #64748b;">No loan requests yet. <a href="loan_form.html">Apply for a loan</a> to get started.</p>';
    return;
  }
  
  loansListEl.innerHTML = loans.map(loan => `
    <div class="loan-card" style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 15px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
        <div>
          <h4 style="margin: 0; color: #1e293b;">Loan #${loan.id}</h4>
          <p style="margin: 5px 0; color: #64748b; font-size: 14px;">${loan.purpose}</p>
        </div>
        <span style="padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 500; 
          background: ${loan.status === 'Approved' ? '#d1fae5' : loan.status === 'Rejected' ? '#fee2e2' : '#fef3c7'};
          color: ${loan.status === 'Approved' ? '#065f46' : loan.status === 'Rejected' ? '#991b1b' : '#92400e'};">
          ${loan.status}
        </span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 15px;">
        <div>
          <small style="color: #64748b;">Amount</small>
          <p style="margin: 5px 0; font-weight: 500;">$${loan.amount.toLocaleString()}</p>
        </div>
        <div>
          <small style="color: #64748b;">Duration</small>
          <p style="margin: 5px 0; font-weight: 500;">${loan.duration} months</p>
        </div>
        <div>
          <small style="color: #64748b;">Monthly Payment</small>
          <p style="margin: 5px 0; font-weight: 500;">$${loan.monthlyInstallment?.toFixed(2) || 'N/A'}</p>
        </div>
        <div>
          <small style="color: #64748b;">Created</small>
          <p style="margin: 5px 0; font-weight: 500;">${new Date(loan.createdAt).toLocaleDateString()}</p>
        </div>
      </div>
    </div>
  `).join('');
}

