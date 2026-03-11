import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Form, Button, Alert, Image, Dropdown, Row, Col } from 'react-bootstrap';
import { FaShieldAlt, FaArrowLeft, FaGlobeAsia, FaCheckCircle, FaChartPie } from 'react-icons/fa';
import { MdOutlineEmail, MdLockOutline } from 'react-icons/md';
import api from '../api/axiosConfig';
import logo from '../assets/logo.jpg'; 
import bgImage from '../assets/bgImage.jpg'; 

const THEME_COLOR = "#66cc66";

const Login = () => {
    const { t, i18n } = useTranslation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    
    const [show2FA, setShow2FA] = useState(false);
    const [otp, setOtp] = useState('');

    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const { login } = useAuth();
    const navigate = useNavigate();

    // Focus states for custom input animation
    const [emailFocused, setEmailFocused] = useState(false);
    const [passFocused, setPassFocused] = useState(false);

    useEffect(() => {
        if (error) {
            const timer = setTimeout(() => setError(''), 5000);
            return () => clearTimeout(timer);
        }
    }, [error]);

    const changeLanguage = (lng) => i18n.changeLanguage(lng);

    // ==========================================
    // BACKEND LOGIC (UNTOUCHED)
    // ==========================================
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError(''); 

        try {
            if (show2FA) {
                try {
                    const response = await api.post('/auth/verify-2fa', { email, code: otp });
                    if (response.data.status === 'SUCCESS') {
                        const token = response.data.token;
                        localStorage.setItem('jwt_token', token); 
                        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
                        const userRes = await api.get('/api/users/me');
                        localStorage.setItem('userRole', userRes.data.role?.roleName || 'STAFF');
                        if (!userRes.data.company) {
                            window.location.href = '/setup';
                        } else {
                            window.location.href = '/dashboard';
                        }
                    } else {
                        setError('លេខកូដមិនត្រឹមត្រូវ (Invalid Code)');
                    }
                } catch (err) {
                    setError('លេខកូដមិនត្រឹមត្រូវ ឬផុតកំណត់ (Invalid or Expired Code)');
                }
            } else {
                const result = await login(email, password);
                if (result.status === '2FA_REQUIRED') {
                    setShow2FA(true);
                    setError('');
                } 
                else if (result.success) {
                    if (!result.companyId) {
                         navigate('/setup');
                    } else {
                        navigate('/dashboard'); 
                    }
                } else {
                    setError(result.message || 'អ៊ីមែល ឬ លេខសម្ងាត់មិនត្រឹមត្រូវ');
                }
            }
        } catch (err) {
            setError('មានបញ្ហាក្នុងការភ្ជាប់ (Connection Error)');
        } finally {
            setIsLoading(false);
        }
    };

    // ==========================================
    // RENDER
    // ==========================================
    return (
        <div className="vh-100 vw-100 overflow-hidden bg-white d-flex responsive-wrapper">
            <Row className="g-0 w-100 h-100">
                
                {/* =========================================
                    LEFT PANEL: BRANDING (Desktop Only)
                ========================================== */}
                <Col lg={5} xl={6} className="d-none d-lg-block position-relative overflow-hidden brand-panel">
                    <div 
                        className="position-absolute w-100 h-100 bg-image-pan"
                        style={{
                            backgroundImage: `url(${bgImage})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                        }}
                    />
                    <div 
                        className="position-absolute w-100 h-100"
                        style={{ background: `linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(31, 41, 55, 0.7) 100%)` }}
                    />
                    
                    <div className="position-absolute rounded-circle blur-blob" style={{ background: THEME_COLOR, width: '400px', height: '400px', top: '-10%', left: '-10%', opacity: 0.15 }}></div>
                    <div className="position-absolute rounded-circle blur-blob" style={{ background: '#3b82f6', width: '300px', height: '300px', bottom: '10%', right: '-5%', opacity: 0.15 }}></div>

                    <div className="position-relative h-100 d-flex flex-column justify-content-between p-5 z-2 text-white">
                        <div>
                            <Image src={logo} style={{ width: '100px', height: '100px', objectFit: 'contain' }} className="rounded-3 bg-white p-1 shadow mb-4 fade-in-up" />
                            <h1 className="display-5 mb-3 kh-moul fade-in-up stagger-1" style={{ lineHeight: '1.5' }}>
                                {t('marketing_title', 'Construction API')}
                            </h1>
                            <p className="fs-5 text-light opacity-75 pe-5 fade-in-up stagger-2" style={{ maxWidth: '500px' }}>
                                {t('marketing_subtitle', 'Manage your inventory and resources with unparalleled efficiency.')}
                            </p>
                        </div>

                        <div className="glass-feature-card p-4 rounded-4 fade-in-up stagger-3" style={{ maxWidth: '380px' }}>
                            <div className="d-flex align-items-center mb-3">
                                <div className="icon-box bg-success bg-opacity-25 text-success rounded-circle d-flex align-items-center justify-content-center me-3" style={{width: '45px', height:'45px'}}>
                                    <FaChartPie size={20} />
                                </div>
                                <div>
                                    <h6 className="mb-0 fw-bold">Live Inventory Sync</h6>
                                    <small className="text-light opacity-75">Updated seconds ago</small>
                                </div>
                            </div>
                            <div className="d-flex align-items-center text-success small fw-bold">
                                <FaCheckCircle className="me-2"/> System Status: Operational
                            </div>
                        </div>
                    </div>
                </Col>

                {/* =========================================
                    RIGHT PANEL: LOGIN FORM (Responsive)
                ========================================== */}
                <Col xs={12} lg={7} xl={6} className="d-flex flex-column position-relative right-panel-wrapper">
                    
                    {/* --- MOBILE HERO BANNER (Hidden on Desktop) --- */}
                    <div className="d-lg-none mobile-hero position-relative d-flex flex-column align-items-center justify-content-center text-white">
                        <div className="z-2 text-center fade-in-up mt-3">
                            <Image src={logo} style={{ width: '80px', height: '80px', objectFit: 'contain' }} className="rounded-4 bg-white p-2 shadow-lg mb-3" />
                            <h2 className="kh-moul fw-bold fs-4 text-shadow">{t('marketing_title', 'Construction API')}</h2>
                        </div>
                        {/* Language switcher adapted for mobile header */}
                        <div className="position-absolute top-0 end-0 p-3 z-3">
                            <Dropdown align="end">
                                <Dropdown.Toggle variant="link" className="text-white text-decoration-none rounded-pill px-2 py-1 d-flex align-items-center no-arrow glass-btn">
                                    <FaGlobeAsia className="me-2" size={16} />
                                    <span className="small fw-bold">{i18n.language === 'km' ? 'ខ្មែរ' : 'EN'}</span>
                                </Dropdown.Toggle>
                                <Dropdown.Menu className="shadow-lg border-0 rounded-4 mt-2 py-2">
                                    <Dropdown.Item onClick={() => changeLanguage('en')} className={`py-2 px-4 ${i18n.language === 'en' ? 'fw-bold text-success bg-success bg-opacity-10' : ''}`}>🇺🇸 English</Dropdown.Item>
                                    <Dropdown.Item onClick={() => changeLanguage('km')} className={`py-2 px-4 ${i18n.language === 'km' ? 'fw-bold text-success bg-success bg-opacity-10' : ''}`}>🇰🇭 ខ្មែរ</Dropdown.Item>
                                </Dropdown.Menu>
                            </Dropdown>
                        </div>
                    </div>

                    {/* --- DESKTOP TOP BAR: Language Switcher --- */}
                    <div className="d-none d-lg-flex justify-content-end p-4 position-absolute w-100 top-0 z-3">
                        <Dropdown align="end">
                            <Dropdown.Toggle variant="light" className="bg-transparent border-0 text-secondary rounded-pill px-3 py-2 d-flex align-items-center hover-bg-gray no-arrow transition-all">
                                <FaGlobeAsia className="me-2" size={18} />
                                <span className="small fw-bold">{i18n.language === 'km' ? 'ភាសាខ្មែរ' : 'English'}</span>
                            </Dropdown.Toggle>
                            <Dropdown.Menu className="shadow border-0 rounded-4 mt-2 py-2 border-gray-100">
                                <Dropdown.Item onClick={() => changeLanguage('en')} className={`py-2 px-4 ${i18n.language === 'en' ? 'fw-bold text-success bg-success bg-opacity-10' : ''}`}>🇺🇸 English</Dropdown.Item>
                                <Dropdown.Item onClick={() => changeLanguage('km')} className={`py-2 px-4 ${i18n.language === 'km' ? 'fw-bold text-success bg-success bg-opacity-10' : ''}`}>🇰🇭 ខ្មែរ</Dropdown.Item>
                            </Dropdown.Menu>
                        </Dropdown>
                    </div>

                    {/* --- FORM CONTAINER --- */}
                    <div className="flex-grow-1 d-flex align-items-center justify-content-center px-4 mobile-form-overlap">
                        <div className="form-inner-container w-100" style={{ maxWidth: '420px' }}>
                            
                            <div className="mb-5 fade-in-up">
                                <h2 className="fw-bolder text-dark kh-moul mb-2" style={{ letterSpacing: '-0.5px' }}>
                                    {show2FA ? t('login.title_2fa', 'Two-Factor Auth') : t('login.welcome_back', 'Welcome back')}
                                </h2>
                                <p className="text-secondary">
                                    {show2FA ? t('login.subtitle_2fa', 'Enter the code sent to your device.') : t('login.subtitle', 'Please enter your details to sign in.')}
                                </p>
                            </div>

                            {error && (
                                <Alert variant="danger" className="border-0 bg-danger bg-opacity-10 text-danger rounded-4 py-3 px-4 mb-4 d-flex align-items-center shake-anim">
                                    <i className="bi bi-exclamation-circle-fill me-3 fs-5"></i>
                                    <span className="fw-medium small">{error}</span>
                                </Alert>
                            )}

                            <Form onSubmit={handleSubmit}>
                                {show2FA ? (
                                    /* --- 2FA VIEW --- */
                                    <div className="slide-in-right stagger-1">
                                        <div className={`custom-input-wrapper mb-4 ${otp ? 'has-value' : ''}`}>
                                            <div className="input-icon-left text-success"><FaShieldAlt size={22}/></div>
                                            <Form.Control 
                                                type="text" 
                                                value={otp}
                                                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                                                required 
                                                autoFocus
                                                className="custom-form-control text-center"
                                                style={{ letterSpacing: '8px', fontSize: '1.5rem', fontWeight: '700' }}
                                                placeholder=" "
                                            />
                                            <label className="custom-floating-label" style={{ left: '50%', transform: 'translateX(-50%)' }}>
                                                {t('login.label_2fa', 'Security Code')}
                                            </label>
                                        </div>
                                        
                                        <Button type="submit" className="w-100 py-3 rounded-pill fw-bold border-0 shadow-btn hover-lift mb-4 custom-bg-theme transition-all" disabled={isLoading}>
                                            {isLoading ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('login.btn_verifying', 'Verifying...')}</> : t('login.btn_verify', 'Verify')}
                                        </Button>

                                        <div className="text-center">
                                            <button type="button" className="btn btn-link text-secondary text-decoration-none small fw-bold hover-text-dark transition-all d-inline-flex align-items-center back-btn" onClick={() => { setShow2FA(false); setOtp(''); setError(''); }}>
                                                <FaArrowLeft className="me-2 arrow-icon"/> {t('login.btn_back', 'Back to login')}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    /* --- NORMAL LOGIN VIEW --- */
                                    <div className="slide-in-left">
                                        <div className={`custom-input-wrapper mb-4 stagger-1 ${emailFocused || email ? 'active' : ''}`}>
                                            <div className={`input-icon-left ${emailFocused ? 'text-theme' : 'text-muted'}`}>
                                                <MdOutlineEmail size={22} />
                                            </div>
                                            <Form.Control 
                                                type="email" 
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                onFocus={() => setEmailFocused(true)}
                                                onBlur={() => setEmailFocused(false)}
                                                required 
                                                className="custom-form-control"
                                                placeholder=" " 
                                            />
                                            <label className="custom-floating-label">{t('login.email', 'Email Address')}</label>
                                        </div>

                                        <div className={`custom-input-wrapper mb-2 stagger-2 ${passFocused || password ? 'active' : ''}`}>
                                            <div className={`input-icon-left ${passFocused ? 'text-theme' : 'text-muted'}`}>
                                                <MdLockOutline size={22} />
                                            </div>
                                            <Form.Control 
                                                type="password" 
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                onFocus={() => setPassFocused(true)}
                                                onBlur={() => setPassFocused(false)}
                                                required 
                                                className="custom-form-control"
                                                placeholder=" "
                                                style={{ letterSpacing: password && !passFocused ? '2px' : 'normal' }}
                                            />
                                            <label className="custom-floating-label">{t('login.password', 'Password')}</label>
                                        </div>

                                        <div className="d-flex justify-content-end mb-4 stagger-2">
                                            <Link to="/forgot-password" className="text-decoration-none small fw-bold text-secondary hover-text-dark transition-all">
                                                {t('login.forgot_password', 'Forgot Password?')}
                                            </Link>
                                        </div>

                                        <Button type="submit" className="w-100 py-3 rounded-pill fw-bold border-0 shadow-btn hover-lift mb-4 custom-bg-theme stagger-3 transition-all" disabled={isLoading}>
                                            {isLoading ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('login.btn_logging_in', 'Logging in...')}</> : t('login.btn_login', 'Sign In')}
                                        </Button>

                                        <div className="text-center stagger-4 mt-2">
                                            <span className="text-secondary small">{t('login.register_prompt', "Don't have an account?")} </span>
                                            <Link to="/register" className="text-decoration-none small fw-bolder text-theme hover-opacity">
                                                {t('login.register', 'Register here')}
                                            </Link>
                                        </div>
                                    </div>
                                )}
                            </Form>
                        </div>
                    </div>

                    <div className="text-center py-3 bg-white z-2">
                        <small className="text-muted fw-medium" style={{ fontSize: '0.75rem' }}>{t('login.footer', '© 2026 Construction API. All rights reserved.')}</small>
                    </div>
                </Col>
            </Row>

            {/* =========================================
                CUSTOM STYLES
            ========================================== */}
            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .text-theme { color: ${THEME_COLOR} !important; }
                .custom-bg-theme { background-color: ${THEME_COLOR}; color: white; }
                .custom-bg-theme:hover:not(:disabled) { background-color: #55b355; }
                
                /* Layout & Images */
                .right-panel-wrapper { background-color: #ffffff; }
                .brand-panel { box-shadow: 10px 0 30px rgba(0,0,0,0.1); z-index: 5; }
                .bg-image-pan { animation: panBg 25s linear infinite alternate; }
                @keyframes panBg { 0% { transform: scale(1.05); } 100% { transform: scale(1.15) translate(-2%, 2%); } }
                .blur-blob { filter: blur(60px); }
                
                /* Glassmorphism Element */
                .glass-feature-card {
                    background: rgba(255, 255, 255, 0.05);
                    backdrop-filter: blur(12px);
                    -webkit-backdrop-filter: blur(12px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
                }
                .glass-btn {
                    background: rgba(255, 255, 255, 0.15);
                    backdrop-filter: blur(8px);
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }

                /* --- MOBILE RESPONSIVE OVERRIDES --- */
                @media (max-width: 991.98px) {
                    .responsive-wrapper { overflow-y: auto !important; display: block; height: auto !important; min-height: 100vh; }
                    .right-panel-wrapper { background-color: #f8fafc; min-height: 100vh; }
                    
                    /* The new mobile banner */
                    .mobile-hero {
                        background-image: url(${bgImage});
                        background-size: cover;
                        background-position: center;
                        height: 32vh;
                        min-height: 240px;
                    }
                    .mobile-hero::before {
                        content: '';
                        position: absolute;
                        top: 0; left: 0; right: 0; bottom: 0;
                        background: linear-gradient(135deg, rgba(17, 24, 39, 0.85) 0%, ${THEME_COLOR}cc 100%);
                    }
                    .text-shadow { text-shadow: 0 2px 4px rgba(0,0,0,0.5); }
                    
                    /* Overlapping card effect for the form */
                    .mobile-form-overlap {
                        background: #ffffff;
                        border-radius: 32px 32px 0 0;
                        margin-top: -30px;
                        padding-top: 40px !important;
                        z-index: 10;
                        box-shadow: 0 -10px 30px rgba(0,0,0,0.1);
                    }
                }

                /* --- CUSTOM INPUT FIELDS --- */
                .custom-input-wrapper { position: relative; width: 100%; }
                .custom-form-control {
                    width: 100%;
                    height: 60px;
                    padding: 24px 20px 8px 50px !important;
                    background-color: #f8fafc;
                    border: 2px solid transparent;
                    border-radius: 12px;
                    font-size: 1rem;
                    color: #1f2937;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    box-shadow: none !important;
                }
                .custom-form-control:focus {
                    background-color: #ffffff;
                    border-color: ${THEME_COLOR};
                    box-shadow: 0 4px 20px rgba(102, 204, 102, 0.15) !important;
                }
                .input-icon-left {
                    position: absolute;
                    left: 18px;
                    top: 50%;
                    transform: translateY(-50%);
                    z-index: 5;
                    transition: color 0.3s ease;
                }
                
                /* Floating Label Logic */
                .custom-floating-label {
                    position: absolute;
                    left: 50px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                    font-size: 1rem;
                    pointer-events: none;
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                    z-index: 4;
                    margin: 0;
                }
                .custom-input-wrapper.active .custom-floating-label,
                .custom-form-control:focus ~ .custom-floating-label,
                .custom-form-control:not(:placeholder-shown) ~ .custom-floating-label {
                    top: 16px;
                    font-size: 0.75rem;
                    font-weight: 600;
                    color: #64748b;
                }
                .custom-form-control:focus ~ .custom-floating-label { color: ${THEME_COLOR}; }

                /* Buttons & Interactions */
                .shadow-btn { box-shadow: 0 4px 14px rgba(102, 204, 102, 0.3); }
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                .hover-lift:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(102, 204, 102, 0.4); }
                .hover-text-dark:hover { color: #111827 !important; }
                .hover-opacity:hover { opacity: 0.8; }
                .hover-bg-gray:hover { background-color: #f3f4f6 !important; }
                .back-btn .arrow-icon { transition: transform 0.2s; }
                .back-btn:hover .arrow-icon { transform: translateX(-4px); }
                .no-arrow::after { display: none !important; }

                /* Animations */
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes slideInRight { from { opacity: 0; transform: translateX(30px); } to { opacity: 1; transform: translateX(0); } }
                @keyframes slideInLeft { from { opacity: 0; transform: translateX(-30px); } to { opacity: 1; transform: translateX(0); } }
                @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }

                .fade-in-up { opacity: 0; animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .slide-in-right { animation: slideInRight 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .slide-in-left { animation: slideInLeft 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .shake-anim { animation: shake 0.4s ease-in-out; }

                .stagger-1 { animation-delay: 0.1s; }
                .stagger-2 { animation-delay: 0.2s; }
                .stagger-3 { animation-delay: 0.3s; }
                .stagger-4 { animation-delay: 0.4s; }
            `}</style>
        </div>
    );
};

export default Login;