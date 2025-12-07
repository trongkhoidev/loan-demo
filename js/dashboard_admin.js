// Admin Dashboard Logic
document.addEventListener('DOMContentLoaded', async () => {
  // Check authentication
  const user = requireAuth();
  if (!user) {
    return;
  }

  // Verify admin role
  if (user.role !== 'admin') {
    window.location.href = '../pages/error.html?reason=unauthorized';
    return;
  }

  // Display user name
  const userNameEl = document.getElementById('userName');
  if (userNameEl) {
    userNameEl.textContent = user.name;
  }

  // Initialize API
  await api.initStorage();

  // Load and display all loans
  await loadAllLoans();
});

// Load all loans
async function loadAllLoans() {
  try {
    const result = await api.listLoans(); // No filter = all loans
    
    if (result.success) {
      const loans = result.loans;
      const pendingLoans = loans.filter(l => l.status === 'Pending').length;
      const approvedLoans = loans.filter(l => l.status === 'Approved').length;
      
      // Update stats
      document.getElementById('pendingLoans').textContent = pendingLoans;
      document.getElementById('approvedLoans').textContent = approvedLoans;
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
    loansListEl.innerHTML = '<p style="color: #64748b;">No loan requests yet.</p>';
    return;
  }
  
  loansListEl.innerHTML = loans.map(loan => `
    <div class="loan-card" style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 15px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
        <div>
          <h4 style="margin: 0; color: #1e293b;">Loan #${loan.id}</h4>
          <p style="margin: 5px 0; color: #64748b; font-size: 14px;">${loan.userName} - ${loan.purpose}</p>
        </div>
        <span style="padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 500; 
          background: ${loan.status === 'Approved' ? '#d1fae5' : loan.status === 'Rejected' ? '#fee2e2' : '#fef3c7'};
          color: ${loan.status === 'Approved' ? '#065f46' : loan.status === 'Rejected' ? '#991b1b' : '#92400e'};">
          ${loan.status}
        </span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 15px;">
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
          <small style="color: #64748b;">Interest Rate</small>
          <p style="margin: 5px 0; font-weight: 500;">${(loan.interestRate * 100).toFixed(2)}%</p>
        </div>
        <div>
          <small style="color: #64748b;">Total Payable</small>
          <p style="margin: 5px 0; font-weight: 500;">$${loan.totalPayable?.toFixed(2) || 'N/A'}</p>
        </div>
        <div>
          <small style="color: #64748b;">Created</small>
          <p style="margin: 5px 0; font-weight: 500;">${new Date(loan.createdAt).toLocaleDateString()}</p>
        </div>
      </div>
      ${loan.collateral ? `<div style="margin-top: 10px;"><small style="color: #64748b;">Collateral:</small> <span style="font-size: 14px;">${loan.collateral}</span></div>` : ''}
    </div>
  `).join('');
}

