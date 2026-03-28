import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import './ExpenseTracker.css';

const CATEGORIES = [
  { id: 'Food', label: 'Food & Dining', icon: '🍔', color: '#ff7675' },
  { id: 'Utilities', label: 'Bills & Utilities', icon: '💡', color: '#74b9ff' },
  { id: 'Transport', label: 'Transportation', icon: '🚗', color: '#ffeaa7' },
  { id: 'Entertainment', label: 'Entertainment', icon: '🍿', color: '#a29bfe' },
  { id: 'Shopping', label: 'Shopping', icon: '🛍️', color: '#fd79a8' },
  { id: 'Health', label: 'Health & Fitness', icon: '🏥', color: '#55efc4' },
  { id: 'Software', label: 'Software & Tech', icon: '💻', color: '#0984e3' }
];

const EXCHANGE_RATES = { 'USD': 1, 'INR': 83.50, 'EUR': 0.92, 'GBP': 0.79 };
const CURRENCIES = Object.keys(EXCHANGE_RATES);

const getLocalYYYYMMDD = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function ExpenseTracker() {
  const [registeredUser, setRegisteredUser] = useState(() => JSON.parse(localStorage.getItem('harsh_db_user')));
  const [currentUser, setCurrentUser] = useState(null); 
  
  const [authName, setAuthName] = useState('');
  const [authPin, setAuthPin] = useState('');
  const [authCurrency, setAuthCurrency] = useState('INR');
  const [loginError, setLoginError] = useState('');

  const [expenses, setExpenses] = useState(() => JSON.parse(localStorage.getItem('harsh_expenses')) || []);
  const [income, setIncome] = useState(() => parseFloat(localStorage.getItem('harsh_income')) || 0);
  
  const [showCalendar, setShowCalendar] = useState(false);
  const [showMonthEnd, setShowMonthEnd] = useState(false);
  const [showEditBudget, setShowEditBudget] = useState(false);
  const [newBudgetVal, setNewBudgetVal] = useState('');

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [expenseCurrency, setExpenseCurrency] = useState('');
  
  const titleInputRef = useRef(null);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('harsh_expenses', JSON.stringify(expenses));
      localStorage.setItem('harsh_income', income.toString());
    }
  }, [expenses, income, currentUser]);

  const handleAuth = (e) => {
    e.preventDefault();
    setLoginError('');

    if (!registeredUser) {
      const newUser = { name: authName.trim(), pin: authPin, baseCurrency: authCurrency };
      localStorage.setItem('harsh_db_user', JSON.stringify(newUser));
      setRegisteredUser(newUser);
      setCurrentUser(newUser);
      setExpenseCurrency(authCurrency);
    } else {
      if (authName.trim().toLowerCase() === registeredUser.name.toLowerCase() && authPin === registeredUser.pin) {
        setCurrentUser(registeredUser);
        setExpenseCurrency(registeredUser.baseCurrency);
      } else {
        setLoginError('Incorrect Name or PIN. Access Denied.');
      }
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthName('');
    setAuthPin('');
  };

  const convertToBase = (amt, fromCurrency) => {
    if (!currentUser) return amt;
    const inUSD = amt / EXCHANGE_RATES[fromCurrency];
    return inUSD * EXCHANGE_RATES[currentUser.baseCurrency];
  };

  const totalExpenseInBase = useMemo(() => {
    return expenses.reduce((sum, item) => sum + convertToBase(item.amount, item.currency), 0);
  }, [expenses, currentUser]);

  const balance = income - totalExpenseInBase;
  const spendingPercentage = income > 0 ? (totalExpenseInBase / income) * 100 : 0;

  const getSmartMessage = () => {
    if (income === 0) return "💡 Set your monthly budget to unlock insights!";
    if (spendingPercentage >= 100) return "🚨 Alert: You have exceeded your budget!";
    if (spendingPercentage >= 80) return "⚠️ Careful: You've spent most of your budget.";
    if (spendingPercentage >= 50) return "📊 You're halfway through your budget.";
    if (expenses.length === 0) return "🌱 Great start! Keep those expenses low.";
    return "✅ Looking good! Your finances are healthy.";
  };

  const handleAddExpense = useCallback((e) => {
    e.preventDefault();
    if (!title.trim() || !amount) return;

    const newExpense = {
      id: Date.now(),
      title,
      amount: parseFloat(amount),
      category,
      currency: expenseCurrency,
      date: getLocalYYYYMMDD(new Date()) 
    };

    setExpenses(prev => [newExpense, ...prev]);
    setTitle('');
    setAmount('');
    titleInputRef.current?.focus();
  }, [title, amount, category, expenseCurrency]);

  const handleEditBudget = (e) => {
    e.preventDefault();
    setIncome(parseFloat(newBudgetVal || 0));
    setNewBudgetVal('');
    setShowEditBudget(false);
  };

  // --- RESTORED: Chart Data Calculation ---
  const generateChartData = () => {
    const categoryTotals = {};
    expenses.forEach(exp => {
      const converted = convertToBase(exp.amount, exp.currency);
      categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + converted;
    });
    // Sort highest to lowest
    return Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  };

  const renderCalendar = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const blanks = Array.from({ length: firstDay }, (_, i) => <div key={`blank-${i}`} className="cal-day empty"></div>);
    
    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const dateString = getLocalYYYYMMDD(new Date(year, month, dayNum));
      
      const spentToday = expenses.some(exp => exp.date === dateString);
      const isToday = dayNum === today.getDate();

      return (
        <div key={dayNum} className={`cal-day ${spentToday ? 'spent' : 'saved'} ${isToday ? 'today' : ''}`}>
          <span className="day-num">{dayNum}</span>
          {spentToday && <span className="dot"></span>}
        </div>
      );
    });

    return [...blanks, ...days];
  };

  if (!currentUser) {
    return (
      <div className="auth-container">
        <div className="auth-card glass-effect">
          <h2>{registeredUser ? 'Welcome Back' : 'Create Account'}</h2>
          <p>{registeredUser ? 'Enter your credentials to access your vault.' : 'Set up your secure financial dashboard.'}</p>
          
          <form onSubmit={handleAuth}>
            <input type="text" placeholder="Your Name" value={authName} onChange={e => setAuthName(e.target.value)} required />
            <input type="password" placeholder="Your PIN (e.g. 1234)" value={authPin} onChange={e => setAuthPin(e.target.value)} required />
            
            {!registeredUser && (
              <select value={authCurrency} onChange={e => setAuthCurrency(e.target.value)}>
                {CURRENCIES.map(c => <option key={c} value={c}>Base Currency: {c}</option>)}
              </select>
            )}
            
            {loginError && <div className="error-msg">{loginError}</div>}
            
            <button type="submit" className="primary-btn">{registeredUser ? 'Login' : 'Create Vault'}</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="tracker-wrapper">
      <div className="tracker-card glass-effect">
        
        <div className="top-nav">
          <div className="user-info">
            <span className="avatar">👤</span>
            <span className="greeting">Hi, {currentUser.name}</span>
          </div>
          <div className="nav-actions">
            <button onClick={() => setShowCalendar(true)}>📅 Calendar</button>
            <button onClick={() => setShowMonthEnd(true)}>📊 Month End</button>
            <button onClick={handleLogout} className="logout-btn">🔒</button>
          </div>
        </div>

        <header className="tracker-header">
          <div className="financial-overview">
            <div className="box income-box">
              <label>Monthly Budget ({currentUser.baseCurrency})</label>
              <div className="income-display">
                <h2>{currentUser.baseCurrency} {income.toLocaleString('en-US', {minimumFractionDigits: 2})}</h2>
                <button className="icon-btn edit-btn" onClick={() => { setNewBudgetVal(income); setShowEditBudget(true); }} title="Edit Budget">✏️</button>
              </div>
            </div>
            
            <div className="box balance-box">
              <label>Remaining Balance</label>
              <h2 className={balance < 0 ? 'danger' : 'success'}>
                {currentUser.baseCurrency} {balance.toLocaleString('en-US', {minimumFractionDigits: 2})}
              </h2>
            </div>
          </div>
          
          <div className="smart-message">
            {getSmartMessage()}
          </div>
        </header>

        <main className="tracker-main">
          <section className="form-section">
            <form onSubmit={handleAddExpense} className="expense-form">
              <input type="text" ref={titleInputRef} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What did you buy?" className="modern-input" />
              
              <div className="multi-input-row">
                <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Price" className="modern-input amount-input" />
                <select value={expenseCurrency} onChange={(e) => setExpenseCurrency(e.target.value)} className="modern-select curr-select">
                  {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="modern-select cat-select">
                  {CATEGORIES.map(cat => <option key={cat.id} value={cat.id}>{cat.icon} {cat.id}</option>)}
                </select>
              </div>
              
              <button type="submit" className="primary-btn">Add Expense</button>
            </form>
          </section>

          <section className="list-section">
            <div className="list-header">
              <h3>Transactions</h3>
              <span>Total Spent: {currentUser.baseCurrency} {totalExpenseInBase.toLocaleString('en-US', {maximumFractionDigits: 0})}</span>
            </div>
            <ul className="expense-list">
              {expenses.map((expense) => {
                const catData = CATEGORIES.find(c => c.id === expense.category);
                const isForeign = expense.currency !== currentUser.baseCurrency;
                
                return (
                  <li key={expense.id} className="expense-item slide-in">
                    <div className="expense-info">
                      <span className="expense-icon" style={{background: `${catData?.color}33`}}>{catData?.icon}</span>
                      <div className="expense-details">
                        <strong>{expense.title}</strong>
                        <span className="category-text">
                          {expense.date} {isForeign && `(Original: ${expense.currency} ${expense.amount})`}
                        </span>
                      </div>
                    </div>
                    <div className="expense-action">
                      <span className="expense-amount">
                        -{currentUser.baseCurrency} {convertToBase(expense.amount, expense.currency).toFixed(2)}
                      </span>
                      <button onClick={() => setExpenses(prev => prev.filter(e => e.id !== expense.id))} className="delete-btn">✕</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </main>
      </div>

      {showEditBudget && (
        <div className="modal-overlay" onClick={() => setShowEditBudget(false)}>
          <div className="mini-modal" onClick={e => e.stopPropagation()}>
            <h3>Edit Monthly Budget</h3>
            <p>Update your total available funds for the month.</p>
            <form onSubmit={handleEditBudget}>
              <input type="number" value={newBudgetVal} onChange={e => setNewBudgetVal(e.target.value)} placeholder={`New total in ${currentUser.baseCurrency}`} autoFocus/>
              <button type="submit" className="primary-btn">Save Changes</button>
            </form>
          </div>
        </div>
      )}

      {showCalendar && (
        <div className="modal-overlay" onClick={() => setShowCalendar(false)}>
          <div className="calendar-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
              <button onClick={() => setShowCalendar(false)} className="close-btn">✕</button>
            </div>
            <div className="cal-weekdays"><span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span></div>
            <div className="cal-grid">{renderCalendar()}</div>
            <div className="cal-legend">
              <span><span className="dot red"></span> Expense Logged</span>
              <span><span className="dot green"></span> No Spending</span>
            </div>
          </div>
        </div>
      )}

      {/* --- RESTORED: Month End Chart View --- */}
      {showMonthEnd && (
        <div className="modal-overlay" onClick={() => setShowMonthEnd(false)}>
          <div className="chart-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>End of Month Review</h3>
              <button onClick={() => setShowMonthEnd(false)} className="close-btn">✕</button>
            </div>
            
            <div className="bar-chart-container">
              {generateChartData().length === 0 ? <p className="empty-chart">No data to chart yet. Start spending!</p> : 
                generateChartData().map(([catId, amount]) => {
                  const cat = CATEGORIES.find(c => c.id === catId);
                  const percentage = totalExpenseInBase > 0 ? Math.min((amount / totalExpenseInBase) * 100, 100) : 0;
                  return (
                    <div key={catId} className="bar-row">
                      <span className="bar-label">{cat?.icon} {catId}</span>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${percentage}%`, background: cat?.color }}></div>
                      </div>
                      <span className="bar-amt">{currentUser.baseCurrency} {amount.toFixed(0)}</span>
                    </div>
                  );
                })
              }
            </div>

            <div className="month-end-actions">
              <button onClick={() => { setExpenses([]); setShowMonthEnd(false); }} className="danger-btn">Wipe Data & Start Fresh</button>
            </div>
          </div>
        </div>
      )}
      
      <div className="watermark">Created By Harshvardhan</div>
    </div>
  );
}

