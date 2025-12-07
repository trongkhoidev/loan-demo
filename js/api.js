// Mock API Layer for Blockchain Loan Platform
// Simulates backend API endpoints using localStorage and JSON files

class MockAPI {
  constructor() {
    this.usersKey = 'mockUsers';
    this.loansKey = 'mockLoans';
    this.initStorage();
  }

  // Initialize storage with default data if empty
  async initStorage() {
    // Always try to load from mockUsers.json to ensure we have the latest data
    // This ensures all users from the file are available
    try {
      const res = await fetch('./data/mockUsers.json');
      if (res.ok) {
        const data = await res.json();
        // Merge with existing users in localStorage (keep newly registered users)
        const existingData = this.getUsers();
        const existingUsers = existingData.users || [];
        
        // Create a map of existing users by email (excluding those from mockUsers.json)
        const mockUserEmails = new Set(data.users.map(u => u.email.toLowerCase()));
        const newUsers = existingUsers.filter(u => !mockUserEmails.has(u.email.toLowerCase()));
        
        // Combine: mockUsers.json users + newly registered users
        const mergedUsers = {
          users: [...data.users, ...newUsers]
        };
        
        localStorage.setItem(this.usersKey, JSON.stringify(mergedUsers));
        console.log('Loaded users from mockUsers.json:', data.users.length, 'Total users:', mergedUsers.users.length);
      } else {
        throw new Error('Failed to fetch mockUsers.json');
      }
    } catch (error) {
      console.warn('Could not load mockUsers.json:', error);
      // Only use fallback if localStorage is also empty
      if (!localStorage.getItem(this.usersKey)) {
        const defaultUsers = {
          users: [
            { email: "user@mail.com", password: "123456", role: "customer", name: "Nguyen Van A" },
            { email: "admin1@mail.com", password: "admin", role: "admin", name: "Admin Team" }
          ]
        };
        localStorage.setItem(this.usersKey, JSON.stringify(defaultUsers));
      }
    }

    if (!localStorage.getItem(this.loansKey)) {
      const defaultLoans = { loans: [] };
      localStorage.setItem(this.loansKey, JSON.stringify(defaultLoans));
    }
  }

  // Get users from storage
  getUsers() {
    const data = localStorage.getItem(this.usersKey);
    return data ? JSON.parse(data) : { users: [] };
  }

  // Get loans from storage
  getLoans() {
    const data = localStorage.getItem(this.loansKey);
    return data ? JSON.parse(data) : { loans: [] };
  }

  // Save users to storage
  saveUsers(usersData) {
    localStorage.setItem(this.usersKey, JSON.stringify(usersData));
  }

  // Save loans to storage
  saveLoans(loansData) {
    localStorage.setItem(this.loansKey, JSON.stringify(loansData));
  }

  // API: Register new user
  async register(userData) {
    const usersData = this.getUsers();
    
    // Check if user already exists
    if (usersData.users.find(u => u.email === userData.email)) {
      return { success: false, message: "Email already registered" };
    }

    // Add new user with hashed password
    // Password is already hashed by auth.js, but we ensure it's stored correctly
    const newUser = {
      email: userData.email,
      password: userData.password, // Already hashed by auth.js
      role: userData.role || "customer",
      name: userData.name
    };

    usersData.users.push(newUser);
    this.saveUsers(usersData);
    
    // Return success with user info (without password)
    const { password: _, ...userWithoutPassword } = newUser;
    return { 
      success: true, 
      message: "Registration successful",
      user: userWithoutPassword
    };
  }

  // Hash function (same as auth.js)
  hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  }

  // API: Login
  async login(email, plainPassword, hashedPassword = null) {
    // Ensure storage is initialized and synced with mockUsers.json
    await this.initStorage();
    
    const usersData = this.getUsers();
    
    // Debug: Check if users are loaded
    if (!usersData || !usersData.users || usersData.users.length === 0) {
      console.error('No users found in storage');
      return { success: false, message: "No users found. Please refresh the page." };
    }
    
    // Find user by email (case-insensitive and trimmed)
    const normalizedEmail = email.trim().toLowerCase();
    const user = usersData.users.find(u => {
      const userEmail = (u.email || '').trim().toLowerCase();
      return userEmail === normalizedEmail;
    });
    
    if (!user) {
      console.log('User not found:', normalizedEmail);
      console.log('Available users:', usersData.users.map(u => u.email));
      return { success: false, message: "Invalid email or password" };
    }

    const storedPassword = String(user.password || '').trim();
    const inputPassword = String(plainPassword || '').trim();
    let passwordMatch = false;
    
    // Try multiple comparison methods for maximum compatibility:
    // 1. Direct plain text comparison (for existing mockUsers.json)
    // This is the primary method for mockUsers.json which has plain text passwords
    if (storedPassword === inputPassword) {
      passwordMatch = true;
    }
    
    // 2. Hashed password comparison (for newly registered users)
    if (!passwordMatch) {
      const hashToCompare = hashedPassword || this.hashPassword(inputPassword);
      if (storedPassword === hashToCompare) {
        passwordMatch = true;
      }
    }

    if (passwordMatch) {
      const { password: _, ...userWithoutPassword } = user;
      return { 
        success: true, 
        user: userWithoutPassword,
        message: "Login successful" 
      };
    }

    return { success: false, message: "Invalid email or password" };
  }

  // API: Logout
  async logout() {
    return { success: true, message: "Logged out successfully" };
  }

  // API: Create loan request
  async createLoan(loanData) {
    try {
      const loansData = this.getLoans();
      const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
      
      if (!user || !user.email) {
        return { success: false, message: "User not authenticated" };
      }
      
      const newLoan = {
        id: Date.now(), // Simple ID generation
        userId: user.email,
        userName: user.name,
        amount: parseFloat(loanData.amount),
        duration: parseInt(loanData.duration),
        purpose: loanData.purpose,
        collateralType: loanData.collateralType || "",
        collateralValue: loanData.collateralValue || "",
        collateralId: loanData.collateralId || null,
        assetOwnership: loanData.assetOwnership || "",
        interestRate: loanData.interestRate || 0.1,
        apr: loanData.apr || loanData.interestRate || 0.1,
        interest: loanData.interest || 0,
        totalPayable: loanData.totalPayable || 0,
        monthlyInstallment: loanData.monthlyInstallment || 0,
        collateralVerified: loanData.collateralVerified || false,
        unsecured: loanData.unsecured || false,
        status: "Pending",
        createdAt: new Date().toISOString()
      };

      loansData.loans.push(newLoan);
      this.saveLoans(loansData);

      return { success: true, loan: newLoan, message: "Loan request submitted successfully" };
    } catch (error) {
      console.error('Error creating loan:', error);
      return { success: false, message: "Failed to create loan: " + error.message };
    }
  }

  // API: List loans
  async listLoans(userEmail = null) {
    const loansData = this.getLoans();
    
    if (userEmail) {
      // Filter by user email
      return { 
        success: true, 
        loans: loansData.loans.filter(loan => loan.userId === userEmail) 
      };
    }
    
    return { success: true, loans: loansData.loans };
  }
}

// Export singleton instance
const api = new MockAPI();

