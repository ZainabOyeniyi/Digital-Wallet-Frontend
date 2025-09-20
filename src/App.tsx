import { useState } from 'react'
// import reactLogo from './assets/react.svg'
// import viteLogo from '/vite.svg'
import { Routes, Route, Link } from 'react-router-dom'
import './App.css'
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import OTPVerification from './components/OTPVerification';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import Dashboard from './pages/Dashboard';
import FundingSuccessPage from './pages/FundingSuccessPage';

function App() {
  const [count, setCount] = useState(0)

  return (
    <>


      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        < Route path="/otp" element={<OTPVerification />} />
        < Route path="/forgot-password" element={<ForgotPasswordPage />} />
        < Route path="/dashboard" element={<Dashboard />} />
        < Route path="/fund-success" element={<FundingSuccessPage />} />

      </Routes>
    </>
  )
}

export default App;