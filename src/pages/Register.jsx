import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Form, Button, Alert, Image, Dropdown, Row, Col, Spinner } from 'react-bootstrap';
import { FaGlobeAsia, FaCheckCircle, FaBuilding } from 'react-icons/fa';
import { MdOutlineEmail, MdLockOutline, MdOutlinePersonOutline } from 'react-icons/md';
import logo from '../assets/logo.jpg'; 
import bgImage from '../assets/bgImage.jpg';

const THEME_COLOR = "#66cc66";

const Register = () => {
    const { t, i18n } = useTranslation();
    
    // ==========================================
    // BACKEND STATE (UNTOUCHED)
    // ==========================================
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const { register } = useAuth();
    const navigate = useNavigate();

    // ==========================================
    // UI FOCUS STATES FOR ANIMATIONS
    // ==========================================
    const [focused, setFocused] = useState({
        fullName: false,
        email: false,
        password: false,
        confirmPassword: false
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
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            return setError(i18n.language === 'km' ? "លេខសម្ងាត់ទាំងពីរមិនត្រូវគ្នាទេ" : "Passwords do not match");
        }

        setIsLoading(true);
        const result = await register(formData.fullName, formData.email, formData.password);
        setIsLoading(false);

        if (result.success) {
            navigate('/login');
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

                    {/* Content */}
                    <div className="position-relative h-100 d-flex flex-column justify-content-between p-5 z-2 text-white">
                        <div>
                            <Image src={logo} style={{ width: '100px', height: '100px', objectFit: 'contain' }} className="rounded-3 bg-white p-1 shadow mb-4 fade-in-up" />
                            <h1 className="display-5 mb-3 kh-moul fade-in-up stagger-1" style={{ lineHeight: '1.5' }}>
                                {t('marketing_title')}
                            </h1>
                            <p className="fs-5 text-light opacity-75 pe-5 fade-in-up stagger-2" style={{ maxWidth: '500px' }}>
                                {t('marketing_subtitle')}
                            </p>
                        </div>

                        {/* Glassmorphic Feature Card */}
                        <div className="glass-feature-card p-4 rounded-4 fade-in-up stagger-3" style={{ maxWidth: '380px' }}>
                            <div className="d-flex align-items-center mb-3">
                                <div className="icon-box bg-success bg-opacity-25 text-success rounded-circle d-flex align-items-center justify-content-center me-3" style={{width: '45px', height:'45px'}}>
                                    <FaBuilding size={20} />
                                </div>
                                <div>
                                    <h6 className="mb-0 fw-bold">{t('register.feature_title')}</h6>
                                    <small className="text-light opacity-75">{t('register.feature_subtitle')}</small>
                                </div>
                            </div>
                            <div className="d-flex align-items-center text-success small fw-bold">
                                <FaCheckCircle className="me-2"/> ISO 27001 Compliant
                            </div>
                        </div>
                    </div>
                </Col>

                {/* =========================================
                    RIGHT PANEL: REGISTER FORM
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
                                <Image src={logo} style={{ width: '60px' }} className="rounded-3 shadow-sm border p-1 mb-3" />
                            </div>

                            <div className="mb-5 fade-in-up">
                                <h2 className="fw-bolder text-dark kh-moul mb-2" style={{ letterSpacing: '-0.5px' }}>
                                    {t('register.title')}
                                </h2>
                                <p className="text-secondary">
                                    {t('register.subtitle')}
                                </p>
                            </div>

                            {error && (
                                <Alert variant="danger" className="border-0 bg-danger bg-opacity-10 text-danger rounded-4 py-3 px-4 mb-4 d-flex align-items-center shake-anim">
                                    <i className="bi bi-exclamation-circle-fill me-3 fs-5"></i>
                                    <span className="fw-medium small">{error}</span>
                                </Alert>
                            )}

                            <Form onSubmit={handleSubmit} className="slide-in-left">
                                
                                {/* Full Name Input */}
                                <div className={`custom-input-wrapper mb-3 stagger-1 ${focused.fullName || formData.fullName ? 'active' : ''}`}>
                                    <div className={`input-icon-left ${focused.fullName ? 'text-theme' : 'text-muted'}`}>
                                        <MdOutlinePersonOutline size={22} />
                                    </div>
                                    <Form.Control 
                                        type="text" 
                                        name="fullName"
                                        value={formData.fullName}
                                        onChange={handleChange}
                                        onFocus={() => handleFocus('fullName')}
                                        onBlur={() => handleBlur('fullName')}
                                        required 
                                        className="custom-form-control"
                                        placeholder=" " 
                                    />
                                    <label className="custom-floating-label">{t('register.fullname')}</label>
                                </div>

                                {/* Email Input */}
                                <div className={`custom-input-wrapper mb-3 stagger-2 ${focused.email || formData.email ? 'active' : ''}`}>
                                    <div className={`input-icon-left ${focused.email ? 'text-theme' : 'text-muted'}`}>
                                        <MdOutlineEmail size={22} />
                                    </div>
                                    <Form.Control 
                                        type="email" 
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        onFocus={() => handleFocus('email')}
                                        onBlur={() => handleBlur('email')}
                                        required 
                                        className="custom-form-control"
                                        placeholder=" " 
                                    />
                                    <label className="custom-floating-label">{t('register.email')}</label>
                                </div>

                                {/* Password Input */}
                                <div className={`custom-input-wrapper mb-3 stagger-3 ${focused.password || formData.password ? 'active' : ''}`}>
                                    <div className={`input-icon-left ${focused.password ? 'text-theme' : 'text-muted'}`}>
                                        <MdLockOutline size={22} />
                                    </div>
                                    <Form.Control 
                                        type="password" 
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        onFocus={() => handleFocus('password')}
                                        onBlur={() => handleBlur('password')}
                                        required 
                                        className="custom-form-control"
                                        placeholder=" "
                                        style={{ letterSpacing: formData.password && !focused.password ? '2px' : 'normal' }}
                                    />
                                    <label className="custom-floating-label">{t('register.password')}</label>
                                </div>

                                {/* Confirm Password Input */}
                                <div className={`custom-input-wrapper mb-4 stagger-4 ${focused.confirmPassword || formData.confirmPassword ? 'active' : ''}`}>
                                    <div className={`input-icon-left ${focused.confirmPassword ? 'text-theme' : 'text-muted'}`}>
                                        <MdLockOutline size={22} />
                                    </div>
                                    <Form.Control 
                                        type="password" 
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        onFocus={() => handleFocus('confirmPassword')}
                                        onBlur={() => handleBlur('confirmPassword')}
                                        required 
                                        className="custom-form-control"
                                        placeholder=" "
                                        style={{ letterSpacing: formData.confirmPassword && !focused.confirmPassword ? '2px' : 'normal' }}
                                    />
                                    <label className="custom-floating-label">{t('register.confirm_password')}</label>
                                </div>

                                <Button type="submit" className="w-100 py-3 rounded-pill fw-bold border-0 shadow-btn hover-lift mb-4 custom-bg-theme stagger-5 transition-all d-flex justify-content-center align-items-center" disabled={isLoading}>
                                    {isLoading ? <Spinner size="sm" className="me-2"/> : null}
                                    {isLoading ? t('register.btn_submitting') : t('register.btn_submit')}
                                </Button>

                                <div className="text-center stagger-5 mt-2">
                                    <span className="text-secondary small">{t('register.login_prompt')} </span>
                                    <Link to="/login" className="text-decoration-none small fw-bolder text-theme hover-opacity">
                                        {t('register.login_link')}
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
                CUSTOM STYLES (Identical to Login)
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
                .hover-opacity:hover { opacity: 0.8; }
                .hover-bg-gray:hover { background-color: #f3f4f6 !important; }
                .no-arrow::after { display: none !important; }
                
                /* Custom Scrollbar for Right Panel */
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

export default Register;