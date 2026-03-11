import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Form, Button, Alert, Image, Dropdown, Row, Col, Spinner } from 'react-bootstrap';
import { FaGlobeAsia, FaShieldAlt, FaArrowLeft, FaCheckCircle, FaLock } from 'react-icons/fa';
import { MdOutlineEmail, MdLockOutline } from 'react-icons/md';
import logo from '../assets/logo.jpg'; 
import bgImage from '../assets/bgImage.jpg';

const THEME_COLOR = "#66cc66";

const ForgotPassword = () => {
    const { t, i18n } = useTranslation();
    
    // ==========================================
    // BACKEND STATE (UNTOUCHED)
    // ==========================================
    const [email, setEmail] = useState('');
    const [totpCode, setTotpCode] = useState('');
    const [newPassword, setNewPassword] = useState('');
    
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const { resetPasswordWith2FA } = useAuth();
    const navigate = useNavigate();

    // ==========================================
    // UI FOCUS STATES FOR ANIMATIONS
    // ==========================================
    const [focused, setFocused] = useState({
        email: false,
        totpCode: false,
        newPassword: false
    });

    const handleFocus = (field) => setFocused(prev => ({ ...prev, [field]: true }));
    const handleBlur = (field) => setFocused(prev => ({ ...prev, [field]: false }));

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
        setError('');
        setMessage('');
        setIsLoading(true);

        const result = await resetPasswordWith2FA(email, totpCode, newPassword);
        setIsLoading(false);

        if (result.success) {
            setMessage(t('forgot.success_msg', "លេខសម្ងាត់ត្រូវបានផ្លាស់ប្តូរដោយជោគជ័យ! (Password Reset Successfully)"));
            setTimeout(() => navigate('/login'), 3000);
        } else {
            setError(result.message);
        }
    };

    // ==========================================
    // RENDER
    // ==========================================
    return (
        <div className="vh-100 vw-100 overflow-hidden bg-white d-flex">
            <Row className="g-0 w-100 h-100">
                
                {/* =========================================
                    LEFT PANEL: BRANDING (Hidden on Mobile)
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
                        style={{
                            background: `linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(31, 41, 55, 0.7) 100%)`,
                        }}
                    />
                    
                    {/* Floating Design Elements */}
                    <div className="position-absolute rounded-circle blur-blob" style={{ background: THEME_COLOR, width: '400px', height: '400px', top: '-10%', left: '-10%', opacity: 0.15 }}></div>
                    <div className="position-absolute rounded-circle blur-blob" style={{ background: '#3b82f6', width: '300px', height: '300px', bottom: '10%', right: '-5%', opacity: 0.15 }}></div>

                    {/* Content (Using your updated Image & h1 styles) */}
                    <div className="position-relative h-100 d-flex flex-column justify-content-between p-5 z-2 text-white">
                        <div>
                            <Image src={logo} style={{ width: '100px', height: '100px', objectFit: 'contain' }} className="rounded-4 bg-white p-2 shadow-lg mb-4 fade-in-up" />
                            <h1 className="display-5 mb-3 kh-moul fade-in-up stagger-1 fw-bolder" style={{ lineHeight: '1.5' }}>
                                {t('marketing_title')}
                            </h1>
                            <p className="fs-5 text-light opacity-75 pe-5 fade-in-up stagger-2" style={{ maxWidth: '500px' }}>
                                {t('marketing_subtitle')}
                            </p>
                        </div>

                        {/* Glassmorphic Feature Card for Security */}
                        <div className="glass-feature-card p-4 rounded-4 fade-in-up stagger-3" style={{ maxWidth: '380px' }}>
                            <div className="d-flex align-items-center mb-3">
                                <div className="icon-box bg-success bg-opacity-25 text-success rounded-circle d-flex align-items-center justify-content-center me-3" style={{width: '45px', height:'45px'}}>
                                    <FaShieldAlt size={20} />
                                </div>
                                <div>
                                    <h6 className="mb-0 fw-bold">{t('forgot.feature_title')}</h6>
                                    <small className="text-light opacity-75">{t('forgot.feature_subtitle')}</small>
                                </div>
                            </div>
                            <div className="d-flex align-items-center text-success small fw-bold">
                                <FaCheckCircle className="me-2"/> End-to-End Encrypted
                            </div>
                        </div>
                    </div>
                </Col>

                {/* =========================================
                    RIGHT PANEL: PASSWORD RESET FORM
                ========================================== */}
                <Col xs={12} lg={7} xl={6} className="d-flex flex-column position-relative bg-white overflow-auto custom-scrollbar">
                    
                    {/* Top Bar: Language Switcher */}
                    <div className="d-flex justify-content-end p-4 position-absolute w-100 top-0 z-3">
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

                    {/* Form Container */}
                    <div className="flex-grow-1 d-flex align-items-center justify-content-center px-4 py-5 mt-4">
                        <div style={{ width: '100%', maxWidth: '420px' }}>
                            
                            {/* Mobile Logo */}
                            <div className="d-lg-none text-center mb-4">
                                <Image src={logo} style={{ width: '70px', height: '70px', objectFit: 'contain' }} className="rounded-4 shadow-sm border p-1 mb-3" />
                            </div>

                            <div className="mb-5 fade-in-up">
                                <h2 className="fw-bolder text-dark kh-moul mb-2" style={{ letterSpacing: '-0.5px' }}>
                                    {t('forgot.title')}
                                </h2>
                                <p className="text-secondary">
                                    {t('forgot.subtitle')}
                                </p>
                            </div>

                            {error && (
                                <Alert variant="danger" className="border-0 bg-danger bg-opacity-10 text-danger rounded-4 py-3 px-4 mb-4 d-flex align-items-center shake-anim">
                                    <i className="bi bi-exclamation-circle-fill me-3 fs-5"></i>
                                    <span className="fw-medium small">{error}</span>
                                </Alert>
                            )}

                            {message && (
                                <Alert variant="success" className="border-0 bg-success bg-opacity-10 text-success rounded-4 py-3 px-4 mb-4 d-flex align-items-center fade-in-up">
                                    <FaCheckCircle className="me-3 fs-5" />
                                    <span className="fw-medium small">{message}</span>
                                </Alert>
                            )}

                            <Form onSubmit={handleSubmit} className="slide-in-left">
                                
                                {/* Email Input */}
                                <div className={`custom-input-wrapper mb-3 stagger-1 ${focused.email || email ? 'active' : ''}`}>
                                    <div className={`input-icon-left ${focused.email ? 'text-theme' : 'text-muted'}`}>
                                        <MdOutlineEmail size={22} />
                                    </div>
                                    <Form.Control 
                                        type="email" 
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        onFocus={() => handleFocus('email')}
                                        onBlur={() => handleBlur('email')}
                                        required 
                                        className="custom-form-control"
                                        placeholder=" " 
                                    />
                                    <label className="custom-floating-label">{t('forgot.email')}</label>
                                </div>

                                {/* 2FA Code Input */}
                                <div className={`custom-input-wrapper mb-3 stagger-2 ${focused.totpCode || totpCode ? 'active' : ''}`}>
                                    <div className={`input-icon-left ${focused.totpCode ? 'text-theme' : 'text-muted'}`}>
                                        <FaShieldAlt size={20} />
                                    </div>
                                    <Form.Control 
                                        type="text" 
                                        value={totpCode}
                                        onChange={(e) => setTotpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                                        onFocus={() => handleFocus('totpCode')}
                                        onBlur={() => handleBlur('totpCode')}
                                        required 
                                        maxLength={6}
                                        className="custom-form-control"
                                        placeholder=" "
                                        style={{ letterSpacing: totpCode && !focused.totpCode ? '4px' : 'normal', fontWeight: totpCode ? 'bold' : 'normal' }}
                                    />
                                    <label className="custom-floating-label">{t('forgot.totp')}</label>
                                </div>

                                {/* New Password Input */}
                                <div className={`custom-input-wrapper mb-4 stagger-3 ${focused.newPassword || newPassword ? 'active' : ''}`}>
                                    <div className={`input-icon-left ${focused.newPassword ? 'text-theme' : 'text-muted'}`}>
                                        <MdLockOutline size={22} />
                                    </div>
                                    <Form.Control 
                                        type="password" 
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        onFocus={() => handleFocus('newPassword')}
                                        onBlur={() => handleBlur('newPassword')}
                                        required 
                                        className="custom-form-control"
                                        placeholder=" "
                                        style={{ letterSpacing: newPassword && !focused.newPassword ? '2px' : 'normal' }}
                                    />
                                    <label className="custom-floating-label">{t('forgot.new_password')}</label>
                                </div>

                                <Button type="submit" className="w-100 py-3 rounded-pill fw-bold border-0 shadow-btn hover-lift mb-4 custom-bg-theme stagger-4 transition-all d-flex justify-content-center align-items-center" disabled={isLoading || message !== ''}>
                                    {isLoading ? <Spinner size="sm" className="me-2"/> : null}
                                    {isLoading ? t('forgot.btn_submitting') : t('forgot.btn_submit')}
                                </Button>

                                <div className="text-center stagger-5 mt-2">
                                    <Link to="/login" className="btn btn-link text-secondary text-decoration-none small fw-bold hover-text-dark transition-all d-inline-flex align-items-center back-btn">
                                        <FaArrowLeft className="me-2 arrow-icon"/> {t('forgot.back_to_login')}
                                    </Link>
                                </div>
                            </Form>
                        </div>
                    </div>

                    <div className="text-center py-3">
                        <small className="text-muted fw-medium" style={{ fontSize: '0.75rem' }}>{t('login.footer', '© 2026 IMCS Group. All rights reserved.')}</small>
                    </div>
                </Col>
            </Row>

            {/* =========================================
                CUSTOM STYLES (Identical to Login/Register)
            ========================================== */}
            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .text-theme { color: ${THEME_COLOR} !important; }
                .custom-bg-theme { background-color: ${THEME_COLOR}; color: white; }
                .custom-bg-theme:hover:not(:disabled) { background-color: #55b355; }
                
                /* Layout & Images */
                .brand-panel { box-shadow: 10px 0 30px rgba(0,0,0,0.1); }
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

                /* --- CUSTOM INPUT FIELDS --- */
                .custom-input-wrapper {
                    position: relative;
                    width: 100%;
                }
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
                .custom-form-control:focus ~ .custom-floating-label {
                    color: ${THEME_COLOR};
                }

                /* Buttons & Interactions */
                .shadow-btn { box-shadow: 0 4px 14px rgba(102, 204, 102, 0.3); }
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                .hover-lift:hover:not(:disabled) { 
                    transform: translateY(-2px); 
                    box-shadow: 0 6px 20px rgba(102, 204, 102, 0.4); 
                }
                .hover-text-dark:hover { color: #111827 !important; }
                .hover-bg-gray:hover { background-color: #f3f4f6 !important; }
                
                .back-btn .arrow-icon { transition: transform 0.2s; }
                .back-btn:hover .arrow-icon { transform: translateX(-4px); }
                .no-arrow::after { display: none !important; }

                /* Custom Scrollbar */
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }

                /* Animations */
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes slideInLeft { from { opacity: 0; transform: translateX(-30px); } to { opacity: 1; transform: translateX(0); } }
                @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }

                .fade-in-up { opacity: 0; animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .slide-in-left { animation: slideInLeft 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .shake-anim { animation: shake 0.4s ease-in-out; }

                .stagger-1 { animation-delay: 0.1s; }
                .stagger-2 { animation-delay: 0.2s; }
                .stagger-3 { animation-delay: 0.3s; }
                .stagger-4 { animation-delay: 0.4s; }
                .stagger-5 { animation-delay: 0.5s; }
            `}</style>
        </div>
    );
};

export default ForgotPassword;