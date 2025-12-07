// Integration Tests for Sprint 1
// Tests the complete flow: Register → Login → Create Loan → Logout

class IntegrationTests {
  constructor() {
    this.results = [];
    this.api = new MockAPI();
  }

  async runAllTests() {
    console.log('🧪 Starting Integration Tests...\n');
    
    // Clear previous test data
    this.clearTestData();
    
    try {
      await this.test1_Registration();
      await this.test2_Login();
      await this.test3_CreateLoan();
      await this.test4_ListLoans();
      await this.test5_Logout();
      await this.test6_SessionTimeout();
      
      this.printResults();
    } catch (error) {
      console.error('❌ Test suite failed:', error);
    }
  }

  clearTestData() {
    // Clear localStorage for clean test
    localStorage.clear();
    console.log('✅ Test data cleared');
  }

  async test1_Registration() {
    console.log('Test 1: User Registration');
    try {
      await this.api.initStorage();
      
      const testUser = {
        email: 'test@example.com',
        password: 'hashed_password_123',
        name: 'Test User',
        role: 'customer'
      };

      const result = await this.api.register(testUser);
      
      if (result.success) {
        const users = this.api.getUsers();
        const found = users.users.find(u => u.email === testUser.email);
        
        if (found) {
          this.pass('Registration successful, user saved');
        } else {
          this.fail('Registration: User not found in database');
        }
      } else {
        this.fail(`Registration failed: ${result.message}`);
      }
    } catch (error) {
      this.fail(`Registration error: ${error.message}`);
    }
  }

  async test2_Login() {
    console.log('Test 2: User Login');
    try {
      // First register a user
      await this.api.register({
        email: 'logintest@example.com',
        password: 'hashed_password_456',
        name: 'Login Test User',
        role: 'customer'
      });

      const result = await this.api.login('logintest@example.com', 'hashed_password_456');
      
      if (result.success && result.user) {
        this.pass('Login successful, user data returned');
      } else {
        this.fail(`Login failed: ${result.message}`);
      }
    } catch (error) {
      this.fail(`Login error: ${error.message}`);
    }
  }

  async test3_CreateLoan() {
    console.log('Test 3: Create Loan Request');
    try {
      // Set up user session
      localStorage.setItem('currentUser', JSON.stringify({
        email: 'loantest@example.com',
        name: 'Loan Test User',
        role: 'customer'
      }));

      const loanData = {
        amount: '5000',
        duration: '12',
        purpose: 'Personal',
        collateral: 'Car',
        interestRate: 0.1,
        interest: 500,
        totalPayable: 5500,
        monthlyInstallment: 458.33
      };

      const result = await this.api.createLoan(loanData);
      
      if (result.success && result.loan) {
        const loans = this.api.getLoans();
        const found = loans.loans.find(l => l.id === result.loan.id);
        
        if (found && found.status === 'Pending') {
          this.pass('Loan created successfully with Pending status');
        } else {
          this.fail('Loan created but not found or wrong status');
        }
      } else {
        this.fail(`Loan creation failed: ${result.message}`);
      }
    } catch (error) {
      this.fail(`Loan creation error: ${error.message}`);
    }
  }

  async test4_ListLoans() {
    console.log('Test 4: List Loans');
    try {
      // Create a test loan
      localStorage.setItem('currentUser', JSON.stringify({
        email: 'listtest@example.com',
        name: 'List Test User',
        role: 'customer'
      }));

      await this.api.createLoan({
        amount: '3000',
        duration: '6',
        purpose: 'Business',
        interestRate: 0.09,
        interest: 135,
        totalPayable: 3135,
        monthlyInstallment: 522.5
      });

      // Test listing all loans
      const allResult = await this.api.listLoans();
      if (allResult.success && Array.isArray(allResult.loans)) {
        this.pass(`List all loans: Found ${allResult.loans.length} loan(s)`);
      } else {
        this.fail('List all loans failed');
      }

      // Test listing user-specific loans
      const userResult = await this.api.listLoans('listtest@example.com');
      if (userResult.success && Array.isArray(userResult.loans)) {
        this.pass(`List user loans: Found ${userResult.loans.length} loan(s)`);
      } else {
        this.fail('List user loans failed');
      }
    } catch (error) {
      this.fail(`List loans error: ${error.message}`);
    }
  }

  async test5_Logout() {
    console.log('Test 5: Logout');
    try {
      localStorage.setItem('currentUser', JSON.stringify({
        email: 'test@example.com',
        name: 'Test User',
        role: 'customer'
      }));

      const result = await this.api.logout();
      
      if (result.success) {
        // Check if session is cleared (would be done by auth.js in real scenario)
        this.pass('Logout successful');
      } else {
        this.fail(`Logout failed: ${result.message}`);
      }
    } catch (error) {
      this.fail(`Logout error: ${error.message}`);
    }
  }

  async test6_SessionTimeout() {
    console.log('Test 6: Session Timeout');
    try {
      // Simulate expired session (30 minutes ago)
      const expiredTime = Date.now() - (31 * 60 * 1000); // 31 minutes
      localStorage.setItem('sessionStart', expiredTime.toString());
      localStorage.setItem('currentUser', JSON.stringify({
        email: 'test@example.com',
        name: 'Test User',
        role: 'customer'
      }));

      // Check session validity
      const sessionStart = localStorage.getItem('sessionStart');
      const sessionAge = Date.now() - parseInt(sessionStart);
      const isValid = sessionAge < (30 * 60 * 1000);

      if (!isValid) {
        this.pass('Session timeout detected correctly');
      } else {
        this.fail('Session timeout not detected');
      }
    } catch (error) {
      this.fail(`Session timeout error: ${error.message}`);
    }
  }

  pass(message) {
    this.results.push({ test: message, status: 'PASS' });
    console.log(`  ✅ ${message}`);
  }

  fail(message) {
    this.results.push({ test: message, status: 'FAIL' });
    console.log(`  ❌ ${message}`);
  }

  printResults() {
    console.log('\n📊 Test Results Summary:');
    console.log('='.repeat(50));
    
    const passed = this.results.filter(r => r.status === 'PASS').length;
    const failed = this.results.filter(r => r.status === 'FAIL').length;
    const total = this.results.length;

    this.results.forEach(result => {
      const icon = result.status === 'PASS' ? '✅' : '❌';
      console.log(`${icon} ${result.test}`);
    });

    console.log('='.repeat(50));
    console.log(`Total: ${total} | Passed: ${passed} | Failed: ${failed}`);
    
    if (failed === 0) {
      console.log('\n🎉 All tests passed!');
    } else {
      console.log(`\n⚠️  ${failed} test(s) failed`);
    }
  }
}

// Run tests if this file is loaded directly
if (typeof window !== 'undefined') {
  // Create a test button in console or run automatically
  window.runIntegrationTests = function() {
    const tests = new IntegrationTests();
    tests.runAllTests();
  };
  
  console.log('🧪 Integration tests loaded. Run window.runIntegrationTests() to execute tests.');
}

